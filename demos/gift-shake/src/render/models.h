// models.h - materials and every object in the picture
#pragma once
#include "geom.h"
enum Mat{M_GREY,M_WRAP,M_RIB,M_CHROME,M_BRASS,M_ENAMEL,M_DARK,M_HAZ,M_RUBBER,M_KNIT,M_FUR,M_FLAP,M_BENCH,M_CERAMIC,M_SOCK,M_COVER,M_PAGES,M_PUZ,M_ABS,M_HPHONE,M_CUSH,M_WAX,M_CHOC,M_FILM,M_KRAFT,M_TISSUE,M_FELT,M_BULB,M_LAMPG,M_LAMPR,M_EYE,M_PUPIL,M_GOLDF,M_CREAM,M_TILE,M_WALL,M_GREEN,M_SCREEN,M_NIGHT,M_GLASSY,M_WOOD,M_WICK,M_GLOWLINE,M_EDGE,M_DIAL,M_PLATE,NM};
struct Obj{vector<Mesh>m;RTCScene sc=nullptr;};
static vector<Obj*>objs;static RTCDevice dev;
static int add(Obj*o){o->sc=rtcNewScene(dev);rtcSetSceneBuildQuality(o->sc,RTC_BUILD_QUALITY_HIGH);for(size_t k=0;k<o->m.size();k++){Mesh&m=o->m[k];RTCGeometry g=rtcNewGeometry(dev,RTC_GEOMETRY_TYPE_TRIANGLE);float*vb=(float*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,12,m.p.size());memcpy(vb,m.p.data(),12*m.p.size());unsigned*ib=(unsigned*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,12,m.i.size()/3);memcpy(ib,m.i.data(),4*m.i.size());rtcCommitGeometry(g);rtcAttachGeometryByID(o->sc,g,k);rtcReleaseGeometry(g);}rtcCommitScene(o->sc);objs.push_back(o);return objs.size()-1;}
static Mesh&nm(Obj*o,int mat,V t=V(1)){if(o->m.capacity()<512)o->m.reserve(512);o->m.emplace_back(mat,t);return o->m.back();}
static const V GH(.1235f,.0735f,.1035f); // outside half size of the wrapped box
static int O_WRAP,O_RIB,O_BOW,O_PLAT,O_MACH,O_BENCH,O_LEGA,O_LEGB,O_PUP,O_WHEEL,O_GEAR,O_GEAR2,O_HAT,O_POM,O_BULB,O_SOCK,O_BOOK,O_MUG,O_CARTP,O_PUZ[8],O_BR4,O_BR2,O_HP,O_CABLE,O_CANDLE,O_CARTC,O_CHOC[3],O_BOX2,O_TISS[3],O_BELL,O_NEEDLE,O_LINE,O_STAND,O_LAMPG,O_LAMPR;
static vector<V> machBulbs;
static void bolt(Mesh&m,V c,V up,float r=.006f){extr(m,6,[=](float a){float t=fmodf(fabsf(a),1.0471976f)-.5235988f;return r*.866f/cosf(t);},0,r*.8f,r*.12f,c,qfrom(V(0,1,0),up));}
static void mitten(Obj*o,float s){ // knitted glove holding the box on side s
 vector<V>k={V(s*.203f,-.122f,-.012f),V(s*.187f,-.078f,.006f),V(s*.164f,-.045f,.030f),V(s*.149f,-.026f,.068f),V(s*.139f,-.016f,.098f),V(s*.124f,-.012f,.1155f),V(s*.099f,-.011f,.1185f)};
 vector<float>rr={.019f,.022f,.029f,.031f,.028f,.023f,.007f};
 auto R=[=](float t){float x=t*6;int i=min((int)x,5);float u=x-i;float v=mixf(rr[i],rr[i+1],u*u*(3-2*u));return t>.9f?v*sqrtf(max(0.f,1-powf((t-.9f)/.1f,2)))+.0005f:v;};
 tube(nm(o,M_KNIT,V(.03f,.27f,.12f)),40,60,[=](float t){return cr3(k,t);},R,1.25f,V(0,1,0));
 vector<V>th={V(s*.158f,-.022f,.030f),V(s*.148f,.010f,.052f),V(s*.140f,.032f,.076f),V(s*.134f,.040f,.098f),V(s*.121f,.040f,.1140f)};
 tube(nm(o,M_KNIT,V(.03f,.27f,.12f)),26,30,[=](float t){return cr3(th,t);},[=](float t){float v=mixf(.018f,.0125f,t);return t>.82f?v*sqrtf(max(0.f,1-powf((t-.82f)/.18f,2)))+.0004f:v;},1.f);
 V a=k[0],d=norm(cr3(k,.1f)-k[0]);tube(nm(o,M_FUR,V(.86f,.84f,.80f)),36,20,[=](float t){return a+d*(-.004f+t*.036f);},[=](float t){return .012f+.022f*sqrtf(max(0.f,1-powf(2*t-1,4)));});
 Mesh&c=nm(o,M_CHROME);V b=V(s*.212f,-.156f,-.02f);cyl(c,b,a+d*.004f,.0095f);ball(c,b,.017f);cyl(c,V(s*.165f,-.100f,-.02f),b,.011f);
 Mesh&be=nm(o,M_RUBBER,V(.03f));tube(be,24,50,[=](float t){return mix(b,a,.15f+.62f*t);},[](float t){return .0135f+.0028f*cosf(t*6.2831853f*7);});}
