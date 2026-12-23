// Offline sunset sky bake: single-scatter atmosphere + raymarched clouds. Output: float RGB raw
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <omp.h>
typedef struct{float x,y,z;}v3;
static v3 V(float a,float b,float c){v3 r={a,b,c};return r;}
static v3 add(v3 a,v3 b){return V(a.x+b.x,a.y+b.y,a.z+b.z);} static v3 mul(v3 a,float s){return V(a.x*s,a.y*s,a.z*s);}
static float dot(v3 a,v3 b){return a.x*b.x+a.y*b.y+a.z*b.z;} static v3 mm(v3 a,v3 b){return V(a.x*b.x,a.y*b.y,a.z*b.z);}
static float cl(float x,float a,float b){return x<a?a:x>b?b:x;} static float ss(float a,float b,float x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
#define N 128
static float *tex,*det;
static unsigned h3(int x,int y,int z,int s){unsigned h=x*374761393u+y*668265263u+z*2147483647u+s*1274126177u;h=(h^(h>>13))*1274126177u;h^=h>>16;h*=2246822519u;return h^(h>>13);}
static float hf(int x,int y,int z,int s){return (h3(x,y,z,s)&0xffffff)/16777216.f;}
static float vn(float x,float y,float z,int per,int s){int i=floorf(x),j=floorf(y),k=floorf(z);float a=x-i,b=y-j,c=z-k;a=a*a*a*(a*(a*6-15)+10);b=b*b*b*(b*(b*6-15)+10);c=c*c*c*(c*(c*6-15)+10);
#define H(I,J,K) hf(((i+I)%per+per)%per,((j+J)%per+per)%per,((k+K)%per+per)%per,s)
 float x0=H(0,0,0)*(1-a)+H(1,0,0)*a,x1=H(0,1,0)*(1-a)+H(1,1,0)*a,x2=H(0,0,1)*(1-a)+H(1,0,1)*a,x3=H(0,1,1)*(1-a)+H(1,1,1)*a;
 return (x0*(1-b)+x1*b)*(1-c)+(x2*(1-b)+x3*b)*c;}
static float wor(float x,float y,float z,int per,int s){int i=floorf(x),j=floorf(y),k=floorf(z);float m=9;for(int a=-1;a<2;a++)for(int b=-1;b<2;b++)for(int c=-1;c<2;c++){int X=((i+a)%per+per)%per,Y=((j+b)%per+per)%per,Z=((k+c)%per+per)%per;float dx=i+a+hf(X,Y,Z,s)-x,dy=j+b+hf(X,Y,Z,s+1)-y,dz=k+c+hf(X,Y,Z,s+2)-z;float d=dx*dx+dy*dy+dz*dz;if(d<m)m=d;}return 1-cl(sqrtf(m),0,1);}
static float smp(float*t,float x,float y,float z){x-=floorf(x);y-=floorf(y);z-=floorf(z);x*=N;y*=N;z*=N;int i=x,j=y,k=z;float a=x-i,b=y-j,c=z-k;i&=N-1;j&=N-1;k&=N-1;int I=(i+1)&(N-1),J=(j+1)&(N-1),K=(k+1)&(N-1);
#define T(p,q,r) t[(((r)*N)+(q))*N+(p)]
 return ((T(i,j,k)*(1-a)+T(I,j,k)*a)*(1-b)+(T(i,J,k)*(1-a)+T(I,J,k)*a)*b)*(1-c)+((T(i,j,K)*(1-a)+T(I,j,K)*a)*(1-b)+(T(i,J,K)*(1-a)+T(I,J,K)*a)*b)*c;}
#define RE 6360e3f
static const v3 BR={5.8e-6f,13.5e-6f,33.1e-6f}; static const float BM=7.5e-6f; static const v3 BO={0.65e-6f,1.88e-6f,0.085e-6f};
static float atmExit(v3 o,v3 d,float R){float b=dot(o,d),c=dot(o,o)-R*R;float q=b*b-c;return q<0?-1:-b+sqrtf(q);}
static v3 trans(v3 p,v3 d){float L=atmExit(p,d,RE+80e3f);int n=24;float r=0,m=0,o=0;for(int i=0;i<n;i++){float a=(i+.5f)/n;a=a*a;float da=(powf((i+1.f)/n,2)-powf((float)i/n,2))*L;v3 q=add(p,mul(d,a*L));float h=sqrtf(dot(q,q))-RE;if(h<0)h=0;r+=expf(-h/8000)*da;m+=expf(-h/1200)*da;o+=fmaxf(0,1-fabsf(h-25e3f)/15e3f)*da;}
 return V(expf(-(BR.x*r+BM*1.1f*m+BO.x*o)),expf(-(BR.y*r+BM*1.1f*m+BO.y*o)),expf(-(BR.z*r+BM*1.1f*m+BO.z*o)));}
static v3 S,SL; 
static float hg(float c,float g){return (1-g*g)/(12.566f*powf(1+g*g-2*g*c,1.5f));}
static v3 sky(v3 d){v3 o=V(0,RE+60,0);v3 dd=d;if(dd.y<.002f)dd.y=.002f;float L=atmExit(o,dd,RE+80e3f);int n=40;v3 c=V(0,0,0);float r=0,m=0,oz=0;float mu=dot(d,S);float pr=.0597f*(1+mu*mu),pm=hg(mu,.80f)*.9f+hg(mu,.2f)*.1f;
 for(int i=0;i<n;i++){float a0=powf((float)i/n,2)*L,a1=powf((i+1.f)/n,2)*L,da=a1-a0;v3 q=add(o,mul(dd,(a0+a1)*.5f));float h=sqrtf(dot(q,q))-RE;float hr=expf(-h/8000)*da,hm=expf(-h/1200)*da;r+=hr*.5f;m+=hm*.5f;oz+=fmaxf(0,1-fabsf(h-25e3f)/15e3f)*da*.5f;
  v3 T=trans(q,SL);v3 A=V(expf(-(BR.x*r+BM*1.1f*m+BO.x*oz)),expf(-(BR.y*r+BM*1.1f*m+BO.y*oz)),expf(-(BR.z*r+BM*1.1f*m+BO.z*oz)));r+=hr*.5f;m+=hm*.5f;oz+=fmaxf(0,1-fabsf(h-25e3f)/15e3f)*da*.5f;
  v3 ms=V(.030f,.036f,.050f); // cheap multiple scattering floor
  c.x+=A.x*((T.x*pr+ms.x*.33f)*BR.x*hr+(T.x*pm+ms.x*.1f)*BM*hm);c.y+=A.y*((T.y*pr+ms.y*.33f)*BR.y*hr+(T.y*pm+ms.y*.1f)*BM*hm);c.z+=A.z*((T.z*pr+ms.z*.33f)*BR.z*hr+(T.z*pm+ms.z*.1f)*BM*hm);}
 return mul(c,20);}
static float B0=1500,B1=3300;
static float dens(v3 p,int lod){float h=(p.y-B0)/(B1-B0);if(h<0||h>1)return 0;float cov=smp(tex,p.x/26000+.13f,.37f,p.z/26000+.61f);cov=ss(.36f,.60f,cov);
 float az=atan2f(p.x,p.z),sa=atan2f(S.x,S.z);float gap=expf(-powf((az-sa-.02f)/.20f,2));cov*=1-.55f*gap; if(cov<.02f)return 0;
 float base=smp(tex,p.x/7200,p.y/5200,p.z/7200);float prof=ss(0,.12f,h)*ss(1,.35f+.4f*cov,h);
 float d=base*prof-(1-cov*.62f);if(d<=0)return 0;d=cl(d*3.2f,0,1); if(!lod){float e=smp(det,p.x/1500,p.y/1500,p.z/1500);d-=(1-e)*.42f*(1-d);if(d<0)d=0;}
 return d*.011f;}
int main(int c,char**a){int W=atoi(a[1]),Hh=atoi(a[2]);float sel=5.2f*M_PI/180,saz=9*M_PI/180;S=V(cosf(sel)*sinf(saz),sinf(sel),cosf(sel)*cosf(saz));
 tex=malloc(4*N*N*N);det=malloc(4*N*N*N);
 #pragma omp parallel for
 for(int k=0;k<N;k++)for(int j=0;j<N;j++)for(int i=0;i<N;i++){float x=i/(float)N,y=j/(float)N,z=k/(float)N;float p=0,am=.5f;for(int o=0;o<5;o++){int f=4<<o;p+=am*vn(x*f,y*f,z*f,f,o);am*=.5f;}
  float w=.6f*wor(x*4,y*4,z*4,4,11)+.28f*wor(x*8,y*8,z*8,8,12)+.12f*wor(x*16,y*16,z*16,16,13);tex[(k*N+j)*N+i]=cl(p*.55f+w*.62f,0,1.2f);
  det[(k*N+j)*N+i]=.55f*wor(x*8,y*8,z*8,8,21)+.3f*wor(x*16,y*16,z*16,16,22)+.15f*wor(x*32,y*32,z*32,32,23);}
 float*o=malloc(12L*W*Hh);SL=V(cosf(.036f)*sinf(saz),sinf(.036f),cosf(.036f)*cosf(saz));v3 sunT=trans(V(0,RE+2400,0),SL);sunT=mul(sunT,20*1.35f);
 v3 amT=sky(V(0,.95f,.3f)),amH=sky(V(.0f,.12f,1));v3 amb=add(mul(amT,1.3f),mul(amH,.25f));
 #pragma omp parallel for schedule(dynamic,4)
 for(int y=0;y<Hh;y++){float v=(y+.5f)/Hh;float el=v*v*M_PI/2;for(int x=0;x<W;x++){float az=((x+.5f)/W-.5f)*M_PI;v3 d=V(cosf(el)*sinf(az),sinf(el),cosf(el)*cosf(az));v3 bg=sky(d);float mu=dot(d,S);
   // cirrus sheet
   {float t=8200/(d.y+.035f);float px=d.x*t,pz=d.z*t;float w=smp(tex,px/60000,.1f,pz/60000);float s=smp(tex,(px*.8f+pz*.3f)/42000+w*.25f,.71f,(pz*.9f-px*.5f)/9000+w*.4f);float s2=smp(tex,(px+pz*.4f)/14000+w*.6f,.33f,(pz-px*.5f)/3600);float q=ss(.52f,.95f,s*.75f+s2*.25f)*ss(.40f,.62f,w)*.55f*ss(.0f,.10f,d.y);
    float ph=.35f+hg(mu,.75f)*2.2f;v3 cc=add(mm(V(1.0f,.62f,.40f),mul(sunT,.055f*ph)),mul(amb,.35f));bg=add(mul(bg,1-q),mul(cc,q));}
   v3 col=V(0,0,0);float T=1;if(d.y>.012f){float t0=B0/d.y,t1=B1/d.y;/*flat*/ if(t0<75000){if(t1>t0+16000)t1=t0+16000;int n=110;float dt=(t1-t0)/n;float jit=hf(x,y,3,7);float wd=0,wt=0;float ph=.55f*hg(mu,.72f)+.45f*hg(mu,-.1f);
     for(int i=0;i<n&&T>.01f;i++){float t=t0+(i+jit)*dt;v3 p=mul(d,t);float s=dens(p,0);if(s<=0)continue;float od=0;float ls=90;for(int k=0;k<7;k++){v3 q=add(p,mul(S,ls));od+=dens(q,k>3)*ls*.9f;ls*=1.75f;}
      float h=(p.y-B0)/(B1-B0);float bz=expf(-od)+.28f*expf(-od*.28f)+.10f*expf(-od*.08f);float pw=1-.6f*expf(-s*dt*2);
      v3 L=add(mul(sunT,bz*ph*pw*1.5f),mul(amb,.26f+.5f*h));float a1=expf(-s*dt);col=add(col,mul(L,T*(1-a1)));wd+=t*T*(1-a1);wt+=T*(1-a1);T*=a1;}
     if(wt>0){float D=wd/wt;float f=1-expf(-D/42000);v3 c0=mul(col,1/(1-T+1e-5f));c0=add(mul(c0,1-f),mul(bg,f));col=mul(c0,1-T);float fd=1-ss(38000,74000,t0);col=mul(col,fd);T=1-(1-T)*fd;}
   }}
   v3 r=add(mul(bg,T),col);float*q=o+3L*((long)(Hh-1-y)*W+x);q[0]=r.x;q[1]=r.y;q[2]=r.z;}}
 fwrite(o,12L*W,Hh,stdout);return 0;}
