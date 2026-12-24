// film.cpp - reads the animation (frames.txt), poses the puppet, renders. usage: film frames.txt FROM TO STEP W H SPP > raw rgb24
#include "core.h"
#include "models.h"
static map<string,int> ch;static vector<vector<float>> FR;static int cur;
static float F(const char*n){auto it=ch.find(n);if(it==ch.end()){fprintf(stderr,"no channel %s\n",n);exit(1);}return FR[cur][it->second];}
static V F3(string n){return V(F((n+"x").c_str()),F((n+"y").c_str()),F((n+"z").c_str()));}
static size_t nStatic=0;static vector<Obj*> dyn;
static int dynAdd(Obj*o){int k=add(o,true);dyn.push_back(o);return k;}
static int O_WIRE;static vector<V> strB;
static void buildSet(){ // things that never move
 Obj*w=new Obj;Mesh&wm=nm(w,M_LEATHER,V(.03f,.06f,.03f));auto str=[&](V a,V b,float sag,int n){auto P=[=](float t){V p=mix(a,b,t);p.y-=sag*4*t*(1-t);return p;};tube(wm,6,40,P,[](float){return .006f;});for(int i=0;i<n;i++){V p=P((i+.5f)/n);strB.push_back(p-V(0,.022f,0));}};
 str(V(-1.50f,2.93f,-.05f),V(-1.50f,2.90f,-1.45f),.13f,8);str(V(-1.50f,2.90f,-1.45f),V(-1.50f,2.93f,-2.80f),.13f,8);str(V(-1.48f,2.93f,-2.84f),V(-.10f,2.93f,-4.24f),.16f,10);str(V(1.0f,2.5f,-5.12f),V(3.0f,2.6f,-5.12f),.25f,9);str(V(3.0f,2.6f,-5.12f),V(5.0f,2.5f,-5.12f),.25f,9);
 str(V(-1.7f,2.62f,.06f),V(0,2.62f,.06f),.16f,9);str(V(0,2.62f,.06f),V(1.9f,2.62f,.06f),.16f,9);O_WIRE=add(w);}
static void setStatic(){I.clear();M id;put(O_WALL,id);put(O_ROOM,id);put(O_NIGHT,id);put(O_WIRE,id);put(O_SIDE,mul(T(V(-3.3f,0,8)),ypr(PI/2,0,0)));
 for(size_t i=0;i<bulbs.size();i++)put(O_BULB,mul(T(bulbs[i]),S(V(1.15f))),i);for(size_t i=0;i<strB.size();i++)put(O_BULB,T(strB[i]),i);
 put(O_CRATE,mul(T(V(-.27f,0,-.70f)),ypr(.05f,0,0)));
 put(O_CLOCK,mul(mul(T(V(-1.53f,2.53f,-1.78f)),ypr(PI/2+.05f,0,0)),S(V(.86f))));put(O_BOARD,mul(T(V(-1.515f,1.84f,-2.24f)),ypr(PI/2+.04f,0,.025f)));
 V a(-1.56f,0,-2.86f),d=norm(V(1,0,-1)),n=norm(V(1,0,1));put(O_LEAF,frame(a+d*1.80f+n*.09f,V(0,1,0),norm(n*.98f+d*-.18f)));
 put(O_SLEIGH,mul(T(V(-3.35f,0,-3.72f)),ypr(PI/2+.25f,0,0)));
 struct G{int k;float x,y,z,yaw;};static const G g[]={{4,-1.18f,0,-.62f,.2f},{6,-1.20f,.40f,-.60f,-.25f},{1,-1.20f,0,-1.15f,.1f},{2,-1.10f,0,-1.62f,-.15f},{4,-1.14f,0,-2.08f,.12f},{3,-1.22f,0,-2.50f,-.2f},{6,-1.18f,.34f,-1.17f,.35f},{5,-1.12f,.22f,-1.55f,.2f},{3,-1.20f,.46f,-1.72f,-.15f},{1,-1.17f,.40f,-2.12f,.18f},{5,-1.15f,.64f,-1.20f,-.3f},{2,-1.20f,.42f,-2.52f,.3f},{4,-1.21f,.88f,-1.66f,.25f},{6,-1.20f,.74f,-2.14f,-.2f},{5,-.82f,0,-1.36f,.5f},{6,-.76f,0,-2.36f,-.45f},{5,-1.18f,.64f,-2.55f,.1f},{3,-1.20f,.88f,-1.24f,.1f},{2,-1.18f,1.04f,-2.14f,.15f}};
 for(auto&q:g)put(O_GIFT[q.k],mul(T(V(q.x,q.y+GH[q.k].y,q.z)),ypr(PI/2+q.yaw,0,0)));nStatic=I.size();}
