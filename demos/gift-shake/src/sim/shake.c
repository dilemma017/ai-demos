// shake.c - seeded 3D rigid-body simulation of a wrapped present being shaken.
// Sequential-impulse solver, 2 kHz, compound shapes = signed distance field + surface sample points.
// Bodies live inside a container: the gift box (kinematic) or another body (inner carton, tray cell).
// Usage: shake batch GIFT TRICK SEED0 N   -> CSV rows of what a person outside could notice
//        shake info  GIFT TRICK SEED0 N   -> shake settings of the seeds that hold the box right way up
//        shake dump  GIFT TRICK SEED FILE -> full trajectory + impacts for the video
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <stdint.h>
typedef double R; typedef struct{R x,y,z;}V; typedef struct{R w,x,y,z;}Q; typedef struct{R m[9];}M;
static inline V v3(R x,R y,R z){V a={x,y,z};return a;}
static inline V add(V a,V b){return v3(a.x+b.x,a.y+b.y,a.z+b.z);} static inline V sub(V a,V b){return v3(a.x-b.x,a.y-b.y,a.z-b.z);}
static inline V mul(V a,R s){return v3(a.x*s,a.y*s,a.z*s);} static inline R dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline V cross(V a,V b){return v3(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);} static inline R len(V a){return sqrt(dot(a,a));}
static inline V norm(V a){R l=len(a);return l>1e-12?mul(a,1/l):v3(0,1,0);}
static inline M qm(Q q){R w=q.w,x=q.x,y=q.y,z=q.z;M m={{1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y),2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x),2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)}};return m;}
static inline V mv(const M*m,V a){return v3(m->m[0]*a.x+m->m[1]*a.y+m->m[2]*a.z,m->m[3]*a.x+m->m[4]*a.y+m->m[5]*a.z,m->m[6]*a.x+m->m[7]*a.y+m->m[8]*a.z);}
static inline V mtv(const M*m,V a){return v3(m->m[0]*a.x+m->m[3]*a.y+m->m[6]*a.z,m->m[1]*a.x+m->m[4]*a.y+m->m[7]*a.z,m->m[2]*a.x+m->m[5]*a.y+m->m[8]*a.z);}
static inline Q qmul(Q a,Q b){Q r={a.w*b.w-a.x*b.x-a.y*b.y-a.z*b.z,a.w*b.x+a.x*b.w+a.y*b.z-a.z*b.y,a.w*b.y-a.x*b.z+a.y*b.w+a.z*b.x,a.w*b.z+a.x*b.y-a.y*b.x+a.z*b.w};return r;}
static inline Q qn(Q q){R l=1/sqrt(q.w*q.w+q.x*q.x+q.y*q.y+q.z*q.z);q.w*=l;q.x*=l;q.y*=l;q.z*=l;return q;}
static Q qaxis(V a,R t){a=norm(a);R s=sin(t/2);Q q={cos(t/2),a.x*s,a.y*s,a.z*s};return q;}
// ---------- rng ----------
static uint64_t S; static uint64_t rn(void){S+=0x9E3779B97F4A7C15ull;uint64_t z=S;z=(z^(z>>30))*0xBF58476D1CE4E5B9ull;z=(z^(z>>27))*0x94D049BB133111EBull;return z^(z>>31);}
static R U(void){return (rn()>>11)*(1.0/9007199254740992.0);} static R UR(R a,R b){return a+(b-a)*U();}
static R G(void){return sqrt(-2*log(U()+1e-300))*cos(6.283185307179586*U());}
static V dirr(void){V d=v3(G(),G(),G());return norm(d);} static Q qrand(void){Q q={G(),G(),G(),G()};return qn(q);}
// ---------- materials ----------
enum{CARD,CLOTH,PAPER,CERAMIC,PUZZLE,ABS_,RUBBER,WAX,CHOC,TISSUE,BRASS,NMAT};
//                      CARD CLOTH PAPER CERAM PUZZ ABS  RUBB WAX  CHOC TISS BRASS
static const R mE[]  ={6e7, 2e5, 1.5e8,6e10,1.5e8,2.2e9,5e6,3e8, 6e8, 5e4, 1e11}; // contact stiffness, Pa
static const R mRest[]={.32,.04, .22, .42, .25, .55, .30, .25, .25, .03, .45};
static const R mMu[] ={.42, .75, .40, .30, .45, .28, .80, .35, .35, .60, .25};
// ---------- shapes ----------
enum{BOX,CYL,CAPS,MUG,PHONES};
#define MAXP 220
typedef struct{int type;V h;R r;int np;V p[MAXP];R pr[MAXP];V com;M iI1;R br;}Shape; // iI1: inverse inertia for mass 1
#define MUG_R .041
#define MUG_H .048
#define MUG_W .0042
#define HB_R .078
static R sdbox(V p,V h,R r){V q=v3(fabs(p.x)-h.x+r,fabs(p.y)-h.y+r,fabs(p.z)-h.z+r);V m=v3(fmax(q.x,0),fmax(q.y,0),fmax(q.z,0));return len(m)+fmin(fmax(q.x,fmax(q.y,q.z)),0)-r;}
static R sdcyl(V p,R r,R h){R a=sqrt(p.x*p.x+p.z*p.z)-r,b=fabs(p.y)-h;return fmin(fmax(a,b),0)+sqrt(fmax(a,0)*fmax(a,0)+fmax(b,0)*fmax(b,0));}
static R sdshape(const Shape*s,V p){ p=add(p,s->com);
 switch(s->type){
 case BOX:return sdbox(p,s->h,s->r);
 case CYL:return sdcyl(p,s->h.x,s->h.y);
 case CAPS:{R t=fmax(-s->h.x,fmin(s->h.x,p.x));return len(sub(p,v3(t,0,0)))-s->r;}
 case MUG:{ R o=sdcyl(p,MUG_R,MUG_H); R in=sdcyl(sub(p,v3(0,.0055,0)),MUG_R-MUG_W,MUG_H); R d=fmax(o,-in);
   V q=v3(p.x-MUG_R+.002,p.y,p.z); R rr=.026; R l=sqrt(q.x*q.x+q.y*q.y); R hd=(q.x>0)?sqrt((l-rr)*(l-rr)+q.z*q.z)-.0055:1; return fmin(d,hd);}
 case PHONES:{ V a=v3(fabs(p.x)-HB_R,p.y,p.z); R c=sdcyl(v3(a.y,a.x,a.z),.036,.018);
   R l=sqrt(p.x*p.x+p.y*p.y); R b=(p.y>0)?sqrt((l-HB_R)*(l-HB_R)+p.z*p.z*.35)-.006:1; return fmin(c,b);}
 } return 1;}
