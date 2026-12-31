// Midnight around the Earth - CPU renderer.  g++ -O3 -march=native -ffast-math render.cpp -o render
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <cstring>
#include <vector>
#include <string>
#include <algorithm>
#include <cstdint>
using namespace std; typedef uint8_t u8; typedef float f;
static const double RE=6371.0;
#ifndef CLOUDOFF
#define CLOUDOFF .004f
#endif
 static const f PI=3.14159265f;
struct V{f x,y,z;}; static inline V operator+(V a,V b){return{a.x+b.x,a.y+b.y,a.z+b.z};} static inline V operator-(V a,V b){return{a.x-b.x,a.y-b.y,a.z-b.z};}
static inline V operator*(V a,f s){return{a.x*s,a.y*s,a.z*s};} static inline V operator*(V a,V b){return{a.x*b.x,a.y*b.y,a.z*b.z};} static inline f dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline V cross(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};} static inline V norm(V a){return a*(1/sqrtf(dot(a,a)));}
static inline f cl(f x,f a=0,f b=1){return x<a?a:x>b?b:x;} static inline f ss(f a,f b,f x){f t=cl((x-a)/(b-a));return t*t*(3-2*t);} static inline V mix(V a,V b,f t){return a+(b-a)*t;} static inline f mix(f a,f b,f t){return a+(b-a)*t;}
struct Rng{uint32_t s;Rng(uint32_t k){s=k*2654435761u+0x9E3779B9u;s^=s>>15;s*=0x85ebca6b;s^=s>>13;if(!s)s=1;}inline uint32_t n(){s^=s<<13;s^=s>>17;s^=s<<5;return s;}inline f u(){return (n()>>8)*(1.f/16777216.f);}inline f g(){return (u()+u()+u()+u()-2.f)*1.73f;}};
static inline uint32_t hsh(uint32_t a){a^=a>>16;a*=0x7feb352d;a^=a>>15;a*=0x846ca68b;a^=a>>16;return a;} static inline f h01(uint32_t a){return (hsh(a)>>8)*(1.f/16777216.f);}
static vector<u8> rd(const string&p){FILE*F=fopen(p.c_str(),"rb");if(!F){fprintf(stderr,"missing %s\n",p.c_str());exit(1);}fseek(F,0,2);size_t n=ftell(F);rewind(F);vector<u8>v(n);if(n&&fread(v.data(),1,n,F)!=n)exit(1);fclose(F);return v;}
template<class T>static vector<T> rdv(const string&p){auto a=rd(p);vector<T>v(a.size()/sizeof(T));memcpy(v.data(),a.data(),v.size()*sizeof(T));return v;}
struct Tex{int W,H,ch;bool wrap,sq;vector<vector<u8>>m;vector<int>w,h;f sc;f lut[256];
  void load(const string&p,int W_,int H_,int c,bool wr,bool sq_,f scale){W=W_;H=H_;ch=c;wrap=wr;sq=sq_;sc=scale;for(int i=0;i<256;i++){f v=i/255.f;lut[i]=(sq?v*v:v)*sc;}
    m.push_back(rd(p));w.push_back(W);h.push_back(H);while(w.back()>8&&h.back()>8){int a=w.back(),b=h.back(),A=a/2,B=b/2;auto&s=m.back();vector<u8>d((size_t)A*B*ch);
      for(int y=0;y<B;y++)for(int x=0;x<A;x++)for(int c=0;c<ch;c++){size_t i=((size_t)2*y*a+2*x)*ch+c;int p0=s[i],p1=s[i+ch],p2=s[i+(size_t)a*ch],p3=s[i+(size_t)a*ch+ch];
        d[((size_t)y*A+x)*ch+c]=sq?(u8)(sqrtf((p0*p0+p1*p1+p2*p2+p3*p3)*.25f)+.5f):(u8)((p0+p1+p2+p3+2)>>2);}
      m.push_back(move(d));w.push_back(A);h.push_back(B);}}
  inline f bil(int l,f u,f v,int c)const{int a=w[l],b=h[l];f x=u*a-.5f,y=v*b-.5f;int x0=(int)floorf(x),y0=(int)floorf(y);f fx=x-x0,fy=y-y0;int x1=x0+1,y1=y0+1;
    if(wrap){x0%=a;if(x0<0)x0+=a;x1%=a;if(x1<0)x1+=a;}else{x0=x0<0?0:x0>=a?a-1:x0;x1=x1<0?0:x1>=a?a-1:x1;}y0=y0<0?0:y0>=b?b-1:y0;y1=y1<0?0:y1>=b?b-1:y1;
    const u8*s=m[l].data();size_t r0=(size_t)y0*a,r1=(size_t)y1*a;return (lut[s[(r0+x0)*ch+c]]*(1-fx)+lut[s[(r0+x1)*ch+c]]*fx)*(1-fy)+(lut[s[(r1+x0)*ch+c]]*(1-fx)+lut[s[(r1+x1)*ch+c]]*fx)*fy;}
  inline f tri(f u,f v,f lod,int c=0)const{int n=m.size()-1;if(lod<=0)return bil(0,u,v,c);if(lod>=n)return bil(n,u,v,c);int l=(int)lod;f t=lod-l;return bil(l,u,v,c)*(1-t)+bil(l+1,u,v,c)*t;}
};
static inline f tile2(const Tex&T,f u,f v,f lod,int c){u-=floorf(u);v-=floorf(v);int n=T.m.size()-1;int l=lod<=0?0:lod>=n?n:(int)(lod+.5f);int a=T.w[l];f x=u*a-.5f,y=v*a-.5f;int x0=(int)floorf(x),y0=(int)floorf(y);f fx=x-x0,fy=y-y0;int M=a-1;const u8*s=T.m[l].data();
  int X0=x0&M,X1=(x0+1)&M,Y0=y0&M,Y1=(y0+1)&M;return ((s[((size_t)Y0*a+X0)*2+c]*(1-fx)+s[((size_t)Y0*a+X1)*2+c]*fx)*(1-fy)+(s[((size_t)Y1*a+X0)*2+c]*(1-fx)+s[((size_t)Y1*a+X1)*2+c]*fx)*fy)*(1/255.f);}
