// rt.cpp - small ray tracer for "Can you tell what's inside a present by shaking it?"
// Embree for ray casting, Open Image Denoise for the last bit of noise. CPU only.
// rt plate OUT            -> renders the out-of-focus lab once (backdrop + reflections)
// rt frames TIMELINE A B STEP [w h spp] > raw rgb24
#include "models.h"
#include <OpenImageDenoise/oidn.h>
#include <thread>
#include <atomic>
#include <map>
#include <sstream>
#include <fstream>
#include <chrono>
static const float PI=3.14159265f;
struct Rng{uint32_t s;Rng(uint32_t a):s(hsh(a)|1){}float f(){s^=s<<13;s^=s>>17;s^=s<<5;return (s>>8)*(1.f/16777216);}};
struct Inst{int obj;V p0,p1;Q q0,q1;int tag;V tint;unsigned mask;};
static vector<Inst> I;static RTCScene top;
enum{MK_ALL=1,MK_WRAP=2,MK_NOSH=4};
struct Light{V c,u,v,e;V n;float A;bool ro=false;};static vector<Light> L;
static bool plateMode=false;
struct Img{int w=0,h=0;vector<V>d;V at(float x,float y)const{x=cl(x,0,w-1.001f);y=cl(y,0,h-1.001f);int i=x,j=y;float u=x-i,v=y-j;const V*a=&d[j*w+i];return (a[0]*(1-u)+a[1]*u)*(1-v)+(a[w]*(1-u)+a[w+1]*u)*v;}};
static Img plate[4],env[4],P,E,E2,EI; // current mix; E2: blurred env, EI: irradiance
static const float CZ=-1.9f,CX0=-2.7f,CX1=2.7f,CY0=-1.05f,CY1=2.0f; // backdrop card
static V envAt(const Img&m,V d){float u=atan2f(d.x,-d.z)/(2*PI)+.5f,v=acosf(cl(d.y,-1,1))/PI;return m.at(u*m.w-.5f,v*m.h-.5f);}
// ---- per-frame state seen by the materials ----
static float gFilm=0,gScan=-1; // gScan: height in box space; above it the paper is see-through
static int gGlyph[2][10];static float gFlip[10];static float gLampG=0,gLampR=0,gBulb[3]={1,1,1},gT=0;
static vector<unsigned char> glyph;static const int GW=96,GHH=150,GN_=40;
struct Surf{V alb;float ro=.5f,me=0,f0=.04f,sheen=0;V n;V emi=V(0);float wrap=0;float op=1;};
static float star(float x,float y,float r,float k){float a=atan2f(x,y),l=sqrtf(x*x+y*y);float t=2*PI/5;a=fabsf(fmodf(a+4*PI+t/2,t)-t/2);float rr=r*k/(cosf(a)*k+0*sinf(a));(void)rr;V A(0,r,0),B(r*k*sinf(t/2),r*k*cosf(t/2),0);V p(l*sinf(a),l*cosf(a),0);V e=B-A,q=p-A;return (e.x*q.y-e.y*q.x)/len(e);} // >0 outside
static void faceuv(V p,V n,float&u,float&v,int&f){V a(fabsf(n.x),fabsf(n.y),fabsf(n.z));if(a.y>a.x&&a.y>a.z){u=p.x;v=p.z;f=n.y>0?0:1;}else if(a.x>a.z){u=p.z;v=p.y;f=n.x>0?2:3;}else{u=p.x;v=p.y;f=n.z>0?4:5;}}
static float wrapPat(V p,V n,float&foil){float u,v;int f;faceuv(p,n,u,v,f);float s=.041f;float r=floorf(v/s+.5f);float U_=u/s+((int)r&1?.5f:0);float cu=U_-floorf(U_+.5f),cv=v/s-r;float a=h1(floorf(U_+.5f),r,f)*6.28f;float x=cu*cosf(a)-cv*sinf(a),y=cu*sinf(a)+cv*cosf(a);float d=star(x,y,.27f,.42f);foil=ss(.02f,-.02f,d);float U2=U_+.5f,cu2=U2-floorf(U2+.5f);float d2=sqrtf(cu2*cu2+cv*cv)-.045f;foil=max(foil,ss(.02f,-.02f,d2));return foil;}
static V hue(int k){static const V c[]={V(.62f,.025f,.02f),V(.02f,.13f,.52f),V(.86f,.55f,.02f),V(.03f,.36f,.10f),V(.85f,.85f,.82f),V(.90f,.24f,.02f)};return c[((k%6)+6)%6];}
static Surf evalMat(const Mesh&m,const Inst&in,V p,V n,V uv,V wp,float pw){ // p,n: object space
 Surf s;s.n=n;s.alb=m.tint;switch(m.mat){
 case M_WRAP:{float g;wrapPat(p,n,g);s.alb=mix(V(.50f,.012f,.016f),V(.95f,.62f,.22f),g);s.me=g*.9f;s.ro=mixf(.13f,.24f,g);s.f0=.055f;V w=(vng(p*16)+vng(p*38)*.5f)*.016f;/* folded end flaps */float k=0;if(fabsf(n.x)>.7f){float a=fabsf(p.z)*.71f,b=p.y+.012f;k=ss(.0016f,0,fabsf(b-a*.62f))*.35f;}if(fabsf(n.y)>.7f)k=ss(.0012f,0,fabsf(p.z-.052f))*.25f*(n.y<0);w.y+=k;s.n=norm(n+w);break;}
 case M_RIB:{float st=sinf((fabsf(n.y)>.6f&&fabsf(p.z)>.02f?p.x:fabsf(n.y)>.6f?p.z:p.x+p.z)*5200)*.5f+.5f;s.alb=m.tint*(.86f+.14f*st);s.ro=.33f;s.f0=.10f;s.sheen=.35f;V w=vng(p*30)*.03f;s.n=norm(n+w);break;}
 case M_CHROME:s.alb=V(.80f,.81f,.83f);s.me=1;s.ro=.10f;break;
 case M_BRASS:s.alb=V(.89f,.62f,.27f);s.me=1;s.ro=.15f+.10f*vn(p*60);break;
 case M_ENAMEL:{s.ro=.20f;s.f0=.05f;s.n=norm(n+vng(p*140)*.004f+vng(p*18)*.006f);break;}
 case M_DARK:s.ro=.38f;s.n=norm(n+vng(p*400)*.02f);break;
 case M_HAZ:{float t=(p.x+p.y)/.044f;t-=floorf(t);s.alb=t<.5f?V(.86f,.50f,.02f):V(.02f);s.ro=.4f;break;}
 case M_RUBBER:s.ro=.55f;break;
 case M_KNIT:{ // stitches in tube coordinates
  float a=uv.x*30,b=uv.y*52;float c=a-floorf(a)-.5f;float y=b+fabsf(c)*1.1f;float d=y-floorf(y)-.5f;float hx=c>0?1.f:-1.f;float h=(1-4*c*c);(void)h;float band=ss(.23f,.24f,uv.y)*ss(.40f,.39f,uv.y);float zig=fabsf(fmodf(uv.x*12,1.f)-.5f)*2;bool sn=band>.5f&&fabsf((uv.y-.315f)/.075f)<fabsf(zig)*.8f;s.alb=sn?V(.84f,.82f,.76f):m.tint;s.alb=s.alb*(.55f+.45f*ss(.5f,.1f,fabsf(d))*ss(.5f,.32f,fabsf(c))+.12f);V t=norm(cross(V(0,1,0),n)),bt=cross(n,t);s.n=norm(n+t*(hx*.35f*(fabsf(c)*2-.5f))+bt*(d*.8f)+vng(p*900)*.05f);s.ro=.9f;s.f0=.02f;s.sheen=.6f;break;}
 case M_FUR:{float f=vn(p*420)*.6f+vn(p*160)*.4f;s.alb=m.tint*(.72f+.40f*f);s.n=norm(n+vng(p*420)*.10f+vng(p*160)*.16f);s.ro=1;s.f0=.0f;s.sheen=.5f;s.wrap=.35f;break;}
 case M_FELT:{float f=vn(p*600);s.alb=m.tint*(.85f+.3f*f);s.n=norm(n+vng(p*600)*.05f+vng(p*60)*.04f);s.ro=.95f;s.f0=.02f;s.sheen=.5f;break;}
 case M_BENCH:{float t=vn(V(p.x*4,p.z*4,0));s.alb=V(.018f,.022f,.024f)*(1+.3f*t);s.ro=.12f+.06f*vn(V(p.x*9,p.z*9,3))+.03f*vn(V(p.x*130,p.z*130,3));s.f0=.045f;break;}
 case M_CERAMIC:{s.alb=V(.80f,.78f,.73f);float r=sqrtf(p.x*p.x+p.z*p.z);if(r>.0405f&&p.x<.040f+.1f){float a=atan2f(p.z,p.x)*.041f,st=.0215f;float U_=a/st;float cu=U_-floorf(U_+.5f),cv=(p.y)/st;float d=1;for(int k=-1;k<=1;k+=2)d=min(d,star((cu),(cv-k*.75f)*1.f,.34f,.45f));float cu2=cu>0?cu-.5f:cu+.5f;d=min(d,star(cu2,cv,.34f,.45f));if(fabsf(cv)<1.4f&&d<0)s.alb=V(.62f,.03f,.03f);if(fabsf(fabsf(p.y)-.0385f)<.0022f)s.alb=V(.05f,.26f,.14f);}s.ro=.09f;s.f0=.05f;break;}
 case M_SOCK:{int k=in.tag%3;V c0=k==0?V(.70f,.05f,.05f):k==1?V(.05f,.25f,.15f):V(.08f,.13f,.38f),c1=k==1?V(.80f,.12f,.08f):V(.85f,.80f,.70f);float x=p.x;float sw=x/.0125f;sw-=floorf(sw);s.alb=m.tint.x>1.5f?c1:(sw<.5f?c0:c1);float a=atan2f(p.z,p.y);float r=sqrtf(p.y*p.y+p.z*p.z);if(fabsf(x)>.036f){float sp=fmodf(r*170+a/(2*PI)+4,1.f);s.alb=c0*(sp<.22f?.25f:1.f);s.n=norm(n+V(0,(sp-.5f)*.9f,0));}else{float rb=sinf(a*70);s.alb=s.alb*(.84f+.16f*rb);V t(0,-sinf(a),cosf(a));s.n=norm(n+t*(cosf(a*70)*.30f)+vng(p*700)*.05f);}s.ro=.95f;s.f0=.02f;s.sheen=.5f;break;}
 case M_COVER:{s.alb=V(.03f,.22f,.50f);if(fabsf(n.y)>.7f){float x=p.x,z=p.z;float bx=fabsf(fabsf(x)-.088f),bz=fabsf(fabsf(z)-.056f);bool fr=(bx<.0009f&&fabsf(z)<.057f)||(bz<.0009f&&fabsf(x)<.089f);float d=star(z*n.y,-(x+.0f),.030f,.42f);bool g=fr||(d<0&&d>-.0022f)||fabsf(sqrtf(x*x+z*z)-.040f)<.0009f;if(g){s.alb=V(.95f,.66f,.26f);s.me=.9f;}}s.ro=.35f;s.n=norm(n+vng(p*500)*.05f);break;}
 case M_PAGES:s.alb=V(.80f,.72f,.55f)*(.78f+.22f*vn(V(p.x*8,p.y*2600,p.z*8)));s.ro=.9f;break;
 case M_PUZ:{int k=in.tag;s.alb=V(.72f,.62f,.46f);if(n.y>.5f){float gx=k%10,gz=k/10;V q((gx+p.x/.018f+.5f)/10,(gz+p.z/.018f+.5f)/8,0);float h=.45f+.12f*sinf(q.x*7);V sky=mix(V(.10f,.34f,.85f),V(1.f,.48f,.28f),ss(.0f,.5f,q.y));s.alb=q.y>h?V(.80f,.86f,.92f)*(.85f+.2f*vn(q*30)):sky;float tx=fabsf(fmodf(q.x*4,1.f)-.5f);if(q.y>h-.28f&&q.y<h+.12f&&tx<(q.y-h+.28f)*.55f)s.alb=V(.05f,.45f,.18f);float mo=len(q-V(.75f,.16f,0));if(mo<.09f)s.alb=V(.95f,.88f,.60f);s.ro=.22f;}else s.ro=.8f;break;}
 case M_ABS:s.alb=hue(in.tag);s.ro=.14f;s.f0=.05f;break;
 case M_HPHONE:s.alb=V(.55f,.56f,.58f);s.me=.6f;s.ro=.27f;break;
 case M_CUSH:s.alb=V(.035f,.03f,.03f);s.ro=.55f;s.n=norm(n+vng(p*300)*.05f);break;
 case M_WAX:s.ro=.30f;s.f0=.045f;s.wrap=.5f;s.n=norm(n+vng(p*60)*.02f);break;
 case M_WICK:s.alb=V(.70f,.66f,.58f);s.ro=.9f;break;
 case M_CHOC:s.ro=.24f;s.f0=.05f;s.n=norm(n+vng(p*160)*.03f);break;
 case M_GOLDF:s.alb=V(.95f,.66f,.26f);s.me=1;s.ro=.24f;s.n=norm(n+vng(p*220)*.05f);break;
 case M_EDGE:s.ro=.4f;s.alb=m.tint;break;
 case M_KRAFT:s.alb=V(.50f,.33f,.17f);s.ro=.7f;break;
 case M_TISSUE:s.ro=.7f;s.wrap=.45f;s.f0=.03f;s.sheen=.15f;break;
 case M_FILM:s.alb=m.tint;s.ro=.05f;s.op=.07f;break;
 case M_CREAM:s.ro=.3f;break;
 case M_EYE:{s.alb=V(.86f,.83f,.74f);float r=sqrtf(uv.y);(void)r;float a=uv.x*40;a-=floorf(a);if(uv.y<.13f&&uv.y>.04f&&fabsf(a-.5f)<.09f)s.alb=V(.05f);s.ro=.12f;break;}
 case M_PUPIL:s.alb=V(.012f);s.ro=.10f;s.f0=.05f;break;
 case M_BULB:{int g=in.tag%3;static const V c[3]={V(1.f,.50f,.16f),V(1.f,.56f,.20f),V(1.f,.44f,.12f)};s.emi=c[g]*(13.f*gBulb[g]+.35f);s.alb=c[g]*.5f;s.ro=.1f;break;}
 case M_LAMPG:s.alb=V(.03f,.30f,.08f);s.emi=V(.08f,1.f,.20f)*(9*gLampG);s.ro=.1f;break;
 case M_LAMPR:s.alb=V(.35f,.02f,.02f);s.emi=V(1.f,.05f,.03f)*(9*gLampR);s.ro=.1f;break;
 case M_GLOWLINE:s.emi=V(.35f,1.f,.75f)*7;break;
 case M_FLAP:{ // split-flap board, 10 cells
  float x=uv.x*10;int c=min((int)x,9);x-=c;float y=1-uv.y;float mx=.045f,my=.07f;s.ro=.75f;s.f0=.006f;s.alb=V(.0015f);float u=(x-mx)/(1-2*mx),v=(y-my)/(1-2*my);
  if(u>0&&u<1&&v>0&&v<1){bool gap=fabsf(v-.5f)<.010f;float fl=gFlip[c];int g=gGlyph[0][c];float vv=v,sh=1;bool topf=v<.5f;float k;
   if(fl<=0||fl>=1){g=gGlyph[fl>=1?1:0][c];}
   else if(topf){k=fl<.5f?cosf(fl*PI):0;float yy=(.5f-v)/max(k,1e-3f);if(fl<.5f&&yy<.5f){g=gGlyph[0][c];vv=.5f-yy;sh=.45f+.55f*k;}else g=gGlyph[1][c];}
   else{k=fl>.5f?-cosf(fl*PI):0;float yy=(v-.5f)/max(k,1e-3f);if(fl>.5f&&yy<.5f){g=gGlyph[1][c];vv=.5f+yy;sh=.55f+.45f*k;}else g=gGlyph[0][c];}
   float gx=u*(GW-1),gy=vv*(GHH-1);int ix=gx,iy=gy;float fx=gx-ix,fy=gy-iy;auto G=[&](int a,int b){return glyph[(size_t)g*GW*GHH+min(b,GHH-1)*GW+min(a,GW-1)]/255.f;};float a=(G(ix,iy)*(1-fx)+G(ix+1,iy)*fx)*(1-fy)+(G(ix,iy+1)*(1-fx)+G(ix+1,iy+1)*fx)*fy;
   s.alb=mix(V(.022f,.020f,.019f)*(topf?1.5f:.8f),V(.93f,.86f,.68f),a)*sh;s.emi=V(.93f,.80f,.55f)*(a*.55f*sh);if(gap){s.alb=V(.002f);s.emi=V(0);}}
  break;}
 // ---- the lab behind (out of focus) ----
 case M_TILE:{float u,v;int f;faceuv(p,n,u,v,f);float a=u/.15f,b=v/.15f;a-=floorf(a);b-=floorf(b);bool g=a<.05f||b<.05f;s.alb=g?V(.20f,.22f,.21f):m.tint*(.9f+.2f*h1(floorf(u/.15f),floorf(v/.15f)));s.ro=g?.8f:.2f;break;}
 case M_NIGHT:{s.alb=V(0);s.emi=mix(V(.02f,.05f,.13f),V(.05f,.08f,.17f),ss(2.2f,.6f,p.y))*1.3f;float k=vn(p*26);if(k>.86f)s.emi+=V(.25f);break;}
 case M_SCREEN:s.alb=V(.01f);s.emi=m.tint;break;
 case M_GLASSY:s.alb=m.tint;s.ro=.08f;s.f0=.06f;break;
 case M_WOOD:s.alb=V(.25f,.13f,.06f)*(.7f+.6f*vn(V(p.x*3,p.y*40,p.z*40)));s.ro=.4f;break;
 case M_GREEN:s.alb=V(.02f,.085f,.035f)*(.5f+1.2f*vn(p*55));s.n=norm(n+vng(p*50)*.3f);s.ro=.8f;break;
 default:break;}
 (void)wp;(void)pw;return s;}
