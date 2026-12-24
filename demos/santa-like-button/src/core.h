// core.h - path tracer: Embree for rays, Open Image Denoise for the rest of the noise. CPU only.
#pragma once
#include "geom.h"
#include <OpenImageDenoise/oidn.h>
#include <thread>
#include <atomic>
#include <map>
#include <sstream>
#include <fstream>
#include <iostream>
#include <chrono>
static const float PI=3.14159265f;
struct Rng{uint32_t s;Rng(uint32_t a):s(hsh(a)|1){}float f(){s^=s<<13;s^=s>>17;s^=s<<5;return (s>>8)*(1.f/16777216);}};
struct M{V a=V(1,0,0),b=V(0,1,0),c=V(0,0,1),p=V(0);};           // affine
static V xp(const M&m,V v){return m.a*v.x+m.b*v.y+m.c*v.z+m.p;}
static V xd(const M&m,V v){return m.a*v.x+m.b*v.y+m.c*v.z;}
static V xn(const M&m,V n){V r=cross(m.b,m.c)*n.x+cross(m.c,m.a)*n.y+cross(m.a,m.b)*n.z;return dot(m.a,cross(m.b,m.c))<0?-r:r;}
static M mul(const M&A,const M&B){M r;r.a=xd(A,B.a);r.b=xd(A,B.b);r.c=xd(A,B.c);r.p=xp(A,B.p);return r;}
static M T(V p){M m;m.p=p;return m;}
static M S(V s){M m;m.a=V(s.x,0,0);m.b=V(0,s.y,0);m.c=V(0,0,s.z);return m;}
static M R(Q q){M m;m.a=rot(q,V(1,0,0));m.b=rot(q,V(0,1,0));m.c=rot(q,V(0,0,1));return m;}
static M ypr(float y,float p,float r){return R(qax(V(0,1,0),y)*qax(V(1,0,0),p)*qax(V(0,0,1),r));}
static M frame(V p,V y,V z){y=norm(y);V x=norm(cross(y,z));z=cross(x,y);M m;m.a=x;m.b=y;m.c=z;m.p=p;return m;} // y axis exact, z as close as possible
struct Obj{vector<Mesh>m;RTCScene sc=nullptr;};
static vector<Obj*>objs;static RTCDevice dev;
static Mesh&nm(Obj*o,int mat,V t=V(1)){if(o->m.capacity()<2048)o->m.reserve(2048);o->m.emplace_back(mat,t);return o->m.back();}
static int add(Obj*o,bool fast=false){o->sc=rtcNewScene(dev);rtcSetSceneBuildQuality(o->sc,fast?RTC_BUILD_QUALITY_LOW:RTC_BUILD_QUALITY_HIGH);
 for(size_t k=0;k<o->m.size();k++){Mesh&m=o->m[k];if(m.i.empty()){m.p={V(0),V(0),V(0)};m.n=m.t=m.p;m.i={0,1,2};}RTCGeometry g=rtcNewGeometry(dev,RTC_GEOMETRY_TYPE_TRIANGLE);float*vb=(float*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,12,m.p.size());memcpy(vb,m.p.data(),12*m.p.size());unsigned*ib=(unsigned*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,12,m.i.size()/3);memcpy(ib,m.i.data(),4*m.i.size());rtcCommitGeometry(g);rtcAttachGeometryByID(o->sc,g,k);rtcReleaseGeometry(g);}
 rtcCommitScene(o->sc);objs.push_back(o);return objs.size()-1;}