static V grad(const Shape*s,V p){
 if(s->type==BOX){ V q=v3(fabs(p.x)-s->h.x+s->r,fabs(p.y)-s->h.y+s->r,fabs(p.z)-s->h.z+s->r); V n;
   if(q.x>0||q.y>0||q.z>0) n=norm(v3(fmax(q.x,0),fmax(q.y,0),fmax(q.z,0)));
   else if(q.x>q.y&&q.x>q.z)n=v3(1,0,0); else if(q.y>q.z)n=v3(0,1,0); else n=v3(0,0,1);
   return v3(p.x<0?-n.x:n.x,p.y<0?-n.y:n.y,p.z<0?-n.z:n.z);}
 if(s->type==CAPS){R t=fmax(-s->h.x,fmin(s->h.x,p.x));return norm(sub(p,v3(t,0,0)));}
 R e=2e-5; return norm(v3(sdshape(s,v3(p.x+e,p.y,p.z))-sdshape(s,v3(p.x-e,p.y,p.z)),sdshape(s,v3(p.x,p.y+e,p.z))-sdshape(s,v3(p.x,p.y-e,p.z)),sdshape(s,v3(p.x,p.y,p.z+e))-sdshape(s,v3(p.x,p.y,p.z-e))));}
static void pt(Shape*s,V p,R r){if(s->np<MAXP){s->p[s->np]=p;s->pr[s->np++]=r;}}
static void finish(Shape*s){ // com + inertia by numerical integration of the solid
 V b=s->type==MUG?v3(.08,.055,.05):s->type==PHONES?v3(.105,.09,.045):s->type==CYL?v3(s->h.x,s->h.y,s->h.x):s->type==CAPS?v3(s->h.x+s->r,s->r,s->r):s->h;
 int n=56; R m=0; V c=v3(0,0,0); R I[6]={0}; s->com=v3(0,0,0);
 for(int pass=0;pass<2;pass++){ for(int i=0;i<n;i++)for(int j=0;j<n;j++)for(int k=0;k<n;k++){ V p=v3(b.x*(2*(i+.5)/n-1),b.y*(2*(j+.5)/n-1),b.z*(2*(k+.5)/n-1));
   if(sdshape(s,p)<0){ if(!pass){m++;c=add(c,p);} else {V q=sub(p,c);I[0]+=q.y*q.y+q.z*q.z;I[1]+=q.x*q.x+q.z*q.z;I[2]+=q.x*q.x+q.y*q.y;I[3]-=q.x*q.y;I[4]-=q.x*q.z;I[5]-=q.y*q.z;}}}
   if(!pass)c=mul(c,1/m); }
 for(int i=0;i<6;i++)I[i]/=m; R a=I[0],e=I[1],i=I[2],B=I[3],C=I[4],F=I[5]; R D=a*(e*i-F*F)-B*(B*i-F*C)+C*(B*F-e*C);
 M o={{(e*i-F*F)/D,(C*F-B*i)/D,(B*F-C*e)/D,(C*F-B*i)/D,(a*i-C*C)/D,(B*C-a*F)/D,(B*F-C*e)/D,(B*C-a*F)/D,(a*e-B*B)/D}}; s->iI1=o; s->com=c;
 s->br=0; for(int k=0;k<s->np;k++){s->p[k]=sub(s->p[k],c);R l=len(s->p[k])+s->pr[k];if(l>s->br)s->br=l;} }
static Shape mkbox(R x,R y,R z,int nx,int ny,int nz){Shape s;memset(&s,0,sizeof s);s.type=BOX;s.h=v3(x/2,y/2,z/2);s.r=0; int n[3]={nx,ny,nz};
 for(int i=0;i<=n[0];i++)for(int j=0;j<=n[1];j++)for(int k=0;k<=n[2];k++){int e=(i==0||i==n[0])+(j==0||j==n[1])+(k==0||k==n[2]);if(e<2)continue;pt(&s,v3(x*((R)i/n[0]-.5),y*((R)j/n[1]-.5),z*((R)k/n[2]-.5)),0);}
 finish(&s);return s;}