struct Hit{bool ok;float t;V p,n,gn;const Mesh*m;const Inst*in;V op,on;V uv;Q q;};
static inline void setray(RTCRayHit&r,V o,V d,float tn,float tf,float time,unsigned mask){r.ray.org_x=o.x;r.ray.org_y=o.y;r.ray.org_z=o.z;r.ray.dir_x=d.x;r.ray.dir_y=d.y;r.ray.dir_z=d.z;r.ray.tnear=tn;r.ray.tfar=tf;r.ray.time=time;r.ray.mask=mask;r.ray.flags=0;r.ray.id=0;r.hit.geomID=RTC_INVALID_GEOMETRY_ID;r.hit.instID[0]=RTC_INVALID_GEOMETRY_ID;}
static bool cast(V o,V d,float tn,float tf,float time,unsigned mask,Hit&h){RTCRayHit r;setray(r,o,d,tn,tf,time,mask);rtcIntersect1(top,&r,nullptr);if(r.hit.geomID==RTC_INVALID_GEOMETRY_ID)return false;
 const Inst&in=I[r.hit.instID[0]];const Mesh&m=objs[in.obj]->m[r.hit.geomID];const uint32_t*t=&m.i[r.hit.primID*3];float u=r.hit.u,v=r.hit.v,w=1-u-v;h.t=r.ray.tfar;h.p=o+d*h.t;h.m=&m;h.in=&in;h.op=m.p[t[0]]*w+m.p[t[1]]*u+m.p[t[2]]*v;h.on=norm(m.n[t[0]]*w+m.n[t[1]]*u+m.n[t[2]]*v);h.uv=m.t[t[0]]*w+m.t[t[1]]*u+m.t[t[2]]*v;h.q=nlerp(in.q0,in.q1,time);V g=norm(cross(m.p[t[1]]-m.p[t[0]],m.p[t[2]]-m.p[t[0]]));h.gn=rot(h.q,g);h.ok=true;return true;}