struct Inst{int obj;M x;int tag;V tint;};
static vector<Inst> I;static RTCScene top;
static void put(int o,const M&x,int tag=0,V tint=V(1)){I.push_back({o,x,tag,tint});}
static void buildTop(){if(top)rtcReleaseScene(top);top=rtcNewScene(dev);for(size_t k=0;k<I.size();k++){Inst&n=I[k];RTCGeometry g=rtcNewGeometry(dev,RTC_GEOMETRY_TYPE_INSTANCE);rtcSetGeometryInstancedScene(g,objs[n.obj]->sc);float m[12]={n.x.a.x,n.x.a.y,n.x.a.z,n.x.b.x,n.x.b.y,n.x.b.z,n.x.c.x,n.x.c.y,n.x.c.z,n.x.p.x,n.x.p.y,n.x.p.z};rtcSetGeometryTransform(g,0,RTC_FORMAT_FLOAT3X4_COLUMN_MAJOR,m);rtcCommitGeometry(g);rtcAttachGeometryByID(top,g,k);rtcReleaseGeometry(g);}rtcCommitScene(top);}
struct Light{V c,u,v,e,n;float A;};static vector<Light> L;
static void light(V c,V to,float hw,float hh,V e){V d=norm(to-c);V u=norm(cross(fabsf(d.y)>.98f?V(1,0,0):V(0,1,0),d)),v=cross(d,u);Light l;l.c=c;l.u=u*hw;l.v=v*hh;l.e=e;l.n=d;l.A=4*hw*hh;L.push_back(l);}
struct Surf{V alb;float ro=.6f,me=0,f0=.04f,sheen=0;V n;V emi=V(0);float wrap=0;};
#include "mats.h"
struct Hit{float t;V p,n,gn;const Mesh*m;const Inst*in;V op,on,uv;};
static void setray(RTCRay&r,V o,V d,float tn,float tf){r.org_x=o.x;r.org_y=o.y;r.org_z=o.z;r.dir_x=d.x;r.dir_y=d.y;r.dir_z=d.z;r.tnear=tn;r.tfar=tf;r.time=0;r.mask=-1;r.flags=0;r.id=0;}
static bool cast(V o,V d,float tn,float tf,Hit&h){RTCRayHit r;setray(r.ray,o,d,tn,tf);r.hit.geomID=r.hit.instID[0]=RTC_INVALID_GEOMETRY_ID;rtcIntersect1(top,&r,nullptr);if(r.hit.geomID==RTC_INVALID_GEOMETRY_ID)return false;
 const Inst&in=I[r.hit.instID[0]];const Mesh&m=objs[in.obj]->m[r.hit.geomID];const uint32_t*t=&m.i[r.hit.primID*3];float u=r.hit.u,v=r.hit.v,w=1-u-v;h.t=r.ray.tfar;h.p=o+d*h.t;h.m=&m;h.in=&in;h.op=m.p[t[0]]*w+m.p[t[1]]*u+m.p[t[2]]*v;h.on=norm(m.n[t[0]]*w+m.n[t[1]]*u+m.n[t[2]]*v);h.uv=m.t[t[0]]*w+m.t[t[1]]*u+m.t[t[2]]*v;h.gn=norm(xn(in.x,norm(cross(m.p[t[1]]-m.p[t[0]],m.p[t[2]]-m.p[t[0]]))));return true;}
static bool occl(V p,V d,float tf){RTCRay a;setray(a,p,d,.0015f,tf);rtcOccluded1(top,&a,nullptr);return a.tfar<0;}
static float ggx(float nh,float a){float a2=a*a,d=nh*nh*(a2-1)+1;return a2/(PI*d*d);}
static float smv(float nv,float nl,float a){float a2=a*a;return .5f/(nl*sqrtf(nv*nv*(1-a2)+a2)+nv*sqrtf(nl*nl*(1-a2)+a2)+1e-6f);}
static V fres(V f,float c){float k=1-c;k=k*k*k*k*k;return f+(V(1)-f)*k;}
static V minv(V a,float m){float k=max(a.x,max(a.y,a.z));return k>m?a*(m/k):a;}
static float mx(V a){return max(a.x,max(a.y,a.z));}
static V env(V d){ // the dark studio around the set, brighter on the front side
 float f=ss(-.2f,.8f,d.z);return mix(V(.055f,.050f,.060f),V(.74f,.58f,.38f),f)*(.55f+.45f*max(0.f,d.y));}