struct Quad{f v[12];f u,ty,sd;}; struct Pt{f x,y,z,I,k;};
struct City{string name;double lat,lon,b[4];f gain;bool local;Tex reg,land,glow,mask;vector<Quad>q;vector<Pt>p;double O[3];V E,N,U;};
struct Fr{double t,utc,C[3],R[3],U[3],F[3],sun[3],moon[3],gm,fov,act,alt,range,fin,dark;};
struct Orb{double t,la,lo,px,cap,br,seed,pal,dx,dy,reg,life;}; struct Sh{double t,city,x,y,z,R,ty,seed,pal,pal2,life;};
struct Img{int W,H;vector<f>d;void init(int w,int h){W=w;H=h;d.assign((size_t)w*h*3,0);}void clr(){fill(d.begin(),d.end(),0.f);}
  inline void add(f x,f y,V c){ // quadratic B-spline 3x3, sub-pixel exact
    int ix=(int)floorf(x),iy=(int)floorf(y);if(ix<1||iy<1||ix>=W-1||iy>=H-1)return;f a=x-ix-.5f,b=y-iy-.5f;f wx[3]={.5f*(.5f-a)*(.5f-a),.75f-a*a,.5f*(.5f+a)*(.5f+a)},wy[3]={.5f*(.5f-b)*(.5f-b),.75f-b*b,.5f*(.5f+b)*(.5f+b)};
    for(int j=0;j<3;j++){f*p=&d[((size_t)(iy-1+j)*W+ix-1)*3];for(int i=0;i<3;i++,p+=3){f w=wx[i]*wy[j];p[0]+=c.x*w;p[1]+=c.y*w;p[2]+=c.z*w;}}}
  void blob(f x,f y,f s,V c,f cut=2.6f){int r=(int)(s*cut)+1;int x0=max(0,(int)x-r),x1=min(W-1,(int)x+r),y0=max(0,(int)y-r),y1=min(H-1,(int)y+r);if(x1<x0||y1<y0)return;f k=-.5f/(s*s);
    for(int j=y0;j<=y1;j++){f dy=j+.5f-y;f ey=expf(k*dy*dy);f*p=&d[((size_t)j*W+x0)*3];for(int i=x0;i<=x1;i++,p+=3){f dx=i+.5f-x;f w=ey*expf(k*dx*dx);p[0]+=c.x*w;p[1]+=c.y*w;p[2]+=c.z*w;}}}
};
static inline bool bad(f v){uint32_t u;memcpy(&u,&v,4);return (u&0x7f800000u)==0x7f800000u;} // NaN/Inf test that survives -ffast-math
static void clean(Img&I){size_t n=I.d.size()/3;for(size_t i=0;i<n;i++){f*p=&I.d[i*3];if(bad(p[0])||bad(p[1])||bad(p[2])){f*q=i?p-3:p;p[0]=i?q[0]:0;p[1]=i?q[1]:0;p[2]=i?q[2]:0;}}}
static void blur1(Img&I,f sx,f sy){clean(I); // 3x box ~ gaussian, separable
  auto pass=[&](int n,int stride,int lines,int lstride,int r){if(r<1)return;vector<f>t(n*3);f k=1.f/(2*r+1);for(int l=0;l<lines;l++){f*b=&I.d[(size_t)l*lstride*3];f s[3]={0,0,0};
      auto at=[&](int i)->f*{i=i<0?0:i>=n?n-1:i;return b+(size_t)i*stride*3;};for(int i=-r;i<=r;i++){f*p=at(i);for(int c=0;c<3;c++)s[c]+=p[c];}
      for(int i=0;i<n;i++){for(int c=0;c<3;c++)t[i*3+c]=s[c]*k;f*a=at(i+r+1),*z=at(i-r);for(int c=0;c<3;c++)s[c]+=a[c]-z[c];}for(int i=0;i<n;i++){f*p=b+(size_t)i*stride*3;for(int c=0;c<3;c++)p[c]=t[i*3+c];}}};
  // vertical direction handled row-wise for speed
  auto vert=[&](int r){if(r<1)return;int W3=I.W*3,H=I.H;vector<f>s(W3,0.f),o((size_t)W3*H);f k=1.f/(2*r+1);auto row=[&](int y){y=y<0?0:y>=H?H-1:y;return &I.d[(size_t)y*W3];};for(int i=-r;i<=r;i++){f*p=row(i);for(int x=0;x<W3;x++)s[x]+=p[x];}
      for(int y=0;y<H;y++){f*q=&o[(size_t)y*W3];f*a=row(y+r+1),*z=row(y-r);for(int x=0;x<W3;x++){q[x]=s[x]*k;s[x]+=a[x]-z[x];}}I.d.swap(o);};
  auto rad=[](f s){return (int)(sqrtf(s*s*4/3.f*3+1)*.5f+.0f);}; // 3 passes
  int rx=max(0,(int)lroundf((sqrtf(4*sx*sx+1)-1)/2)),ry=max(0,(int)lroundf((sqrtf(4*sy*sy+1)-1)/2));(void)rad;for(int i=0;i<3;i++){pass(I.W,1,I.H,I.W,rx);vert(ry);}
}
static const V PAL[10]={{1,.62,.20},{1,.84,.56},{1,.14,.09},{.20,.42,1},{.14,.95,.34},{.68,.22,1},{1,.28,.58},{.36,.86,1},{1,.42,.08},{1,1,1}};
struct G{Tex wave,lights,day,clouds,land,fbm;vector<City>c;vector<Fr>fr;vector<Orb>orb;vector<Sh>sh;vector<f>stars;} g;
struct Atlas{int W,H,n;vector<int>x,w,a;vector<u8>d;}at;
static inline V xyz(double la,double lo){la*=M_PI/180;lo*=M_PI/180;return{(f)(cos(la)*cos(lo)),(f)(cos(la)*sin(lo)),(f)sin(la)};}
struct R{int W,H;f S;f jx=0,jy=0;Img im,refl,fw,smk,b1,b2,b3;vector<f>zb,zr,wat,smA;const Fr*F;V C_,rt,up,fd,sun,moon;double C[3];f foc,pix;const City*ct=nullptr;V ce;f nearW=0;
 f lexp=1;struct Lt{V p;V c;f s;};vector<Lt>lts; V flash;
 void init(int w,int h){W=w;H=h;S=h/1080.f;im.init(W,H);refl.init(W/2,H/2);fw.init(W/4,H/4);smk.init(W/4,H/4);smA.assign((size_t)(W/4)*(H/4),0);zb.resize((size_t)W*H);zr.resize((size_t)(W/2)*(H/2));wat.resize((size_t)W*H*2);b1.init(W/4,H/4);b2.init(W/4,H/4);b3.init(W/8,H/8);}
 // ENU metres of active city -> view (metres)
 V eR,eU,eF; V cam; // camera basis and position in ENU metres
 inline V view(V p)const{V d=p-cam;d.z-=(p.x*p.x+p.y*p.y)*(1.f/(2*6371000.f));return{dot(d,eR),dot(d,eU),dot(d,eF)};}
 inline bool proj(V v,f&x,f&y)const{if(v.z<1)return false;f k=foc/v.z;x=W*.5f+v.x*k;y=H*.5f-v.y*k;return true;}
 inline f lightMap(f la,f lo,f fpm,f lodAdd,const City*rc,f rw)const{ // la,lo degrees
   f v=0;if(rw<1){f lod=log2f(max(fpm/2.446f,1e-3f))+lodAdd;v=g.lights.tri((lo+180)/360,(90-la)/180,lod);}
   if(rw>0){f u=(lo-rc->b[0])/(rc->b[1]-rc->b[0]),w=(rc->b[3]-la)/(rc->b[3]-rc->b[2]);f lod=log2f(max(fpm/(f)((rc->b[3]-rc->b[2])*111.2/6144),1e-3f))+lodAdd;v=v*(1-rw)+rw*rc->reg.tri(u,w,lod);}
   return v;}
 void background(){
  int act=(int)F->act;f alt=F->alt;f tn=tanf(F->fov/2);double CC=C[0]*C[0]+C[1]*C[1]+C[2]*C[2];double c0=CC-RE*RE;V Cn=norm(V{(f)C[0],(f)C[1],(f)C[2]});
  const City*rc=act>=0?&g.c[act]:nullptr;f HS=13.f;f cloudVis=ss(9,60,alt);f full=sqrtf(2*PI*RE*HS);f inscale=1-expf(-alt/HS);f hazeCity=ct?nearW:0;
  f nightE=1.f;
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){f px=(x+.5f-W*.5f)/foc,py=(H*.5f-y-.5f)/foc;V d=norm(fd+rt*px+up*py);
    double bq=d.x*C[0]+d.y*C[1]+d.z*C[2];double hb2=CC-bq*bq;double disc=RE*RE-hb2;size_t id=(size_t)y*W+x;f*o=&im.d[id*3];wat[id*2]=0;zb[id]=1e30f;V col{0,0,0};
    f s=(f)(-bq);f hb=(f)(sqrt(max(hb2,0.))-RE);
    if(disc>0&&bq<0){double t=-bq-sqrt(disc);if(t<0)t=0;double P[3]={C[0]+d.x*t,C[1]+d.y*t,C[2]+d.z*t};V n{(f)(P[0]/RE),(f)(P[1]/RE),(f)(P[2]/RE)};f mu=max(-dot(n,d),.015f);
      f la=asinf(cl(n.z,-1,1))*57.29578f,lo=atan2f(n.y,n.x)*57.29578f;f cla=max(cosf(la*.0174533f),.05f);f mn=(f)t*pix;f mj=mn/mu;f fp=sqrtf(mn*mj);
      f sc=dot(n,sun);f dayl=ss(-.02f,.22f,sc),tw=ss(-.20f,.02f,sc);
      // region weight
      f rw=0;if(rc){f e=(f)max(fabs(la-rc->lat)/((rc->b[3]-rc->b[2])*.5),fabs(lo-rc->lon)/((rc->b[1]-rc->b[0])*.5));rw=(1-ss(.80f,.98f,e))*(1-ss(1.0f,2.6f,mn));}
      f LA;{f gl=g.land.tri((lo+180)/360,(90-la)/180,log2f(max(fp/4.89f,1e-3f)));LA=gl;if(rw>0){f u=(lo-rc->b[0])/(rc->b[1]-rc->b[0]),w=(rc->b[3]-la)/(rc->b[3]-rc->b[2]);LA=mix(gl,rc->land.tri(u,w,log2f(max(fp/.109f,1e-3f))),rw);}}
      f lod=log2f(max(fp/9.78f,1e-3f));f U=(lo+180)/360,Vv=(90-la)/180;V dc{g.day.tri(U,Vv,lod,2),g.day.tri(U,Vv,lod,1),g.day.tri(U,Vv,lod,0)};
      V alb=mix(V{.012f,.030f,.070f},dc,LA);f ice=ss(.45f,.8f,dc.x)*(1-LA);alb=mix(alb,dc,max(ice,(f)(la<-60?ss(.12f,.4f,dc.x):0)));
      // lights
      f wt=1;V En{-n.y,n.x,0};f cE=1/max(sqrtf(n.x*n.x+n.y*n.y),1e-4f);En=En*cE;V Nn=cross(n,En);
      f L=0;{int nt=(int)cl(ceilf(1/mu*.8f),1,6);V tg=d-n*dot(d,n);f tl=sqrtf(dot(tg,tg));tg=tg*(1/max(tl,1e-5f));f ge=dot(tg,En),gn=dot(tg,Nn);f fpm=max(mn,mj/nt*.7f);for(int i=0;i<nt;i++){f q=((i+.5f)/nt-.5f)*mj;f dla=q*gn/111.2f,dlo=q*ge/(111.2f*cla);L+=lightMap(la+dla,lo+dlo,fpm,0,rc,rw);}L/=nt;}
      f Lb=0;f slant=1/max(mu,.34f);
      f nzz=0;(void)nzz;/*nz*/ f nz=tile2(g.fbm,lo*.31f,la*.31f,log2f(max(fp/.18f,1e-3f)),0);
      // near scene
      f lx=0,ly=0;f water=1-LA;V gcol{0,0,0};f lig=1;
      if(ct){V rel{(f)((P[0]-ct->O[0])*1000),(f)((P[1]-ct->O[1])*1000),(f)((P[2]-ct->O[2])*1000)};lx=dot(rel,ct->E);ly=dot(rel,ct->N);f e=max(fabsf(lx),fabsf(ly));f lw=(1-ss(20000,22300,e))*(1-ss(.10f,.3f,mn));
        if(lw>0){f u=(lx+22500)/45000,v=(22500-ly)/45000;f m=ct->mask.tri(u,v,log2f(max(fp/.011f,1e-3f)));water=mix(water,1-m,lw);wt=mix(1.f,ss(.012f,.045f,fp),lw);
          f gl=ct->glow.tri(u,v,log2f(max(fp/.011f,1e-3f))+1.2f);gl=gl/(1+gl*90);f tex=tile2(g.fbm,lx/900,ly/900,log2f(max(fp*1000/.44f,1e-3f)),0);V ga=mix(V{.050f,.055f,.065f},V{.10f,.095f,.085f},cl(tex*2-.5f));
          V E=V{1.f,.66f,.36f}*(gl*420*nearW)+V{.040f,.048f,.060f};for(auto&l:lts){f dx=lx-l.p.x,dy=ly-l.p.y;f r2=dx*dx+dy*dy+l.p.z*l.p.z;E=E+l.c*(l.s*l.p.z*180.f/(r2*sqrtf(r2)));}
          gcol=ga*E*(lw*nearW*(1-water));}}
      // surface
      f mo=max(dot(n,moon),0.f)*.35f;{f am=max(alb.x,max(alb.y,alb.z));f k=(1-tw);alb=alb*mix(1.f,1/(1+am*2.2f),k);alb=alb+V{.030f,.034f,.036f}*(LA*k);if(rw>0&&fp<2.5f){f m1=tile2(g.fbm,lo*2.1f,la*2.1f,log2f(max(fp/.026f,1e-3f)),1);f m2=tile2(g.fbm,lo*2.1f+.004f,la*2.1f+.004f,log2f(max(fp/.026f,1e-3f)),1);f sh=cl(.5f+(m1-m2)*7.f,0,1.6f);alb=alb+V{.050f,.060f,.052f}*(LA*rw*sh*(act==3?1.5f:.7f)*(1-nearW));alb=alb+V{.045f,.05f,.055f}*(4*LA*(1-LA)*rw*(1-nearW));}}V amb=V{.075f,.095f,.140f}*(.60f+mo)*nightE;V surf=alb*amb+V{.0008f,.0016f,.0034f};
      if(water>.5f&&hazeCity>0)surf=mix(surf,V{.0022f,.0048f,.0105f},hazeCity);
      surf=surf*(1-tw)+ (alb*(V{1.f,.96f,.90f}*(max(sc,0.f)*1.15f)+V{.10f,.09f,.10f}*tw))*tw;
      // sun glint not needed on the night side
      f Lw=L*slant*wt*(1-dayl*.97f)*lexp;Lw=Lw/(1+Lw*.30f);f hot=cl(L*.9f*lexp);V lc=mix(V{1.f,.50f,.17f},V{1.f,.78f,.50f},cl(hot*1.4f+(nz-.5f)*1.1f+.12f));
      col=surf+gcol+lc*(Lw*3.1f);
      V fwl{0,0,0};{f ux=(x+.5f)/W*fw.W-.5f,uy=(y+.5f)/H*fw.H-.5f;int X=(int)cl(ux,0,fw.W-2),Y=(int)cl(uy,0,fw.H-2);f a=cl(ux-X),b=cl(uy-Y);const f*p=&fw.d[((size_t)Y*fw.W+X)*3],*q=p+fw.W*3;fwl=(V{p[0],p[1],p[2]}*(1-a)+V{p[3],p[4],p[5]}*a)*(1-b)+(V{q[0],q[1],q[2]}*(1-a)+V{q[3],q[4],q[5]}*a)*b;}
      col=col+fwl*(alb*1.0f+V{.035f,.04f,.05f}+V{.05f,.05f,.05f}*(1-LA));
      if(cloudVis>0){ // clouds: moon-grey above, warmed from below by cities and fireworks
        f cu=U+CLOUDOFF;f c0_=powf(g.clouds.tri(cu,Vv,log2f(max(fp/9.78f,1e-3f))),.78f);f lf=log2f(max(fp/.95f,1e-3f));f n1=tile2(g.fbm,lo*cla/17.5f,la/17.5f,lf,0),n2=tile2(g.fbm,lo*cla/3.1f+.37f,la/3.1f+.11f,lf+2.5f,1);
        f a=c0_*1.25f+(n1-.5f)*.75f*ss(.02f,.25f,c0_)+(n2-.5f)*.42f*ss(.02f,.3f,c0_)*(1-ss(4,14,fp));a=ss(.10f,.95f,a)*.88f;{f c2=powf(g.clouds.tri(U+.43f,1-Vv,log2f(max(fp/9.78f,1e-3f))),.8f);f a2=c2*1.15f+(n1-.5f)*.7f*ss(.02f,.25f,c2)+(n2-.5f)*.45f*ss(.02f,.3f,c2);a=max(a,(1-LA*.7f)*.72f*ss(.12f,1.f,a2)*(1-ss(50,68,fabsf(la))));}f n3=.5f;if(fp<4){n3=tile2(g.fbm,lo*cla/.83f+.2f,la/.83f,log2f(max(fp/.045f,1e-3f)),1);a*=1-(1-ss(1.5f,4.f,fp))*.75f*ss(.75f,.30f,n3)*(1-a*.5f);}
        for(int k=0;k<3;k++){f da=(la-g.c[k].lat),dl=(lo-g.c[k].lon)*cla;f r=sqrtf(da*da+dl*dl)*111;a*=mix(.06f,1.f,ss(40,520,r));}{f da=la-20.6f,dl=(lo+157.4f)*cla;f r=sqrtf(da*da+dl*dl)*111;if(act==3&&r<1500){f p1=tile2(g.fbm,lo*cla/11.3f+.31f,la/11.3f+.62f,lf,0),p2=tile2(g.fbm,lo*cla/2.3f+.7f,la/2.3f,lf+3,1);a=max(a,.62f*ss(.46f,.72f,p1+(p2-.5f)*.9f)*(.35f+.65f*n3)*(1-ss(900,1500,r))*(1-.5f*LA)*(1-ss(1700,4200,(f)F->range)));}}
        a*=cloudVis;if(a>.003f){f cb=lightMap(la,lo,max(fp,16.f),1.f,rc,0);f rel=(.25f+1.5f*(n1*.4f+n2*.6f)*(.6f+.8f*n3))*(.45f+.85f*a);V cc=V{.036f,.046f,.064f}*((.50f+mo*1.9f)*rel*.80f)*(1-tw)+(V{1,.97f,.93f}*(max(sc,0.f)*1.0f*rel)+V{.16f,.12f,.12f}*tw)*tw+lc*(cb*2.0f*lexp*(1-dayl)*rel)+fwl*(1.05f*rel);col=col*(1-a)+cc*a;}}
      // air between
      f colm=min(HS*inscale/max(mu,.03f),full*.62f)/HS;V T{expf(-.030f*colm),expf(-.055f*colm),expf(-.105f*colm)};V one{1,1,1};V air=mix(V{.0065f,.0125f,.0265f},V{.24f,.42f,.80f},ss(-.22f,.25f,sc));f ts=expf(-powf((sc+.06f)/.10f,2));air=air+V{.30f,.13f,.05f}*(ts*.45f);
      if(hazeCity>0){air=mix(air,V{.0200f,.0110f,.0058f}+flash*.12f,hazeCity*.95f);f ta=expf(-min((f)t,1.25f/mu)*hazeCity/12.f);T=T*ta;}
      col=col*T+air*(one-T);
      if(ct){wat[id*2]=water*nearW;wat[id*2+1]=(f)t*1000;o[0]=0;}
    }else{ // sky
      V n0=norm(V{(f)(C[0]+d.x*s),(f)(C[1]+d.y*s),(f)(C[2]+d.z*s)});f x0=s/sqrtf(2*(RE+max(hb,0.f))*HS);f colm;f alt_=alt;V nt=n0;
      if(x0>-2.2f)colm=full*expf(-max(hb,0.f)/HS)*.5f*(1+erff(x0));else{f yy=-x0;colm=full*.5f*expf(-alt_/HS)/(yy*1.7725f)*(1-.5f/(yy*yy)+.75f/(yy*yy*yy*yy));nt=Cn;}
      if(s<0)nt=Cn;f sc=dot(nt,sun);colm/=HS;V T{expf(-.030f*colm),expf(-.055f*colm),expf(-.105f*colm)};V one{1,1,1};V air=mix(V{.012f,.030f,.078f},V{.24f,.44f,.86f},ss(-.24f,.22f,sc));f ts=expf(-powf((sc+.08f)/.09f,2));air=air+V{.42f,.17f,.05f}*(ts*.8f*cl(1-max(hb,0.f)/30));
      if(hazeCity>0){f g0=expf(-cl(dot(d,Cn),0,1)*9.f);air=mix(air,V{.0020f,.0036f,.0085f}+V{.0170f,.0088f,.0040f}*g0+flash*(.035f+.09f*g0),hazeCity*.95f);one=one*mix(1.f,1.15f,hazeCity);}
      col=air*(one-T);
      f hh=max(hb,0.f);f hiA=ss(15,160,alt);if(s>0&&hiA>0){f gl=expf(-powf((hh-92)/9,2));col=col+V{.0045f,.0105f,.0070f}*(gl*hiA*(1-ss(-.1f,.1f,sc)));f bl=expf(-hh/38);col=col+(mix(V{.0030f,.0085f,.025f},V{.10f,.22f,.55f},ss(-.22f,.25f,sc)))*(bl*hiA);}
      f vig=1;(void)vig;}
    o[0]=col.x;o[1]=col.y;o[2]=col.z;}
 }
 void starsky(){double gm=F->gm;f cg=cos(gm),sg=sin(gm);int n=g.stars.size()/5;f lim=1-ss(.2,1.,(f)0);(void)lim;for(int i=0;i<n;i++){f*s=&g.stars[i*5];V d{s[0]*cg+s[1]*sg,-s[0]*sg+s[1]*cg,s[2]};f z=dot(d,fd);if(z<.2f)continue;f k=foc/z;f x=W*.5f+dot(d,rt)*k,y=H*.5f-dot(d,up)*k;if(x<1||y<1||x>W-2||y>H-2)continue;
   double bq=d.x*C[0]+d.y*C[1]+d.z*C[2];double hb=sqrt(max(0.,C[0]*C[0]+C[1]*C[1]+C[2]*C[2]-bq*bq))-RE;if(bq<0&&hb<25)continue;f ext=bq<0?ss(20,90,(f)hb):1;f I=.95f*powf(10,-.4f*(s[3]-2.6f))+.018f;I=min(I,3.f)*ext*S*S;f bv=s[4];V c=bv<.3f?V{.75f,.86f,1}:bv<.9f?V{1,.97f,.92f}:V{1,.80f,.58f};if(ct)I*=mix(1.f,.25f,nearW);im.add(x,y,c*(I*2.2f));}}
 // --- buildings
 template<bool MIR>void quads(){Img&T=MIR?refl:im;vector<f>&Z=MIR?zr:zb;int w=T.W,h=T.H;f k0=MIR?foc*.5f:foc;f al=nearW;if(MIR)fill(Z.begin(),Z.end(),1e30f);
  V eC=ct?V{0,0,0}:V{0,0,0};(void)eC;for(const Quad&q:ct->q){f hx=(q.v[0]+q.v[6])*.5f-cam.x,hy=(q.v[1]+q.v[7])*.5f-cam.y;f d2=hx*hx+hy*hy;f top=max(q.v[8],q.v[11]);if(d2>1.44e8f)continue;al=nearW*(1-ss(7500,11800,sqrtf(d2)));f app=(top+8)*k0;if(app*app<1.2f*d2)continue;if(MIR&&(top<25||d2>4e7f))continue;
   V p[4];f sx[4],sy[4];bool ok=true;for(int i=0;i<4;i++){V a{q.v[i*3],q.v[i*3+1],q.v[i*3+2]};if(MIR)a.z=-a.z;p[i]=view(a);if(p[i].z<20){ok=false;break;}f k=k0/p[i].z;sx[i]=w*.5f+p[i].x*k;sy[i]=h*.5f-p[i].y*k;}if(!ok)continue;
   f x0=min(min(sx[0],sx[1]),min(sx[2],sx[3])),x1=max(max(sx[0],sx[1]),max(sx[2],sx[3])),y0=min(min(sy[0],sy[1]),min(sy[2],sy[3])),y1=max(max(sy[0],sy[1]),max(sy[2],sy[3]));if(x1<0||y1<0||x0>=w||y0>=h||x1-x0>w*2)continue;
   int ty=(int)q.ty;uint32_t sd=(uint32_t)(q.sd*1e6f);f lit=.04f+.22f*h01(sd+7)*h01(sd+9);if(top>45)lit=.12f+.50f*h01(sd+7);f warm=h01(sd+11);f au=0,av=0;
   f fz=(q.v[2]+q.v[5])*.5f;f cz=k0/((p[0].z+p[2].z)*.5f);f winpx=3.3f*cz; // pixels per floor
   for(int tr=0;tr<2;tr++){int A=0,B=tr?2:1,Cc=tr?3:2;f xa=sx[A],ya=sy[A],xb=sx[B],yb=sy[B],xc=sx[Cc],yc=sy[Cc];f ar=(xb-xa)*(yc-ya)-(xc-xa)*(yb-ya);if(fabsf(ar)<1e-4f)continue;f ia=1/ar;
     f ua[4]={0,q.u,q.u,0};f za[4]={q.v[2],q.v[5],q.v[8],q.v[11]};f iz[3]={1/p[A].z,1/p[B].z,1/p[Cc].z};f uu[3]={ua[A]*iz[0],ua[B]*iz[1],ua[Cc]*iz[2]},vv[3]={za[A]*iz[0],za[B]*iz[1],za[Cc]*iz[2]};
     int X0=max(0,(int)floorf(min(xa,min(xb,xc))-.5f)),X1=min(w-1,(int)ceilf(max(xa,max(xb,xc)))),Y0=max(0,(int)floorf(min(ya,min(yb,yc))-.5f)),Y1=min(h-1,(int)ceilf(max(ya,max(yb,yc))));
     for(int y=Y0;y<=Y1;y++)for(int x=X0;x<=X1;x++){f X=x+.5f,Y=y+.5f;f w1=((X-xa)*(yc-ya)-(xc-xa)*(Y-ya))*ia,w2=((xb-xa)*(Y-ya)-(X-xa)*(yb-ya))*ia,w0=1-w1-w2;if(w0<0||w1<0||w2<0)continue;f izz=w0*iz[0]+w1*iz[1]+w2*iz[2];f z=1/izz;size_t id=(size_t)y*w+x;if(z>=Z[id])continue;Z[id]=z;
       f u=(w0*uu[0]+w1*uu[1]+w2*uu[2])*z,v=(w0*vv[0]+w1*vv[1]+w2*vv[2])*z;V c;
       if(ty==1)c=V{.0040f,.0045f,.0065f}+flash*.028f;
       else if(ty==2){f e=.25f+.75f*expf(-(v-fz)/22);c=V{1.f,.64f,.32f}*((.72f*e+.06f)*(.40f+.90f*q.sd));}
       else if(ty==6)c=V{.95f,.80f,.62f}*.42f+flash*.2f;
       else if(ty==7)c=V{.80f,.88f,1.f}*((.10f+.80f*q.sd*q.sd)*(1.05f-.35f*cl(v/60)))+flash*.35f;
       else if(ty==8)c=V{.45f,.95f,.72f}*.55f;
       else{f cu=u/3.1f,cv=v/3.4f;V wc=mix(V{1.f,.70f,.40f},V{.86f,.93f,1.f},warm>.80f?.80f:warm*.30f);f e=0;f lv=winpx<2.6f?log2f(2.6f/max(winpx,.02f)):0;int k0_=(int)lv;f kt=lv-k0_;for(int kk=0;kk<2;kk++){f wt_=kk?kt:1-kt;if(wt_<.02f)continue;int kl=k0_+kk;f sc_=(f)(1<<min(kl,12));f cu2=cu/sc_,cv2=cv/sc_;int iu=(int)cu2,iv=(int)cv2;f hh=h01(sd+iu*7919+iv*104729+kl*50021);f fl=(kl<2&&h01(sd+iv*7907)<.10f)?.85f:lit;
           if(kl==0){f fu=cu2-iu,fv=cv2-iv;f on=hh<fl?(.35f+h01(sd+iu*31+iv*37)*1.1f):.02f;f ed=min(.45f,.8f/winpx);f wx=ss(.12f-ed*.5f,.12f+ed,fu)*(1-ss(.88f-ed,.88f+ed*.5f,fu)),wy=ss(.18f-ed*.5f,.18f+ed,fv)*(1-ss(.80f-ed,.80f+ed*.5f,fv));e+=wt_*on*wx*wy;}
           else{f sp=1/(1+kl*.45f);f on=hh<cl(fl*(1+.8f*kl*sp))?(.25f+1.1f*h01(sd+iu*31+iv*37)):.05f;e+=wt_*on*.42f/(1+.8f*kl*sp)*1.15f;}}
         c=V{.0050f,.0055f,.0080f}+wc*(e*(top>45?1.35f:1.f))+V{1.f,.55f,.22f}*(.075f*expf(-v/8))+flash*.035f;}
       f fog=1-expf(-z/12000);c=c*(1-fog)+(V{.0200f,.0110f,.0058f}+flash*.12f)*fog;f*o=&T.d[id*3];
       if(MIR){o[0]=c.x*al;o[1]=c.y*al;o[2]=c.z*al;}else{o[0]=mix(o[0],c.x,al);o[1]=mix(o[1],c.y,al);o[2]=mix(o[2],c.z,al);wat[id*2]*=1-al;}
     }}}}
 inline V ptcol(const Pt&p,uint32_t i,f t){f h=h01(i*3+1);switch((int)p.k){case 0:return h<.62f?V{1.f,.60f,.26f}:h<.86f?V{1.f,.80f,.55f}:V{.85f,.93f,1.f};case 1:return h<.55f?V{1.f,.66f,.32f}:V{1.f,.88f,.70f};case 3:return h<.6f?V{1,.92f,.8f}:h<.75f?V{1,.25f,.2f}:h<.87f?V{.3f,1,.5f}:V{.5f,.7f,1};
    case 4:return V{1.f,.2f,.12f}*(.55f+.45f*sinf(t*3.1f+h*6));case 5:return V{1.f,.86f,.66f};case 6:{f q=t*.25f;return V{.55f+.45f*sinf(q),.35f,1.f};}}return V{1,.8f,.6f};}
 void points(){f t=F->t;f A=ct->gain*3.1f*lexp/(pix*pix);f zmax=120000;int i=0;for(const Pt&p:ct->p){i++;V v=view(V{p.x,p.y,p.z});if(v.z<30||v.z>zmax)continue;f x,y;proj(v,x,y);if(x<2||y<2||x>W-3||y>H-3){if(x<-50||x>W+50||y<-900*S||y>H+50)continue;}
    f mu=cl(cam.z/v.z,.03f,1.f);f fp=v.z*pix/sqrtf(mu)*.001f;f w=1-ss(.012f,.045f,fp);if(w<=0)continue;f q=p.I*A/(v.z*v.z)*w;q=q/powf(1+q*.45f*mix(1.f,.10f,ss(4500,19000,v.z)),.90f);q*=expf(-min(v.z,1250.f/mu)/9500)*1.25f;V c=ptcol(p,i,t);if(p.k<2||p.k==3)c=mix(c,mix(V{1.f,.58f,.24f},V{1.f,.72f,.42f},h01(i*3+1)),(p.k==3?.6f:1.f)*ss(3500,17000,v.z));
    if(p.k==0||p.k==1){f tw=h01(i*5+3);if(tw>.8f)q*=.8f+.2f*sinf(t*(5+9*tw)+tw*50);if(p.k==1&&h01(i*11+5)<.35f){f sp=(h01(i*13)<.5f?1:-1);(void)sp;c=h01(i*17)<.5f?V{1,.95f,.85f}:V{1,.18f,.10f};q*=.75f+.5f*sinf(t*2.2f+i*.9f);if(q<0)q=0;}}
    bool in=x>=2&&y>=2&&x<=W-3&&y<=H-3;if(in&&v.z>=zb[(size_t)((int)y)*W+(int)x]+14){q*=1-nearW*(1-ss(7500,11800,v.z));if(q<.004f)in=false;}if(in){f s2=S*S;V cc=c*(q*s2*1.35f);im.add(x,y,cc);if(q>2.4f)im.blob(x,y,1.35f*S,c*(q*.05f),2.4f);}
    if(p.k!=2&&v.z<9000){V m=view(V{p.x,p.y,-p.z});f mx,my;if(proj(m,mx,my))refl.add(mx*.5f,my*.5f,c*(q*.55f*S*S));}}}
 // --- fireworks at real scale
 struct Star{V p;};
 void shells(){double t=F->t;int ci=(int)F->act;f k=1.55f,gr=9.8f;for(auto&s:g.sh){if((int)s.city!=ci)continue;f ta=t-s.t;if(ta<-1.5f||ta>4.6f)continue;Rng r((uint32_t)s.seed);V O{(f)s.x,(f)s.y,(f)s.z};V cA=PAL[(int)s.pal],cB=PAL[(int)s.pal2];int ty=(int)s.ty;f life=s.life;V vo=view(O);if(vo.z<60)continue;f mpp=vo.z/foc;f Rr=s.R;f big=1.f;
    f D=1/(1+vo.z/60000.f);auto put=[&](V a,V c,bool mir){V v=view(a);f x,y;if(!proj(v,x,y))return;if(x>1&&y>1&&x<W-2&&y<H-2&&v.z<zb[(size_t)((int)y)*W+(int)x]+20)im.add(x,y,c);if(mir){a.z=-a.z;v=view(a);if(proj(v,x,y))refl.add(x*.5f,y*.5f,c*.45f);}};
    if(ty!=9&&ta<0){f u=1+ta/1.5f;for(int i=0;i<16;i++){f q=u-i*.012f;if(q<0)break;f h=O.z*(1-(1-q)*(1-q));put(V{O.x+sinf(q*9+r.s%7)*3,O.y+(1-q)*18,h},V{1,.72f,.38f}*(.55f*(1-i/16.f)*S*S*D*nearW),false);}continue;}
    if(ta<0)continue;f fl=0;
    if(ty==9){ // fan of comets from the barge
      int n=34;for(int i=0;i<n;i++){f a=(i/(n-1.f)-.5f)*1.5f+r.g()*.07f;f az=(uint32_t)s.seed%628*.01f;f sp=Rr*(.75f+.75f*r.u());V vv{sinf(a)*cosf(az)*sp,sinf(a)*sinf(az)*sp,cosf(a)*sp*1.25f};f L=1.35f+.3f*r.u();for(int j=0;j<34;j++){f q=ta-j*.0085f;if(q<0||q>L)continue;f e=(1-expf(-k*q))/k;V p=O+vv*e;p.z-=gr*.7f*(q-e)/k*1.6f;if(p.z<2)continue;f b=(1-q/L)*(1-j/34.f)*.5f;put(p,mix(cA,V{1,.9f,.7f},j==0?.7f:.1f)*(b*1.5f*S*S*D*nearW),j%2==0);}}
      continue;}
    int n=ty==2?80:ty==4?34:ty==3?56:112;f L=(ty==2?3.6f:ty==1?2.5f:1.95f)*life;f trl=ty==2?1.25f:ty==1?.75f:ty==4?.80f:.26f;trl*=1+.5f*ta;f vpx=(Rr*(expf(-k*max(0.f,ta-trl))-expf(-k*ta))+22*min(trl,ta))/mpp;int nt=(int)cl(vpx/1.5f,8,130);f dtj=trl/nt;f dens=cl(16.f/nt,.22f,1.6f);
    if(Rr/mpp<60)n=n/2+8;f bloomin=ss(.0f,.55f,ta); V ax=norm(V{r.g(),r.g(),r.g()+.6f});V e1=norm(cross(ax,V{.3f,.9f,.1f})),e2=cross(ax,e1);f V0=Rr*k;
    for(int i=0;i<n;i++){V d;f sp=1;if(ty==3){f a=2*PI*i/n;d=norm(e1*cosf(a)+e2*sinf(a)+ax*(r.g()*.03f));}else{f z=2*(i+.5f)/n-1,a=i*2.399963f+r.u()*.5f;f rr=sqrtf(1-z*z);d=V{rr*cosf(a),rr*sinf(a),z};sp=.90f+.14f*r.u();if(ty==5&&i%3==0)sp*=.5f;if(ty==4)sp*=.85f+.3f*r.u();}
      V c=cA;if(ty==5&&i%3==0)c=cB;if(ty==2||ty==4)c=V{1.f,.66f,.26f};f Li=L*(.82f+.3f*r.u());uint32_t hs=r.n();
      for(int j=0;j<nt;j++){f q=ta-j*dtj;if(q<0)break;if(q>Li)continue;f e=(1-expf(-k*q))/k;V p=O+d*(V0*sp*e);p.z-=gr*(q-e)/k*(ty==2?1.6f:1.2f)*2.f;p.x+=3.5f*q;if(p.z<3)continue;
        f f1=1-q/Li;f fr_=(f)j/nt;f b=powf(f1,ty==2?.75f:.6f)*(1-fr_)*(1-fr_*.5f)*dens*(.35f+.65f*bloomin);V cc=mix(c,V{1,.97f,.90f},j==0?.40f*expf(-q*2.2f)+.10f:.0f);if(ty==1||ty==2){cc=mix(cc,V{1.f,.62f,.24f},cl(fr_*1.6f)*.7f);b*=.8f+.6f*h01(hs+j*13+(uint32_t)(t*30));}
        if(ty==6&&ta>Li*.35f){f tw=h01(hs+(uint32_t)((t)*24)*7+j);b*=tw>.62f?2.4f:.12f;cc=V{1,.95f,.86f};}
        if(j==0)b=b/dens*1.5f;put(p,cc*(b*2.3f*S*S*D*nearW),(j&1)==0);}
      if(ty==0&&ta>Li*.62f&&(s.pal2==1||s.pal2==0)&&i%2==0){/* crackle */f e=(1-expf(-k*ta))/k;V p=O+d*(V0*sp*e);p.z-=gr*(ta-e)/k*2.4f;for(int j=0;j<3;j++)if(h01(hs+j*77+(uint32_t)(t*30)*3)>.72f){V p2=p+V{r.g()*7,r.g()*7,r.g()*7};put(p2,V{1,.93f,.8f}*(1.6f*S*S*D*nearW*(1-ss(L*1.0f,L*1.4f,ta))),false);}}}
    if(ta<.16f){f x,y;V v=view(O);if(proj(v,x,y))im.blob(x,y,(5+Rr/mpp*.09f),mix(cA,V{1,1,1},.5f)*(.6f*(1-ta/.16f)*nearW*D));}
  }}
 V burstLight(const Sh&s,f ta){int ty=(int)s.ty;V c=(ty==2||ty==4)?V{1.f,.68f,.32f}:PAL[(int)s.pal];c=mix(c,V{1,.95f,.85f},.25f+.5f*expf(-ta*6));f p=(ta<0?0:expf(-ta/.75f)+1.1f*expf(-ta/.10f));if(ty==9)p*=.30f*(ta<1.4f);return c*p;}
 void lights(){lts.clear();flash={0,0,0};if(!ct)return;for(auto&s:g.sh)if((int)s.city==(int)F->act){f ta=F->t-s.t;if(ta<0||ta>2.8f)continue;V c=burstLight(s,ta);f sz=s.R/118;f pw=26*sz*sz*nearW;lts.push_back({V{(f)s.x,(f)s.y,(f)max(s.z,60.)},c,pw});flash=flash+c*(.055f*sz);}flash=flash*(1/(1+max(flash.x,max(flash.y,flash.z))*1.2f));flash=flash*.30f*nearW;}
 void smoke(){smk.clr();fill(smA.begin(),smA.end(),0.f);double t=F->t;int w=smk.W,h=smk.H;struct Pf{V p;f r,a;f z;uint32_t s;};vector<Pf>P;for(auto&s:g.sh)if((int)s.city==(int)F->act){f ta=t-s.t;if(ta<.12f||ta>7.5f)continue;Rng r((uint32_t)s.seed^77);int n=s.ty==9?5:9;for(int i=0;i<n;i++){V d{r.g()*.45f,r.g()*.45f,r.g()*.42f};f sp=s.ty==9?.35f:1;V p{(f)s.x+(f)s.R*d.x*sp+ta*(9+3*r.u()),(f)s.y+(f)s.R*d.y*sp-ta*(3+2*r.u()),(f)(s.ty==9?18+22*r.u()+ta*7:s.z+s.R*d.z-ta*2.)};f rad=(s.ty==9?26:30)+ta*11+12*r.u();f a=(s.ty==9?.065f:.10f)*ss(.12f,.7f,ta)*(1-ss(3.f,7.5f,ta));V v=view(p);if(v.z<80)continue;P.push_back({p,rad,a*nearW,v.z,r.n()});}}
   sort(P.begin(),P.end(),[](const Pf&a,const Pf&b){return a.z>b.z;});
   for(auto&p:P){V v=view(p.p);f x,y;proj(v,x,y);x*=.25f;y*=.25f;f R=p.r*foc/v.z*.25f;if(R<.6f)continue;f x0=max(0.f,x-R*1.6f),x1=min(w-1.f,x+R*1.6f),y0=max(0.f,y-R*1.6f),y1=min(h-1.f,y+R*1.6f);if(x1<=x0||y1<=y0)continue;V E=V{.020f,.014f,.011f}*(p.p.z<120?1.8f:1.f);for(auto&l:lts){V d=p.p-l.p;f r2=dot(d,d)+3600;E=E+l.c*(l.s*(210.f/r2));}E=E*(.62f/(1+max(E.x,max(E.y,E.z))*1.0f));f ou=(p.s%1000)*.001f,ov=((p.s>>10)%1000)*.001f;
     for(int j=(int)y0;j<=(int)y1;j++)for(int i=(int)x0;i<=(int)x1;i++){f dx=(i+.5f-x)/R,dy=(j+.5f-y)/R;f r2=dx*dx+dy*dy;if(r2>2.4f)continue;f z4=zb[(size_t)min(H-1,j*4+2)*W+min(W-1,i*4+2)];if(z4<v.z-10)continue;f nn=tile2(g.fbm,ou+dx*.085f,ov+dy*.085f,2,0);f a=p.a*expf(-r2*1.7f)*cl((nn-.28f)*2.6f,0,1.5f);if(a<.002f)continue;size_t id=(size_t)j*w+i;f*o=&smk.d[id*3];o[0]=o[0]*(1-a)+E.x*a;o[1]=o[1]*(1-a)+E.y*a;o[2]=o[2]*(1-a)+E.z*a;smA[id]=smA[id]+(1-smA[id])*a;}}
   for(int y=0;y<H;y++){f uy=(y+.5f)*.25f-.5f;int Y=(int)cl(uy,0,h-2);f b=cl(uy-Y);for(int x=0;x<W;x++){f ux=(x+.5f)*.25f-.5f;int X=(int)cl(ux,0,w-2);f a=cl(ux-X);size_t i=(size_t)Y*w+X;f al=(smA[i]*(1-a)+smA[i+1]*a)*(1-b)+(smA[i+w]*(1-a)+smA[i+w+1]*a)*b;if(al<.002f)continue;f*o=&im.d[((size_t)y*W+x)*3];for(int c=0;c<3;c++){f s=(smk.d[i*3+c]*(1-a)+smk.d[i*3+3+c]*a)*(1-b)+(smk.d[(i+w)*3+c]*(1-a)+smk.d[(i+w)*3+3+c]*a)*b;o[c]=o[c]*(1-al)+s;}}}}
 void water(){ // rough water: long vertical streaks, broken up by ripples
   Img a=refl;blur1(refl,1.6f*S,15*S);Img c=a;blur1(c,5*S,42*S);blur1(a,.8f*S,4*S);int w=refl.W,h=refl.H;f t=F->t;
   for(int y=0;y<H;y++)for(int x=0;x<W;x++){size_t id=(size_t)y*W+x;f wa=wat[id*2];if(wa<.01f)continue;f D=wat[id*2+1];f px=(x+.5f-W*.5f)/foc,py=(H*.5f-y-.5f)/foc;V d=norm(eF+eR*px+eU*py);V P=cam+d*D;f mu=max(-d.z,.02f);f fp=D*pix;f lod=log2f(max(fp/sqrtf(mu)/.045f,1e-3f));
     f wl=fp/sqrtf(mu);f X1=P.x*.94f+P.y*.34f,Y1=P.y*.94f-P.x*.34f,X2=P.x*.71f-P.y*.70f,Y2=P.y*.71f+P.x*.70f;f n1=tile2(g.wave,X1/530+t*.0045f,Y1/530-t*.003f,log2f(max(wl/.26f,1e-3f)),0),n2=tile2(g.wave,X2/347-t*.006f,Y2/347+t*.005f,log2f(max(wl/.17f,1e-3f)),1);f rip=(n1-.5f)*1.0f+(n2-.5f)*.75f;f yy=(y+.5f)*.5f+rip*46*S,xx=(x+.5f)*.5f+(n2-.5f)*9*S;
     auto sm=[&](Img&I,f X,f Y){int X0=(int)cl(X-.5f,0,w-2),Y0=(int)cl(Y-.5f,0,h-2);f a=cl(X-.5f-X0),b=cl(Y-.5f-Y0);const f*p=&I.d[((size_t)Y0*w+X0)*3],*q=p+w*3;return (V{p[0],p[1],p[2]}*(1-a)+V{p[3],p[4],p[5]}*a)*(1-b)+(V{q[0],q[1],q[2]}*(1-a)+V{q[3],q[4],q[5]}*a)*b;};
     V r=sm(a,xx,yy)*.22f+sm(refl,xx,yy)*.50f+sm(c,xx,yy)*.40f;f fr=.10f+.62f*powf(1-mu,3.2f);f br=cl(.75f+rip*2.6f,.10f,2.2f);V sky=V{.007f,.0085f,.0135f}+flash*.20f;f*o=&im.d[id*3];V q=(r*(br*3.3f)+sky*(.5f+rip*.7f))*(fr*wa);f far=expf(-D/9000)*mix(1.f,.45f,ss(2200,7000,D));q=q*far;o[0]+=q.x;o[1]+=q.y;o[2]+=q.z;}}
 // --- fireworks seen from orbit
 void orbit(bool lightPass){double t=F->t;auto lo=lower_bound(g.orb.begin(),g.orb.end(),t-2.4,[](const Orb&a,double v){return a.t<v;});V Cn{(f)C[0],(f)C[1],(f)C[2]};f cc0=dot(Cn,Cn)-RE*RE;
   for(auto it=lo;it!=g.orb.end()&&it->t<=t;++it){auto&o=*it;f ta=t-o.t;f L=1.25f*o.life;if(ta>L*1.25f)continue;f vis=1;if(o.reg>=0&&(int)o.reg==(int)F->act)vis=ss(14,70,(f)F->alt);if(vis<=0)continue;V n=xyz(o.la,o.lo);V E=norm(V{-n.y,n.x,1e-6f}),N=cross(n,E);
     V rel{(f)(n.x*RE-C[0]),(f)(n.y*RE-C[1]),(f)(n.z*RE-C[2])};f D=sqrtf(dot(rel,rel));f z=dot(rel,fd);if(z<=0)continue;f Rk=min((f)(o.px)*pix/S*0+(f)(o.px)*S*pix*D,(f)o.cap);Rk=max(Rk,.11f);f Rp=Rk/(D*pix);
     rel=rel+E*(f)(o.dx*S*pix*D*min(1.f,(f)(Rp/(o.px*S))))+N*(f)(o.dy*S*pix*D*min(1.f,(f)(Rp/(o.px*S))));V ctr=rel+n*(Rk*1.25f);V dd=norm(ctr);f b=dot(Cn,dd);f disc=b*b-cc0;if(b<0&&disc>0){f th=-b-sqrtf(disc);if(th<sqrtf(dot(ctr,ctr))-Rk*.4f)continue;}
     f k=foc/dot(ctr,fd);f x=W*.5f+dot(ctr,rt)*k,y=H*.5f-dot(ctr,up)*k;if(x<-60||y<-60||x>W+60||y>H+60||dot(ctr,fd)<=0)continue;V cA=PAL[(int)o.pal];f env=(1-ss(L*.45f,L*1.2f,ta));
     if(lightPass){V c=mix(cA,V{1,.8f,.55f},.45f)*((f)o.br*vis*(1.5f*expf(-ta*9)+.55f*env)*.16f*cl(Rp/(7*S),.10f,1.6f));fw.blob(x*.25f,y*.25f,max(1.0f,Rp*.25f*1.7f),c,2.8f);continue;}
     Rng r((uint32_t)o.seed);f kk=3.4f;int ns=(int)cl(10+Rp/S*3.2f,8,120);int nt=(int)cl(2+Rp/S*.45f,2,26);f sj=nt>10?.26f/nt:.026f;f bj=nt>10?10.f/nt:1.f;int typ=r.n()%5;f Bk=(f)o.br*vis*S*S*.78f*cl(.50f+Rp/S*.05f,.5f,1.15f);f gs=Rk*.16f;
     for(int i=0;i<ns;i++){f zz=2*(i+.5f)/ns-1,a=i*2.399963f+r.u();f rr=sqrtf(1-zz*zz);V d=E*(rr*cosf(a))+N*(rr*sinf(a))+n*zz;f sp=.86f+.2f*r.u();if(typ==3)sp*=(i&1)?.55f:1.f;f Li=L*(.8f+.4f*r.u());uint32_t hs=r.n();
       for(int j=0;j<nt;j++){f q=ta-j*sj;if(q<0)break;if(q>Li)break;f e=1-expf(-kk*q);V p=ctr+d*(Rk*sp*e)-n*(gs*q*q*1.4f);f fz=dot(p,fd);f kz=foc/fz;f X=W*.5f+dot(p,rt)*kz,Y=H*.5f-dot(p,up)*kz;f br=powf(1-q/Li,.7f)*(1-.85f*j/nt);if(ta>L*.5f)br*=.45f+1.1f*h01(hs+(uint32_t)(t*24)*3+j);V c=mix(typ==1?V{1.f,.66f,.28f}:cA,V{1,.95f,.86f},j==0?.30f*expf(-q*5)+.04f:0.f);im.add(X,Y,c*(br*Bk*(j==0?1.25f:.8f*bj)));}}
     f fl=expf(-ta*11);im.blob(x,y,max(.9f*S,Rp*.16f),mix(cA,V{1,1,1},.55f)*(1.0f*fl*Bk/(S*S)),3);}
 }
 void glitter(){ // finale: the lights of the inhabited world sparkle for a second
   f a=F->fin;if(a<=0)return;double t=F->t;Rng r(99);V Cn{(f)C[0],(f)C[1],(f)C[2]};f cc0=dot(Cn,Cn)-RE*RE;extern vector<f> gCity;int n=gCity.size()/4;for(int i=0;i<n;i++){f*q=&gCity[i*4];V nn{q[0],q[1],q[2]};if(dot(nn,sun)>-.06f)continue;V rel{(f)(nn.x*RE-C[0]),(f)(nn.y*RE-C[1]),(f)(nn.z*RE-C[2])};V dd=norm(rel);f b=dot(Cn,dd);f disc=b*b-cc0;if(b<0&&disc>0&&-b-sqrtf(disc)<sqrtf(dot(rel,rel))-30)continue;int m=1+(int)(q[3]*1.6f);for(int k=0;k<m;k++){uint32_t h=i*31+k*7;f ph=h01(h)*1.0f;f per=.28f+.35f*h01(h+1);f u=fmodf((f)t/per+ph,1.f);f s=u<.35f?sinf(u/.35f*PI):0;s*=s;if(s<=0)continue;V p=rel+V{h01(h+2)-.5f,h01(h+3)-.5f,h01(h+4)-.5f}*(k?55.f*q[3]:0.f);f z=dot(p,fd);if(z<=0)continue;f kz=foc/z;f X=W*.5f+dot(p,rt)*kz,Y=H*.5f-dot(p,up)*kz;V c=PAL[hsh(h+5)%8];c=mix(c,V{1,.93f,.78f},.6f);im.add(X,Y,c*(a*s*(2.6f+2.6f*q[3])*S*S));if(q[3]>.75f&&k==0)im.blob(X,Y,(1.2f+q[3])*S,c*(a*s*.42f*q[3]),2.5f);}}}
 void post(vector<u8>&out){clean(im); // bloom, tone, text, grain
   int w=W/4,h=H/4;b1.clr();for(int y=0;y<h;y++)for(int x=0;x<w;x++){f s[3]={0,0,0};for(int j=0;j<4;j++){f*p=&im.d[((size_t)(y*4+j)*W+x*4)*3];for(int i=0;i<4;i++)for(int c=0;c<3;c++)s[c]+=min(p[i*3+c],14.f);}f*o=&b1.d[((size_t)y*w+x)*3];for(int c=0;c<3;c++)o[c]=s[c]/16;}
   b2=b1;Img bw=b1;blur1(b1,1.3f*S,1.3f*S);blur1(b2,5*S,5*S);blur1(bw,20*S,20*S);double t=F->t;f dk=F->dark;uint32_t fr=(uint32_t)lround(t*60);out.resize((size_t)W*H*3);f gA=.0075f;
   static vector<f> gn;if(gn.empty()){gn.resize(1<<18);Rng r(5);for(auto&v:gn)v=r.g();}
   Rng rr(fr+11);uint32_t off=rr.n();f in0=1;
   for(int y=0;y<H;y++){f uy=(y+.5f)*.25f-.5f;int Y=(int)cl(uy,0,h-2);f b=cl(uy-Y);uint32_t go=hsh(off+y*7919);for(int x=0;x<W;x++){f ux=(x+.5f)*.25f-.5f;int X=(int)cl(ux,0,w-2);f a=cl(ux-X);size_t i=((size_t)Y*w+X)*3;f*o=&im.d[((size_t)y*W+x)*3];f rx=(x-W*.5f)/W,ry=(y-H*.5f)/W;f vg=1-.55f*(rx*rx+ry*ry);f gr=gn[(go+x)&0x3ffff];f pv[3];
     for(int c=0;c<3;c++){auto s=[&](Img&I){return (I.d[i+c]*(1-a)+I.d[i+3+c]*a)*(1-b)+(I.d[i+w*3+c]*(1-a)+I.d[i+w*3+3+c]*a)*b;};f v=o[c]+s(b1)*.28f+s(b2)*mix(.075f,.11f,nearW)+s(bw)*mix(.030f,.055f,nearW);v*=vg*dk*in0;v=1-expf(-v*1.18f);v=powf(v,1/2.2f);v=v+ (v*v*(3-2*v)-v)*.18f;pv[c]=v;}f lu=pv[0]*.3f+pv[1]*.59f+pv[2]*.11f;for(int c=0;c<3;c++){f v=lu+(pv[c]-lu)*1.14f;v=v-.030f*(1-v)*(1-v);v+=gr*gA*(.35f+.65f*(1-cl(v)));out[((size_t)y*W+x)*3+c]=(u8)cl(v*255+.5f,0,255);}}}
 }
 void render(const Fr&fr,vector<u8>&out){F=&fr;for(int i=0;i<3;i++)C[i]=fr.C[i];auto v3=[](const double*p){return V{(f)p[0],(f)p[1],(f)p[2]};};rt=v3(fr.R);up=v3(fr.U);fd=v3(fr.F);sun=v3(fr.sun);moon=v3(fr.moon);foc=H*.5f/tanf(fr.fov/2);pix=1/foc;fd=norm(fd+rt*(jx*pix)+up*(jy*pix));int a=(int)fr.act;ct=nullptr;nearW=0;f alt=fr.alt;
   if(a>=0&&g.c[a].local&&alt<60){ct=&g.c[a];nearW=1-ss(6,26,alt);V rel{(f)((C[0]-ct->O[0])*1000),(f)((C[1]-ct->O[1])*1000),(f)((C[2]-ct->O[2])*1000)};cam=V{dot(rel,ct->E),dot(rel,ct->N),dot(rel,ct->U)};auto tr=[&](V d){return V{dot(d,ct->E),dot(d,ct->N),dot(d,ct->U)};};eR=tr(rt);eU=tr(up);eF=tr(fd);}
   {f lr=log10f((f)fr.range);lexp=lr<1.3f?.10f:lr<2.5f?mix(.10f,.30f,(lr-1.3f)/1.2f):mix(.30f,1.f,ss(2.5f,3.75f,lr));}fw.clr();lights();orbit(true);background();starsky();if(ct){refl.clr();if(nearW>.01f){quads<true>();quads<false>();}points();}
   if(ct&&nearW>.01f){Img keep;/* fireworks are drawn after smoke, but their mirror image is needed for the water */keep=im;shells();im.d.swap(keep.d);water();smoke();refl.clr();shells();}
   orbit(false);glitter();}
 void frame(const vector<Fr>&fs,int i,int ns,vector<u8>&out){if(fs[i].alt>40)ns=1;Img ac;for(int k=0;k<ns;k++){Fr a=fs[i];const Fr&b=fs[min(i+1,(int)fs.size()-1)];double q=0;double*pa=(double*)&a;const double*pb=(const double*)&b;for(int j=0;j<20;j++)pa[j]+=(pb[j]-pa[j])*q;a.alt+=(b.alt-a.alt)*q;a.range+=(b.range-a.range)*q;jx=ns>1?(k%2?.25f:-.25f):0;jy=ns>1?(k&1?-.25f:.25f):0;render(a,out);if(ns>1){if(!k)ac=im;else for(size_t j=0;j<im.d.size();j++)ac.d[j]+=im.d[j];}}if(ns>1){f s=1.f/ns;for(size_t j=0;j<im.d.size();j++)im.d[j]=ac.d[j]*s;}post(out);}
};
vector<f> gCity;
static void text(vector<u8>&o,int W,int H,const vector<u8>&a,int aw,int ah,int sx,int sy,int sw,int x,int y,f al,f S){int dw=(int)(sw*S),dh=(int)(ah*S);for(int j=0;j<dh;j++)for(int i=0;i<dw;i++){f u=(i+.5f)/S-.5f,v=(j+.5f)/S-.5f;int U=(int)cl(u,0,sw-2),Vv=(int)cl(v,0,ah-2);f fu=cl(u-U),fv=cl(v-Vv);auto g2=[&](int X,int Y,int c){return a[((size_t)(sy+Y)*aw+sx+X)*2+c]/255.f;};auto q=[&](int c){return (g2(U,Vv,c)*(1-fu)+g2(U+1,Vv,c)*fu)*(1-fv)+(g2(U,Vv+1,c)*(1-fu)+g2(U+1,Vv+1,c)*fu)*fv;};
   f m=q(0)*al,s=q(1)*al*.55f;int X=x+i,Y=y+j;if(X<0||Y<0||X>=W||Y>=H)continue;u8*p=&o[((size_t)Y*W+X)*3];for(int c=0;c<3;c++){f v2=p[c]*(1-s);v2=v2*(1-m)+246*m;p[c]=(u8)cl(v2,0,255);}}}