static inline bool filmAt(V op){return gFilm>0&&op.y>gScan;}
static bool occl(V p,V d,float tf,float time){RTCRayHit r;unsigned mk=MK_ALL|(gFilm>0&&gScan<=-1?0:MK_WRAP);
 if(!(gFilm>0&&gScan>-1)){RTCRay a;setray(r,p,d,.0002f,tf,time,mk);a=r.ray;rtcOccluded1(top,&a,nullptr);return a.tfar<0;}
 float tn=.0002f;for(int k=0;k<6;k++){Hit h;if(!cast(p,d,tn,tf,time,mk,h))return false;if(objs[h.in->obj]&&h.in->tag==0&&(h.m->mat==M_WRAP||(h.m->mat==M_RIB&&h.in->obj==O_RIB))&&filmAt(h.op)){tn=h.t+.0002f;continue;}return true;}return true;}
static inline float ggx(float nh,float a){float a2=a*a,d=nh*nh*(a2-1)+1;return a2/(PI*d*d);}
static inline float smv(float nv,float nl,float a){float a2=a*a;return .5f/(nl*sqrtf(nv*nv*(1-a2)+a2)+nv*sqrtf(nl*nl*(1-a2)+a2)+1e-6f);}
static inline V fres(V f,float c){float k=1-c;k=k*k*k*k*k;return f+(V(1)-f)*k;}
static bool lightHit(V o,V d,float tmax,V&e){bool h=false;for(auto&l:L){float dn=dot(d,l.n);if(dn>-1e-4f)continue;float t=dot(l.c-o,l.n)/dn;if(t<0||t>tmax)continue;V q=o+d*t-l.c;float a=dot(q,l.u)/dot(l.u,l.u),b=dot(q,l.v)/dot(l.v,l.v);if(fabsf(a)<1&&fabsf(b)<1){float ed=ss(1.f,.80f,fabsf(a))*ss(1.f,.80f,fabsf(b));e=l.e*(.25f+.75f*ed);tmax=t;h=true;}}return h;}
static V lampGlow(V p,V n){V c(0);if(gLampG>.01f||gLampR>.01f)for(int s=-1;s<=1;s+=2){V d=V(s*.310f,.558f,-.10f)-p;float l=dot(d,d)+.003f;float k=max(0.f,dot(n,d)/sqrtf(l))/l*.0040f;c+=(V(.08f,1.f,.20f)*gLampG+V(1.f,.05f,.03f)*gLampR)*k;}return c;}
static V direct(const Light&l,V p,const Surf&s,V v,V f0,float time,float r1,float r2,bool spec){V q=l.c+l.u*(2*r1-1)+l.v*(2*r2-1);V d=q-p;float D2=dot(d,d),D=sqrtf(D2);d=d/D;float nl=dot(s.n,d);float wn=s.wrap>0?max(0.f,(nl+s.wrap)/((1+s.wrap)*(1+s.wrap))):nl;if(wn<=0)return V(0);float cl_=-dot(d,l.n);if(cl_<=0)return V(0);V E=l.e*(cl_*l.A/D2);V f=s.alb*((1-s.me)/PI)*wn;if(spec&&nl>0){float a=s.ro*s.ro;V h=norm(d+v);float nv=max(1e-3f,dot(s.n,v));f+=fres(f0,max(0.f,dot(h,v)))*(ggx(max(0.f,dot(s.n,h)),a)*smv(nv,nl,a)*nl);}V c=E*f;if(max(c.x,max(c.y,c.z))<1e-5f)return V(0);if(occl(p,d,D-.001f,time))return V(0);return c;}
static V cosdir(V n,float a,float b){float r=sqrtf(a),f=2*PI*b;V u=norm(fabsf(n.x)<.7f?cross(n,V(1,0,0)):cross(n,V(0,1,0))),w=cross(n,u);return norm(u*(r*cosf(f))+w*(r*sinf(f))+n*sqrtf(max(0.f,1-a)));}
static V backdrop(V o,V d){if(plateMode)return V(.01f,.012f,.015f);if(d.z<-1e-4f){float t=(CZ-o.z)/d.z;V q=o+d*t;float u=(q.x-CX0)/(CX1-CX0),v=(CY1-q.y)/(CY1-CY0);if(u>0&&u<1&&v>0&&v<1)return P.at(u*P.w-.5f,v*P.h-.5f);}return envAt(E,d);}
// light that a secondary ray brings back
static V second(V o,V d,float time,Rng&R,float ro){Hit h;V e;unsigned mk=MK_ALL|MK_NOSH|(gFilm>0&&gScan<=-1?0:MK_WRAP);bool hit=cast(o,d,.0003f,1e3f,time,mk,h);if(lightHit(o,d,hit?h.t:1e3f,e))return e;if(!hit)return envAt(ro>.22f?E2:E,d);
 Surf s=evalMat(*h.m,*h.in,h.op,h.on,h.uv,h.p,0);s.n=norm(rot(h.q,s.n));V g=dot(h.gn,d)>0?-h.gn:h.gn;if(dot(s.n,g)<0)s.n=s.n-g*(2*dot(s.n,g));V p=h.p+g*.0003f;V c=s.emi;V f0=mix(V(s.f0),s.alb,s.me);c+=direct(L[0],p,s,-d,f0,time,R.f(),R.f(),s.ro>.3f);V a=s.alb*(1-s.me);c+=a*envAt(EI,s.n)*.55f;V rd=d-s.n*(2*dot(d,s.n));V le;if(s.me>.3f||s.ro<.3f){V F=fres(f0,max(0.f,-dot(d,s.n)));c+=F*((lightHit(p,rd,1e3f,le)?le:envAt(E2,rd))*.8f);}return c;}