static void bow(Obj*o){Mesh&m=nm(o,M_RIB,V(.83f,.56f,.17f));int L=8;for(int i=0;i<L;i++){bool in=i%2;float a=i*6.2831853f/L+(in?.2f:0),R=in?.052f:.068f,H=in?.050f:.030f,w=.0135f;Q q=qax(V(0,1,0),a+.13f*(h1(i,4)-.5f));
  for(int s=0;s<2;s++)surf(m,8,34,[=](float u,float v){float t=v*6.2831853f;float x=R*.5f*(1-cosf(t)),y=H*sinf(t)*powf(fabsf(sinf(t*.5f)),1.1f)*.62f+H*.45f*(1-cosf(t))*.5f+.004f;float ww=w*(.30f+.70f*powf(sinf(t*.5f),.7f));V p(x,y,(u-.5f)*2*ww);p.y+=.0025f*sinf(u*3.14159f)*sinf(t*.5f);return rot(q,p)+(s?V(0,.0004f,0):V(0));},s);}
 ball(m,V(0,.019f,0),.0125f,16);
 for(int s=-1;s<=1;s+=2)for(int f=0;f<2;f++)surf(m,8,24,[=](float u,float v){float x=s*(.01f+v*.082f);return V(x,.0035f+.006f*sinf(v*7+s)*v+(f?.0004f:0),(u-.5f)*.026f+.045f*v+s*.006f);},f);}