static Shape mkcyl(R r,R h,int n){Shape s;memset(&s,0,sizeof s);s.type=CYL;s.h=v3(r,h/2,r);for(int i=0;i<n;i++){R a=6.2831853*i/n;for(int k=-1;k<=1;k+=2)pt(&s,v3(r*cos(a),k*h/2,r*sin(a)),0);}finish(&s);return s;}
static Shape mkcaps(R r,R L){Shape s;memset(&s,0,sizeof s);s.type=CAPS;s.h=v3(L/2,0,0);s.r=r;int n=L>0?2:0;for(int i=0;i<=n;i++)pt(&s,v3(n?L*((R)i/n-.5):0,0,0),r);finish(&s);return s;}
static Shape mkmug(void){Shape s;memset(&s,0,sizeof s);s.type=MUG;for(int i=0;i<20;i++){R a=6.2831853*i/20;for(int k=-1;k<=1;k+=2)pt(&s,v3(MUG_R*cos(a),k*MUG_H,MUG_R*sin(a)),0);}
 for(int i=0;i<=6;i++){R a=-1.45+2.9*i/6;pt(&s,v3(MUG_R-.002+.026*cos(a),.026*sin(a),0),.0055);}finish(&s);return s;}
static Shape mkphones(void){Shape s;memset(&s,0,sizeof s);s.type=PHONES;for(int sd=-1;sd<=1;sd+=2)for(int i=0;i<12;i++){R a=6.2831853*i/12;for(int k=-1;k<=1;k+=2)pt(&s,v3(sd*HB_R+k*.018,.036*cos(a),.036*sin(a)),0);}
 for(int i=0;i<=12;i++){R a=3.14159265*i/12;pt(&s,v3(HB_R*cos(a),HB_R*sin(a),0),.006);}finish(&s);return s;}
// ---------- world ----------
#define MAXB 160
typedef struct{int sh,mat,par,kind;V x,v,w;Q q;R im,m;M Rm,iIw;V ch,co;int has;int cell;V cellh,cello;R tcol;}Body; // ch: inner half extents if it is a container; cell: private region in parent
static Shape shp[12];static int nsh;static Body B[MAXB];static int nb;
static V bx,bv,bw;static Q bq;static M bR;static const V BH={.12,.07,.10}; // gift box interior half size: 24 x 14 x 20 cm
typedef struct{int a,b;V n,ra,rb;R d,mn,mt1,mt2,jn,j1,j2,mu,e,vpre,beta,gam;V t1,t2;int key;}Con; // b=-1: gift box
static Con C[20000];static int nc;
static R last[MAXB][6],lastp[MAXB][MAXB];
typedef struct{R t,E,fc,v;int a,b,layer;V p;}Ev; static Ev ev[200000];static int nev;
static int addb(int sh,int mat,R m,int par,int kind){Body*b=&B[nb];memset(b,0,sizeof*b);b->sh=sh;b->mat=mat;b->m=m;b->im=1/m;b->par=par;b->kind=kind;b->q.w=1;return nb++;}
static void upd(Body*b){b->Rm=qm(b->q);M*r=&b->Rm,t;const M*I=&shp[b->sh].iI1;for(int i=0;i<3;i++)for(int j=0;j<3;j++)t.m[i*3+j]=r->m[i*3]*I->m[j]+r->m[i*3+1]*I->m[3+j]+r->m[i*3+2]*I->m[6+j];
 for(int i=0;i<3;i++)for(int j=0;j<3;j++)b->iIw.m[i*3+j]=b->im*(t.m[i*3]*r->m[j*3]+t.m[i*3+1]*r->m[j*3+1]+t.m[i*3+2]*r->m[j*3+2]);}
static V velat(int i,V r){return i<0?add(bv,cross(bw,r)):add(B[i].v,cross(B[i].w,r));}
static R kfac(int i,V r,V n){if(i<0)return 0;V c=cross(r,n);return B[i].im+dot(c,mv(&B[i].iIw,c));}
static void push(int a,int b,V p,V n,R d,int mb,int key){ if(nc>=20000)return; Con*c=&C[nc++];c->a=a;c->b=b;c->n=n;c->d=d;c->ra=sub(p,B[a].x);c->rb=sub(p,b<0?bx:B[b].x);c->key=key;
 V up=fabs(n.y)<.9?v3(0,1,0):v3(1,0,0);c->t1=norm(cross(n,up));c->t2=cross(n,c->t1);
 c->mn=1/(kfac(a,c->ra,n)+kfac(b,c->rb,n));c->mt1=1/(kfac(a,c->ra,c->t1)+kfac(b,c->rb,c->t1));c->mt2=1/(kfac(a,c->ra,c->t2)+kfac(b,c->rb,c->t2));
 int ma=B[a].mat;c->mu=sqrt(mMu[ma]*mMu[mb]);c->e=fmin(mRest[ma],mRest[mb]);if(ma!=CLOTH&&ma!=TISSUE&&mb!=CLOTH&&mb!=TISSUE)c->e=.5*(mRest[ma]+mRest[mb]);c->jn=c->j1=c->j2=0;
 c->vpre=dot(sub(velat(a,c->ra),velat(b,c->rb)),n); int soft=(ma==CLOTH||ma==TISSUE||mb==CLOTH||mb==TISSUE);
 R hz=soft?26:220,z=soft?1.0:3.0,h=1./2000,om=6.2831853*hz,a1=2*z+h*om,a2=h*om*a1;c->beta=om/a1;c->gam=1/(1+a2); }