static bool lightHit(V o,V d,float tmax,V&e){bool h=false;for(auto&l:L){float dn=dot(d,l.n);if(dn>-1e-4f)continue;float t=dot(l.c-o,l.n)/dn;if(t<0||t>tmax)continue;V q=o+d*t-l.c;float a=dot(q,l.u)/dot(l.u,l.u),b=dot(q,l.v)/dot(l.v,l.v);if(fabsf(a)<1&&fabsf(b)<1){e=l.e;tmax=t;h=true;}}return h;}
// one light, picked in proportion to what it could give here
static V direct(V p,const Surf&s,V v,V f0,Rng&R,bool spec,float s1,float s2,V&irr){
 float w[12],W=0;int n=L.size();for(int k=0;k<n;k++){V d=L[k].c-p;float D2=dot(d,d);d=d/sqrtf(D2);float cl_=-dot(d,L[k].n);float nl=dot(s.n,d);float g=max(0.f,cl_+.15f)*max(0.f,nl+.35f);w[k]=mx(L[k].e)*L[k].A*g/(D2+.05f);W+=w[k];}
 irr=V(0);if(W<=0)return V(0);float x=R.f()*W;int k=0;while(k<n-1&&(x-=w[k])>0)k++;if(w[k]<=0)return V(0);const Light&l=L[k];float pr=w[k]/W;
 V d=l.c+l.u*(2*s1-1)+l.v*(2*s2-1)-p;float D2=dot(d,d),D=sqrtf(D2);d=d/D;float nl=dot(s.n,d);float wn=s.wrap>0?max(0.f,(nl+s.wrap)/((1+s.wrap)*(1+s.wrap))):nl;if(wn<=0)return V(0);float cl_=-dot(d,l.n);if(cl_<=0)return V(0);
 V E=l.e*(cl_*l.A/(max(D2,.02f)*pr));V f=s.alb*((1-s.me)/PI)*wn;if(spec&&nl>0){float a=max(.02f,s.ro*s.ro);V h=norm(d+v);float nv=max(1e-3f,dot(s.n,v));f+=fres(f0,max(0.f,dot(h,v)))*(ggx(max(0.f,dot(s.n,h)),a)*smv(nv,nl,a)*nl);}
 if(occl(p,d,D-.003f))return V(0);irr=E*(wn/PI);return E*f;}
static V cosdir(V n,float a,float b){float r=sqrtf(a),f=2*PI*b;V u=norm(fabsf(n.x)<.7f?cross(n,V(1,0,0)):cross(n,V(0,1,0))),w=cross(n,u);return norm(u*(r*cosf(f))+w*(r*sinf(f))+n*sqrtf(max(0.f,1-a)));}
static V amb(V p){return p.z>0?V(.30f,.27f,.23f):V(.085f,.072f,.066f);} // light that has bounced more than once
static bool fibre(int m){return m==M_WOOL||m==M_FUZZ;}
static V shadeN(const Hit&h,const Surf&s,V d,V&g){V n0=norm(xn(h.in->x,h.on));V n=norm(xn(h.in->x,s.n));g=dot(h.gn,d)>0?-h.gn:h.gn;if(fibre(h.m->mat)){if(dot(n,d)>0)n=norm(n-d*(dot(n,d)+.08f));g=dot(g,n)<0?n:g;return n;}if(dot(n0,g)<0)n=-n;if(dot(n,d)>-.02f)n=norm(n-d*(dot(n,d)+.03f));return n;}
static V second(V o,V d,Rng&R,bool refl){Hit h;V e;bool hit=cast(o,d,.001f,60,h);if(refl&&lightHit(o,d,hit?h.t:60,e))return minv(e,14);if(!hit)return env(d);Surf s=evalMat(*h.m,*h.in,h.op,h.on,h.uv);V g;s.n=shadeN(h,s,d,g);V p=h.p+g*.0015f,ir;V c=minv(s.emi,refl?8:2.2f);V f0=mix(V(s.f0),s.alb,s.me);c+=direct(p,s,-d,f0,R,false,R.f(),R.f(),ir);c+=(s.alb*(1-s.me*.5f))*amb(p);return minv(c,8);}
struct Aov{V a,n;};
static V trace(V o,V d,Rng&R,Aov&A,int si,int spp){Hit h;if(!cast(o,d,.01f,60,h)){V b=env(d);A.a=b;A.n=V(0);return b;}
 Surf s=evalMat(*h.m,*h.in,h.op,h.on,h.uv);V g;s.n=shadeN(h,s,d,g);V p=h.p+g*.0015f,v=-d;V f0=mix(V(s.f0),s.alb,s.me);float nv=max(.02f,dot(s.n,v));bool sm=s.ro<=.36f||s.me>.5f;
 A.a=s.me>.5f?mix(V(1),s.alb,.6f):s.alb;A.a=V(cl(A.a.x+s.emi.x),cl(A.a.y+s.emi.y),cl(A.a.z+s.emi.z));A.n=s.n;V C=s.emi;if(mx(s.emi)>1.5f)return C;
 auto st=[&](int k,float&a,float&b){a=fmodf(R.f()/spp+(float)si/spp+k*.37f,1.f);b=fmodf(R.f()*.5f+si*.6180340f+k*.21f,1.f);};float a,b;V ir,Ir(0);
 for(int k=0;k<2;k++){st(k,a,b);C+=direct(p,s,v,f0,R,!sm,a,b,ir)*.5f;Ir+=ir*.5f;}
 if(s.me<.9f){st(5,a,b);V bd=cosdir(s.n,a,b);if(dot(bd,g)>0){V in=second(p,bd,R,false);C+=s.alb*((1-s.me))*in;Ir+=in;}}
 if(s.sheen>0)C+=(s.alb*.7f+V(.10f))*Ir*(powf(1-nv,3.f)*s.sheen);
 if(sm){st(7,a,b);float al=max(.015f,s.ro*s.ro),ph=2*PI*b,ct=sqrtf((1-a)/(1+(al*al-1)*a)),sq=sqrtf(max(0.f,1-ct*ct));V u=norm(fabsf(s.n.x)<.7f?cross(s.n,V(1,0,0)):cross(s.n,V(0,1,0))),w=cross(s.n,u);V hh=norm(u*(sq*cosf(ph))+w*(sq*sinf(ph))+s.n*ct);V rd=d-hh*(2*dot(d,hh));if(dot(rd,g)<=0)rd=norm(rd-g*(2*dot(rd,g)));V F=fres(f0,nv);float pr=s.me>.4f?1.f:cl(mx(F)*6,.4f,1.f);if(R.f()<pr)C+=F*second(p,rd,R,true)*(1/pr);}
 return C;}