static V minv(V a,float m){float k=max(a.x,max(a.y,a.z));return k>m?a*(m/k):a;}
struct Aov{V a,n;};
static V trace(V o,V d,float time,Rng&R,Aov&A,int si,int spp,V po,V pd){V thr(1),C(0);float tn=.001f;A.a=V(0);A.n=V(0);float aw=1;unsigned mk=MK_ALL|MK_WRAP|MK_NOSH;
 for(int lay=0;lay<30;lay++){Hit h;if(!cast(o,d,tn,1e3f,time,mk,h)){V b=backdrop(po,pd);C+=thr*b;A.a+=V(cl(b.x),cl(b.y),cl(b.z))*aw;return C;}
  int mt=h.m->mat;bool wr=(mt==M_WRAP||(mt==M_RIB&&h.in->obj==O_RIB))&&h.in->tag==0,film=mt==M_FILM||(wr&&filmAt(h.op));V n0=norm(rot(h.q,h.on));V g=dot(h.gn,d)>0?-h.gn:h.gn;
  if(film){V n=dot(n0,d)>0?-n0:n0;float nv=max(.02f,-dot(n,d));float F=.04f+.96f*powf(1-nv,5);F=min(F,.6f);V rd=d-n*(2*dot(d,n));V e;V rl=lightHit(h.p,rd,1e3f,e)?minv(e,2.2f)*.55f:envAt(E,rd);float a=.035f;V col=h.m->tint;
   if(wr){if(mt==M_RIB){a=.13f;col=h.m->tint;}else{float f;wrapPat(h.op,h.on,f);a=.008f+.075f*f;col=mix(V(.75f,.10f,.10f),V(1.f,.75f,.35f),f);float ex=GH.x-fabsf(h.op.x),ey=GH.y-fabsf(h.op.y),ez=GH.z-fabsf(h.op.z);float e1=min(max(ex,ey),min(max(ex,ez),max(ey,ez)));a=max(a,.55f*ss(.0042f,.0014f,e1));if(gScan>-1&&h.op.y-gScan<.0035f){C+=thr*V(.35f,1.f,.75f)*5;}}}
   bool back=dot(h.gn,d)>0;if(back)a*=.35f;V lit=envAt(EI,n)*.8f+L[0].e*(.045f*max(.15f,dot(n,norm(L[0].c-h.p))));C+=thr*(col*lit*a+rl*(F*(back?.35f:1.f)));thr=thr*((1-a)*(1-F*.8f));thr=thr*mix(V(1),V(1.f,.98f,.97f),.5f);A.n+=n*(.04f*aw);A.a+=col*(a*aw);aw*=1-a;tn=h.t+.00015f;continue;}
  Surf s=evalMat(*h.m,*h.in,h.op,h.on,h.uv,h.p,h.t);s.n=norm(rot(h.q,s.n));V sn=dot(n0,g)<0?-1.f:1.f;if(dot(n0,g)<0){s.n=-s.n;}(void)sn;if(dot(s.n,d)>-.02f)s.n=norm(s.n-d*(dot(s.n,d)+.03f));V p=h.p+g*.00025f;V v=-d;V f0=mix(V(s.f0),s.alb,s.me);float nv=max(.02f,dot(s.n,v));V F=fres(f0,nv);if(s.ro>.3f&&s.me<.5f)F=f0+(V(max(min(1-s.ro,f0.x*12),f0.x))-f0)*powf(1-nv,5);
  C+=thr*s.emi;A.n+=s.n*aw;bool sm=s.ro<=.34f||s.me>.5f;V aa=s.me>.5f?mix(V(1),s.alb,.6f):s.alb;A.a+=V(cl(aa.x+s.emi.x),cl(aa.y+s.emi.y),cl(aa.z+s.emi.z))*aw;if(mt==M_BULB||mt==M_GLOWLINE)return C;
  V Lo(0);float kd=1-s.me;
  // stratified light samples
  auto st=[&](int k,float&a,float&b){a=fmodf(R.f()/spp+(si*1.f)/spp+k*.37f,1.f);b=fmodf(R.f()*.5f+si*.6180340f+k*.21f,1.f);};float a,b;
  if(kd>.02f||!sm){for(size_t k=0;k<L.size();k++){if(L[k].ro)continue;if(k&&plateMode&&(int)k!=1+(int)(R.f()*(L.size()-1)))continue;bool hf=!plateMode&&k==1&&spp>1;if(hf&&!(si&1))continue;st(k,a,b);V q=direct(L[k],p,s,v,f0,time,a,b,!sm);Lo+=q*(k&&plateMode?(float)(L.size()-1):hf?2.f:1.f);}
   // bounce + occlusion
   bool hb=!plateMode&&spp>1;st(5,a,b);V bd=cosdir(s.n,a,b);if(!(hb&&(si&1))&&dot(bd,g)>0){Hit q;unsigned m2=MK_ALL|(gFilm>0&&gScan<=-1?0:MK_WRAP);V in;if(cast(p,bd,.0003f,.55f,time,m2,q)){V al=q.m->tint;int mm=q.m->mat;if(mm==M_WRAP)al=V(.5f,.02f,.02f);else if(mm==M_BENCH)al=V(.02f);else if(mm==M_ABS)al=hue(q.in->tag);else if(mm==M_FLAP)al=V(.05f);V qn_=rot(q.q,q.on);if(dot(qn_,bd)>0)qn_=-qn_;in=al*(envAt(EI,qn_)*.6f+L[0].e*(.040f*max(0.f,dot(qn_,norm(L[0].c-q.p)))));if(mm==M_BULB)in=V(1.4f,.7f,.25f);}else in=envAt(E2,bd);Lo+=s.alb*kd*in*(hb?2.f:1.f);}
   if(!plateMode)Lo+=s.alb*(kd/PI)*lampGlow(p,s.n);if(h.in->tint.x>1.5f)Lo+=s.alb*kd*V(1.f,.94f,.84f)*(.30f+.22f*max(0.f,s.n.z));}
  if(h.in->tint.x>1.5f&&s.me>.3f)Lo+=s.alb*s.me*V(1.f,.92f,.75f)*(.10f+.45f*powf(max(0.f,dot(s.n,norm(V(-.35f,.55f,.75f)))),3.f));
  if(s.sheen>0){float k=powf(1-nv,3.f);Lo+=(s.alb*.6f+V(.4f)*.25f)*envAt(EI,s.n)*(k*s.sheen);}
  if(sm){st(7,a,b);float al=s.ro*s.ro;/* GGX half vector */float ph=2*PI*b,ct=sqrtf((1-a)/(1+(al*al-1)*a)),sq=sqrtf(max(0.f,1-ct*ct));V u=norm(fabsf(s.n.x)<.7f?cross(s.n,V(1,0,0)):cross(s.n,V(0,1,0))),w=cross(s.n,u);V hh=norm(u*(sq*cosf(ph))+w*(sq*sinf(ph))+s.n*ct);V rd=d-hh*(2*dot(d,hh));if(dot(rd,g)<=0)rd=rd-g*(2*dot(rd,g));float fm=max(F.x,max(F.y,F.z));float pr=s.me>.4f?1.f:cl(fm*6,.35f,1.f);if(R.f()<pr){V e=minv(second(p,rd,time,R,s.ro),14.f);Lo+=F*e*(1/pr);}}
  else {V rd=d-s.n*(2*dot(d,s.n));Lo+=F*envAt(E2,rd)*(.35f*(1-s.ro));}
  C+=thr*Lo;return C;}
 return C;}
