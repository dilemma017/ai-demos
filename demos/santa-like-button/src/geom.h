// geom.h - small math + mesh builders. Everything on screen is generated here, no downloaded models.
#pragma once
#include <embree4/rtcore.h>
#include <vector>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <cstdint>
#include <functional>
#include <algorithm>
#include <string>
using namespace std;
struct V{float x,y,z;V(float a=0):x(a),y(a),z(a){}V(float a,float b,float c):x(a),y(b),z(c){}};
static inline V operator+(V a,V b){return V(a.x+b.x,a.y+b.y,a.z+b.z);}static inline V operator-(V a,V b){return V(a.x-b.x,a.y-b.y,a.z-b.z);}static inline V operator-(V a){return V(-a.x,-a.y,-a.z);}
static inline V operator*(V a,V b){return V(a.x*b.x,a.y*b.y,a.z*b.z);}static inline V operator*(V a,float s){return V(a.x*s,a.y*s,a.z*s);}static inline V operator*(float s,V a){return a*s;}static inline V operator/(V a,float s){return a*(1/s);}
static inline V&operator+=(V&a,V b){a=a+b;return a;}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}static inline V cross(V a,V b){return V(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static inline float len(V a){return sqrtf(dot(a,a));}static inline V norm(V a){float l=len(a);return l>1e-12f?a/l:V(0,1,0);}
static inline float cl(float x,float a=0,float b=1){return x<a?a:x>b?b:x;}static inline float ss(float a,float b,float x){x=cl((x-a)/(b-a));return x*x*(3-2*x);}static inline float mixf(float a,float b,float t){return a+(b-a)*t;}static inline V mix(V a,V b,float t){return a*(1-t)+b*t;}
struct Q{float w,x,y,z;Q(float a=1,float b=0,float c=0,float d=0):w(a),x(b),y(c),z(d){}};
static inline Q operator*(Q a,Q b){return Q(a.w*b.w-a.x*b.x-a.y*b.y-a.z*b.z,a.w*b.x+a.x*b.w+a.y*b.z-a.z*b.y,a.w*b.y-a.x*b.z+a.y*b.w+a.z*b.x,a.w*b.z+a.x*b.y-a.y*b.x+a.z*b.w);}
static inline Q conj(Q a){return Q(a.w,-a.x,-a.y,-a.z);}static inline Q qn(Q q){float l=1/sqrtf(q.w*q.w+q.x*q.x+q.y*q.y+q.z*q.z);return Q(q.w*l,q.x*l,q.y*l,q.z*l);}
static inline V rot(Q q,V v){V u(q.x,q.y,q.z);V t=cross(u,v)*2;return v+t*q.w+cross(u,t);}
static inline Q nlerp(Q a,Q b,float t){float d=a.w*b.w+a.x*b.x+a.y*b.y+a.z*b.z;float s=d<0?-t:t,r=1-t;return qn(Q(a.w*r+b.w*s,a.x*r+b.x*s,a.y*r+b.y*s,a.z*r+b.z*s));}
static inline Q qax(V a,float t){a=norm(a);float s=sinf(t/2);return Q(cosf(t/2),a.x*s,a.y*s,a.z*s);}
static inline Q qfrom(V a,V b){a=norm(a);b=norm(b);V c=cross(a,b);float d=dot(a,b);if(d<-.9999f)return qax(fabsf(a.x)<.9f?cross(a,V(1,0,0)):cross(a,V(0,1,0)),M_PI);return qn(Q(1+d,c.x,c.y,c.z));}
static inline uint32_t hsh(uint32_t a){a^=a>>16;a*=0x7feb352dU;a^=a>>15;a*=0x846ca68bU;a^=a>>16;return a;}
static inline float h1(int a,int b=0,int c=0){return (hsh(hsh(hsh(a)+b*7919u)+c*104729u)>>8)*(1.f/16777216);}
static inline float vn(V p){int i=floorf(p.x),j=floorf(p.y),k=floorf(p.z);float u=p.x-i,v=p.y-j,w=p.z-k;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);
 auto l=[](float a,float b,float t){return a+(b-a)*t;};return l(l(l(h1(i,j,k),h1(i+1,j,k),u),l(h1(i,j+1,k),h1(i+1,j+1,k),u),v),l(l(h1(i,j,k+1),h1(i+1,j,k+1),u),l(h1(i,j+1,k+1),h1(i+1,j+1,k+1),u),v),w);}
static inline V vng(V p,float e=.05f){float a=vn(p);return V(vn(p+V(e,0,0))-a,vn(p+V(0,e,0))-a,vn(p+V(0,0,e))-a)/e;}
struct Mesh{vector<V>p,n,t;vector<uint32_t>i;int mat;V tint;int ax=0;float seed=0;bool dyn=false;Mesh(int m=0,V c=V(1)):mat(m),tint(c){}
 uint32_t vtx(V a,V b,V uv){p.push_back(a);n.push_back(b);t.push_back(uv);return p.size()-1;}
 void tri(uint32_t a,uint32_t b,uint32_t c){i.push_back(a);i.push_back(b);i.push_back(c);}
 void quad(V a,V b,V c,V d){V m=norm(cross(b-a,c-a));uint32_t k=vtx(a,m,V(0,0,0));vtx(b,m,V(1,0,0));vtx(c,m,V(1,1,0));vtx(d,m,V(0,1,0));tri(k,k+1,k+2);tri(k,k+2,k+3);} };
typedef function<V(float,float)> F2;
// parametric surface with smooth normals; flip turns it inside out
static void surf(Mesh&m,int nu,int nv,F2 f,bool flip=false,bool wrapu=false,bool wrapv=false){uint32_t b=m.p.size();vector<V>g((nu+1)*(nv+1));for(int j=0;j<=nv;j++)for(int i=0;i<=nu;i++)g[j*(nu+1)+i]=f((float)i/nu,(float)j/nv);
 for(int j=0;j<=nv;j++)for(int i=0;i<=nu;i++){auto G=[&](int a,int c){if(wrapu)a=(a%nu+nu)%nu;else a=min(max(a,0),nu);if(wrapv)c=(c%nv+nv)%nv;else c=min(max(c,0),nv);return g[c*(nu+1)+a];};
  V du=G(i+1,j)-G(i-1,j),dv=G(i,j+1)-G(i,j-1);V n=cross(du,dv);if(len(n)<1e-14f){int jj=j==0?1:j-1;du=G(i+1,jj)-G(i-1,jj);n=cross(du,j==0?G(i,1)-G(i,0):G(i,nv)-G(i,nv-1));}n=norm(n);m.vtx(g[j*(nu+1)+i],flip?-n:n,V((float)i/nu,(float)j/nv,0));}
 for(int j=0;j<nv;j++)for(int i=0;i<nu;i++){uint32_t a=b+j*(nu+1)+i;m.tri(a,a+1,a+nu+2);m.tri(a,a+nu+2,a+nu+1);}}
static void rbox(Mesh&m,V c,V h,float r,int b=2){r=min(r,min(h.x,min(h.y,h.z)));int ax[3][3]={{0,1,2},{1,2,0},{2,0,1}};for(int a=0;a<3;a++)for(int s=-1;s<=1;s+=2){int A=ax[a][0],B=ax[a][1],C=ax[a][2];const float*H=&h.x;int n=2*(b+1);uint32_t k=m.p.size();
  auto cr=[&](int i,float hh,float&core,float&d){if(i<=b){d=-1+(float)i/b;d=-tanf(-d*.7853982f);core=-(hh-r);}else{d=(float)(i-b-1)/b;d=tanf(d*.7853982f);core=hh-r;}};
  for(int j=0;j<n;j++)for(int i=0;i<n;i++){float cb,db,cc,dc;cr(i,H[B],cb,db);cr(j,H[C],cc,dc);float d[3],q[3];d[A]=s;d[B]=db;d[C]=dc;V dn=norm(V(d[0],d[1],d[2]));q[A]=s*(H[A]-r);q[B]=cb;q[C]=cc;m.vtx(c+V(q[0],q[1],q[2])+dn*r,dn,V((float)i/(n-1),(float)j/(n-1),a*2+(s>0)));}
  for(int j=0;j<n-1;j++)for(int i=0;i<n-1;i++){uint32_t x=k+j*n+i;if(s>0){m.tri(x,x+1,x+n+1);m.tri(x,x+n+1,x+n);}else{m.tri(x,x+n+1,x+1);m.tri(x,x+n,x+n+1);}}}}
// surface of revolution around axis y (profile r(t),y(t)), placed by q,c
static void lathe(Mesh&m,int nu,vector<pair<float,float>>pr,V c=V(0),Q q=Q()){int n=pr.size()-1;/* split at sharp corners */int s=0;for(int k=1;k<=n;k++){bool cut=k==n;if(!cut){V a(pr[k].first-pr[k-1].first,pr[k].second-pr[k-1].second,0),b(pr[k+1].first-pr[k].first,pr[k+1].second-pr[k].second,0);cut=dot(norm(a),norm(b))<.75f;}
  if(cut){int s0=s,cnt=k-s;surf(m,nu,cnt,[&](float u,float v){int i=lroundf(v*cnt)+s0;float a=-u*6.2831853f;return c+rot(q,V(pr[i].first*cosf(a),pr[i].second,pr[i].first*sinf(a)));},false,true);s=k;}}}
static void cyl(Mesh&m,V a,V b,float r,int nu=24,float bev=.0012f){Q q=qfrom(V(0,1,0),b-a);float L=len(b-a);lathe(m,nu,{{0,0},{r-bev,0},{r,bev},{r,L-bev},{r-bev,L},{0,L}},a,q);}
static void ball(Mesh&m,V c,float r,int n=20){surf(m,n,n/2,[&](float u,float v){float a=-u*6.2831853f,b=v*3.14159265f;return c+V(cosf(a)*sinf(b),-cosf(b),sinf(a)*sinf(b))*r;},false,true);}
// tube with varying radius along a curve; sq flattens one axis
static void tube(Mesh&m,int nu,int nv,function<V(float)>c,function<float(float)>r,float sq=1,V up=V(0,1,0),bool caps=false){vector<V>T(nv+1),N(nv+1),P(nv+1);for(int j=0;j<=nv;j++){float v=(float)j/nv;P[j]=c(v);T[j]=norm(c(min(1.f,v+.004f))-c(max(0.f,v-.004f)));V n=j?N[j-1]:up;n=norm(n-T[j]*dot(n,T[j]));N[j]=n;}
 surf(m,nu,nv,[&](float u,float v){int j=lroundf(v*nv);float a=u*6.2831853f,R=r(v);V b=cross(T[j],N[j]);return P[j]+(N[j]*(cosf(a)*sq)+b*sinf(a))*R;},false,true);(void)caps;}
static V cr3(const vector<V>&k,float t){int n=k.size()-1;t*=n;int i=min((int)t,n-1);float u=t-i;V p0=k[max(i-1,0)],p1=k[i],p2=k[i+1],p3=k[min(i+2,n)];return (p1*2+(p2-p0)*u+(p0*2-p1*5+p2*4-p3)*(u*u)+(p1*3-p0-p2*3+p3)*(u*u*u))*.5f;}
// star-shaped outline extruded along y
static void extr(Mesh&m,int n,function<float(float)>r,float y0,float y1,float bev=0,V c=V(0),Q q=Q()){for(int s=0;s<2;s++){V nn=rot(q,V(0,s?1:-1,0));uint32_t k=m.vtx(c+rot(q,V(0,s?y1:y0,0)),nn,V(0,0,s));for(int i=0;i<=n;i++){float a=-6.2831853f*i/n,R=r(a)-bev;m.vtx(c+rot(q,V(R*cosf(a),s?y1:y0,R*sinf(a))),nn,V(R*cosf(a),R*sinf(a),s));}for(int i=0;i<n;i++)if(s)m.tri(k,k+1+i,k+2+i);else m.tri(k,k+2+i,k+1+i);}
 float hs[]={y0,y0+bev,y1-bev,y1};for(int l=bev>0?0:1;l<(bev>0?3:2);l++)for(int i=0;i<n;i++){float a=-6.2831853f*i/n,b=-6.2831853f*(i+1)/n;float ya=bev>0?hs[l]:y0,yb=bev>0?hs[l+1]:y1;float da=l==0&&bev>0?bev:0,db=l==2&&bev>0?bev:0;auto P=[&](float t,float y,float d){float R=r(t)-d;return c+rot(q,V(R*cosf(t),y,R*sinf(t)));};m.quad(P(a,ya,da),P(b,ya,da),P(b,yb,db),P(a,yb,db));}}