static void contain(int a,int par,V hh,V off){ // body a inside region of par
 const M*r=par<0?&bR:&B[par].Rm;V x=par<0?bx:B[par].x;Shape*s=&shp[B[a].sh];V lx=sub(mtv(r,sub(B[a].x,x)),off);R br=s->br+.001;
 if(fabs(lx.x)+br<hh.x&&fabs(lx.y)+br<hh.y&&fabs(lx.z)+br<hh.z)return; int mb=par<0?CARD:B[par].mat;
 for(int k=0;k<s->np;k++){V wp=add(B[a].x,mv(&B[a].Rm,s->p[k]));V l=sub(mtv(r,sub(wp,x)),off);R*lp=&l.x;const R*hp=&hh.x;
  for(int i=0;i<3;i++)for(int sg=-1;sg<=1;sg+=2){R d=hp[i]-sg*lp[i]-s->pr[k];if(d<.0008){V n=v3(-sg*r->m[i],-sg*r->m[3+i],-sg*r->m[6+i]);push(a,par,sub(wp,mul(n,s->pr[k])),n,d,mb,i*2+(sg>0));}}}}
static void pairc(int a,int b){ Shape*sa=&shp[B[a].sh],*sb=&shp[B[b].sh];
 for(int k=0;k<sa->np;k++){V wp=add(B[a].x,mv(&B[a].Rm,sa->p[k]));V d0=sub(wp,B[b].x);R rr=sb->br+sa->pr[k]+.001;if(dot(d0,d0)>rr*rr)continue;V l=mtv(&B[b].Rm,d0);R d=sdshape(sb,l)-sa->pr[k];if(d<.0008){V n=mv(&B[b].Rm,grad(sb,l));push(a,b,sub(wp,mul(n,sa->pr[k])),n,d,B[b].mat,-1);}}}
static void applyi(Con*c,V J){Body*a=&B[c->a];a->v=add(a->v,mul(J,a->im));a->w=add(a->w,mv(&a->iIw,cross(c->ra,J)));if(c->b>=0){Body*b=&B[c->b];b->v=sub(b->v,mul(J,b->im));b->w=sub(b->w,mv(&b->iIw,cross(c->rb,J)));}}
static void solve(int bias){R h=1./2000;for(int i=0;i<nc;i++){Con*c=&C[i];V rv=sub(velat(c->a,c->ra),velat(c->b,c->rb));
  R b=0,ms=1,is=0; if(c->d>0)b=c->d/h; else if(bias){b=fmax(c->beta*c->d,-1.0);ms=1-c->gam;is=c->gam;ms=1-is;}
  R vn=dot(rv,c->n);R j=-c->mn*ms*(vn+b)-is*c->jn;R o=c->jn;c->jn=fmax(o+j,0);applyi(c,mul(c->n,c->jn-o));
  rv=sub(velat(c->a,c->ra),velat(c->b,c->rb));R o1=c->j1,o2=c->j2;R n1=o1-c->mt1*dot(rv,c->t1),n2=o2-c->mt2*dot(rv,c->t2);R l=sqrt(n1*n1+n2*n2),mx=c->mu*c->jn;if(l>mx){R s=l>0?mx/l:0;n1*=s;n2*=s;}
  c->j1=n1;c->j2=n2;applyi(c,add(mul(c->t1,n1-o1),mul(c->t2,n2-o2)));}}