static void stdLights(){L.clear();
 light(V(-1.7f,2.9f,3.6f),V(0,1.4f,0),.75f,.65f,V(1.f,.90f,.76f)*13.5f);light(V(2.6f,1.7f,4.0f),V(0,1.3f,0),1.0f,.9f,V(.92f,.95f,1.f)*2.6f);
 light(V(3.1f,3.35f,-1.0f),V(-.2f,.8f,-1.8f),.55f,.55f,V(1.f,.80f,.56f)*25.f);light(V(5.6f,1.5f,-4.6f),V(-.4f,1.0f,-2.0f),.9f,.8f,V(1.f,.82f,.66f)*1.7f);
 light(V(-2.35f,2.35f,-4.75f),V(.1f,.6f,-2.0f),.6f,.6f,V(.30f,.52f,1.f)*17.f);light(V(-5.0f,4.6f,-2.2f),V(-3.2f,0,-3.9f),.8f,.8f,V(.42f,.60f,1.f)*13.f);
 light(V(-1.15f,3.3f,-1.3f),V(.1f,.9f,-1.5f),.9f,.18f,V(1.f,.72f,.42f)*8.f);}
static void sleeve(V a,V e,V b,float r0,float r1,V col,int sd,int fz){Obj*o=new Obj;Mesh&m=nm(o,M_FELT,col);m.dyn=true;m.seed=sd*3.1f;vector<V>k={a,mix(a,e,.55f),mix(mix(a,b,.5f),e,.78f),mix(e,b,.45f),b};tube(m,30,30,[&](float t){return cr3(k,t);},[&](float t){return mixf(r0,r1,t)*(1+.045f*sinf(t*21+sd)*sinf(PI*t))*(t<.06f?.9f:1);},1,V(.3f,.2f,1));if(fz)fuzz(nm(o,M_FUZZ,col*1.25f),m,fz,.012f,.0006f,.9f,sd);put(dynAdd(o),M());}
static V elbow(V a,V b,float l1,float l2,V pole){V d=b-a;float D=len(d);if(D>=l1+l2-.002f)return mix(a,b,l1/(l1+l2));D=max(D,.05f);V x=d/D;float c=(l1*l1-l2*l2+D*D)/(2*D),h=sqrtf(max(0.f,l1*l1-c*c));V p=pole-x*dot(pole,x);return a+x*c+norm(p)*h;}
static void deer(float k){V p=mix(F3("d"),F3("d2"),k);put(O_DEER,mul(mul(T(p),ypr(F("dyaw"),F("dpit"),mixf(F("drol"),F("drol2"),k))),S(V(F("dsc")))));}
static void puppet(){
 for(auto*o:dyn){rtcReleaseScene(o->sc);delete o;}objs.resize(objs.size()-dyn.size());dyn.clear();
 V p=F3("p");float yaw=F("yaw"),lean=F("lean"),roll=F("roll"),sq=F("sq");float iw=1/sqrtf(sq);
 M Yw=ypr(yaw,0,0);M B0=mul(mul(T(p),Yw),mul(mul(T(V(0,.3f,0)),ypr(0,lean,roll)),T(V(0,-.3f,0))));M B=mul(B0,S(V(iw,sq,iw)));put(O_BODY,B);
 V np=xp(B,V(0,.905f,.03f));M Ho=mul(mul(Yw,ypr(0,lean*.5f,roll*.5f)),ypr(F("hy"),F("hp"),F("hr")));M H=mul(mul(T(np),Ho),S(V(1.14f)));put(O_HEAD,H);
 put(O_BEARD,mul(H,mul(mul(T(V(0,.16f,0)),ypr(F("by"),F("bp"),F("br"))),T(V(0,-.16f,0)))));
 for(int e=-1;e<=1;e+=2){string s=e>0?"L":"R";V ec(e*.068f,.222f,.160f);V dr=norm(V(F("ex")-e*.05f,F("ey"),1));put(O_PUPIL,mul(H,T(ec+dr*.0290f)));float lu=F(("lid"+s).c_str()),ll=F("low");put(O_LID,mul(H,mul(T(ec),ypr(0,mixf(-1.15f,.80f,lu),-e*F("lidr")))));put(O_LID,mul(H,mul(mul(T(ec),ypr(0,mixf(1.25f,-.15f,ll),0)),S(V(1,-1,1)))));
  float bh=F(("bh"+s).c_str()),ba=F(("ba"+s).c_str());put(O_BROW,mul(H,mul(mul(T(V(e*.070f,.287f+bh*.034f,.205f-.016f*max(0.f,bh))),ypr(e*.28f,0,-e*ba)),S(V(e*1.22f,1.45f,1.3f)))));}
 float hs=F("hat");V hb(0,.372f-.165f*hs,-.012f+.016f*hs);M HB=mul(H,mul(T(hb),ypr(0,-.13f+.24f*hs,F("hatr"))));put(O_BRIM,HB);
 {V tp=F3("tip");Obj*o=new Obj;Mesh&m=nm(o,M_FELT,RED);m.dyn=true;m.seed=.7f;vector<V>k={V(0,.0f,0),V(0,.085f,-.005f),V(tp.x*.16f,.165f,-.015f+tp.z*.1f),V(tp.x*.50f,.225f+tp.y*.10f,-.02f+tp.z*.42f),V(tp.x*.85f,.15f+tp.y*.55f,tp.z*.80f),V(tp.x,tp.y,tp.z)};for(auto&q:k)q=xp(HB,q);tube(m,44,44,[&](float t){return cr3(k,t);},[&](float t){return 1.14f*(.196f*powf(1-t,.80f)*(1-.12f*sinf(PI*t))+.018f)*(1+.05f*sinf(t*30)*ss(.15f,.5f,t));},.95f,xd(HB,V(0,0,1)));fuzz(nm(o,M_FUZZ,RED*1.25f),m,5000,.013f,.0006f,.9f,5);put(dynAdd(o),M());put(O_POM,mul(T(k.back()),S(V(1.14f))));}
 for(int e=-1;e<=1;e+=2){string s=e>0?"L":"R";V sh=xp(B,V(e*.250f,.775f,.02f));int gh=(int)F("ghost");for(int g=0;g<=gh;g++){V h=F3("h"+s)+V(0,1,0)*(g?F("gdy")*g/gh:0.f)+V(g*.02f*e,0,g*.015f);V fd=F3("f"+s),pd=F3("q"+s);V el=elbow(sh,h,.25f,.25f,xd(B0,V(e*1.f,-.9f,-.35f)));sleeve(sh,el,h,.092f,.066f,RED*1.02f,e+5+g*7,g?1200:3200);put(F(("pt"+s).c_str())>.5f?O_MITP:O_MIT,mul(frame(h,fd,pd),S(V(-e*1.15f,1.15f,1.15f))));}
  V f=F3("t"+s);M BT=mul(mul(T(f),ypr(F(("ty"+s).c_str()),F(("tp"+s).c_str()),0)),T(V(0,.115f,0)));put(O_BOOT,BT);V hip=xp(B,V(e*.135f,.30f,0)),an=xp(BT,V(0,.03f,-.02f));V kn=elbow(hip,an,.16f,.16f,xd(Yw,V(e*.3f,0,1)));sleeve(hip,kn,an,.115f,.080f,RED*.80f,e+9,1200);}
 deer(0);if(F("ghost")>0){deer(1);}
 put(O_GIFT[0],mul(mul(T(F3("g")),ypr(F("gyaw"),F("gpit"),F("grol"))),S(V(1/sqrtf(F("gsq")),F("gsq"),1/sqrtf(F("gsq"))))));
}
static void setFrame(int k,Cam&c){cur=k;I.resize(nStatic);puppet();for(int j=0;j<3;j++){gG[0][j]=(int)F(("na"+to_string(j)).c_str());gG[1][j]=(int)F(("nb"+to_string(j)).c_str());gFl[j]=F(("nf"+to_string(j)).c_str());}
 float bs=F("bell"),kn=F("knock");put(O_COUNT,mul(mul(T(V(0,.665f+kn*.006f,.092f)),ypr(0,0,kn*.02f)),S(V(1.06f))));put(O_COUNT,mul(mul(T(V(-1.47f,2.13f,-1.02f)),ypr(PI/2+.10f,0,.0f+kn*.03f)),S(V(1.12f))));put(O_BELL,mul(mul(T(V(-1.38f,2.64f,-1.02f)),ypr(PI/2,0,bs)),S(V(1.15f))));
 float ha=F("clk");M C=mul(mul(T(V(-1.53f,2.53f,-1.78f)),ypr(PI/2+.05f,0,0)),S(V(.86f)));put(O_HAND1,mul(C,ypr(0,0,-ha)));put(O_HAND2,mul(C,ypr(0,0,-(ha/12))));
 for(int i=0;i<3;i++)gTw[i]=1+F("tw")*.9f+.16f*sinf(k*.9f+i*2.1f);
 for(int i=0;i<70;i++){float sp=.05f+.03f*h1(i,8);float y=3.0f-fmodf(h1(i,3)*3.0f+k*sp,3.0f);V q(-6.2f+h1(i,1)*4.4f+.05f*sinf(k*.3f+i),y,-6.4f+h1(i,2)*4.2f);V dd=q-V(-1.56f,0,-2.86f);if(dd.x+dd.z>-.35f)continue;put(O_FLAKE,mul(T(q),S(V(.7f+.8f*h1(i,5)))));}
 c.p=F3("c");c.t=F3("k");c.fov=F("fov");c.ap=F("ap");c.fd=F("fd");c.roll=F("croll");if(const char*e=getenv("CAM")){float q[7];sscanf(e,"%f,%f,%f,%f,%f,%f,%f",q,q+1,q+2,q+3,q+4,q+5,q+6);c.p=V(q[0],q[1],q[2]);c.t=V(q[3],q[4],q[5]);c.fov=q[6];c.fd=len(c.t-c.p);}}