static function<float(float)>puzOut(int k){int t[4]={(k&1)?1:-1,(k&2)?1:-1,(k&4)?1:-1,((k*5)&4)?1:-1};return [=](float a){float c=cosf(a),s=sinf(a);float h=.0088f;float r=h/max(fabsf(c),fabsf(s));for(int e=0;e<4;e++){float ea=e*1.5707963f;float dx=cosf(ea),dz=sinf(ea);float cd=t[e]>0?.0108f:.0066f,cr=.0027f;float b=(c*dx+s*dz)*cd,q=b*b-cd*cd+cr*cr;if(q>0&&b>0){if(t[e]>0)r=max(r,b+sqrtf(q));else r=min(r,b-sqrtf(q)+.0f);}}return r;};}
static void gear(Mesh&m,int n,float R,float d,float y0,float y1,V c,Q q){extr(m,n*8,[=](float a){float t=a*n/6.2831853f;t-=floorf(t);return R+d*(ss(.05f,.2f,t)-ss(.55f,.7f,t));},y0,y1,.0012f,c,q);}
static void buildModels(){
 {Obj*o=new Obj;rbox(nm(o,M_WRAP),V(0),GH,.0035f,3);O_WRAP=add(o);}
 {Obj*o=new Obj;float w=.0145f,e=.0009f;Mesh&m=nm(o,M_RIB,V(.83f,.56f,.17f));V h=GH+V(e);rbox(m,V(0),V(w,h.y,h.z),.0009f,2);rbox(m,V(0),V(h.x,h.y,w),.0009f,2);O_RIB=add(o);}
 {Obj*o=new Obj;bow(o);O_BOW=add(o);}
 {Obj*o=new Obj; // moving platform + clamps + gloves (box centre = origin)
  Mesh&d=nm(o,M_DARK,V(.035f,.04f,.045f));lathe(d,72,{{0,-.110f},{.150f,-.110f},{.153f,-.107f},{.153f,-.093f},{.150f,-.090f},{0,-.090f}});
  rbox(nm(o,M_FELT,V(.62f,.56f,.45f)),V(0,-.0825f,0),V(.112f,.0075f,.092f),.003f);
  Mesh&c=nm(o,M_CHROME);lathe(c,72,{{.1535f,-.1045f},{.1555f,-.1035f},{.1555f,-.0965f},{.1535f,-.0955f}});for(int i=0;i<12;i++){float a=i*.5235988f;bolt(c,V(.139f*cosf(a),-.0905f,.139f*sinf(a)),V(0,1,0),.0055f);}
  for(int i=0;i<6;i++){float a=(i/2)*2.0943951f+(i%2?.24f:-.24f)+1.5707963f+1.0471976f;ball(c,V(.112f*cosf(a),-.120f,.112f*sinf(a)),.0135f,18);}
  Mesh&b=nm(o,M_BRASS);for(int s=-1;s<=1;s+=2){rbox(b,V(s*.158f,-.100f,-.02f),V(.018f,.012f,.022f),.003f);}
  mitten(o,1);mitten(o,-1);O_PLAT=add(o);}
 {Obj*o=new Obj;Mesh&d=nm(o,M_ENAMEL,V(.90f,.80f,.55f));cyl(d,V(0),V(0,.105f,0),.0165f,28,.003f);Mesh&c=nm(o,M_CHROME);cyl(c,V(0,.103f,0),V(0,.113f,0),.0185f,28,.002f);cyl(c,V(0,.004f,0),V(0,.012f,0),.0185f,28,.002f);ball(c,V(0),.0145f,18);O_LEGA=add(o);}
 {Obj*o=new Obj;Mesh&c=nm(o,M_CHROME);cyl(c,V(0,0,0),V(0,-.115f,0),.0088f,24);O_LEGB=add(o);}
 {Obj*o=new Obj;Mesh&p=nm(o,M_PUPIL);lathe(p,40,{{0,.0032f},{.0195f,.0028f},{.0215f,.0012f},{.0215f,0}},V(0),qax(V(1,0,0),1.5707963f));Mesh&w=nm(o,M_CREAM,V(.95f));lathe(w,20,{{0,.0042f},{.0055f,.0038f},{.006f,.003f}},V(-.007f,.008f,0),qax(V(1,0,0),1.5707963f));O_PUP=add(o);}
 {Obj*o=new Obj;Mesh&b=nm(o,M_BRASS);Q q=qax(V(1,0,0),1.5707963f);tube(b,18,90,[](float t){float a=t*6.2831853f;return V(.112f*cosf(a),.112f*sinf(a),0);},[](float){return .0105f;},1,V(0,0,1));for(int i=0;i<6;i++){float a=i*1.0471976f;tube(b,12,8,[=](float t){float r=.015f+t*.092f;return V(r*cosf(a+t*.35f),r*sinf(a+t*.35f),0);},[](float t){return .0075f-.002f*t;},1,V(0,0,1));}lathe(b,30,{{0,.018f},{.012f,.018f},{.022f,.010f},{.022f,-.010f},{0,-.010f}},V(0),q);O_WHEEL=add(o);}
 {Obj*o=new Obj;Q q=qax(V(1,0,0),1.5707963f);gear(nm(o,M_BRASS),22,.046f,.007f,-.006f,.006f,V(0),q);Mesh&c=nm(o,M_CHROME);lathe(c,20,{{0,.014f},{.010f,.014f},{.012f,.012f},{.012f,-.01f}},V(0),q);O_GEAR=add(o);}
 {Obj*o=new Obj;Q q=qax(V(1,0,0),1.5707963f);gear(nm(o,M_CHROME),13,.026f,.007f,-.006f,.006f,V(0),q);Mesh&c=nm(o,M_BRASS);lathe(c,20,{{0,.012f},{.007f,.012f},{.008f,.011f},{.008f,-.01f}},V(0),q);O_GEAR2=add(o);}
 {Obj*o=new Obj; // the machine (static)
  Mesh&d=nm(o,M_DARK,V(.035f,.04f,.045f));rbox(d,V(0,.018f,-.03f),V(.40f,.018f,.225f),.006f,3);
  rbox(nm(o,M_HAZ),V(0,.018f,.1965f),V(.392f,.0115f,.0012f),.0006f,1);
  lathe(nm(o,M_ENAMEL,V(.17f,.44f,.41f)),80,{{.212f,.034f},{.212f,.040f},{.205f,.046f},{0,.046f}});Mesh&c=nm(o,M_CHROME);
  for(int i=0;i<16;i++){float a=(i+.5f)*.3926991f;bolt(c,V(.196f*cosf(a),.0455f,.196f*sinf(a)),V(0,1,0),.0065f);}
  for(int i=0;i<6;i++){float a=(i/2)*2.0943951f+(i%2?.86f:-.86f)*.55f+1.5707963f;lathe(c,24,{{.022f,.046f},{.022f,.050f},{.016f,.056f},{.0165f,.060f},{0,.062f}},V(.158f*cosf(a),0,.158f*sinf(a)));}
  // head: posts, housing, display frame, eyes
  for(int s=-1;s<=1;s+=2){cyl(c,V(s*.245f,.036f,-.20f),V(s*.245f,.50f,-.20f),.0165f,30);Mesh&b=nm(o,M_BRASS);cyl(b,V(s*.245f,.036f,-.20f),V(s*.245f,.060f,-.20f),.030f,30,.004f);cyl(b,V(s*.245f,.462f,-.20f),V(s*.245f,.492f,-.20f),.026f,30,.004f);}
  V EN(.17f,.44f,.41f);Mesh&h=nm(o,M_ENAMEL,EN);rbox(h,V(0,.560f,-.20f),V(.335f,.078f,.060f),.018f,5);rbox(h,V(0,.690f,-.205f),V(.170f,.072f,.050f),.030f,6);
  Mesh&fr=nm(o,M_BRASS);auto bar=[&](V a,V b,float r){cyl(fr,a,b,r,16,.001f);ball(fr,a,r,12);ball(fr,b,r,12);};float X=.283f,Y0=.512f,Y1=.604f,Z=-.139f;bar(V(-X,Y0,Z),V(X,Y0,Z),.0055f);bar(V(-X,Y1,Z),V(X,Y1,Z),.0055f);bar(V(-X,Y0,Z),V(-X,Y1,Z),.0055f);bar(V(X,Y0,Z),V(X,Y1,Z),.0055f);
  {Mesh&f=nm(o,M_FLAP);f.quad(V(-X,Y0,Z+.0008f),V(X,Y0,Z+.0008f),V(X,Y1,Z+.0008f),V(-X,Y1,Z+.0008f));}
  Q qz=qax(V(1,0,0),1.5707963f);for(int s=-1;s<=1;s+=2){V e(s*.080f,.692f,-.150f);lathe(nm(o,M_BRASS),60,{{.050f,-.006f},{.0600f,-.006f},{.0600f,.008f},{.0565f,.0125f},{.0525f,.0115f},{.0505f,.004f}},e,qz);lathe(nm(o,M_EYE),50,{{.0515f,.001f},{0,.0014f}},e,qz);}
  Mesh&r=nm(o,M_CHROME);for(int s=-1;s<=1;s+=2)for(int i=0;i<2;i++)for(int k=0;k<1;k++)bolt(r,V(s*.316f,i?.618f:.500f,-.1405f),V(0,0,1),.0055f);
  for(int s=-1;s<=1;s+=2)lathe(r,30,{{.0205f,0},{.0205f,.006f},{.016f,.009f}},V(s*.310f,.558f,-.141f),qz);
  // ear trumpet
  Mesh&t=nm(o,M_BRASS);vector<V>k={V(.300f,.330f,.005f),V(.360f,.333f,.002f),V(.430f,.345f,-.012f),V(.478f,.395f,-.050f),V(.478f,.480f,-.120f),V(.430f,.545f,-.180f),V(.330f,.560f,-.200f)};
  auto hr=[](float v){return .0125f+.0925f*expf(-v*11.f)+.012f*expf(-v*3.f);};for(int s=0;s<2;s++)surf(t,72,120,[=](float u,float v){V p=cr3(k,v),T=norm(cr3(k,min(1.f,v+.004f))-cr3(k,max(0.f,v-.004f)));V n=norm(V(0,0,1)-T*T.z),b=cross(T,n);float a=u*6.2831853f,R=hr(v)-(s?.0012f:0);return p+(n*cosf(a)+b*sinf(a))*R;},!s,true);
  {V p=k[0],T=norm(k[1]-k[0]);V n=norm(V(0,0,1)-T*T.z),b=cross(T,n);tube(t,14,72,[=](float q){float a=q*6.2831853f;return p+(n*cosf(a)+b*sinf(a))*(hr(0)+.0005f);},[](float){return .0035f;},1,T);}
  for(int i=0;i<3;i++){float v=.36f+.2f*i;V p=cr3(k,v),T=norm(cr3(k,v+.01f)-cr3(k,v-.01f));Mesh&c2=nm(o,M_CHROME);cyl(c2,p-T*.007f,p+T*.007f,.0185f,30,.002f);}
  cyl(c,V(.43f,.036f,-.012f),V(.43f,.330f,-.012f),.008f,20);cyl(d,V(.43f,.0f,-.012f),V(.43f,.012f,-.012f),.045f,40,.003f);
  // left side: gear train stand, valve, pipes
  Mesh&en=nm(o,M_ENAMEL,V(.90f,.80f,.55f));rbox(en,V(-.345f,.150f,-.175f),V(.040f,.115f,.030f),.010f,4);cyl(c,V(-.345f,.27f,-.175f),V(-.300f,.50f,-.195f),.009f,20);
  tube(c,18,60,[](float t){vector<V>q={V(-.385f,.08f,-.17f),V(-.44f,.08f,-.17f),V(-.455f,.16f,-.18f),V(-.45f,.42f,-.19f),V(-.43f,.52f,-.195f),V(-.33f,.55f,-.20f)};return cr3(q,t);},[](float){return .0085f;});
  Mesh&rb=nm(o,M_RUBBER,V(.55f,.05f,.04f));tube(rb,14,80,[](float t){vector<V>q={V(.300f,.036f,.08f),V(.335f,.10f,.05f),V(.33f,.16f,-.06f),V(.30f,.32f,-.13f),V(.285f,.47f,-.16f),V(.27f,.50f,-.18f)};V p=cr3(q,t);float a=t*70;return p+V(cosf(a)*.010f,0,sinf(a)*.010f)*ss(0,.12f,t)*ss(1,.88f,t);},[](float){return .0042f;});
  // light string over the machine
  Mesh&w=nm(o,M_RUBBER,V(.02f,.05f,.02f));auto str=[&](V a,V b,float sag,int n){tube(w,6,40,[=](float t){V p=mix(a,b,t);p.y-=sag*4*t*(1-t);return p;},[](float){return .0017f;});for(int i=0;i<n;i++){float t=(i+.5f)/n;V p=mix(a,b,t);p.y-=sag*4*t*(1-t)+.0085f;machBulbs.push_back(p);}};
  str(V(-.335f,.650f,-.138f),V(-.172f,.668f,-.146f),.022f,4);str(V(.172f,.668f,-.146f),V(.335f,.650f,-.138f),.022f,4);str(V(-.335f,.490f,-.136f),V(-.115f,.482f,-.134f),.030f,5);str(V(.115f,.482f,-.134f),V(.335f,.490f,-.136f),.030f,5);str(V(-.115f,.482f,-.134f),V(.115f,.482f,-.134f),.026f,5);
  O_MACH=add(o);}
 {Obj*o=new Obj;V a(0,.0f,0);vector<V>k={V(0,0,0),V(.006f,.045f,0),V(.022f,.085f,.004f),V(.055f,.108f,.012f),V(.088f,.098f,.022f),V(.104f,.070f,.030f)};tube(nm(o,M_FELT,V(.62f,.030f,.035f)),56,60,[=](float t){return cr3(k,t);},[](float t){return (.088f*(1-t)*(.86f+.14f*(1-t))+.010f)*(1+.03f*sinf(t*26)*ss(.15f,.4f,t));},.82f,V(0,0,1));
  tube(nm(o,M_FUR,V(.88f,.86f,.82f)),30,80,[](float t){float a=t*6.2831853f;return V(.091f*cosf(a),.004f+.003f*sinf(3*a),.076f*sinf(a));},[](float){return .0195f;},1,V(0,1,0));O_HAT=add(o);}
 {Obj*o=new Obj;ball(nm(o,M_FUR,V(.88f,.86f,.82f)),V(0),.0225f,30);O_POM=add(o);}
 {Obj*o=new Obj;ball(nm(o,M_BULB),V(0),.0062f,12);Mesh&m=nm(o,M_DARK,V(.02f,.06f,.03f));cyl(m,V(0,.0045f,0),V(0,.011f,0),.0036f,10);O_BULB=add(o);}
 {Obj*o=new Obj;ball(nm(o,M_LAMPG),V(0),.0155f,24);O_LAMPG=add(o);}{Obj*o=new Obj;ball(nm(o,M_LAMPR),V(0),.0155f,24);O_LAMPR=add(o);}
 {Obj*o=new Obj;rbox(nm(o,M_BENCH),V(0,-.03f,-.05f),V(1.6f,.03f,.62f),.006f,3);O_BENCH=add(o);}
 // ---- gifts, all in the coordinates of the simulation ----
 {Obj*o=new Obj;V T(1);Mesh&m=nm(o,M_SOCK,T);auto pf=[](float v){float a=v*3.14159265f;float x=-cosf(a),r=powf(max(0.f,sinf(a)),.62f);return pair<float,float>(r*.0335f*(1+.02f*sinf(x*40)),x*.0475f);};surf(m,56,60,[=](float u,float v){auto q=pf(v);float a=-u*6.2831853f;float R=q.first*(1+.05f*sinf(a*2+1))*(1+.025f*vn(V(cosf(a)*3,sinf(a)*3,v*9)));return V(q.second,R*cosf(a),R*sinf(a));},true,true);
  tube(nm(o,M_SOCK,V(2)),18,60,[](float t){float a=t*6.2831853f;return V(.012f+.004f*sinf(a*2),.0318f*cosf(a),.0318f*sinf(a));},[](float){return .0062f;},1,V(1,0,0));O_SOCK=add(o);}
 {Obj*o=new Obj;V h(.100f,.014f,.0675f);Mesh&c=nm(o,M_COVER);rbox(c,V(0,h.y-.0014f,0),V(h.x,.0014f,h.z),.0008f,1);rbox(c,V(0,-h.y+.0014f,0),V(h.x,.0014f,h.z),.0008f,1);tube(c,16,4,[=](float t){return V(-h.x*0+ (t*2-1)*h.x,0,-h.z+.004f);},[](float){return .0139f;},.36f,V(0,0,1));rbox(nm(o,M_PAGES),V(0,0,.002f),V(h.x-.004f,h.y-.0026f,h.z-.006f),.001f,1);O_BOOK=add(o);}
 {Obj*o=new Obj;float R=.041f,H=.048f,W=.0042f;Mesh&m=nm(o,M_CERAMIC);lathe(m,72,{{0,-H},{R-.006f,-H},{R-.0015f,-H+.0015f},{R,-H+.006f},{R,H-.003f},{R-.0008f,H-.0006f},{R-W*.5f,H},{R-W+.0008f,H-.0006f},{R-W,H-.003f},{R-W,-H+.0115f},{R-W-.006f,-H+.0058f},{0,-H+.0055f}});
  tube(m,20,40,[=](float t){float a=-1.55f+3.1f*t;return V(R-.004f+.026f*cosf(a)*1.0f,.026f*sinf(a),0);},[](float){return .0054f;},1.35f,V(0,0,1));O_MUG=add(o);}
 auto carton=[&](V h,int tray){Obj*o=new Obj;rbox(nm(o,M_FILM,tray?V(.95f,.75f,.45f):V(.55f,.75f,.95f)),V(0),h,.0012f,1);Mesh&e=nm(o,M_EDGE,tray?V(.75f,.50f,.18f):V(.25f,.45f,.70f));float r=.0011f;for(int s=0;s<4;s++){float a=(s&1?1:-1),b=(s&2?1:-1);cyl(e,V(-h.x,a*h.y,b*h.z),V(h.x,a*h.y,b*h.z),r,6,.0002f);cyl(e,V(a*h.x,-h.y,b*h.z),V(a*h.x,h.y,b*h.z),r,6,.0002f);cyl(e,V(a*h.x,b*h.y,-h.z),V(a*h.x,b*h.y,h.z),r,6,.0002f);}
  if(tray==1){Mesh&g=nm(o,M_GOLDF);rbox(g,V(0,-h.y+.0016f,0),V(h.x-.002f,.0008f,h.z-.002f),.0004f,1);for(int i=0;i<5;i++)rbox(g,V((i-2)*.043f,-.005f,0),V(.0006f,.0070f,h.z-.003f),.0004f,1);for(int j=0;j<4;j++)rbox(g,V(0,-.005f,(j-1.5f)*.044f),V(h.x-.003f,.0070f,.0006f),.0004f,1);}return add(o);};
 O_CARTP=carton(V(.095f,.0225f,.075f),0);O_CARTC=carton(V(.090f,.0135f,.069f),1);
 for(int k=0;k<8;k++){Obj*o=new Obj;extr(nm(o,M_PUZ),88,puzOut(k),-.00105f,.00105f,.0003f);O_PUZ[k]=add(o);}
 auto brick=[&](int nx){Obj*o=new Obj;Mesh&m=nm(o,M_ABS);float hx=nx*.006f;rbox(m,V(0,-.0020f,0),V(hx-.0002f,.0080f,.0118f),.0006f,2);for(int i=0;i<nx;i++)for(int j=0;j<2;j++)lathe(m,18,{{.0038f,.0058f},{.0038f,.0092f},{.0033f,.0098f},{0,.0098f}},V((i-(nx-1)*.5f)*.012f,0,(j-.5f)*.012f));return add(o);};O_BR4=brick(4);O_BR2=brick(2);
 {Obj*o=new Obj;Mesh&m=nm(o,M_HPHONE,V(.75f,.76f,.78f));float R=.078f;tube(m,22,70,[=](float t){float a=t*3.14159265f;return V(R*cosf(a),R*sinf(a),0);},[](float t){return .0125f;},.42f,V(0,1,0));tube(nm(o,M_CUSH,V(.03f)),22,50,[=](float t){float a=.62f+t*1.9f;return V((R-.0055f)*cosf(a),(R-.0055f)*sinf(a),0);},[](float t){return .0135f*powf(max(0.f,1-powf(2*t-1,8)),.5f)+.0003f;},.42f,V(0,1,0));
  for(int s=-1;s<=1;s+=2){Q q=qfrom(V(0,1,0),V(s,0,0));lathe(nm(o,M_HPHONE,V(.75f,.76f,.78f)),48,{{0,.0180f},{.024f,.0178f},{.031f,.015f},{.0355f,.008f},{.036f,.0f},{.034f,-.004f},{0,-.004f}},V(s*R,0,0),q);lathe(nm(o,M_CHROME),48,{{.0245f,.0178f},{.0255f,.0186f},{.0270f,.0172f}},V(s*R,0,0),q);tube(nm(o,M_CUSH,V(.03f)),20,48,[=](float t){float a=t*6.2831853f;return V(s*(R-.0105f),.0245f*cosf(a),.0245f*sinf(a));},[](float){return .0098f;},1,V(1,0,0));}O_HP=add(o);}
 {Obj*o=new Obj;Mesh&m=nm(o,M_RUBBER,V(.85f,.85f,.87f));for(int k=0;k<5;k++)tube(m,10,60,[=](float t){float a=t*6.2831853f;float r=.0245f+.0028f*(h1(k,3)-.5f)+(k%2)*.003f;return V(r*cosf(a),(k-2)*.0022f+.001f*sinf(3*a+k),r*sinf(a));},[](float){return .0019f;},1,V(0,1,0));Mesh&t=nm(o,M_RUBBER,V(.05f));tube(t,10,20,[](float q){float a=q*6.2831853f;return V(.026f+.0055f*cosf(a),.0068f*sinf(a),0);},[](float){return .0011f;},2.2f,V(0,0,1));Mesh&c=nm(o,M_CHROME);cyl(c,V(.0f,.0055f,.024f),V(.016f,.0055f,.022f),.0018f,10);O_CABLE=add(o);}
 {Obj*o=new Obj;lathe(nm(o,M_WAX,V(.80f,.10f,.07f)),64,{{0,-.050f},{.034f,-.050f},{.036f,-.048f},{.036f,.0385f},{.0345f,.0415f},{.031f,.0415f},{.022f,.0385f},{0,.0375f}});tube(nm(o,M_WICK),10,10,[](float t){return V(.002f*t*t,.037f+.0125f*t,0);},[](float){return .0011f;},1,V(1,0,0));Mesh&g=nm(o,M_RIB,V(.83f,.56f,.17f));lathe(g,64,{{.0362f,-.006f},{.0366f,-.0055f},{.0366f,.0055f},{.0362f,.006f}});O_CANDLE=add(o);}
 for(int k=0;k<3;k++){Obj*o=new Obj;V c=k==0?V(.055f,.022f,.010f):k==1?V(.17f,.075f,.030f):V(.72f,.58f,.42f);Mesh&m=nm(o,M_CHOC,c);if(k==1)lathe(m,40,{{0,-.0085f},{.0145f,-.0085f},{.0158f,-.0070f},{.0135f,.0020f},{.0095f,.0068f},{.004f,.0083f},{0,.0085f}});else rbox(m,V(0),V(.0155f,.0083f,.0155f),.0040f,4);Mesh&z=nm(o,M_CHOC,k==2?V(.055f,.022f,.010f):V(.85f,.74f,.60f));if(k!=1)tube(z,8,60,[](float t){return V(-.012f+.024f*t,.0083f,.009f*sinf(t*22));},[](float){return .0009f;},1,V(0,1,0));else ball(z,V(0,.0085f,0),.003f,12);O_CHOC[k]=add(o);}
 {Obj*o=new Obj;V h(.107f,.0595f,.087f);rbox(nm(o,M_FILM,V(.80f,.55f,.30f)),V(0),h,.0015f,1);Mesh&e=nm(o,M_KRAFT);float r=.0016f;for(int s=0;s<4;s++){float a=(s&1?1:-1),b=(s&2?1:-1);cyl(e,V(-h.x,a*h.y,b*h.z),V(h.x,a*h.y,b*h.z),r,6,.0002f);cyl(e,V(a*h.x,-h.y,b*h.z),V(a*h.x,h.y,b*h.z),r,6,.0002f);cyl(e,V(a*h.x,b*h.y,-h.z),V(a*h.x,b*h.y,h.z),r,6,.0002f);}O_BOX2=add(o);}
 for(int k=0;k<3;k++){Obj*o=new Obj;Mesh&m=nm(o,M_TISSUE,k==0?V(.90f,.88f,.84f):k==1?V(.80f,.20f,.18f):V(.90f,.88f,.84f));surf(m,44,30,[=](float u,float v){float a=-u*6.2831853f,b=v*3.14159265f;V d(cosf(a)*sinf(b),-cosf(b),sinf(a)*sinf(b));V q=d*2.6f+V(k*7.3f);float r=.0275f*(.70f+.42f*fabsf(2*vn(q)-1)+.25f*fabsf(2*vn(q*2.3f)-1));return d*r;},false,true);O_TISS[k]=add(o);}
 {Obj*o=new Obj;ball(nm(o,M_BRASS),V(0),.0128f,30);tube(nm(o,M_BRASS),8,20,[](float t){float a=t*6.2831853f;return V(.004f*cosf(a),.0150f+.004f*sinf(a),0);},[](float){return .0011f;},1,V(0,0,1));Mesh&m=nm(o,M_DARK,V(.01f));for(int k=0;k<2;k++)tube(m,6,30,[=](float t){float a=3.14159f*(1+t);return k?V(cosf(a)*.0127f,sinf(a)*.0127f,0):V(0,sinf(a)*.0127f,cosf(a)*.0127f);},[](float){return .0011f;},1,V(1,1,1));O_BELL=add(o);}
}