static R hertz(R meff,int ma,int mb,R v){R Es=1/(1/mE[ma]+1/mE[mb]);R tau=2.87*pow(meff*meff/(.005*Es*Es*v),.2);return .5/tau;} // dominant frequency of the knock
static R T0,FelF; static V Ftot,Tq;
static void step(R t,int rec){ R h=1./2000;nc=0;
 for(int i=0;i<nb;i++){upd(&B[i]);B[i].v.y-=9.81*h;}
 for(int i=0;i<nb;i++){int p=B[i].par;if(p<0)contain(i,-1,BH,v3(0,0,0));else if(B[i].cell)contain(i,p,B[i].cellh,B[i].cello);else contain(i,p,B[p].ch,B[p].co);}
 for(int i=0;i<nb;i++)if(!B[i].cell)for(int j=i+1;j<nb;j++)if(B[j].par==B[i].par){V d=sub(B[i].x,B[j].x);R r=shp[B[i].sh].br+shp[B[j].sh].br+.001;if(dot(d,d)<r*r){pairc(i,j);pairc(j,i);}}
 // impacts: a pair that was apart for >6 ms and now closes faster than 5 cm/s
 for(int i=0;i<nc;i++){Con*c=&C[i]; if(c->d>.0003)continue; R*L=c->key>=0?&last[c->a][c->key]:&lastp[c->a<c->b?c->a:c->b][c->a<c->b?c->b:c->a];
   if(rec&&t-*L>.006&&c->vpre<-.05){ R E=.5*c->mn*c->vpre*c->vpre; int lay=0;for(int q=B[c->a].par;q>=0;q=B[q].par)lay++; if(nev<200000){Ev*e=&ev[nev++];e->t=t;e->E=E;e->v=-c->vpre;e->a=c->a;e->b=c->b;e->layer=lay;e->p=mtv(&bR,sub(add(B[c->a].x,c->ra),bx));e->fc=hertz(c->mn,B[c->a].mat,c->b<0?CARD:B[c->b].mat,-c->vpre);} *L=t; }
   else if(t-*L<=.006||c->vpre>=-.05)*L=t; }
 for(int k=0;k<4;k++)solve(1);
 for(int i=0;i<nb;i++){Body*b=&B[i];b->x=add(b->x,mul(b->v,h));Q w={0,b->w.x,b->w.y,b->w.z};Q d=qmul(w,b->q);b->q.w+=.5*h*d.w;b->q.x+=.5*h*d.x;b->q.y+=.5*h*d.y;b->q.z+=.5*h*d.z;b->q=qn(b->q);}
 solve(0);
 for(int i=0;i<nc;i++){Con*c=&C[i];if(c->vpre>-.12||c->jn<=0)continue;V rv=sub(velat(c->a,c->ra),velat(c->b,c->rb));R vn=dot(rv,c->n);R j=-c->mn*(vn+c->e*c->vpre);R o=c->jn;c->jn=fmax(o+j,0);applyi(c,mul(c->n,c->jn-o));}
 Ftot=v3(0,0,0);for(int i=0;i<nc;i++)if(C[i].b<0){Con*c=&C[i];Ftot=sub(Ftot,mul(add(mul(c->n,c->jn),add(mul(c->t1,c->j1),mul(c->t2,c->j2))),1/h));}
 for(int i=0;i<nb;i++){R l=len(B[i].w);if(l>150)B[i].w=mul(B[i].w,150/l);} }
// ---------- gifts ----------
static const char*GN[]={"socks","book","mug","puzzle","bricks","headphones","candle","chocolates"};
static const char*TN[]={"none","socks","tissue","second_box","jingle_bell","loose_brick"};
static int S_(Shape s){shp[nsh]=s;return nsh++;}
static void place(int i,V c,V h,int up){B[i].q=up?qaxis(v3(0,1,0),UR(0,6.28)):qrand();B[i].x=add(c,v3(UR(-h.x,h.x),UR(-h.y,h.y),UR(-h.z,h.z)));}
static void grid(int*id,int n,V hh,V off,R s){ // spaced start positions inside a region, no overlap
 int nx=fmax(1,floor(2*hh.x/s)),nz=fmax(1,floor(2*hh.z/s)),ny=fmax(1,floor(2*hh.y/s)); int tot=nx*ny*nz,*c=malloc(sizeof(int)*(tot>n?tot:n)); for(int i=0;i<tot;i++)c[i]=i;for(int i=tot-1;i>0;i--){int j=rn()%(i+1);int t=c[i];c[i]=c[j];c[j]=t;}
 for(int k=0;k<n;k++){int g=c[k%tot];B[id[k]].x=add(off,v3(-hh.x+(g%nx+.5)*2*hh.x/nx,-hh.y+(g/(nx*nz)+.5)*2*hh.y/ny,-hh.z+(g/nx%nz+.5)*2*hh.z/nz));}free(c);}