// ---- scene assembly ----
static map<int,int>dummy;
static void mat34(Q q,V p,float*m){V a=rot(q,V(1,0,0)),b=rot(q,V(0,1,0)),c=rot(q,V(0,0,1));float r[12]={a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z,p.x,p.y,p.z};memcpy(m,r,48);}
static void buildTop(){if(top)rtcReleaseScene(top);top=rtcNewScene(dev);rtcSetSceneBuildQuality(top,RTC_BUILD_QUALITY_HIGH);for(size_t k=0;k<I.size();k++){Inst&n=I[k];RTCGeometry g=rtcNewGeometry(dev,RTC_GEOMETRY_TYPE_INSTANCE);rtcSetGeometryInstancedScene(g,objs[n.obj]->sc);bool st=!memcmp(&n.p0,&n.p1,12)&&!memcmp(&n.q0,&n.q1,16);if(!st)rtcSetGeometryTimeStepCount(g,2);float m[12];mat34(n.q0,n.p0,m);rtcSetGeometryTransform(g,0,RTC_FORMAT_FLOAT3X4_COLUMN_MAJOR,m);if(!st){mat34(n.q1,n.p1,m);rtcSetGeometryTransform(g,1,RTC_FORMAT_FLOAT3X4_COLUMN_MAJOR,m);}rtcSetGeometryMask(g,n.mask);rtcCommitGeometry(g);rtcAttachGeometryByID(top,g,k);rtcReleaseGeometry(g);}rtcCommitScene(top);}
static void put(int o,V p,Q q=Q(),int tag=0,unsigned mask=MK_ALL){I.push_back({o,p,p,q,q,tag,V(1),mask});}
static void putm(int o,V p0,Q q0,V p1,Q q1,int tag=0,unsigned mask=MK_ALL){I.push_back({o,p0,p1,q0,q1,tag,V(1),mask});}
struct Cam{V p,t;float fov;float ap;float fd;};
struct Fb{int w,h;vector<V>c,a,n;};
static void render(Fb&f,const Cam&c0,const Cam&c1,int spp,uint32_t seed,bool env_=false,V envo=V(0)){f.c.assign(f.w*f.h,V(0));f.a=f.n=f.c;atomic<int>row(0);auto work=[&](){for(;;){int y0=row.fetch_add(8);if(y0>=f.h)break;for(int y=y0;y<min(y0+8,f.h);y++)for(int x=0;x<f.w;x++){V c(0),a(0),n(0);uint32_t ph=hsh(y*8191u+x*131u+1);float jx=(ph&1023)/1024.f,jy=(ph>>10&1023)/1024.f,jt=(ph>>20&1023)/1024.f;for(int s=0;s<spp;s++){Rng R(ph^(s*0x9E3779B9u)^(seed*77773u));float u=fmodf(jx+s*.7548777f,1.f),v=fmodf(jy+s*.5698403f,1.f),t=fmodf(jt+(s+.5f)/spp,1.f);V o,d,po,pd;
   if(env_){float th=((x+u)/f.w-.5f)*2*PI,fi=(y+v)/f.h*PI;d=V(sinf(th)*sinf(fi),cosf(fi),-cosf(th)*sinf(fi));o=envo;po=o;pd=d;}
   else{V P0=mix(c0.p,c1.p,t),T=mix(c0.t,c1.t,t);V fw=norm(T-P0),rt=norm(cross(fw,V(0,1,0))),up=cross(rt,fw);float h=tanf(mixf(c0.fov,c1.fov,t)*.5f*PI/180);float sx=((x+u)/f.w*2-1)*h*f.w/f.h,sy=(1-(y+v)/f.h*2)*h;d=fw+rt*sx+up*sy;float fd=mixf(c0.fd,c1.fd,t);V fp=P0+d*fd;float r=c0.ap*sqrtf(fmodf(u*7.13f+s*.381966f,1.f)),g=2*PI*fmodf(v*5.7f+s*.7548777f+jt,1.f);o=P0+rt*(r*cosf(g))+up*(r*sinf(g));d=norm(fp-o);po=P0;pd=norm(fp-P0);}
   Aov A;V q=trace(o,d,t,R,A,s,spp,po,pd);if(!(q.x+q.y+q.z<1e9f))q=V(0);c+=minv(q,40.f);a+=A.a;n+=A.n;}
  f.c[y*f.w+x]=c/spp;f.a[y*f.w+x]=a/spp;f.n[y*f.w+x]=n/spp;}}};vector<thread>T;int nt=getenv("NT")?atoi(getenv("NT")):2;for(int i=1;i<nt;i++)T.emplace_back(work);work();for(auto&t:T)t.join();}