static bool rd(const char*f,Tex&t){ifstream g(f,ios::binary);int h[2];g.read((char*)h,8);t.w=h[0];t.h=h[1];t.d.resize(t.w*t.h*3);g.read((char*)t.d.data(),t.d.size());return (bool)g;}
int main(int c,char**a){dev=rtcNewDevice("threads=2,set_affinity=0");rtcSetDeviceErrorFunction(dev,[](void*,RTCError,const char*s){fprintf(stderr,"embree: %s\n",s);},nullptr);if(c<8){fprintf(stderr,"usage\n");return 1;}
 {ifstream f(a[1]);string ln;getline(f,ln);stringstream q(ln);string t;while(q>>t){int k=ch.size();ch[t]=k;}while(getline(f,ln)){stringstream z(ln);vector<float>v;float x;while(z>>x)v.push_back(x);if(v.size()==ch.size())FR.push_back(v);}}
 tex.resize(2);if(!rd("t0.raw",tex[0])||!rd("t1.raw",tex[1])){fprintf(stderr,"tex\n");return 1;}{ifstream g("glyph.raw",ios::binary);glyph.assign(istreambuf_iterator<char>(g),{});}
 int A=atoi(a[2]),Bf=min(atoi(a[3]),(int)FR.size()),St=atoi(a[4]);Fb f;f.w=atoi(a[5]);f.h=atoi(a[6]);int spp=atoi(a[7]);auto now=[](){return chrono::duration<double>(chrono::steady_clock::now().time_since_epoch()).count();};double tb=now();buildModels();buildSet();setStatic();stdLights();fprintf(stderr,"build %.1fs\n",now()-tb);vector<unsigned char>out;
 for(int k=A;k<Bf;k+=St){double t0=now();Cam cm;setFrame(k,cm);buildTop();double t1=now();render(f,cm,spp,7+k*(getenv("BOIL")?1:0));double t2=now();if(!getenv("NODN"))denoise(f);double t3=now();finishf(f,k,F("expo"),out);fwrite(out.data(),1,out.size(),stdout);fflush(stdout);fprintf(stderr,"frame %d: setup %.2f trace %.2f denoise %.2f post %.2f\n",k,t1-t0,t2-t1,t3-t2,now()-t3);}
 return 0;}
