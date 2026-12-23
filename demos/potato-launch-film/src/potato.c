// Procedural tuber: macro shape r(dir) for the mesh, fine height + colour for equirect textures.
#include <math.h>
#include <stdint.h>
#include <string.h>
#define N3 float x,float y,float z
typedef struct{ // filled from settings.json
  float a,b,c,lump,power; int seed,neyes; float eye[32][6]; // dx,dy,dz,size,depth,tilt
  float col[8][3]; // light,dark,russet,lenticel,soil,blush,scar,undertone (linear)
  float net,lent,soil,rough,scab,blushAmt,fine;
}P;
static inline uint32_t H(int x,int y,int z,int s){uint32_t h=(uint32_t)x*374761393u+(uint32_t)y*668265263u+(uint32_t)z*2147483647u+(uint32_t)s*1274126177u;h=(h^(h>>13))*1274126177u;h^=h>>16;h*=2654435769u;return h^(h>>15);}
static inline float U(uint32_t h){return (h&0xffffff)*(1.f/16777216.f);}
static inline float gr(uint32_t h,float x,float y,float z){h&=15;float u=h<8?x:y,v=h<4?y:(h==12||h==14?x:z);return ((h&1)?-u:u)+((h&2)?-v:v);}
static inline float sm(float t){return t*t*t*(t*(t*6-15)+10);}
static float ns(N3,int s){int i=(int)floorf(x),j=(int)floorf(y),k=(int)floorf(z);x-=i;y-=j;z-=k;float u=sm(x),v=sm(y),w=sm(z);
#define G(a,b,c) gr(H(i+a,j+b,k+c,s),x-a,y-b,z-c)
 float a=G(0,0,0),b=G(1,0,0),c=G(0,1,0),d=G(1,1,0),e=G(0,0,1),f=G(1,0,1),g=G(0,1,1),h=G(1,1,1);
 a+=u*(b-a);c+=u*(d-c);e+=u*(f-e);g+=u*(h-g);a+=v*(c-a);e+=v*(g-e);return a+w*(e-a);}
static float fbm(N3,int o,int s){float a=.5f,r=0;for(int i=0;i<o;i++){r+=a*ns(x,y,z,s+i);x*=2.03f;y*=2.03f;z*=2.03f;a*=.5f;}return r;}
// voronoi: f1,f2 distances, id of nearest
static uint32_t vor(N3,int s,float jit,float*f1,float*f2){int i=(int)floorf(x),j=(int)floorf(y),k=(int)floorf(z);float d1=9,d2=9;uint32_t id=0;
 for(int c=-1;c<2;c++)for(int b=-1;b<2;b++)for(int a=-1;a<2;a++){uint32_t h=H(i+a,j+b,k+c,s);
  float px=i+a+.5f+jit*(U(h)-.5f)-x,py=j+b+.5f+jit*(U(h*7919u+3)-.5f)-y,pz=k+c+.5f+jit*(U(h*104729u+5)-.5f)-z;float d=px*px+py*py+pz*pz;
  if(d<d1){d2=d1;d1=d;id=h;}else if(d<d2)d2=d;}*f1=sqrtf(d1);*f2=sqrtf(d2);return id;}
static inline float ss(float a,float b,float x){float t=(x-a)/(b-a);t=t<0?0:t>1?1:t;return t*t*(3-2*t);}
static inline float mixf(float a,float b,float t){return a+(b-a)*t;}
static float baser(const P*p,N3){ // unit dir, no eyes
  float q=powf(powf(fabsf(x)/p->a,p->power)+powf(fabsf(y)/p->b,p->power)+powf(fabsf(z)/p->c,p->power),-1.f/p->power);
  int s=p->seed;
  float l=1.f+p->lump*(1.05f*ns(x*1.1f+3.1f,y*1.1f,z*1.1f,s)+.75f*ns(x*2.1f,y*2.1f+7,z*2.1f,s+1)+14e-2f*ns(x*4.3f,y*4.3f,z*4.3f,s+2)+04e-2f*ns(x*9,y*9,z*9,s+3));
  l*=1.f+.07f*z*-1.f*(1-z*z)*1.6f + .05f*x*(1-2.2f*z*z);
  return q*l;}