static OIDNDevice od;static OIDNFilter ofl;static int ow=0;static OIDNBuffer ob[4];
static void denoise(Fb&f){size_t sz=(size_t)f.w*f.h*12;if(!od){od=oidnNewDevice(OIDN_DEVICE_TYPE_CPU);if(getenv("NT"))oidnSetDeviceInt(od,"numThreads",atoi(getenv("NT")));oidnCommitDevice(od);}
 if(ow!=f.w){ow=f.w;for(int i=0;i<4;i++)ob[i]=oidnNewBuffer(od,sz);ofl=oidnNewFilter(od,"RT");oidnSetFilterImage(ofl,"color",ob[0],OIDN_FORMAT_FLOAT3,f.w,f.h,0,0,0);oidnSetFilterImage(ofl,"albedo",ob[1],OIDN_FORMAT_FLOAT3,f.w,f.h,0,0,0);oidnSetFilterImage(ofl,"normal",ob[2],OIDN_FORMAT_FLOAT3,f.w,f.h,0,0,0);oidnSetFilterImage(ofl,"output",ob[3],OIDN_FORMAT_FLOAT3,f.w,f.h,0,0,0);oidnSetFilterBool(ofl,"hdr",true);const char*q=getenv("OQ");oidnSetFilterInt(ofl,"quality",q&&*q=='f'?OIDN_QUALITY_FAST:q&&*q=='b'?OIDN_QUALITY_BALANCED:OIDN_QUALITY_HIGH);oidnCommitFilter(ofl);}
 memcpy(oidnGetBufferData(ob[0]),f.c.data(),sz);memcpy(oidnGetBufferData(ob[1]),f.a.data(),sz);memcpy(oidnGetBufferData(ob[2]),f.n.data(),sz);oidnExecuteFilter(ofl);const char*e;if(oidnGetDeviceError(od,&e)!=OIDN_ERROR_NONE)fprintf(stderr,"oidn %s\n",e);memcpy(f.c.data(),oidnGetBufferData(ob[3]),sz);}
#include "plate.h"
#include "film.h"
int main(int c,char**a){dev=rtcNewDevice("threads=2,set_affinity=0");rtcSetDeviceErrorFunction(dev,[](void*,RTCError,const char*s){fprintf(stderr,"embree: %s\n",s);},nullptr);if(c>2&&!strcmp(a[1],"plate"))return doPlate(a[2]);if(c>5)return doFilm(c,a);fprintf(stderr,"usage\n");return 1;}
