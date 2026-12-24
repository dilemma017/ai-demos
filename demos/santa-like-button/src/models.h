// models.h - every puppet, prop and wall of the set, built from code
struct P2{float x,y;};
static vector<P2> smooth(const vector<P2>&k,int per=8){vector<P2>o;int n=k.size();for(int i=0;i<n;i++)for(int j=0;j<per;j++){float u=(float)j/per;P2 a=k[(i+n-1)%n],b=k[i],c=k[(i+1)%n],d=k[(i+2)%n];auto f=[&](float a,float b,float c,float d){return .5f*(2*b+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u*u*u);};o.push_back({f(a.x,b.x,c.x,d.x),f(a.y,b.y,c.y,d.y)});}return o;}
// flat cut-out: outline in x/y, thickness z0..z1 (ear clipping)
static void cut(Mesh&face,Mesh&edge,vector<P2> p,float z0,float z1){float A=0;int n=p.size();for(int i=0;i<n;i++){P2 a=p[i],b=p[(i+1)%n];A+=a.x*b.y-b.x*a.y;}if(A<0)reverse(p.begin(),p.end());vector<int>id(n);for(int i=0;i<n;i++)id[i]=i;vector<int>tr;auto cr=[&](P2 a,P2 b,P2 c){return (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);};int guard=0;while(id.size()>2&&guard++<20000){bool ok=false;int m=id.size();for(int i=0;i<m;i++){int a=id[(i+m-1)%m],b=id[i],c=id[(i+1)%m];if(cr(p[a],p[b],p[c])<=1e-9f)continue;bool in=false;for(int j:id){if(j==a||j==b||j==c)continue;if(cr(p[a],p[b],p[j])>=0&&cr(p[b],p[c],p[j])>=0&&cr(p[c],p[a],p[j])>=0){in=true;break;}}if(in)continue;tr.insert(tr.end(),{a,b,c});id.erase(id.begin()+i);ok=true;break;}if(!ok)break;}
 for(int s=0;s<2;s++){float z=s?z1:z0;V nn(0,0,s?1:-1);uint32_t k=face.p.size();for(auto&q:p)face.vtx(V(q.x,q.y,z),nn,V(q.x,q.y,0));for(size_t i=0;i<tr.size();i+=3)if(s)face.tri(k+tr[i],k+tr[i+1],k+tr[i+2]);else face.tri(k+tr[i],k+tr[i+2],k+tr[i+1]);}
 for(int i=0;i<n;i++){P2 a=p[i],b=p[(i+1)%n];edge.quad(V(a.x,a.y,z0),V(b.x,b.y,z0),V(b.x,b.y,z1),V(a.x,a.y,z1));}}