static void eyef(const float*e,N3,float*hh,float*crev,float*bud){ // dir -> height offset
  float d=x*e[0]+y*e[1]+z*e[2];*hh=0;*crev=0;*bud=0;float s=e[3];if(d<cosf(4.2f*s))return;
  float ux=-e[1],uy=e[0],uz=0;float n=1/sqrtf(ux*ux+uy*uy+1e-9f);ux*=n;uy*=n; // horizontal tangent
  float vx=e[1]*uz-e[2]*uy,vy=e[2]*ux-e[0]*uz,vz=e[0]*uy-e[1]*ux;
  float u=(x*ux+y*uy+z*uz)/s,v=(x*vx+y*vy+z*vz)/s;float c=cosf(e[5]),t=sinf(e[5]);float a=u*c+v*t;v=-u*t+v*c;u=a;
  float w=.10f*ns(x*22,y*22,z*22,91);u+=w;v+=w*.8f+.05f*ns(x*50,y*50,z*50,92);
  float D=e[4];
  float dep=-expf(-(u*u/2.3f+v*v/.95f));
  float arc=v-(.62f-.30f*u*u);               // eyebrow above the bud
  float env=expf(-u*u/1.5f);
  float brow=.26f*expf(-arc*arc/(arc>0?.20f:.035f))*env;
  float ar2=v-(.36f-.22f*u*u+.10f*ns(x*30,y*30,z*30,93));
  float cre=expf(-ar2*ar2/.016f)*expf(-u*u/.75f)*(.75f+.5f*ns(x*40,y*40,z*40,94));
  float b=0;const float B[3][3]={{.05f,.02f,.20f},{-.20f,-.10f,.12f},{.27f,-.02f,.10f}};
  for(int i=0;i<3;i++){float q=((u-B[i][0])*(u-B[i][0])+(v-B[i][1])*(v-B[i][1]))/(B[i][2]*B[i][2]);b+=expf(-q*.9f)*(i?.45f:1.f);}
  *hh=D*(dep+brow-.20f*cre+.50f*b);*crev=cre*.8f+.6f*expf(-(u*u/.8f+(v-.1f)*(v-.1f)/.28f));*bud=b;}
static float macror(const P*p,N3,int eyes,float*crev,float*bud){float r=baser(p,x,y,z);*crev=0;*bud=0;
  if(eyes)for(int i=0;i<p->neyes;i++){float h,c,b;eyef(p->eye[i],x,y,z,&h,&c,&b);r+=h;if(c>*crev)*crev=c;if(b>*bud)*bud=b;}return r;}
void radius(const P*p,const float*d,int n,int eyes,float*out){
#pragma omp parallel for schedule(dynamic,4096)
 for(int i=0;i<n;i++){const float*q=d+3*i;float c,b;float r=macror(p,q[0],q[1],q[2],eyes,&c,&b);
  if(eyes){float X=q[0]*r,Y=q[1]*r,Z=q[2]*r;r+=.0065f*fbm(X*7,Y*7,Z*7,3,60);
   // a few shallow handling dents
   float f1,f2;uint32_t h=vor(X*2.1f,Y*2.1f,Z*2.1f,77,1,&f1,&f2);if(U(h)<.45f)r-=.012f*expf(-f1*f1/.035f);}
  out[i]=r;}}