static void build(int g,int tr){ nb=nsh=0;int par=-1;V H=BH;
 if(tr==3){int s=S_(mkbox(.214,.119,.174,6,4,5));par=addb(s,CARD,.12,-1,20);B[par].ch=v3(.105,.0575,.085);H=B[par].ch;}
 V sp=v3(H.x*.25,H.y*.12,H.z*.25),o=v3(0,0,0);
 if(tr==1)o.x=.03;
 switch(g){
 case 0:{int s=S_(mkcaps(.034,.03));R xs[]={-.07,0,.07};for(int i=0;i<3;i++){int b=addb(s,CLOTH,.07,par,0);B[b].x=v3(xs[i]*(tr==3?.85:1),UR(-.01,.01),UR(-.03,.03));B[b].q=qaxis(v3(0,1,0),1.57+UR(-.5,.5));}break;}
 case 1:{int b=addb(S_(mkbox(.200,.028,.135,6,1,4)),PAPER,.48,par,1);B[b].x=v3(UR(-.004,.004),UR(-.01,.02),UR(-.01,.01));break;}
 case 2:{int b=addb(S_(mkmug()),CERAMIC,.33,par,2);place(b,v3(o.x,0,0),mul(sp,.3),1);if(tr!=3)B[b].q=qmul(B[b].q,qaxis(v3(1,0,0),UR(-1.5,1.5)));break;}
 case 3:{int b=addb(S_(mkbox(.190,.045,.150,6,2,5)),CARD,.11,par,3);B[b].ch=v3(.093,.0205,.073);B[b].x=v3(0,UR(-.01,.01),0);int s=S_(mkbox(.020,.0021,.020,2,1,2));int id[80];for(int i=0;i<80;i++){id[i]=addb(s,PUZZLE,.0007,b,4);}grid(id,80,v3(.092,.019,.072),B[b].x,.0118);
   {int nx=8,nz=6;for(int k=0;k<80;k++){int l=k/(nx*nz),i=k%nx,j=k/nx%nz;B[id[k]].x=add(B[b].x,v3((i-3.5)*.0225,-.012+l*.012,(j-2.5)*.0235));B[id[k]].q=qaxis(v3(0,1,0),UR(-.05,.05));}}break;}
 case 4:{int s1=S_(mkbox(.048,.020,.024,4,2,2)),s2=S_(mkbox(.024,.020,.024,2,2,2));int id[30];for(int i=0;i<30;i++)id[i]=i<14?addb(s1,ABS_,.0075,par,5):addb(s2,ABS_,.0042,par,6);grid(id,30,v3(H.x-.004,H.y-.003,H.z-.004),v3(0,0,0),.0365);for(int i=0;i<30;i++)B[id[i]].q=qaxis(v3(0,1,0),UR(-.12,.12));
   {int nx=4,nz=5;for(int k=0;k<30;k++){int l=k/(nx*nz),i=k%nx,j=k/nx%nz;B[id[k]].x=v3((i-1.5)*.050,-H.y+.014+l*.024,(j-2)*(H.z*2-.01)/5);}for(int i=29;i>0;i--){int j=rn()%(i+1);V t=B[id[i]].x;B[id[i]].x=B[id[j]].x;B[id[j]].x=t;}}break;}
 case 5:{int b=addb(S_(mkphones()),ABS_,.26,par,7);B[b].q=qmul(qaxis(v3(0,1,0),UR(-.1,.1)),qaxis(v3(1,0,0),1.5708));B[b].x=v3(0,-.01,-.03);int c=addb(S_(mkcyl(.030,.014,16)),RUBBER,.035,par,8);B[c].x=v3(0,.035,.02);break;}
 case 6:{int b=addb(S_(mkcyl(.036,.100,20)),WAX,.38,par,9);place(b,v3(o.x,0,0),mul(sp,.3),1);if(tr!=3)B[b].q=qmul(B[b].q,qaxis(v3(1,0,0),1.57+UR(-1,1)));else B[b].x.y=0;break;}
 case 7:{int b=addb(S_(mkbox(.180,.027,.138,6,1,4)),CARD,.085,par,10);B[b].x=v3(0,UR(-.01,.01),0);int s=S_(mkbox(.032,.017,.032,2,1,2));for(int i=0;i<4;i++)for(int j=0;j<3;j++){int c=addb(s,CHOC,.011,b,11);B[c].cell=1;B[c].cellh=v3(.0205,.0115,.0205);B[c].cello=v3((i-1.5)*.043,0,(j-1)*.044);B[c].x=add(B[b].x,add(B[c].cello,v3(0,-.002,0)));}break;}
 }
 int in=nb;
 if(tr==1){int s=S_(mkcaps(.034,.03));V c[2]={{-.075,0,0},{.0,.03,.06}};if(g==1||g==3||g==7||g==5){c[0]=v3(-.05,.035,0);c[1]=v3(.05,.035,0);for(int i=0;i<in;i++)B[i].x.y-=.03;}else if(g!=4&&g!=0){for(int i=0;i<in;i++)B[i].x.x+=.03;c[0]=v3(-.075,-.02,.02);c[1]=v3(-.075,.036,-.03);}else{c[0]=v3(-.05,.035,0);c[1]=v3(.05,.035,0);}
   for(int i=0;i<2;i++){int b=addb(s,CLOTH,.07,-1,0);B[b].x=c[i];B[b].q=qaxis(v3(0,1,0),1.57+UR(-.4,.4));}}
 if(tr==2){int s=S_(mkcaps(.027,0));for(int i=0;i<22;i++){int b=addb(s,TISSUE,.0035,-1,21);for(int k=0;k<400;k++){B[b].x=v3(UR(-.09,.09),UR(-.042,.042),UR(-.072,.072));int ok=1;for(int j=0;j<nb-1;j++)if(B[j].par<0&&j!=b){Shape*S1=&shp[B[j].sh];upd(&B[j]);R d=sdshape(S1,mtv(&B[j].Rm,sub(B[b].x,B[j].x)));if(d<.021-.00004*k)ok=0;}if(ok)break;}}}
 if(tr==4){int b=addb(S_(mkcaps(.013,0)),BRASS,.014,-1,22);B[b].x=v3(-.10,.05,.08);}
 if(tr==5){int b=addb(S_(mkbox(.048,.020,.024,4,2,2)),ABS_,.0075,-1,5);B[b].x=v3(-.08,.055,.08);}
}
// ---------- the shake ----------
static R sA,sf,sph,sT=1.6; static V sd1,sd2,sax;static R sA2,sf2,sp2,sth;static Q sq0;static R sacc;
static int sface;
static void mkshake(int gripmode){ static const V ax[6]={{0,1,0},{0,-1,0},{1,0,0},{-1,0,0},{0,0,1},{0,0,-1}};int f=rn()%6;if(gripmode==1)f=0;sface=f;V u=ax[f];
 Q a; V c=cross(v3(0,1,0),u);R d=u.y;if(d>.9){a.w=1;a.x=a.y=a.z=0;}else if(d<-.9)a=qaxis(v3(1,0,0),M_PI);else a=qaxis(c,M_PI/2);
 R yaw=UR(0,6.2831853),tilt=UR(0,.26);V ta=dirr();sq0=qn(qmul(qaxis(v3(0,1,0),yaw),qmul(qaxis(v3(ta.x,0,ta.z),tilt),a)));
 sf=UR(2.2,5.2);sacc=8*pow(45./8,U());sA=sacc/pow(6.2831853*sf,2);if(sA>.07){sA=.07;sacc=sA*pow(6.2831853*sf,2);}sph=UR(0,6.2831853);sd1=dirr();sd2=dirr();sA2=sA*UR(.05,.35);sf2=sf*UR(.8,1.9);sp2=UR(0,6.28);sax=dirr();sth=UR(.02,.20);}
