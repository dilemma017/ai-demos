// Bakes seated / standing people and heads (signed distance fields) into sprite atlases.
// out: raw RGB planes  <name>_id.raw (top/skin/bottom | skin/hair/hat)  <name>_li.raw (alpha,sun,sky)
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef struct{float x,y,z;}V;
static inline V v(float x,float y,float z){V a={x,y,z};return a;}
static inline V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);}
static inline V sub(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);}
static inline V mul(V a,float s){return v(a.x*s,a.y*s,a.z*s);}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline float len(V a){return sqrtf(dot(a,a));}
static inline V nrm(V a){return mul(a,1/len(a));}
static inline V cross(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static inline float cl(float x,float a,float b){return x<a?a:x>b?b:x;}
static inline float mn(float a,float b){return a<b?a:b;}
static inline float mx(float a,float b){return a>b?a:b;}
static inline float smin(float a,float b,float k){float h=cl(.5f+.5f*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h);}
static inline float caps(V p,V a,V b,float ra,float rb){V pa=sub(p,a),ba=sub(b,a);float h=cl(dot(pa,ba)/dot(ba,ba),0,1);return len(sub(pa,mul(ba,h)))-(ra+(rb-ra)*h);}
static inline float ell(V p,V c,V r){V q=sub(p,c);V a=v(q.x/r.x,q.y/r.y,q.z/r.z),b=v(a.x/r.x,a.y/r.y,a.z/r.z);float k0=len(a),k1=len(b);return k1<1e-6f?-mn(r.x,mn(r.y,r.z)):k0*(k0-1)/k1;}
static inline float box(V p,V c,V h,float r){V q=sub(p,c);float x=fabsf(q.x)-h.x+r,y=fabsf(q.y)-h.y+r,z=fabsf(q.z)-h.z+r;V m=v(mx(x,0),mx(y,0),mx(z,0));return len(m)+mn(mx(x,mx(y,z)),0)-r;}
enum{TOP,SKIN,BOT,SEAT,DARK,LITE,HAIR,HAT};
typedef struct{ V hip,chest,shL,shR,elL,elR,haL,haR,knL,knR,anL,anR,neck,head; float w; int slv,dress,seat,phone,bag,cup,open; }Body;
static Body B; static int MODE; // 0 body 1 head
typedef struct{int hair,hat,glass,beard;float fat;}Head; static Head H;
typedef struct{float d;int id;}R;
static inline void un(R*r,float d,int id){if(d<r->d){r->d=d;r->id=id;}}
static V ik(V s,V h,float a,float b,V pole){V d=sub(h,s);float L=len(d);float m=(a+b)*.999f;if(L>m)L=m;V n=nrm(d);float x=(a*a-b*b+L*L)/(2*L);float y=sqrtf(mx(0,a*a-x*x));V pp=sub(pole,mul(n,dot(pole,n)));return add(add(s,mul(n,x)),mul(nrm(pp),y));}
static R mapBody(V p,int occ){
  R r={9,TOP};
  if(B.seat){ un(&r,box(p,v(0,.62,-.27),v(.225,.20,.025),.02),SEAT); un(&r,box(p,v(0,.42,-.05),v(.225,.025,.21),.02),SEAT); if(B.seat==2)return r; }
  float w=B.w; V q=p;q.x/=1.32f*w;
  float t=caps(q,B.hip,B.chest,.128f,.142f)*1.05f;
  t=smin(t,caps(p,B.shL,B.shR,.062f,.062f),.09f);
  t=smin(t,ell(p,add(B.hip,v(0,.05,.02)),v((B.seat?.185f:.155f)*w,.13,B.seat?.15f:.125f)),.07f);
  int tid=TOP; if(!B.seat&&p.y<.97f) tid=B.dress==1?TOP:BOT; else if(B.open && p.z>B.chest.z && fabsf(p.x)<.05f+.02f*sinf(p.y*9)) tid=LITE;
  un(&r,t,tid);
  float up=mn(caps(p,B.shL,B.elL,.056f,.045f),caps(p,B.shR,B.elR,.056f,.045f));
  float s=smin(t,up,.035f); if(s<r.d)un(&r,s,TOP);
  float fa=mn(caps(p,B.elL,B.haL,.042f,.03f),caps(p,B.elR,B.haR,.042f,.03f));
  un(&r,fa-(B.slv?.006f:0),B.slv?TOP:SKIN);
  un(&r,mn(ell(p,B.haL,v(.042,.05,.038)),ell(p,B.haR,v(.042,.05,.038))),SKIN);
  un(&r,caps(p,B.chest,B.head,.055f,.052f),SKIN);
  float th=mn(caps(p,add(B.hip,v(-.09,-.0,0)),B.knL,.09f,.065f),caps(p,add(B.hip,v(.09,0,0)),B.knR,.09f,.065f));
  if(B.dress==1){ th=smin(th,ell(p,mul(add(B.hip,mul(add(B.knL,B.knR),.5f)),.5f),v(.2,.1,.25)),.08f); }
  un(&r,smin(th,t+.03f,.05f),B.dress==1?TOP:BOT);
  float sh=mn(caps(p,B.knL,B.anL,.06f,.042f),caps(p,B.knR,B.anR,.06f,.042f));
  un(&r,sh,B.dress?SKIN:BOT);
  un(&r,mn(ell(p,add(B.anL,v(0,-.03,.06)),v(.045,.045,.12)),ell(p,add(B.anR,v(0,-.03,.06)),v(.045,.045,.12))),LITE);
  if(B.phone){V c=add(B.haR,v(-.02,.06,.03)); un(&r,box(p,c,v(.075,.04,.008),.006),DARK);}
  if(B.bag) un(&r,box(p,v(.02,.66,.22),v(.13,.085,.06),.03),DARK);
  if(B.cup) un(&r,caps(p,add(B.haR,v(0,-.03,.04)),add(B.haR,v(0,.09,.04)),.032f,.038f),LITE);
  if(occ) un(&r,ell(p,add(B.head,v(0,.10,.0)),v(.08,.115,.095)),SKIN);
  return r;
}
static R mapHead(V p,int occ){ // origin = neck top; face +z; skull centre y .10
  R r={9,SKIN}; float f=H.fat;
  float s=ell(p,v(0,.125,-.012),v(.074f*f,.098,.092));
  s=smin(s,ell(p,v(0,.06,.028),v(.052f*f,.062,.055)),.04f);
  s=smin(s,caps(p,v(0,.02,.075),v(0,.022,.066),.02f,.02f),.03f);
  s=smin(s,caps(p,v(0,.105,.084),v(0,.078,.101),.009f,.014f),.02f); // nose
  s=smin(s,mn(ell(p,v(-.077f*f,.09,-.005),v(.012,.03,.02)),ell(p,v(.077f*f,.09,-.005),v(.012,.03,.02))),.008f);
  V ap=v(fabsf(p.x),p.y,p.z);
  s=-smin(-s,ell(ap,v(.031,.108,.092),v(.02,.013,.018)),.01f)>s?s:s;
  un(&r,s,SKIN);
  un(&r,mx(caps(p,v(0,-.05,-.03),v(0,.05,-.018),.052f,.049f),-.03f-p.y),SKIN);
  un(&r,ell(ap,v(.031,.108,.076),v(.013,.008,.012)),DARK);
  un(&r,ell(ap,v(.032,.128,.081),v(.02,.0045,.012)),HAIR);
  un(&r,ell(p,v(0,.045,.0775),v(.022,.0045,.012)),DARK);
  float h=9; float cap=ell(p,v(0,.142,-.026),v(.086f*f,.098,.1)); float cut=mx(.118f-p.y+(p.z>0?(p.z)*.55f:p.z*.75f), -9);
  switch(H.hair){
   case 0:break;
   case 1:h=mx(cap,cut);break;                                   // short
   case 2:h=smin(mx(cap-.008f,cut),mn(caps(v(fabsf(p.x),p.y,p.z),v(.074,.13,-.02),v(.085,-.05,-.005),.035f,.03f),box(p,v(0,.03,-.075),v(.085,.13,.035),.03)),.03f);break; // long
   case 3:h=smin(mx(cap,cut),ell(p,v(0,.21,-.09),v(.045,.045,.045)),.015f);break; // bun
   case 4:h=smin(mx(cap-.004f,cut),caps(p,v(0,.13,-.11),v(0,-.03,-.15),.035f,.018f),.02f);break; // pony
   case 5:{float n=.006f*sinf(p.x*70)*sinf(p.y*66+1)*sinf(p.z*64);h=smin(mx(cap-.03f-n,cut-.02f),mn(ell(ap,v(.085,.09,-.03),v(.04,.07,.06)),9),.03f);break;} // curly
   case 6:h=mx(mx(ell(p,v(0,.10,-.03),v(.083f*f,.075,.098)),p.y-.135f),.075f-p.y+p.z*1.6f);break; // balding
   case 7:h=smin(mx(cap-.004f,cut),mx(ell(ap,v(.03,.08,-.03),v(.066,.09,.088)),p.z-.03f),.02f);break; // bob
  }
  un(&r,h,HAIR);
  if(H.beard){float b=mx(ell(p,v(0,.05,.03),v(.058f*f,.062,.060)),p.y-.068f+ (p.z>.07f?.012f:0));un(&r,b,HAIR);}
  if(H.glass){un(&r,mx(ell(ap,v(.033,.108,.083),v(.027,.019,.018)),-9),DARK);un(&r,caps(ap,v(.05,.113,.075),v(.08,.112,-.005),.005f,.005f),DARK);}
  if(H.hat==1){ // cap
    un(&r,mx(ell(p,v(0,.15,-.018),v(.09f*f,.098,.105)),.145f-p.y),HAT);
    un(&r,mx(ell(p,v(0,.147,.07),v(.078,.013,.105)),-p.z+.03f),HAT);
  } else if(H.hat==2){ // brim hat
    un(&r,mx(ell(p,v(0,.155,-.015),v(.088f*f,.10,.1)),.15f-p.y),HAT);
    un(&r,ell(p,v(0,.157,-.01),v(.165,.014,.175)),HAT);
  } else if(H.hat==3){ // visor
    un(&r,mx(mx(ell(p,v(0,.15,-.018),v(.09f*f,.098,.105)),.140f-p.y),p.y-.168f),HAT);
    un(&r,mx(ell(p,v(0,.147,.07),v(.078,.013,.105)),-p.z+.03f),HAT);
  }
  if(occ) un(&r,ell(p,v(0,-.16,-.01),v(.2,.1,.1)),TOP);
  return r;
}
static R map(V p,int occ){return MODE?mapHead(p,occ):mapBody(p,occ);}
static V nor(V p){float e=.002f;V a=v(e,-e,-e),b=v(-e,-e,e),c=v(-e,e,-e),d=v(e,e,e);
 V n=add(add(mul(a,map(add(p,a),0).d),mul(b,map(add(p,b),0).d)),add(mul(c,map(add(p,c),0).d),mul(d,map(add(p,d),0).d)));return nrm(n);}
static void sample(V o,V d,V S,float*out){ // out: id3, a, sun, sky
  float t=0;R r;int hit=0;for(int i=0;i<90;i++){r=map(add(o,mul(d,t)),0);if(r.d<.0012f){hit=1;break;}t+=r.d*.85f;if(t>6)break;}
  if(!hit)return; V p=add(o,mul(d,t));V n=nor(p);
  float sh=1,tt=.012f;for(int i=0;i<40;i++){float h=map(add(p,add(mul(n,.004f),mul(S,tt))),1).d;sh=mn(sh,.5f+.5f*h/(.045f*tt+.0008f));if(sh<0)break;tt+=cl(h,.008f,.09f);if(tt>1.3f)break;}
  sh=cl(sh,0,1);
  float ao=0,sc=1;for(int i=1;i<=5;i++){float h=.012f+.055f*i;ao+=(h-map(add(p,mul(n,h)),1).d)*sc;sc*=.75f;}ao=cl(1-ao*1.9f,.06f,1);
  float nl=mx(0,dot(n,S))*sh; float sky=ao*(.42f+.58f*(n.y*.5f+.5f));
  float id[3]={0,0,0};
  if(MODE==0){ if(r.id==TOP)id[0]=1;else if(r.id==SKIN)id[1]=1;else if(r.id==BOT)id[2]=1;else if(r.id==LITE){id[0]=id[1]=id[2]=1;}else if(r.id==SEAT){id[0]=0;id[1]=0;id[2]=0;} else {id[1]=.0;id[0]=.0;id[2]=.0;nl*=.25f;sky*=.3f;} }
  else { if(r.id==SKIN)id[0]=1;else if(r.id==HAIR)id[1]=1;else if(r.id==HAT)id[2]=1; else {nl*=.12f;sky*=.2f;} }
  // little face colour: keep features
  out[0]+=id[0];out[1]+=id[1];out[2]+=id[2];out[3]+=1;out[4]+=nl;out[5]+=sky;
}
static void cell(unsigned char*A,unsigned char*L,int AW,int ox,int oy,int cw,int ch,float ww,float wh,V c,float az,float el){
  float ca=cosf(az),sa=sinf(az),ce=cosf(el),se=sinf(el);
  V to=v(sa*ce,se,ca*ce); // person -> camera
  V right=nrm(cross(v(0,1,0),to)); V up=cross(to,right); V hf=v(sa,0,ca);
  V S=nrm(add(add(mul(right,-.55f),v(0,.62f,0)),mul(hf,.56f)));
  const int SS=4;
  #pragma omp parallel for schedule(dynamic,4)
  for(int y=0;y<ch;y++)for(int x=0;x<cw;x++){float o[6]={0};
    for(int j=0;j<SS;j++)for(int i=0;i<SS;i++){float u=((x+(i+.5f)/SS)/cw-.5f)*ww,w=(.5f-(y+(j+.5f)/SS)/ch)*wh;
      sample(add(add(c,mul(to,3)),add(mul(right,u),mul(up,w))),mul(to,-1),S,o);}
    float a=o[3];int k=((oy+y)*AW+ox+x)*3;
    if(a>0){for(int q=0;q<3;q++)A[k+q]=(unsigned char)(o[q]/a*255+.5f);L[k]=(unsigned char)(a/(SS*SS)*255+.5f);L[k+1]=(unsigned char)(cl(sqrtf(o[4]/a),0,1)*255);L[k+2]=(unsigned char)(cl(o[5]/a,0,1)*255);}
  }
  // dilate colour into empty texels inside the cell
  for(int it=0;it<6;it++){ unsigned char*T=malloc(cw*ch);for(int y=0;y<ch;y++)for(int x=0;x<cw;x++){int k=((oy+y)*AW+ox+x)*3;T[y*cw+x]=L[k]||L[k+2];}
    for(int y=0;y<ch;y++)for(int x=0;x<cw;x++)if(!T[y*cw+x]){int s[6]={0},n=0;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){int X=x+i,Y=y+j;if(X<0||Y<0||X>=cw||Y>=ch||!T[Y*cw+X])continue;int k=((oy+Y)*AW+ox+X)*3;for(int q=0;q<3;q++){s[q]+=A[k+q];s[q+3]+=L[k+q];}n++;}
      if(n){int k=((oy+y)*AW+ox+x)*3;for(int q=0;q<3;q++)A[k+q]=s[q]/n;L[k+1]=s[4]/n;L[k+2]=mx(1,s[5]/n);}}free(T);}
}
static void pose(int i){ // seated 0..13, standing 14..21
  memset(&B,0,sizeof B); int st=i>=14; float lean=.06f; B.w=1; B.seat=1;
  static const float leans[14]={.05,.0,.42,.18,-.05,.05,.02,.1,-.12,.04,.08,.1,.04,0};
  static const float ww[22]={1,1.12,1.04,.95,1.0,.95,1.08,.9,1.15,.98,.95,1.06,.86,1,1,1.08,.92,1,.9,1.1,1.02,.98};
  B.w=ww[i]; if(!st)lean=leans[i];
  float hy=st?.93f:.52f, tl=.40f;
  B.hip=v(0,hy,st?0:-.09f); B.chest=add(B.hip,v(0,tl*cosf(lean)*.86f,tl*sinf(lean)));
  V up=v(0,cosf(lean),sinf(lean)); V c2=add(B.chest,mul(up,.095f)); float sw=.165f*B.w;
  B.shL=add(c2,v(-sw,0,0));B.shR=add(c2,v(sw,0,0)); B.head=add(c2,add(mul(up,.075f),v(0,0,.025f)));
  float ks=.13f; if(i==1||i==8)ks=.2f; if(i==12||i==7)ks=.075f; if(i==4)ks=.16f;
  if(!st){B.knL=v(-ks,.52,.36);B.knR=v(ks,.52,.36);B.anL=v(-ks*.95f,.09,.36);B.anR=v(ks*.95f,.09,.40);
    if(i==6){B.knR=v(.02,.6,.36);B.anR=v(-.2,.5,.40);} }
  else {B.knL=v(-.11,.5,.03);B.knR=v(.12,.5,.02);B.anL=v(-.13,.08,-.02);B.anR=v(.14,.08,.0);}
  V hl,hr,pl=v(-1,-.4,-.3),pr=v(1,-.4,-.3); B.slv=(i%3==0); B.dress=0;
  V C=c2;
  switch(i){
   case 0:hl=v(-.13,.61,.28);hr=v(.13,.61,.28);break;
   case 1:hl=add(C,v(.13,-.17,.17));hr=add(C,v(-.13,-.14,.2));B.slv=1;pl=v(-1,-.8,.2);pr=v(1,-.8,.2);break;
   case 2:hl=v(-.03,.66,.40);hr=v(.03,.66,.42);pl=v(-1,-.6,.2);pr=v(1,-.6,.2);break;
   case 3:hl=v(.06,.66,.16);hr=add(B.head,v(.04,.0,.09));pr=v(.6,-1,.4);break;
   case 4:hl=v(-.05,.63,.17);hr=v(.05,.63,.2);B.dress=2;break;
   case 5:hl=add(B.head,v(-.07,.02,.30));hr=add(B.head,v(.07,.02,.30));B.phone=1;pl=v(-.7,-1,0);pr=v(.7,-1,0);break;
   case 6:hl=v(-.12,.62,.2);hr=add(C,v(.10,-.12,.27));B.cup=1;break;
   case 7:hl=v(-.06,.63,.2);hr=v(.06,.64,.2);B.dress=1;break;
   case 8:hl=add(C,v(-.42,-.06,-.08));hr=v(.15,.62,.2);B.slv=1;B.open=1;pl=v(-.5,-.6,-.2);break;
   case 9:hl=v(-.1,.62,.22);hr=add(B.head,v(.05,.155,.10));pr=v(1,-.2,.2);break;
   case 10:hl=add(C,v(-.02,-.08,.27));hr=add(C,v(.02,-.06,.28));B.dress=1;break;
   case 11:hl=add(C,v(-.10,-.07,.26));hr=add(C,v(.10,-.05,.27));B.open=1;B.slv=1;break;
   case 12:hl=v(-.09,.72,.27);hr=v(.12,.70,.27);B.bag=1;B.dress=2;break;
   case 13:B.seat=2;hl=hr=v(0,0,0);break;
   case 14:hl=add(C,v(-.30,.50,.08));hr=add(C,v(.30,.52,.06));pl=v(-1,0,.1);pr=v(1,0,.1);break;
   case 15:hl=add(C,v(-.20,.36,.16));hr=add(C,v(.22,.45,.12));pl=v(-1,-.1,.2);pr=v(1,-.1,.2);B.slv=1;break;
   case 16:hl=add(C,v(-.03,.1,.32));hr=add(C,v(.03,.12,.33));break;
   case 17:hl=add(B.head,v(-.09,.15,.02));hr=add(B.head,v(.09,.15,.02));pl=v(-1,.3,.2);pr=v(1,.3,.2);break;
   case 18:hl=add(C,v(-.24,-.30,.14));hr=add(C,v(.13,.54,.10));pr=v(1,0,.2);B.dress=2;break;
   case 20:hl=add(C,v(-.13,-.48,-.12));hr=add(C,v(.13,-.48,-.12));pl=v(-1,0,-.6);pr=v(1,0,-.6);break;
   case 21:hl=add(C,v(-.02,-.36,.2));hr=add(C,v(.04,-.36,.2));B.slv=1;break;
   default:hl=add(C,v(-.09,.12,.30));hr=add(C,v(.09,.14,.31));B.open=1;B.slv=1;break;
  }
  if(st)B.seat=0;
  B.haL=hl;B.haR=hr;B.elL=ik(B.shL,hl,.28f,.27f,pl);B.elR=ik(B.shR,hr,.28f,.27f,pr);
  V d=sub(hl,B.elL);if(len(d)>.275f)B.haL=add(B.elL,mul(nrm(d),.27f)); d=sub(hr,B.elR);if(len(d)>.275f)B.haR=add(B.elR,mul(nrm(d),.27f));
}
static void save(const char*n,unsigned char*a,int w,int h){FILE*f=fopen(n,"wb");fwrite(a,3,(size_t)w*h,f);fclose(f);}
int main(){
  const float EL[2]={27*M_PI/180,4*M_PI/180};
  // seated: 14 variants x (7 views x 2 elev) ; cell 80x104 ; 1.10 x 1.43 m centred at y=.80
  FILE*mf=fopen("out/people.json","w"); fprintf(mf,"{\"anch\":[");
  {int cw=80,ch=104,AW=cw*14,AH=ch*14;unsigned char*A=calloc(AW*AH,3),*L=calloc(AW*AH,3);MODE=0;
   for(int i=0;i<14;i++){pose(i);fprintf(mf,"[%.3f,%.3f,%.3f],",B.head.x,B.head.y,B.head.z);for(int e=0;e<2;e++)for(int a=0;a<7;a++)cell(A,L,AW,i*cw,(e*7+a)*ch,cw,ch,1.10,1.43,v(0,.76,.05),a*M_PI/6,EL[e]);}
   save("out/sit_id.raw",A,AW,AH);save("out/sit_li.raw",L,AW,AH);}
  {int cw=80,ch=160,AW=cw*16,AH=ch*7;unsigned char*A=calloc(AW*AH,3),*L=calloc(AW*AH,3);
   for(int i=0;i<8;i++){pose(14+i);fprintf(mf,"[%.3f,%.3f,%.3f]%s",B.head.x,B.head.y,B.head.z,i<7?",":"]}\n");for(int e=0;e<2;e++)for(int a=0;a<7;a++)cell(A,L,AW,(i+e*8)*cw,a*ch,cw,ch,1.10,2.20,v(0,1.05,.0),a*M_PI/6,EL[e]);}
   save("out/std_id.raw",A,AW,AH);save("out/std_li.raw",L,AW,AH);}
  fclose(mf);
  {int c=56,AW=c*24,AH=c*24;unsigned char*A=calloc(AW*AH,3),*L=calloc(AW*AH,3);MODE=1;
   static const Head hs[12]={{1,0,0,0,1},{2,0,0,0,.96},{1,1,1,0,1.03},{3,0,1,0,.95},{6,0,0,0,1.08},{2,2,1,0,.95},{5,0,0,0,1},{1,0,1,1,1.05},{4,3,0,0,.95},{7,0,1,0,.96},{1,2,0,0,1.05},{0,1,1,1,1.05}};
   for(int i=0;i<12;i++){H=hs[i];for(int e=0;e<2;e++)for(int a=0;a<24;a++)cell(A,L,AW,a*c,(i*2+e)*c,c,c,.40,.40,v(0,.10,0),a*M_PI/12,EL[e]);}
   save("out/head_id.raw",A,AW,AH);save("out/head_li.raw",L,AW,AH);}
}