struct Cam{V p,t;float fov,ap,fd,roll;};
struct Fb{int w,h;vector<V>c,a,n;};
static void render(Fb&f,const Cam&c0,int spp,uint32_t seed){f.c.assign(f.w*f.h,V(0));f.a=f.n=f.c;atomic<int>row(0);V fw=norm(c0.t-c0.p),rt=norm(cross(fw,V(0,1,0))),up=cross(rt,fw);{V r2=rt*cosf(c0.roll)+up*sinf(c0.roll);up=up*cosf(c0.roll)-rt*sinf(c0.roll);rt=r2;}float hh=tanf(c0.fov*.5f*PI/180);
 auto work=[&](){for(;;){int y0=row.fetch_add(8);if(y0>=f.h)break;for(int y=y0;y<min(y0+8,f.h);y++)for(int x=0;x<f.w;x++){V c(0),a(0),n(0);uint32_t ph=hsh(y*8191u+x*131u+1);float jx=(ph&1023)/1024.f,jy=(ph>>10&1023)/1024.f;for(int s=0;s<spp;s++){Rng R(ph^(s*0x9E3779B9u)^(seed*77773u));float u=fmodf(jx+s*.7548777f,1.f),v=fmodf(jy+s*.5698403f,1.f);float sx=((x+u)/f.w*2-1)*hh*f.w/f.h,sy=(1-(y+v)/f.h*2)*hh;V d=fw+rt*sx+up*sy;V fp=c0.p+d*c0.fd;float r=c0.ap*sqrtf(fmodf(u*7.13f+s*.381966f,1.f)),g=2*PI*fmodf(v*5.7f+s*.7548777f,1.f);V o=c0.p+rt*(r*cosf(g))+up*(r*sinf(g));d=norm(fp-o);Aov A;V q=trace(o,d,R,A,s,spp);if(!(q.x+q.y+q.z<1e9f))q=V(0);c+=minv(q,20.f);a+=A.a;n+=A.n;}
  f.c[y*f.w+x]=c/spp;f.a[y*f.w+x]=a/spp;f.n[y*f.w+x]=n/spp;}}};int nt=getenv("NT")?atoi(getenv("NT")):2;vector<thread>T;for(int i=1;i<nt;i++)T.emplace_back(work);work();for(auto&t:T)t.join();}