static void pose(R t,V*x,Q*q){ R e=t<0?0:t<.22?.5-.5*cos(M_PI*t/.22):t<sT-.1?1:t<sT?.5+.5*cos(M_PI*(t-sT+.1)/.1):0;
 R a=sA*e*(sin(6.2831853*sf*t+sph)),b=sA2*e*sin(6.2831853*sf2*t+sp2);*x=add(mul(sd1,a),mul(sd2,b));*q=qmul(qaxis(sax,sth*e*sin(6.2831853*sf*t+sph+1.1)),sq0);}
static void kin(R t){R h=1./2000;V x0,x1;Q q0,q1;pose(t,&x0,&q0);pose(t+h,&x1,&q1);bx=x0;bq=q0;bR=qm(bq);bv=mul(sub(x1,x0),1/h);Q c={q0.w,-q0.x,-q0.y,-q0.z};Q d=qmul(q1,c);R s=d.w<0?-1:1;bw=v3(2*s*d.x/h,2*s*d.y/h,2*s*d.z/h);}
#define T_SETTLE .7
#define T_END 2.3
static void begin(int g,int tr,uint64_t seed,int grip){ S=seed*0x9E3779B97F4A7C15ull^((uint64_t)(g*31+tr*1009+7)<<32);for(int i=0;i<5;i++)rn();mkshake(grip);build(g,tr);nev=0;memset(last,0,sizeof last);memset(lastp,0,sizeof lastp);for(int i=0;i<MAXB;i++){for(int j=0;j<6;j++)last[i][j]=-9;for(int j=0;j<MAXB;j++)lastp[i][j]=-9;}
 pose(-1,&bx,&bq);bR=qm(bq);for(int i=0;i<nb;i++){B[i].x=add(bx,mv(&bR,B[i].x));B[i].q=qn(qmul(bq,B[i].q));}}
static V comloc(void){V c=v3(0,0,0);R m=0;for(int i=0;i<nb;i++){c=add(c,mul(B[i].x,B[i].m));m+=B[i].m;}return mtv(&bR,sub(mul(c,1/m),bx));}
static R aw(R f){R f2=f*f;R a=148693636.*f2*f2/((f2+424.36)*(f2+148693636.)*sqrt((f2+11599.29)*(f2+544496.41)));return a*1.2589;} // A-weighting (amplitude)
static int cmpd(const void*a,const void*b){R x=*(R*)a,y=*(R*)b;return x<y?-1:x>y;}
static int bad;
static void run(int g,int tr,uint64_t seed){ begin(g,tr,seed,0);R h=1./2000;int n0=T_SETTLE/h,n=T_END/h;for(int i=-n0;i<0;i++){kin(i*h);step(i*h,0);}
 static V com[8000];static R ff[8000];R W=0;for(int i=0;i<nb;i++)W+=B[i].m*9.81;bad=0;
 for(int i=0;i<n;i++){kin(i*h);step(i*h,1);com[i]=comloc();ff[i]=len(Ftot);}
 for(int i=0;i<nb;i++){V l=mtv(&bR,sub(B[i].x,bx));if(!(fabs(l.x)<BH.x+.01&&fabs(l.y)<BH.y+.01&&fabs(l.z)<BH.z+.01))bad=1;}
 // --- what a person outside notices, with imperfect ears and hands ---
 static R et[200000],el[200000],eb[200000];int ne=0; // merge everything inside 8 ms into one knock
 for(int i=0;i<nev;i++){R A=sqrt(ev[i].E)*aw(ev[i].fc)*pow(.5,ev[i].layer);R P=A*A;if(ne&&ev[i].t-et[ne-1]<.008){eb[ne-1]=(eb[ne-1]*el[ne-1]+log(ev[i].fc)*P)/(el[ne-1]+P);el[ne-1]+=P;}else{et[ne]=ev[i].t;el[ne]=P;eb[ne]=log(ev[i].fc);ne++;}}
 int k=0;for(int i=0;i<ne;i++)if(el[i]>1e-6){et[k]=et[i]+.005*G();el[k]=log(el[i])+.35*G();eb[k]=eb[i]+.10*G();k++;}ne=k;
 R sE=0,sb=0,sb2=0,sl=0,sl2=0,c1=0,s1=0,c2=0,s2=0,tail=0;for(int i=0;i<ne;i++){R P=exp(el[i]);sE+=P;sb+=eb[i];sb2+=eb[i]*eb[i];sl+=el[i];sl2+=el[i]*el[i];R ph=6.2831853*sf*et[i]+sph;c1+=P*cos(ph);s1+=P*sin(ph);c2+=P*cos(2*ph);s2+=P*sin(2*ph);if(et[i]>sT)tail=et[i]-sT;}
 R mb=ne?sb/ne:log(100),vb=ne?sqrt(fmax(0,sb2/ne-mb*mb)):0,ml=ne?sl/ne:log(1e-6),vl=ne?sqrt(fmax(0,sl2/ne-ml*ml)):0;
 static R iv[200000];int ni=0;R mi=0,si=0;for(int i=1;i<ne;i++){R d=fmax(et[i]-et[i-1],.002);iv[ni++]=d;mi+=d;si+=d*d;}R med=1,cv=0;if(ni){mi/=ni;cv=sqrt(fmax(0,si/ni-mi*mi))/mi;qsort(iv,ni,sizeof(R),cmpd);med=iv[ni/2];}
 int ns=sT/h;V mc=v3(0,0,0);for(int i=0;i<ns;i++)mc=add(mc,com[i]);mc=mul(mc,1./ns);R sh=0,sp=0;for(int i=0;i<ns;i++){V d=sub(com[i],mc);sh+=dot(d,d);if(i){V u=mul(sub(com[i],com[i-1]),1/h);sp+=dot(u,u);}}sh=sqrt(sh/ns)*exp(.12*G())+.0015*fabs(G());sp=sqrt(sp/ns)*exp(.12*G());
 R lp=0,pk=0;for(int i=0;i<ns;i++){lp+=(ff[i]-lp)*(1-exp(-6.2831853*60*h));if(lp>pk)pk=lp;}pk=pk/W*exp(.12*G());R heft=W/9.81*exp(.08*G());
 printf("%s,%s,%llu,%d,%.4f,%.4f,%.5f,%.5f,%.5f,%.5f,%.5f,%.5f,%.5f,%.5f,%.5f,%.5f,%.5f,%.5f,%.5f,%.5f,%.5f\n",GN[g],TN[tr],(unsigned long long)seed,bad,sf,sacc,
  log(sE+1e-7),log(ne+1.),ml,vl,mb,vb,log(med),cv,sqrt(c1*c1+s1*s1)/(sE+1e-9),sqrt(c2*c2+s2*s2)/(sE+1e-9),tail,log(sh),log(sp+1e-4),log(pk),log(heft)); }