// short fibres scattered over a surface; they take the normal of the surface so they light softly
static void fuzz(Mesh&dst,const Mesh&src,int cnt,float L_,float w,float messy=.6f,int seed=1){vector<float>c;float A=0;size_t nt=src.i.size()/3;for(size_t i=0;i<nt;i++){V a=src.p[src.i[i*3]],b=src.p[src.i[i*3+1]],d=src.p[src.i[i*3+2]];A+=len(cross(b-a,d-a));c.push_back(A);}Rng R(seed*977+13);for(int q=0;q<cnt;q++){size_t i=lower_bound(c.begin(),c.end(),R.f()*A)-c.begin();if(i>=nt)i=nt-1;float u=R.f(),v=R.f();if(u+v>1){u=1-u;v=1-v;}const uint32_t*t=&src.i[i*3];V p=src.p[t[0]]*(1-u-v)+src.p[t[1]]*u+src.p[t[2]]*v,n=norm(src.n[t[0]]*(1-u-v)+src.n[t[1]]*u+src.n[t[2]]*v);V r(R.f()*2-1,R.f()*2-1,R.f()*2-1),r2(R.f()*2-1,R.f()*2-1,R.f()*2-1);V d=norm(n+r*messy),e=norm(d+r2*messy*1.3f+V(0,-.25f,0));float l=L_*(.5f+R.f()*.8f);V p1=p+d*(l*.55f),p2=p1+e*(l*.5f);V s=norm(cross(d,r2))*w;V uv(0);uint32_t k=dst.vtx(p-s,n,uv);dst.vtx(p+s,n,uv);dst.vtx(p1-s*.8f,n,uv);dst.vtx(p1+s*.8f,n,uv);dst.vtx(p2,n,uv);dst.tri(k,k+1,k+3);dst.tri(k,k+3,k+2);dst.tri(k+2,k+3,k+4);}}
static float capr(float t,float a,float b){float v=1;if(t<a)v=sqrtf(max(0.f,1-powf(1-t/a,2)));if(t>b)v=sqrtf(max(0.f,1-powf((t-b)/(1-b),2)));return v;}
static const V RED(.56f,.022f,.024f),CREAM(.86f,.80f,.68f),SKIN(.74f,.40f,.27f),GREEN(.035f,.25f,.12f),KRAFT(.52f,.33f,.17f),DKRAFT(.27f,.145f,.065f),TEAL(.085f,.22f,.23f),WOODC(.42f,.24f,.12f);
static int O_BODY,O_HEAD,O_BEARD,O_BROW,O_PUPIL,O_LID,O_BRIM,O_POM,O_MIT,O_MITP,O_BOOT,O_DEER,O_WALL,O_ROOM,O_CRATE,O_COUNT,O_BELL,O_HAND1,O_HAND2,O_SLEIGH,O_FLAKE,O_LEAF,O_GIFT[7],O_BULB,O_BOARD,O_CLOCK,O_NIGHT,O_SIDE;
static vector<V> bulbs;
static const float HS=.0365f,HY=1.55f;static P2 heart(float t,float s=HS){float a=t*2*PI;float x=16*powf(sinf(a),3),y=13*cosf(a)-5*cosf(2*a)-2*cosf(3*a)-cosf(4*a);return {x*s,y*s};}
static void bow(Mesh&m,float k,float y0){int N=8;for(int i=0;i<N;i++){bool in=i%2;float a=i*2*PI/N+(in?.2f:0),R=(in?.052f:.068f)*k,H=(in?.050f:.030f)*k,w=.0145f*k;Q q=qax(V(0,1,0),a+.13f*(h1(i,4)-.5f));surf(m,6,26,[=](float u,float v){float t=v*2*PI;float x=R*.5f*(1-cosf(t)),y=H*sinf(t)*powf(fabsf(sinf(t*.5f)),1.1f)*.62f+H*.45f*(1-cosf(t))*.5f+.004f;float ww=w*(.30f+.70f*powf(sinf(t*.5f),.7f));return rot(q,V(x,y,(u-.5f)*2*ww))+V(0,y0,0);});}ball(m,V(0,y0+.019f*k,0),.0125f*k,14);}
static const V GH[7]={V(.17f,.13f,.15f),V(.22f,.17f,.19f),V(.25f,.11f,.18f),V(.15f,.21f,.15f),V(.20f,.20f,.20f),V(.13f,.12f,.13f),V(.19f,.15f,.16f)};
static void buildModels(){
 {Obj*o=new Obj; // --- body: felt coat over a pear, origin between the feet
  Mesh&c=nm(o,M_FELT,RED);vector<pair<float,float>>pr={{.385f,.185f},{.415f,.25f},{.428f,.36f},{.425f,.47f},{.395f,.60f},{.345f,.72f},{.285f,.82f},{.215f,.90f},{.13f,.955f},{.04f,.975f}};
  auto prof=[=](float v,float&r,float&y){vector<V>k;for(auto&q:pr)k.push_back(V(q.first,q.second,0));V p=cr3(k,v);r=p.x;y=p.y;};
  auto coat=[=](float u,float v){float r,y;prof(v,r,y);float a=-u*2*PI;float belt=expf(-powf((y-.455f)/.030f,2));float fold=.010f*sinf(a*9+2*sinf(a*2))*ss(.42f,.20f,y)+.007f*sinf(a*13+y*20)*expf(-powf((y-.52f)/.05f,2));r=r*(1-.045f*belt)+fold+.006f*(vn(V(cosf(a)*4,y*8,sinf(a)*4))-.5f);return V(r*cosf(a),y,r*sinf(a)*.93f);};
  surf(c,120,90,coat,false,true);Mesh&cf=nm(o,M_FUZZ,RED*1.25f);fuzz(cf,c,15000,.013f,.0006f,.9f,3);
  auto ring=[&](float y,float r,float th,int fz,int sd){Mesh&f=nm(o,M_WOOL,CREAM);tube(f,20,90,[=](float t){float a=t*2*PI;return V(r*cosf(a),y+.006f*sinf(a*5+sd),r*.93f*sinf(a));},[=](float t){return th*(1+.10f*sinf(t*2*PI*17+sd));},1,V(0,1,0));fuzz(nm(o,M_FUZZ,CREAM),f,fz,.030f,.0011f,.8f,sd);};ring(.190f,.395f,.040f,11000,5);
  // placket, belt, buckle, buttons
  Mesh&pl=nm(o,M_WOOL,CREAM);tube(pl,16,50,[=](float t){float r,y;prof(.03f+t*.80f,r,y);return V(0,y,r*.93f-.002f);},[](float t){return .030f*(1+.10f*sinf(t*60));},.55f,V(0,0,1));fuzz(nm(o,M_FUZZ,CREAM),pl,5000,.024f,.0010f,.8f,7);
  Mesh&b=nm(o,M_LEATHER,V(.030f,.020f,.016f));surf(b,100,8,[=](float u,float v){float a=-u*2*PI;float y=.415f+v*.080f,r=.425f+.010f*sinf(v*PI);return V(r*cosf(a),y+.004f*sinf(a*3),r*.94f*sinf(a));},false,true);
  Mesh&bk=nm(o,M_BRASS);vector<V>q={V(-.055f,.405f,.418f),V(.055f,.405f,.418f),V(.055f,.505f,.415f),V(-.055f,.505f,.415f)};for(int i=0;i<4;i++){cyl(bk,q[i],q[(i+1)%4],.0095f,14);ball(bk,q[i],.0105f,12);}cyl(bk,V(-.05f,.455f,.420f),V(.012f,.455f,.426f),.006f,10);
  for(float y:{.575f,.67f}){Mesh&bt=nm(o,M_BRASS);float r=y<.6f?.40f:.362f;lathe(bt,20,{{0,.012f},{.018f,.012f},{.022f,.006f},{.022f,0}},V(0,y,r*.93f+.012f),qax(V(1,0,0),1.35f));}
  O_BODY=add(o);}
 {Obj*o=new Obj; // --- head, origin at the neck, face looks to +z
  Mesh&s=nm(o,M_SKIN,SKIN);surf(s,64,44,[](float u,float v){float a=-u*2*PI,b=v*PI;V d(cosf(a)*sinf(b),-cosf(b),sinf(a)*sinf(b));return V(0,.185f,0)+V(d.x*.205f,d.y*(d.y>0?.250f:.225f),d.z*.195f);},false,true);
  V CH(.80f,.27f,.20f);for(int e=-1;e<=1;e+=2){Mesh&c=nm(o,M_SKIN,CH);surf(c,32,20,[=](float u,float v){float a=-u*2*PI,b=v*PI;V d(cosf(a)*sinf(b),-cosf(b),sinf(a)*sinf(b));return V(e*.105f,.125f,.145f)+V(d.x*.070f,d.y*.058f,d.z*.060f);},false,true);
   ball(nm(o,M_SKIN,CH),V(e*.205f,.155f,-.005f),.045f,20);
   ball(nm(o,M_EYEB),V(e*.068f,.222f,.160f),.0500f,30);
   Mesh&bg=nm(o,M_SKIN,V(.62f,.27f,.20f));tube(bg,10,20,[=](float t){float a=PI*(1.12f+.76f*t);return V(e*.068f+.049f*cosf(a),.216f+.047f*sinf(a),.186f-.006f*cosf(a)*cosf(a));},[](float t){return .0095f*sinf(PI*cl(t,.04f,.96f))+.001f;},1,V(0,0,1));}
  Mesh&n=nm(o,M_SKIN,V(.80f,.21f,.15f));surf(n,40,28,[](float u,float v){float a=-u*2*PI,b=v*PI;V d(cosf(a)*sinf(b),-cosf(b),sinf(a)*sinf(b));return V(0,.142f,.228f)+V(d.x*.074f,d.y*.064f,d.z*.066f);},false,true);
  O_HEAD=add(o);}
 {Obj*o=new Obj; // --- beard: a wool pad covered with curls, plus moustache; hangs from the head
  auto pad=[](float u,float v){float a=(u-.5f)*3.75f,y=.150f-.40f*v;float w=v<.35f?mixf(.90f,1.10f,v/.35f):mixf(1.10f,.10f,powf((v-.35f)/.65f,1.6f));float side=ss(1.05f,1.70f,fabsf(a));y+=side*(.15f*v+.03f)+.02f;float r=.232f*w+.020f*sinf(v*PI);float z=.205f*cosf(a)*w+.085f*ss(.0f,.6f,v)*cosf(a*.8f);float mouth=expf(-(a*a)/.10f-powf((v-.12f)/.10f,2));return V(r*sinf(a),y,z-.03f*mouth);};
  V WL(.92f,.89f,.82f);Mesh&p=nm(o,M_WOOL,WL*.78f);surf(p,56,36,[=](float u,float v){return pad(u,v);},true);{Mesh&p2=nm(o,M_WOOL,WL*.6f);surf(p2,40,24,[=](float u,float v){V q=pad(u,v);return V(q.x*.86f,q.y,q.z*.80f-.02f);});}
  Mesh&c=nm(o,M_WOOL,WL);Rng R(91);int rows=11;for(int j=0;j<rows;j++){float v=.02f+.95f*j/(rows-1);int nn=j<2?15:16-(int)(v*8);for(int i=0;i<nn;i++){float u=(i+.5f+(j&1?.25f:-.25f))/nn+.02f*(R.f()-.5f);u=cl(u,.01f,.99f);float vv=cl(v+.03f*(R.f()-.5f),0,.99f);if(j<2&&fabsf(u-.5f)<.17f)continue;if(j==2&&fabsf(u-.5f)<.10f)continue;V q=pad(u,vv),n=norm(cross(pad(min(u+.01f,1.f),vv)-pad(max(u-.01f,0.f),vv),pad(u,max(vv-.01f,0.f))-pad(u,min(vv+.01f,1.f))));if(dot(n,V(q.x,0,q.z+.05f))<0)n=-n;V e1=norm(cross(n,V(R.f()-.5f,1,R.f()-.5f))),e2=cross(n,e1);float ph=R.f()*6.28f,sg=R.f()<.5f?-1:1,RR=.028f+.011f*R.f(),th=.0128f+.0040f*R.f();float turns=1.55f+.45f*R.f();
    tube(c,9,34,[=](float t){float a=ph+sg*t*turns*2*PI;float r=RR*(1-.80f*t);return q+e1*(r*cosf(a))+e2*(r*sinf(a))+n*(.004f+.030f*t);},[=](float t){return th*(1-.25f*t)*capr(t,.10f,.90f);},1,n);}}
  for(int i=0;i<9;i++){float u=.5f+(i-4)*.052f;V q=pad(u,.93f);float ph=R.f()*6.28f,l=.07f+.045f*R.f()*(1-fabsf(i-4)/5.f)+.03f*(1-fabsf(i-4)/4.f);tube(c,9,40,[=](float t){float a=ph+t*2.2f*2*PI;float r=.017f*(1-.5f*t);return q+V(r*cosf(a),-l*t,r*sinf(a));},[=](float t){return .0125f*(1-.35f*t)*capr(t,.05f,.88f);},1,V(1,0,0));}
  for(int e=-1;e<=1;e+=2)for(int k=0;k<6;k++){float f=k*1.05f;vector<V>q={V(e*.004f,.100f,.262f),V(e*.050f,.098f,.272f),V(e*.110f,.070f,.252f),V(e*.165f,.052f,.210f),V(e*.205f,.080f,.170f),V(e*.200f,.112f,.160f),V(e*.182f,.104f,.168f)};tube(c,10,46,[=](float t){V p=cr3(q,t);float r=.017f*sinf(PI*min(1.f,t*1.05f))*(1-.3f*t)+.002f;float a=f+t*5.5f;V T_=norm(cr3(q,min(1.f,t+.01f))-cr3(q,max(0.f,t-.01f)));V x=norm(cross(T_,V(0,0,1))),y=cross(x,T_);return p+x*(r*cosf(a))+y*(r*sinf(a));},[=](float t){return (.0135f+.007f*sinf(PI*min(1.f,t*1.3f)))*(1-.45f*t)*capr(t,.05f,.92f)+.0003f;},1,V(0,0,1));}
  Mesh&fz=nm(o,M_FUZZ,WL*1.05f);fuzz(fz,c,42000,.021f,.0006f,1.2f,17);
  // hair at the back
  Mesh&h=nm(o,M_WOOL,WL*.92f);for(int j=-2;j<4;j++)for(int i=0;i<13;i++){float a=(i+.5f*(j&1))/12.f*3.6f-1.8f;V n(sinf(a),-.1f,-cosf(a));V q=V(0,.175f-j*.052f,-.005f)+n*(j<0?.196f:.205f);V e1=norm(cross(n,V(R.f()-.5f,1,0))),e2=cross(n,e1);float ph=R.f()*6.28f;tube(h,8,28,[=](float t){float A=ph+t*1.5f*2*PI,r=.038f*(1-.7f*t);return q+e1*(r*cosf(A))+e2*(r*sinf(A))+n*(.022f*t);},[](float t){return .014f*capr(t,.1f,.9f);},1,n);}
  fuzz(nm(o,M_FUZZ,WL*1.05f),h,14000,.021f,.0006f,1.2f,19);O_BEARD=add(o);}
 {Obj*o=new Obj;V WL(.93f,.90f,.84f);Mesh&b=nm(o,M_WOOL,WL);for(int k=0;k<4;k++){float f=k*1.57f;tube(b,10,30,[=](float t){float a=f+t*5;float r=.0085f;return V((t-.42f)*.118f,.020f*sinf(PI*t)+r*cosf(a),-.012f*t+r*sinf(a));},[](float t){return .0135f*(1-.25f*t)*capr(t,.14f,.80f)+.0003f;},1,V(0,0,1));}fuzz(nm(o,M_FUZZ,WL*1.08f),b,2600,.017f,.0007f,1.f,23);O_BROW=add(o);}
 {Obj*o=new Obj;ball(nm(o,M_GLOSS,V(.012f,.009f,.008f)),V(0),.0245f,24);ball(nm(o,M_PLAIN,V(3.f)),V(.0085f,.0100f,.0200f),.0056f,10);O_PUPIL=add(o);}
 {Obj*o=new Obj;Mesh&l=nm(o,M_SKIN,V(.70f,.34f,.24f));surf(l,36,16,[](float u,float v){float a=u*2*PI,b=v*PI*.5f;return V(cosf(a)*sinf(b),cosf(b),sinf(a)*sinf(b))*.0545f;},false,true);tube(l,10,40,[](float t){float a=t*2*PI;return V(.0535f*cosf(a),0,.0535f*sinf(a));},[](float){return .0050f;});O_LID=add(o);} // half shell, rotates about x
 {Obj*o=new Obj;Mesh&f=nm(o,M_WOOL,CREAM);tube(f,22,90,[](float t){float a=t*2*PI;return V(.205f*cosf(a),.006f*sinf(3*a),.200f*sinf(a));},[](float t){return .046f*(1+.08f*sinf(t*2*PI*15));},1,V(0,1,0));fuzz(nm(o,M_FUZZ,CREAM*1.03f),f,14000,.034f,.0011f,.8f,31);O_BRIM=add(o);}
 {Obj*o=new Obj;Mesh&f=nm(o,M_WOOL,CREAM);ball(f,V(0),.050f,26);fuzz(nm(o,M_FUZZ,CREAM*1.03f),f,6000,.036f,.0011f,.7f,37);O_POM=add(o);}
 for(int pt=0;pt<2;pt++){Obj*o=new Obj; // --- mitten: wrist at origin, fingers to +y, palm to +z, thumb to +x
  Mesh&m=nm(o,M_KNIT,GREEN);m.seed=17;tube(m,40,40,[](float t){return V(0,-.01f+t*.185f,.010f*sinf(t*3));},[=](float t){float r=mixf(.050f,.071f,ss(0,.5f,t));if(pt)r*=1-.16f*ss(.5f,1,t);return r*capr(t,.0f,.62f)+.0004f;},.66f,V(0,0,1));
  Mesh&th=nm(o,M_KNIT,GREEN);th.seed=11;vector<V>q={V(.030f,.030f,.008f),V(.066f,.062f,.018f),V(.083f,.098f,.024f),V(.080f,.128f,.026f)};tube(th,26,24,[=](float t){return cr3(q,t);},[](float t){return .0275f*capr(t,.0f,.62f)+.0004f;},1);
  if(pt){Mesh&f=nm(o,M_KNIT,GREEN);f.seed=15;vector<V>k={V(.024f,.09f,.004f),V(.028f,.15f,.004f),V(.030f,.21f,.003f),V(.031f,.262f,-.002f)};tube(f,26,30,[=](float t){return cr3(k,t);},[](float t){return .0290f*capr(t,.0f,.78f)+.0004f;},1);}
  Mesh&c=nm(o,M_WOOL,CREAM);tube(c,18,50,[](float t){float a=t*2*PI;return V(.050f*cosf(a),-.018f,.046f*sinf(a));},[](float t){return .034f*(1+.08f*sinf(t*2*PI*9));},1,V(0,1,0));fuzz(nm(o,M_FUZZ,CREAM*1.03f),c,5200,.026f,.0010f,.8f,41);fuzz(nm(o,M_FUZZ,GREEN*1.6f),m,2600,.009f,.0005f,1.f,43);(pt?O_MITP:O_MIT)=add(o);}
 {Obj*o=new Obj; // --- boot: ankle at origin, toe to +z, sole at y=-.115
  V BL(.026f,.019f,.017f);Mesh&b=nm(o,M_LEATHER,BL);tube(b,30,40,[](float t){vector<V>k={V(0,-.055f,-.080f),V(0,-.052f,-.02f),V(0,-.056f,.06f),V(0,-.060f,.150f)};return cr3(k,t);},[](float t){return mixf(.060f,.074f,ss(.2f,.9f,t))*capr(t,.22f,.62f)+.0005f;},.80f,V(0,1,0));tube(b,28,12,[](float t){return V(0,-.07f+t*.115f,-.022f);},[](float t){return .068f+.008f*t;},1,V(0,0,1));Mesh&s=nm(o,M_LEATHER,V(.10f,.05f,.025f));tube(s,24,40,[](float t){return V(0,-.103f,-.09f+.262f*t);},[](float t){return .080f*capr(t,.25f,.65f)*(1-.12f*sinf(t*PI*1.2f))+.0005f;},.16f,V(0,1,0));
  Mesh&f=nm(o,M_WOOL,CREAM);tube(f,16,50,[](float t){float a=t*2*PI;return V(.076f*cosf(a),.045f,-.022f+.076f*sinf(a));},[](float){return .030f;},1,V(0,1,0));fuzz(nm(o,M_FUZZ,CREAM*1.03f),f,4200,.024f,.0010f,.8f,47);O_BOOT=add(o);}
 {Obj*o=new Obj; // --- cardboard reindeer on a stick, origin at the middle of the face
  Mesh&f=nm(o,M_CARD,KRAFT),&e=nm(o,M_CARD,KRAFT*.62f),&d=nm(o,M_CARD,DKRAFT),&d2=nm(o,M_CARD,DKRAFT*.7f),&l=nm(o,M_PAPERC,V(.80f,.62f,.40f)),&w=nm(o,M_PAPERC,V(.88f,.85f,.78f)),&k=nm(o,M_MARK,V(.02f,.014f,.012f)),&tp=nm(o,M_PAPERC,V(.80f,.70f,.42f));
  auto ell=[](float cx,float cy,float rx,float ry,float wob,int sd){vector<P2>v;for(int i=0;i<40;i++){float a=i*2*PI/40;float r=1+wob*(h1(i/3,sd)-.5f);v.push_back({cx+rx*cosf(a)*r,cy+ry*sinf(a)*r});}return v;};
  // antlers, each one different, glued on behind the head
  vector<P2>an={{.05f,.14f},{.09f,.24f},{.12f,.30f},{.07f,.36f},{.08f,.42f},{.12f,.40f},{.155f,.345f},{.19f,.40f},{.185f,.48f},{.225f,.50f},{.25f,.46f},{.235f,.385f},{.29f,.41f},{.34f,.47f},{.375f,.45f},{.36f,.385f},{.27f,.325f},{.20f,.27f},{.16f,.20f},{.12f,.11f}};
  vector<P2>a1=an,a2;for(auto&q:an)a2.push_back({-q.x*1.02f,(q.y-.1f)*.90f+.1f});a2[8].y+=.03f;cut(d,d2,smooth(a1,5),-.024f,-.012f);cut(d,d2,smooth(a2,5),-.024f,-.012f);
  // ears
  vector<P2>er={{.12f,.10f},{.20f,.165f},{.30f,.175f},{.345f,.13f},{.27f,.075f},{.16f,.055f}},el;for(auto&q:er)el.push_back({-q.x,q.y*.92f+.01f});cut(f,e,smooth(er,6),-.012f,-.002f);cut(f,e,smooth(el,6),-.012f,-.002f);
  vector<P2>ei={{.19f,.125f},{.25f,.15f},{.305f,.133f},{.25f,.10f}};cut(l,e,smooth(ei,5),-.002f,.001f);vector<P2>ej;for(auto&q:ei)ej.push_back({-q.x,q.y*.92f+.01f});cut(l,e,smooth(ej,5),-.002f,.001f);
  // head and neck
  vector<P2>hd={{0,.215f},{.11f,.20f},{.175f,.12f},{.180f,.02f},{.165f,-.08f},{.185f,-.16f},{.165f,-.245f},{.095f,-.29f},{.09f,-.46f},{-.10f,-.46f},{-.10f,-.29f},{-.175f,-.24f},{-.19f,-.155f},{-.165f,-.07f},{-.178f,.03f},{-.170f,.125f},{-.10f,.205f}};cut(f,e,smooth(hd,6),-.002f,.012f);
  cut(l,e,ell(0,-.170f,.168f,.108f,.03f,3),.012f,.020f); // muzzle
  // tuft of paper hair
  vector<P2>tf={{-.07f,.17f},{-.085f,.255f},{-.03f,.215f},{.0f,.285f},{.03f,.215f},{.09f,.25f},{.06f,.165f},{0,.14f}};cut(d,d2,tf,.012f,.018f);
  // googly eyes of different size, looking in different directions
  cut(w,w,ell(-.077f,.052f,.066f,.070f,.02f,5),.012f,.022f);cut(w,w,ell(.075f,.045f,.053f,.055f,.02f,6),.012f,.022f);ball(k,V(-.060f,.040f,.029f),.027f,20);ball(k,V(.089f,.058f,.027f),.023f,20);for(float s:{-1.f,1.f})ball(nm(o,M_PLAIN,V(3.f)),V(s<0?-.050f:.097f,s<0?.052f:.068f,.051f),.0055f,8);
  // red wool nose
  Mesh&ns=nm(o,M_WOOL,V(.78f,.022f,.020f));ball(ns,V(.004f,-.098f,.060f),.056f,26);fuzz(nm(o,M_FUZZ,V(.92f,.05f,.04f)),ns,3600,.018f,.0009f,.8f,53);
  // the grin, drawn with a marker, two paper teeth
  vector<V>gr={V(-.148f,-.150f,.021f),V(-.105f,-.205f,.021f),V(-.030f,-.232f,.021f),V(.055f,-.226f,.021f),V(.120f,-.188f,.021f),V(.158f,-.128f,.021f)};tube(k,8,50,[=](float t){return cr3(gr,t);},[](float t){return .0062f*(1+.25f*sinf(t*19));},1,V(0,0,1));tube(k,8,12,[](float t){return V(-.165f+.034f*t,-.142f-.016f*t,.021f);},[](float){return .005f;});tube(k,8,12,[](float t){return V(.140f+.036f*t,-.134f+.012f*t,.021f);},[](float){return .005f;});
  cut(w,w,{{-.028f,-.228f},{.020f,-.231f},{.018f,-.272f},{-.024f,-.268f}},.020f,.025f);cut(w,w,{{.024f,-.231f},{.066f,-.222f},{.066f,-.258f},{.027f,-.268f}},.020f,.025f);
  // brows
  tube(k,8,16,[](float t){return V(-.140f+.095f*t,.140f+.022f*sinf(PI*t),.013f);},[](float){return .0065f;});tube(k,8,16,[](float t){return V(.035f+.080f*t,.128f+.020f*t,.013f);},[](float){return .0065f;});
  // masking tape and stick
  cut(tp,tp,{{.075f,.155f},{.175f,.215f},{.190f,.185f},{.090f,.125f}},.012f,.0135f);cut(tp,tp,{{-.13f,-.36f},{.12f,-.345f},{.12f,-.385f},{-.13f,-.40f}},.012f,.0135f);cut(tp,tp,{{-.08f,-.17f},{.08f,-.16f},{.08f,-.21f},{-.08f,-.22f}},-.040f,-.038f);
  Mesh&st=nm(o,M_BOARD,V(.62f,.42f,.22f));st.ax=1;cyl(st,V(0,.0f,-.026f),V(0,-.86f,-.48f),.0175f,14);O_DEER=add(o);}
 auto board=[&](Obj*o,V c,V h,V col,int ax,float sd,int mat=M_BOARD){Mesh&m=nm(o,mat,col*(.86f+.28f*h1(sd*97,5)));m.ax=ax;m.seed=sd;rbox(m,c,h,.006f,2);};
 {Obj*o=new Obj; // --- the wall with the heart hole. front = +z, back = raw wood
  const float X0=-1.62f,X1=1.95f,Y1=3.1f,TH=.035f;float RX=.80f,RY0=.80f,RY1=.62f;Mesh&f=nm(o,M_WALLP);Mesh&bk=nm(o,M_BOARD,V(.50f,.31f,.17f));bk.ax=1;int N=480;vector<P2>h(N+1),r(N+1);for(int i=0;i<=N;i++){h[i]=heart((float)i/N);float l=max(fabsf(h[i].x)/RX,h[i].y>0?h[i].y/RY1:-h[i].y/RY0);r[i]={h[i].x/l,h[i].y/l};}
  for(P2 c:{P2{RX,RY1},P2{-RX,RY1},P2{RX,-RY0},P2{-RX,-RY0}}){int b=0;float bd=9;for(int i=0;i<=N;i++){float q=hypotf(r[i].x-c.x,r[i].y-c.y);if(q<bd){bd=q;b=i;}}r[b]=c;}
  for(int s=0;s<2;s++){Mesh&m=s?bk:f;float z=s?-TH:TH;V n(0,0,s?-1:1);uint32_t k=m.p.size();for(int i=0;i<=N;i++){m.vtx(V(h[i].x,HY+h[i].y,z),n,V(0));m.vtx(V(r[i].x,HY+r[i].y,z),n,V(0));}for(int i=0;i<N;i++){m.tri(k+i*2,k+i*2+1,k+i*2+3);m.tri(k+i*2,k+i*2+3,k+i*2+2);}
   auto rc=[&](float a,float b,float c,float d){if(s)m.quad(V(c,b,z),V(a,b,z),V(a,d,z),V(c,d,z));else m.quad(V(a,b,z),V(c,b,z),V(c,d,z),V(a,d,z));};float yb=HY-RY0,yt=HY+RY1;rc(s?X0:-8.f,0,-RX,Y1);rc(RX,0,X1,Y1);rc(-RX,0,RX,yb);rc(-RX,yt,RX,Y1);}
  Mesh&ed=nm(o,M_PAINT,RED*1.1f);surf(ed,N,1,[&](float u,float v){P2 q=heart(u);return V(q.x,HY+q.y,mixf(TH,-TH,v));});
  Mesh&rim=nm(o,M_CANE);rim.seed=26;tube(rim,20,420,[](float t){P2 q=heart(t,HS*1.045f);return V(q.x,HY+q.y,.045f);},[](float){return .036f;},1,V(0,0,1));
  Mesh&rb=nm(o,M_PAINT,RED);tube(rb,12,300,[](float t){P2 q=heart(t,HS*1.03f);return V(q.x,HY+q.y,-.040f);},[](float){return .022f;},1,V(0,0,1));
  for(int i=0;i<26;i++){P2 q=heart((i+.5f)/26,HS*1.17f);if(q.y>.2f&&fabsf(q.x)<.12f)continue;if(q.y<-.55f&&fabsf(q.x)<.05f)continue;bulbs.push_back(V(q.x,HY+q.y,.070f));}
  // right end of the wall: painted post, candy stripes
  Mesh&po=nm(o,M_CANE);po.seed=9;tube(po,28,60,[=](float t){return V(X1,t*Y1,0);},[](float){return .062f;},1,V(0,0,1));
  // red wainscot
  for(int i=0;i<62;i++){float x=-7.88f+i*.16f;if(x>X1-.1f)break;board(o,V(x+.08f,.17f,TH+.012f),V(.0765f,.17f,.014f),V(.52f,.028f,.026f),1,i+300,M_PAINT);}rbox(nm(o,M_PAINT,V(.84f,.76f,.60f)),V(-3.05f,.355f,TH+.022f),V(4.95f,.022f,.028f),.008f);
  // back: frame of studs
  board(o,V(-.95f,1.55f,-.075f),V(.045f,1.55f,.04f),V(.55f,.35f,.19f),1,11);board(o,V(.98f,1.55f,-.075f),V(.045f,1.55f,.04f),V(.55f,.35f,.19f),1,12);board(o,V(1.86f,1.55f,-.075f),V(.045f,1.55f,.04f),V(.55f,.35f,.19f),1,13);board(o,V(.0f,.80f,-.075f),V(.95f,.045f,.04f),V(.55f,.35f,.19f),0,14);board(o,V(.0f,2.22f,-.075f),V(.95f,.045f,.04f),V(.55f,.35f,.19f),0,15);
  O_WALL=add(o);}
 {Obj*o=new Obj; // --- the backstage room
  for(int i=0;i<48;i++){float z=-5.6f+i*.225f;for(int j=0;j<3;j++){float x0=-1.7f+j*2.1f-(i%3)*.5f;board(o,V(x0+1.05f,-.02f,z),V(1.047f,.02f,.110f),V(.36f,.19f,.090f),0,i*3+j+40);}}
  for(int i=0;i<26;i++)for(int j=0;j<3;j++)board(o,V(-6.9f+j*2.1f+(i%3)*.3f,-.021f,.14f+i*.225f),V(1.047f,.02f,.110f),V(.36f,.19f,.090f),0,i*3+j+400);
  for(int i=0;i<13;i++){float z=-.10f-i*.215f;board(o,V(-1.56f,1.55f,z),V(.02f,1.55f,.1055f),TEAL,1,i+130);}
  rbox(nm(o,M_PAINT,V(.62f,.50f,.33f)),V(-1.525f,.09f,-1.35f),V(.02f,.09f,1.30f),.006f);
  for(int i=0;i<16;i++)board(o,V(1.0f+i*.25f,1.55f,-5.2f),V(.123f,1.55f,.02f),TEAL*.8f,1,i+160);
  // diagonal wall with the open door
  V a(-1.56f,0,-2.86f),d=norm(V(1,0,-1)),n=norm(V(1,0,1));Q q=qfrom(V(1,0,0),d);auto dg=[&](float s,float y,V h,V col,int ax,float sd,int mat){Mesh&m=nm(o,mat,col*(.86f+.28f*h1(sd*97,5)));m.ax=ax;m.seed=sd;uint32_t b=m.p.size();rbox(m,V(0),h,.006f,2);for(uint32_t k=b;k<m.p.size();k++){m.n[k]=rot(q,m.n[k]);m.p[k]=a+d*s+V(0,y,0)+rot(q,m.p[k]);}};(void)n;
  for(int i=0;i<2;i++)dg(.11f+i*.22f,1.55f,V(.108f,1.55f,.02f),TEAL,1,i+180,M_BOARD);for(int i=0;i<6;i++)dg(.55f+i*.22f,2.68f,V(.108f,.45f,.02f),TEAL,1,i+185,M_BOARD);for(int i=0;i<8;i++)dg(1.87f+i*.22f,1.55f,V(.108f,1.55f,.02f),TEAL,1,i+195,M_BOARD);
  V fr(.66f,.10f,.06f);dg(.46f,1.10f,V(.045f,1.10f,.05f),fr,1,210,M_PAINT);dg(1.74f,1.10f,V(.045f,1.10f,.05f),fr,1,211,M_PAINT);dg(1.10f,2.23f,V(.70f,.05f,.055f),fr,0,212,M_PAINT);dg(1.10f,.015f,V(.60f,.018f,.075f),WOODC,0,213,M_BOARD);
  {Mesh&cp=nm(o,M_PAINT,V(.62f,.50f,.33f));cp.ax=1;rbox(cp,V(-1.53f,1.55f,-2.85f),V(.07f,1.55f,.075f),.01f);Mesh&bp=nm(o,M_PLAIN,V(.02f,.03f,.03f));bp.quad(V(-1.60f,0,-.03f),V(-1.60f,0,-2.95f),V(-1.60f,3.1f,-2.95f),V(-1.60f,3.1f,-.03f));}
  // snow outside, drift over the threshold
  Mesh&s=nm(o,M_SNOW);surf(s,60,60,[](float u,float v){float x=-9+u*9.5f,z=-10+v*9;float dd=((x+1.56f)+(z+2.86f))*.7071f;float y=.012f+.10f*fbm(V(x*1.1f,z*1.1f,0))*ss(.1f,-1.2f,dd)-ss(-.02f,.06f,dd)*.3f;return V(x,y,z);},true);
  {V c=a+d*1.12f+n*.02f;surf(s,30,12,[=](float u,float v){float w=(u-.5f)*1.05f;float r=.20f+.10f*vn(V(u*6,0,3));return c+d*w+norm(V(1,0,1))*((v-.35f)*r*1.4f)+V(0,.035f*sinf(PI*v)*sinf(PI*u)*(.6f+.8f*vn(V(u*9,v*4,1)))-.002f,0);},true);}
  O_ROOM=add(o);}
 {Obj*o=new Obj;Mesh&n=nm(o,M_NIGHT);n.quad(V(-9.5f,-1,-2.0f),V(-9.5f,-1,-14),V(-9.5f,6,-14),V(-9.5f,6,-2.0f));n.quad(V(-9.5f,-1,-10),V(3,-1,-10),V(3,6,-10),V(-9.5f,6,-10)); // dark fir trees
  Mesh&t=nm(o,M_WOOL,V(.13f,.30f,.34f));for(int i=0;i<9;i++){float x=-8.2f+h1(i,1)*2.6f,z=-4.0f-i*.85f+h1(i,2)*.4f,H=1.6f+h1(i,3)*1.5f;for(int k=0;k<4;k++)lathe(t,18,{{0,H*(.45f+.18f*k)},{.55f*(1-.2f*k),H*(.12f+.19f*k)},{0,H*(.16f+.19f*k)}},V(x,0,z));}
  O_NIGHT=add(o);}
 {Obj*o=new Obj;V c(.50f,.31f,.16f);for(int i=0;i<4;i++)for(int s=-1;s<=1;s+=2){board(o,V(0,.055f+i*.100f,s*.225f),V(.33f,.046f,.012f),c,0,i*2+(s>0)+220);board(o,V(s*.325f,.055f+i*.100f,0),V(.012f,.046f,.215f),c,2,i*2+(s>0)+230);}for(int i=0;i<5;i++)board(o,V(0,.412f,-.19f+i*.095f),V(.345f,.012f,.045f),c*1.1f,0,i+240);O_CRATE=add(o);}
 {Obj*o=new Obj; // --- like counter: box, heart, three flip cards. origin = centre, faces +z
  Mesh&b=nm(o,M_PAINT,V(.60f,.032f,.028f));rbox(b,V(0,0,0),V(.46f,.155f,.055f),.022f,4);Mesh&g=nm(o,M_BRASS);for(int s=-1;s<=1;s+=2)for(int t=-1;t<=1;t+=2)ball(g,V(s*.43f,t*.125f,.052f),.011f,12);
  Mesh&h=nm(o,M_FELT,V(.86f,.06f,.07f)),&h2=nm(o,M_FELT,V(.86f,.06f,.07f));rbox(nm(o,M_PAPERC,V(.88f,.80f,.62f)),V(-.315f,0,.054f),V(.108f,.122f,.006f),.004f);vector<P2>hp;for(int i=0;i<60;i++){P2 q=heart(i/60.f,.0056f);hp.push_back({q.x-.315f,q.y+.010f});}cut(h,h2,hp,.060f,.078f);fuzz(nm(o,M_FUZZ,V(.95f,.10f,.10f)),h,1500,.007f,.0005f,1.f,3);
  for(int c=0;c<3;c++){Mesh&f=nm(o,M_FLAP);f.seed=c;float x=-.092f+c*.187f;f.quad(V(x-.088f,-.125f,.0605f),V(x+.088f,-.125f,.0605f),V(x+.088f,.125f,.0605f),V(x-.088f,.125f,.0605f));Mesh&r=nm(o,M_LEATHER,V(.03f));for(int s=-1;s<=1;s+=2)cyl(r,V(x+s*.082f,0,.058f),V(x+s*.090f,0,.058f),.013f,12);}
  O_COUNT=add(o);}
 {Obj*o=new Obj;Mesh&b=nm(o,M_BRASS);lathe(b,48,{{.010f,.002f},{.045f,-.006f},{.075f,-.035f},{.088f,-.075f},{.108f,-.110f},{.118f,-.122f},{.112f,-.122f},{.080f,-.075f},{0,-.02f}});ball(b,V(0,.008f,0),.016f,14);ball(b,V(0,-.128f,0),.022f,14);O_BELL=add(o);}
 for(int k=0;k<7;k++){Obj*o=new Obj;V h=GH[k];static const V rc[]={V(.06f,.40f,.40f),V(.85f,.78f,.62f),V(.62f,.04f,.03f),V(.70f,.05f,.04f),V(.86f,.60f,.16f),V(.80f,.72f,.55f),V(.70f,.05f,.04f)};Mesh&m=nm(o,M_GIFT);m.seed=k;rbox(m,V(0),h,.010f,3);Mesh&r=nm(o,M_RIB,rc[k]);float w=.022f,e=.0022f;rbox(r,V(0),V(w,h.y+e,h.z+e),.002f,1);rbox(r,V(0),V(h.x+e,h.y+e,w),.002f,1);bow(r,1.75f,h.y+.001f);O_GIFT[k]=add(o);}
 {Obj*o=new Obj;Mesh&m=nm(o,M_WALLP);m.quad(V(-1,0,0),V(9,0,0),V(9,6,0),V(-1,6,0));rbox(nm(o,M_PAINT,V(.52f,.028f,.026f)),V(4,.17f,.015f),V(5,.17f,.014f),.004f);O_SIDE=add(o);}
 {Obj*o=new Obj;ball(nm(o,M_BULB),V(0),.0215f,14);O_BULB=add(o);}
 {Obj*o=new Obj;Mesh&t=nm(o,M_TEX);t.seed=0;t.quad(V(-.50f,-.35f,.012f),V(.50f,-.35f,.012f),V(.50f,.35f,.012f),V(-.50f,.35f,.012f));for(int s=-1;s<=1;s+=2){board(o,V(0,s*.375f,.012f),V(.55f,.032f,.024f),V(.56f,.34f,.16f),0,250+s);board(o,V(s*.525f,0,.012f),V(.032f,.37f,.024f),V(.56f,.34f,.16f),1,254+s);}cyl(nm(o,M_PAPERC,V(.9f)),V(.20f,-.335f,.045f),V(.29f,-.335f,.045f),.012f,12);O_BOARD=add(o);}
 {Obj*o=new Obj;Mesh&t=nm(o,M_TEX);t.seed=1;uint32_t c=t.vtx(V(0,0,.03f),V(0,0,1),V(.5f,.5f,0));for(int i=0;i<=64;i++){float a=i*2*PI/64;t.vtx(V(.21f*cosf(a),.21f*sinf(a),.03f),V(0,0,1),V(.5f+.5f*cosf(a),.5f+.5f*sinf(a),0));}for(int i=0;i<64;i++)t.tri(c,c+1+i,c+2+i);Mesh&r=nm(o,M_PAINT,V(.62f,.05f,.04f));tube(r,16,90,[](float t){float a=t*2*PI;return V(.225f*cosf(a),.225f*sinf(a),.02f);},[](float){return .032f;},1,V(0,0,1));ball(nm(o,M_BRASS),V(0,0,.045f),.016f,14);O_CLOCK=add(o);}
 for(int k=0;k<2;k++){Obj*o=new Obj;Mesh&m=nm(o,M_LEATHER,V(.05f,.025f,.02f));vector<P2>p=k?vector<P2>{{-.013f,-.03f},{.013f,-.03f},{.010f,.12f},{0,.14f},{-.010f,.12f}}:vector<P2>{{-.009f,-.035f},{.009f,-.035f},{.007f,.165f},{0,.185f},{-.007f,.165f}};cut(m,m,p,k?.040f:.047f,k?.045f:.052f);(k?O_HAND2:O_HAND1)=add(o);}
 {Obj*o=new Obj; // --- sleigh, seen from the side through the door; length along x
  Mesh&b=nm(o,M_PAINT,V(.60f,.03f,.03f)),&b2=nm(o,M_PAINT,V(.45f,.02f,.02f));vector<P2>s={{-.75f,.30f},{-.80f,.62f},{-.86f,.98f},{-.72f,1.02f},{-.58f,.78f},{-.30f,.62f},{.20f,.60f},{.50f,.78f},{.66f,.92f},{.80f,.80f},{.72f,.52f},{.52f,.32f},{0,.26f}};for(int z=-1;z<=1;z+=2)cut(b,b2,smooth(s,5),z*.36f-.02f,z*.36f+.02f);rbox(b2,V(0,.33f,0),V(.62f,.03f,.35f),.01f);rbox(b2,V(-.74f,.66f,0),V(.04f,.34f,.35f),.01f);Mesh&g=nm(o,M_BRASS);for(int z=-1;z<=1;z+=2){tube(g,10,60,[=](float t){vector<V>k={V(-1.0f,.10f,z*.36f),V(-.4f,.04f,z*.36f),V(.5f,.04f,z*.36f),V(1.0f,.16f,z*.36f),V(1.16f,.42f,z*.36f),V(1.02f,.58f,z*.36f),V(.90f,.46f,z*.36f)};return cr3(k,t);},[](float){return .024f;});for(float x:{-.5f,.4f})cyl(g,V(x,.05f,z*.36f),V(x,.32f,z*.36f),.018f,10);tube(g,8,60,[=](float t){return V(-.70f+1.42f*t,.70f-.14f*sinf(PI*t)+.05f*t,z*.385f);},[](float){return .013f;});}
  Mesh&w=nm(o,M_SNOW);tube(w,14,20,[](float t){return V(-.79f,1.01f,-.36f+.72f*t);},[](float t){return .05f*capr(t,.1f,.9f)+.001f;},.7f);O_SLEIGH=add(o);}
 {Obj*o=new Obj;ball(nm(o,M_SNOW),V(0),.017f,8);O_FLAKE=add(o);}
 {Obj*o=new Obj;for(int i=0;i<5;i++)board(o,V(.12f+i*.24f,1.08f,0),V(.118f,1.07f,.02f),V(.36f,.19f,.095f),1,i+270,M_BOARD);for(float y:{.45f,1.70f})board(o,V(.60f,y,.030f),V(.56f,.05f,.012f),V(.22f,.115f,.06f),0,275+y,M_BOARD);ball(nm(o,M_BRASS),V(1.10f,1.05f,.06f),.035f,18);O_LEAF=add(o);}
}