static inline float srgb(float l){l=l<0?0:l>1?1:l;return l<.0031308f?12.92f*l:1.055f*powf(l,1/2.4f)-.055f;}
// equirect: u -> longitude atan2(y,x), v -> elevation (row 0 = top, z=+1)
void texture(const P*p,int W,int Hh,uint16_t*ht,uint8_t*rgba){int s=p->seed;
#pragma omp parallel for schedule(dynamic,16)
 for(int j=0;j<Hh;j++){float el=(.5f-(j+.5f)/Hh)*(float)M_PI,ce=cosf(el),z=sinf(el);
  for(int i=0;i<W;i++){float lo=((i+.5f)/W-.5f)*2*(float)M_PI;float x=ce*cosf(lo),y=ce*sinf(lo);
   float crev,bud;float r=macror(p,x,y,z,1,&crev,&bud);float X=x*r,Y=y*r,Z=z*r;
   float wx=ns(X*6,Y*6,Z*6,s+10),wy=ns(X*6+9,Y*6,Z*6,s+11),wz=ns(X*6,Y*6+5,Z*6,s+12);
   float big=fbm(X*1.7f+5,Y*1.7f,Z*1.7f,3,s+13),mid=fbm(X*9,Y*9,Z*9,4,s+14),fin=fbm(X*48,Y*48,Z*48,4,s+15),mic=ns(X*420,Y*420,Z*420,s+16)+.6f*ns(X*820,Y*820,Z*820,s+17);
   // corky net: stretched, warped voronoi cracks, only in patches
   float f1,f2;float q=38;vor((X+.030f*wx)*q,(Y+.030f*wy)*q,(Z+.030f*wz)*q*1.5f,s+20,1,&f1,&f2);float e1=f2-f1;
   float g1,g2;q=112;vor((X+.012f*wz)*q,(Y+.012f*wx)*q,(Z+.012f*wy)*q*1.35f,s+21,1,&g1,&g2);float e2=g2-g1;
   float patch=ss(-.10f,.26f,big+.55f*mid);
   float n1=1-ss(0,.13f,e1),n2=1-ss(0,.22f,e2);float net=p->net*patch*(.42f*n1*(.6f+fin)+.50f*n2*(.7f+.9f*mid));
   net=net<0?0:net;
   // lenticels: raised corky dots with a small pit
   float l1,l2;uint32_t id=vor(X*9.5f,Y*9.5f,Z*9.5f,s+30,.95f,&l1,&l2);float lr=(.055f+.10f*U(id*31u)*U(id*31u));lr*=1+.35f*fin+.25f*mid;
   float keep=U(id*17u)<.62f*p->lent?1:0;float ld=l1/lr;ld*=1+.45f*ns(X*70,Y*70,Z*70,s+33);float len=keep*(1-ss(.45f,1.25f,ld));float pit=keep*(1-ss(.05f,.6f,ld))*(.25f+.6f*U(id*13u));float halo=keep*expf(-ld*ld*.35f);
   // pores
   float p1,p2;uint32_t pid=vor(X*58,Y*58,Z*58,s+31,1,&p1,&p2);float por=(U(pid)<.55f)*(1-ss(.08f,.26f,p1));
   // healed scratches: thin arcs from planes cutting the surface inside small cells
   float scr=0,scd=0;{float c1,c2;uint32_t h=vor(X*1.9f+3,Y*1.9f,Z*1.9f,s+40,1,&c1,&c2);
     if(U(h*3u)<.55f){float a=6.2831853f*U(h*5u),b=2*U(h*11u)-1,k=sqrtf(1-b*b);float cx=k*cosf(a),cy=k*sinf(a);float off=.10f*(U(h*13u)-.5f);
      // distance to a plane through the cell point, approximated by hashed offset
      float d=X*cx+Y*cy+Z*b+.012f*ns(X*13,Y*13,Z*13,s+41);d=d-floorf(d/.9f+.5f)*.9f-off;float en=1-ss(.10f,.24f,c1);
      scr=en*expf(-d*d/(.0032f*.0032f));scd=en*expf(-d*d/(.011f*.011f));}}
   // scab patches, rare
   float sc=ss(.30f,.40f,fbm(X*2.6f+20,Y*2.6f,Z*2.6f,4,s+50)+.10f*fin)*p->scab;float ck=1-ss(0,.20f,e2);
   // soil: crevices plus a faint trace and crumbs
   float so=p->soil*(1.15f*ss(.18f,.95f,crev+.30f*mid+.30f*fin)*(1-.55f*ss(.35f,.9f,bud))+.9f*ss(.24f,.50f,fbm(X*3.1f,Y*3.1f+8,Z*3.1f,5,s+51)+.18f*fin-.05f));
   float c1,c2;uint32_t cid=vor(X*120,Y*120,Z*120,s+52,1,&c1,&c2);float crumb=(U(cid)<.05f+.5f*so)*(1-ss(.15f,.42f,c1))*ss(.12f,.6f,so+.10f*(U(cid*3u)<.02f));
   so=so>1?1:so;
   float h=.0016f*net+.0030f*len-.0030f*pit*len-.0013f*por*(1-len)-.0036f*scr+.0014f*scd+p->fine*(.0030f*mid+.0017f*fin+.00030f*mic)+sc*(.0022f+.0016f*fin-.0030f*ck)+.0052f*crumb+.0012f*so*(1+fin);
   h=.5f+h/.024f;ht[(size_t)j*W+i]=(uint16_t)(65535*(h<0?0:h>1?1:h));
   // colour
   float t=ss(-.42f,.42f,big*1.0f+.8f*mid+.45f*fin);float C[3];
   for(int k=0;k<3;k++){float v=mixf(p->col[1][k],p->col[0][k],t);
    v=mixf(v,p->col[5][k],p->blushAmt*ss(-.15f,.35f,fbm(X*1.3f,Y*1.3f+30,Z*1.3f,3,s+55)));
    float nn=net*.95f;nn=nn>1?1:nn;v=mixf(v,p->col[2][k],nn*.75f);
    v=mixf(v,v*.86f+.14f*p->col[2][k],halo*.7f);v=mixf(v,p->col[3][k],len*.72f);v*=1-.42f*pit*len;v*=1-.38f*por*(1-len);
    v=mixf(v,p->col[6][k],.55f*scd);v*=1-.45f*scr;
    v=mixf(v,p->col[2][k]*.62f,sc*.72f);v*=1-.35f*sc*ck;
    v=mixf(v,p->col[7][k],.55f*ss(.25f,.9f,bud));
    v*=1+.16f*fin+.05f*mic;
    v=mixf(v,p->col[4][k]*(1+.8f*fin+.35f*(U(cid*3u)-.5f)),so*.86f>crumb*.95f?so*.86f:crumb*.95f);C[k]=v;}
   float ro=p->rough+.10f*net+.14f*len+.10f*mid+.12f*fin+.30f*sc+.42f*so-.06f*t;if(crumb>.2f)ro=.95f;ro=ro<.2f?.2f:ro>1?1:ro;
   uint8_t*o=rgba+4*((size_t)j*W+i);for(int k=0;k<3;k++)o[k]=(uint8_t)(255*srgb(C[k])+.5f);o[3]=(uint8_t)(255*ro);
  }}}