int main(int ac,char**av){ // render W H out.mp4|out_%04d.ppm start end step
  int W=atoi(av[1]),H=atoi(av[2]);string out=av[3];string B="bin/";
  g.lights.load(B+"lights.u8",16384,8192,1,true,true,2.5f);g.day.load(B+"day.u8",4096,2048,3,true,true,1.f);g.clouds.load(B+"clouds.u8",4096,2048,1,true,false,1.f);g.land.load(B+"land.u8",8192,4096,1,true,false,1.f);g.wave.load(B+"wave.u8",2048,2048,2,true,false,1.f);g.fbm.load(B+"fbm.u8",2048,2048,2,true,false,1.f);
  const char*nm[4]={"sydney","istanbul","newyork","hawaii"};FILE*M=fopen("bin/meta.txt","r");for(int i=0;i<4;i++){g.c.emplace_back();City&c=g.c.back();c.name=nm[i];int loc;if(fscanf(M,"%lf %lf %lf %lf %lf %lf %f %d",&c.lat,&c.lon,&c.b[0],&c.b[1],&c.b[2],&c.b[3],&c.gain,&loc)!=8)return 1;c.local=loc;V n=xyz(c.lat,c.lon);double la=c.lat*M_PI/180,lo=c.lon*M_PI/180;c.O[0]=RE*cos(la)*cos(lo);c.O[1]=RE*cos(la)*sin(lo);c.O[2]=RE*sin(la);c.U=n;c.E=norm(V{-n.y,n.x,0});c.N=cross(n,c.E);
    c.reg.load(B+c.name+"_reg.u8",6144,6144,1,false,true,6.f);c.land.load(B+c.name+"_land.u8",6144,6144,1,false,false,1.f);if(loc){c.glow.load(B+c.name+"_glow.u8",4096,4096,1,false,true,.02f);c.mask.load(B+c.name+"_mask.u8",4096,4096,1,false,false,1.f);c.q=rdv<Quad>(B+c.name+"_quads.f32");c.p=rdv<Pt>(B+c.name+"_pts.f32");}}
  fclose(M);g.fr=rdv<Fr>(B+"frames.f64");g.orb=rdv<Orb>(B+"orbit.f64");g.sh=rdv<Sh>(B+"shells.f64");g.stars=rdv<f>(B+"stars.f32");gCity=rdv<f>(B+"glitter.f32");
  auto atl=rd(B+"atlas.u8");vector<int>ai=rdv<int>(B+"atlas.i32");auto tx=rdv<double>(B+"text.f64"); // per frame: h m clockAlpha nameIdx nameAlpha
  vector<int>FL;int s=0,e=0,st=atoi(av[6]);if(av[4][0]=='L'){char*p=strtok(av[5],",");while(p){FL.push_back(atoi(p));p=strtok(nullptr,",");}}else{s=atoi(av[4]);e=min(atoi(av[5]),(int)g.fr.size());for(int i=s;i<e;i+=st)FL.push_back(i);}R r;r.init(W,H);vector<u8>o;FILE*P=nullptr;bool vid=out.size()>4&&out.substr(out.size()-4)==".mp4";
  if(vid){char c[900];snprintf(c,900,"ffmpeg -y -loglevel error -f rawvideo -pix_fmt rgb24 -s %dx%d -r %d -i - -vf scale=out_color_matrix=bt709:out_range=tv,format=yuv420p -c:v libx264 -preset %s -crf %s -tune film -x264-params keyint=60:threads=1:colorprim=bt709:transfer=bt709:colormatrix=bt709 -movflags +faststart %s",W,H,60/st,ac>8?av[8]:"medium",ac>7?av[7]:"16",out.c_str());P=popen(c,"w");}
  f S=H/1080.f;for(int i:FL){r.frame(g.fr,i,ac>9?atoi(av[9]):1,o);const double*T=&tx[i*5];int aw=ai[0],ah=ai[1];const int*gl=&ai[2]; // 12 glyphs (0-9 : UTC) then names: x,y,w triplets
    int h=(int)T[0],m=(int)T[1];int seq[6]={h/10,h%10,10,m/10,m%10,11};f x=84;for(int k=0;k<6;k++){const int*q=gl+seq[k]*4;text(o,W,H,atl,aw,ah,q[0],q[1],q[2],(int)lroundf(x*S),(int)lroundf(952*S),(f)T[2],S);x+=q[3];}
    if(T[4]>0){const int*q=gl+(12+(int)T[3])*4;text(o,W,H,atl,aw,ah,q[0],q[1],q[2],(int)lroundf(84*S),(int)lroundf(884*S),(f)T[4],S);}
    if(vid){if(fwrite(o.data(),1,o.size(),P)!=o.size())return 2;}else{char b[300];snprintf(b,300,out.c_str(),i);FILE*Q=fopen(b,"wb");fprintf(Q,"P6 %d %d 255\n",W,H);fwrite(o.data(),1,o.size(),Q);fclose(Q);}}
  if(P)return pclose(P);return 0;}