static void dump(int g,int tr,uint64_t seed,const char*fn,int grip){ begin(g,tr,seed,grip);R h=1./2000;int n0=T_SETTLE/h,n=T_END/h;for(int i=-n0;i<0;i++){kin(i*h);step(i*h,0);}
 FILE*f=fopen(fn,"wb");int hd[4]={0x54464947,nb,(n+4)/5+0,400};fwrite(hd,4,4,f);for(int i=0;i<nb;i++){int k[3]={B[i].kind,B[i].par,B[i].mat};float c[3]={shp[B[i].sh].com.x,shp[B[i].sh].com.y,shp[B[i].sh].com.z};fwrite(k,4,3,f);fwrite(c,4,3,f);}
 for(int i=0;i<n;i++){kin(i*h);if(i%5==0){float p[7]={bx.x,bx.y,bx.z,bq.w,bq.x,bq.y,bq.z};fwrite(p,4,7,f);for(int k=0;k<nb;k++){float o[7]={B[k].x.x,B[k].x.y,B[k].x.z,B[k].q.w,B[k].q.x,B[k].q.y,B[k].q.z};fwrite(o,4,7,f);}}step(i*h,1);}
 fclose(f);char e[512];snprintf(e,512,"%s.events.csv",fn);f=fopen(e,"w");fprintf(f,"t,energy_J,freq_Hz,speed,kind_a,mat_a,kind_b,mat_b,layer,x,y,z,a,b\n");for(int i=0;i<nev;i++){Ev*v=&ev[i];fprintf(f,"%.5f,%.4g,%.1f,%.3f,%d,%d,%d,%d,%d,%.4f,%.4f,%.4f,%d,%d\n",v->t,v->E,v->fc,v->v,B[v->a].kind,B[v->a].mat,v->b<0?-1:B[v->b].kind,v->b<0?0:B[v->b].mat,v->layer,v->p.x,v->p.y,v->p.z,v->a,v->b);}fclose(f);
 R my=0;fprintf(stderr,"%s/%s seed %llu: bodies %d impacts %d f %.2f Hz acc %.1f dir %.2f %.2f %.2f\n",GN[g],TN[tr],(unsigned long long)seed,nb,nev,sf,sacc,sd1.x,sd1.y,sd1.z);(void)my;}
int main(int c,char**a){ if(c<6)return 1;int g=0,t=0;for(int i=0;i<8;i++)if(!strcmp(a[2],GN[i]))g=i;for(int i=0;i<6;i++)if(!strcmp(a[3],TN[i]))t=i;uint64_t s=strtoull(a[4],0,10);
 if(!strcmp(a[1],"info")){int n=atoi(a[5]);for(int i=0;i<n;i++){begin(g,t,s+i,0);if(sface==0){V x=mv(&bR,v3(1,0,0));R yw=atan2(x.z,x.x);R dx=sd1.x*cos(yw)+sd1.z*sin(yw),dz=-sd1.x*sin(yw)+sd1.z*cos(yw);printf("%s %s %llu f %.2f acc %.1f amp %.3f dir %.2f %.2f %.2f twist %.2f\n",GN[g],TN[t],(unsigned long long)(s+i),sf,sacc,sA,dx,sd1.y,dz,sth);}}return 0;}
 if(!strcmp(a[1],"batch")){int n=atoi(a[5]);for(int i=0;i<n;i++)run(g,t,s+i);}else dump(g,t,s,a[5],0);return 0;}