static OIDNDevice od;static OIDNFilter ofl;static int ow=0;static OIDNBuffer ob[4];
static void denoise(Fb&f){size_t sz=(size_t)f.w*f.h*12;if(!od){od=oidnNewDevice(OIDN_DEVICE_TYPE_CPU);if(getenv("NT"))oidnSetDeviceInt(od,"numThreads",atoi(getenv("NT")));oidnCommitDevice(od);}
 if(ow!=f.w){ow=f.w;for(int i=0;i<4;i++)ob[i]=oidnNewBuffer(od,sz);ofl=oidnNewFilter(od,"RT");const char*nn[]={"color","albedo","normal","output"};for(int i=0;i<4;i++)oidnSetFilterImage(ofl,nn[i],ob[i],OIDN_FORMAT_FLOAT3,f.w,f.h,0,0,0);oidnSetFilterBool(ofl,"hdr",true);const char*q=getenv("OQ");oidnSetFilterInt(ofl,"quality",q&&*q=='f'?OIDN_QUALITY_FAST:q&&*q=='b'?OIDN_QUALITY_BALANCED:OIDN_QUALITY_HIGH);oidnCommitFilter(ofl);}
 memcpy(oidnGetBufferData(ob[0]),f.c.data(),sz);memcpy(oidnGetBufferData(ob[1]),f.a.data(),sz);memcpy(oidnGetBufferData(ob[2]),f.n.data(),sz);oidnExecuteFilter(ofl);const char*e;if(oidnGetDeviceError(od,&e)!=OIDN_ERROR_NONE)fprintf(stderr,"oidn %s\n",e);memcpy(f.c.data(),oidnGetBufferData(ob[3]),sz);}
static void blurs(vector<V>&a,int w,int h,float sg){int r=ceilf(sg*2.5f);vector<float>k(r+1);float s=0;for(int i=0;i<=r;i++){k[i]=expf(-i*i/(2*sg*sg));s+=i?2*k[i]:k[i];}for(auto&x:k)x/=s;vector<V>b(a.size());for(int y=0;y<h;y++)for(int x=0;x<w;x++){V c=a[y*w+x]*k[0];for(int i=1;i<=r;i++)c+=(a[y*w+max(0,x-i)]+a[y*w+min(w-1,x+i)])*k[i];b[y*w+x]=c;}for(int y=0;y<h;y++)for(int x=0;x<w;x++){V c=b[y*w+x]*k[0];for(int i=1;i<=r;i++)c+=(b[max(0,y-i)*w+x]+b[min(h-1,y+i)*w+x])*k[i];a[y*w+x]=c;}}
static float tone(float x){x*=.80f;return cl((x*(2.51f*x+.03f))/(x*(2.43f*x+.59f)+.14f));}
static V bil(const vector<V>&d,int w,int h,float x,float y){x=cl(x,0,w-1.001f);y=cl(y,0,h-1.001f);int i=x,j=y;float u=x-i,v=y-j;const V*a=&d[j*w+i];return (a[0]*(1-u)+a[1]*u)*(1-v)+(a[w]*(1-u)+a[w+1]*u)*v;}
static void finishf(const Fb&f,int fr,float expo,vector<unsigned char>&out){int w=f.w,h=f.h,qw=w/4,qh=h/4;vector<V>b(qw*qh);for(int y=0;y<qh;y++)for(int x=0;x<qw;x++){V c(0);for(int j=0;j<4;j++)for(int i=0;i<4;i++){V q=minv(f.c[(y*4+j)*w+x*4+i],12.f);float l=mx(q);c+=q*(max(0.f,l-1.2f)/max(l,1e-4f));}b[y*qw+x]=c/16;}
 vector<V>b2=b;blurs(b,qw,qh,2.2f*w/1920);blurs(b2,qw,qh,12.f*w/1920);out.resize(w*h*3);
 auto row=[&](int y0,int y1){for(int y=y0;y<y1;y++)for(int x=0;x<w;x++){float bx=(x+.5f)/4-.5f,by=(y+.5f)/4-.5f;V c=f.c[y*w+x]+bil(b,qw,qh,bx,by)*.40f+bil(b2,qw,qh,bx,by)*.45f;float u=(x+.5f)/w*2-1,v=(y+.5f)/h*2-1;float vg=1-.26f*ss(.6f,1.8f,u*u+v*v*.8f);c=c*(vg*expo);float l=dot(c,V(.2126f,.7152f,.0722f));c=mix(V(l),c,1.08f);float dt=(hsh(x*7919u+y*104729u+fr*31u)&255)/255.f-.5f;for(int k=0;k<3;k++){float a=tone(max(0.f,(&c.x)[k]));a=a<=.0031308f?12.92f*a:1.055f*powf(a,1/2.4f)-.055f;out[(y*w+x)*3+k]=cl(a*255+.5f+dt*2.2f,0,255);}}};thread t(row,0,h/2);row(h/2,h);t.join();}
