// mats.h - hand-made materials: felt, wool, knitting, cardboard, painted wood, paper
enum Mat{M_PLAIN,M_FELT,M_WOOL,M_FUZZ,M_SKIN,M_KNIT,M_LEATHER,M_BOARD,M_WALLP,M_CARD,M_PAPERC,M_GIFT,M_RIB,M_TEX,M_FLAP,M_BULB,M_BRASS,M_SNOW,M_NIGHT,M_EYEB,M_GLOSS,M_CANE,M_PAINT,M_MARK};
struct Tex{int w=0,h=0;vector<unsigned char>d;V at(float u,float v)const{float x=cl(u)*(w-1),y=cl(v)*(h-1);int i=min((int)x,w-2),j=min((int)y,h-2);float a=x-i,b=y-j;auto P=[&](int X,int Y){const unsigned char*p=&d[(Y*w+X)*3];return V(p[0],p[1],p[2])/255.f;};V c=mix(mix(P(i,j),P(i+1,j),a),mix(P(i,j+1),P(i+1,j+1),a),b);return c*c;}}; // gamma 2
static vector<Tex> tex;static vector<unsigned char> glyph;static const int GW=96,GHH=150; // glyphs 0-9
static int gG[2][3];static float gFl[3];static float gLamp=0,gTw[3]={1,1,1};
static float fbm(V p){return vn(p)*.5f+vn(p*2.1f)*.3f+vn(p*4.3f)*.2f;}
static float star5(float x,float y,float r,float k){float a=atan2f(x,y),l=sqrtf(x*x+y*y),t=2*PI/5;a=fabsf(fmodf(a+4*PI+t/2,t)-t/2);V A(0,r,0),B(r*k*sinf(t/2),r*k*cosf(t/2),0),p(l*sinf(a),l*cosf(a),0),e=B-A,q=p-A;return (e.x*q.y-e.y*q.x)/len(e);}
static float flake(float x,float y,float r){float l=sqrtf(x*x+y*y),a=atan2f(y,x);a=fabsf(fmodf(a+4*PI,PI/3)-PI/6);float X=l*cosf(a),Y=l*sinf(a);float d=max(fabsf(Y)-r*.07f,X-r);for(float k:{.45f,.72f}){float u=(X-r*k)*.5f+Y*-.866f,w=(X-r*k)*.866f+Y*.5f;(void)u;d=min(d,max(fabsf((X-r*k)*.8f-Y*.6f)-r*.06f,max(Y-r*.28f,-(Y))));(void)w;}return d;}
static Surf evalMat(const Mesh&m,const Inst&in,V p,V n,V uv){Surf s;s.n=n;s.alb=m.tint*in.tint;if(m.dyn){float a=uv.x*2*PI;p=V(cosf(a)*.09f,uv.y*.5f,sinf(a)*.09f)+V(m.seed);}
 switch(m.mat){
 case M_FELT:{float f=vn(p*260),g=vn(p*70);s.alb=s.alb*(.74f+.26f*f+.22f*(g-.5f)+.16f*(vn(p*9)-.5f));s.n=norm(n+vng(p*190)*.055f+vng(p*48)*.05f+vng(p*9)*.05f);s.ro=.95f;s.f0=.02f;s.sheen=.9f;s.wrap=.12f;break;}
 case M_WOOL:case M_FUZZ:{float f=vn(p*150);s.alb=s.alb*(.80f+.26f*f);if(m.mat==M_WOOL)s.n=norm(n+vng(p*160)*.10f+vng(p*55)*.10f);s.ro=1;s.f0=0;s.sheen=.35f;s.wrap=.35f;break;}
 case M_SKIN:{s.alb=s.alb*(.93f+.14f*vn(p*22));s.n=norm(n+vng(p*30)*.018f+vng(p*150)*.012f);s.ro=.62f;s.f0=.03f;s.wrap=.40f;s.sheen=.35f;break;}
 case M_KNIT:{float a=uv.x*26,b=uv.y*m.seed;float c=a-floorf(a)-.5f,y=b+fabsf(c)*1.1f,d=y-floorf(y)-.5f,hx=c>0?1.f:-1.f;s.alb=s.alb*(.50f+.50f*ss(.5f,.1f,fabsf(d))*ss(.5f,.30f,fabsf(c))+.12f);V t=norm(cross(V(0,1,0),n)),bt=cross(n,t);s.n=norm(n+t*(hx*.40f*(fabsf(c)*2-.5f))+bt*(d*.8f)+vng(p*300)*.06f);s.ro=.95f;s.f0=.02f;s.sheen=.7f;s.wrap=.1f;break;}
 case M_LEATHER:s.alb=s.alb*(.8f+.4f*vn(p*30));s.ro=.34f+.12f*vn(p*18);s.f0=.045f;s.n=norm(n+vng(p*120)*.03f+vng(p*24)*.04f);break;
 case M_BOARD:{V q=m.ax==0?V(p.x*2.2f,p.y*34,p.z*34):m.ax==1?V(p.x*34,p.y*2.2f,p.z*34):V(p.x*34,p.y*34,p.z*2.2f);q+=V(m.seed*13.7f);V w=q+V(vn(q*.23f)*2.5f);float g=vn(w),k=vn(q*V(1,1,1)*.35f);s.alb=s.alb*(.70f+.38f*g+.30f*(k-.5f));s.n=norm(n+vng(w)*.09f+vng(p*60)*.02f);s.ro=.62f;s.f0=.03f;break;}
 case M_PAINT:{float b=vn(V(p.x*5,p.y*70,p.z*70)+V(m.seed*3)),w=vn(p*7);s.alb=s.alb*(.90f+.12f*b+.10f*(w-.5f));s.n=norm(n+vng(V(p.x*14,p.y*60,p.z*60))*.05f+vng(p*24)*.03f);s.ro=.42f;s.f0=.04f;break;}
 case M_WALLP:{ // front of the wall: cream paint, soft stripes, stamped snowflakes and stars
  float x=p.x,y=p.y;V cream(.90f,.83f,.68f),st(.70f,.10f,.075f);float u=x/.24f;u-=floorf(u);float w=.006f*(vn(V(y*6,x*40,0))-.5f)*40;float band=ss(.655f,.67f,u+w*.02f)*ss(.985f,.97f,u+w*.02f)*.92f;s.alb=mix(cream,st,band);
  float gx=x/.24f-.32f,gy=y/.27f;int i=floorf(gx+.5f);gy+=(i&1)*.5f;int j=floorf(gy+.5f);float X=(gx-i)*.24f,Y=(gy-j)*.27f;float jr=h1(i,j)*.7f;float cx=X*cosf(jr)-Y*sinf(jr),cy=X*sinf(jr)+Y*cosf(jr);float d=(i+j)&1?star5(cx,cy,.034f,.45f):flake(cx,cy,.046f);float ink=ss(.0018f,-.0018f,d)*(.72f+.28f*ss(.25f,.45f,vn(p*90)));s.alb=mix(s.alb,V(.66f,.045f,.035f),ink);
  s.alb=s.alb*(.93f+.14f*fbm(p*5));s.n=norm(n+vng(V(p.x*60,p.y*9,0))*.035f+vng(p*26)*.02f);s.ro=.55f;break;}
 case M_CARD:{float f=vn(p*V(1,1,1)*60),c=sinf(p.y*520);s.alb=s.alb*(.86f+.16f*f+.05f*c);s.n=norm(n+V(0,cosf(p.y*520)*.05f,0)+vng(p*40)*.03f);s.ro=.8f;s.f0=.03f;break;}
 case M_PAPERC:s.alb=s.alb*(.95f+.08f*vn(p*80));s.n=norm(n+vng(p*90)*.02f);s.ro=.75f;break;
 case M_MARK:s.ro=.5f;break;
 case M_GIFT:{float u,v;V a(fabsf(n.x),fabsf(n.y),fabsf(n.z));if(a.y>a.x&&a.y>a.z){u=p.x;v=p.z;}else if(a.x>a.z){u=p.z;v=p.y;}else{u=p.x;v=p.y;}static const V c0[]={V(.90f,.52f,.05f),V(.03f,.22f,.42f),V(.80f,.72f,.55f),V(.05f,.27f,.13f),V(.55f,.030f,.06f),V(.62f,.30f,.42f),V(.36f,.50f,.55f)},c1[]={V(.95f,.88f,.70f),V(.80f,.82f,.80f),V(.66f,.04f,.03f),V(.88f,.70f,.22f),V(.90f,.80f,.62f),V(.92f,.85f,.75f),V(.90f,.90f,.86f)};int k=((int)m.seed)%7;float sz=.075f;float d=1;if(k==2||k==5){float w=(u+v)/.07f;w-=floorf(w);d=w<.45f?-1:1;}else{float r=floorf(v/sz+.5f),U=u/sz+((int)r&1?.5f:0);float cu=U-floorf(U+.5f),cv=v/sz-r;d=k==1?flake(cu,cv,.34f):k==0||k==6?sqrtf(cu*cu+cv*cv)-.20f:star5(cu,cv,.30f,.45f);}
  s.alb=mix(c0[k],c1[k],ss(.03f,-.03f,d))*(.93f+.12f*vn(p*50));V w=(vng(p*14)+vng(p*33)*.6f)*.030f;s.n=norm(n+w);s.ro=.36f;s.f0=.045f;break;}
 case M_RIB:{float st=sinf((p.x+p.y+p.z)*1500)*.5f+.5f;s.alb=s.alb*(.84f+.16f*st);s.ro=.34f;s.f0=.09f;s.sheen=.4f;s.n=norm(n+vng(p*25)*.03f);break;}
 case M_TEX:{s.alb=tex[(int)m.seed].at(uv.x,1-uv.y);s.ro=.8f;s.n=norm(n+vng(p*60)*.02f);break;}
 case M_FLAP:{int c=(int)m.seed;float x=uv.x,y=1-uv.y;s.ro=.6f;s.alb=V(.012f,.010f,.010f);float u=(x-.05f)/.90f,v=(y-.04f)/.92f;if(u>0&&u<1&&v>0&&v<1){float fl=gFl[c];int g=gG[0][c];float vv=v,sh=1;bool tp=v<.5f;float k;if(fl<=0||fl>=1)g=gG[fl>=1?1:0][c];else if(tp){k=fl<.5f?cosf(fl*PI):0;float yy=(.5f-v)/max(k,1e-3f);if(fl<.5f&&yy<.5f){vv=.5f-yy;sh=.45f+.55f*k;}else g=gG[1][c];}else{k=fl>.5f?-cosf(fl*PI):0;float yy=(v-.5f)/max(k,1e-3f);if(fl>.5f&&yy<.5f){g=gG[1][c];vv=.5f+yy;sh=.55f+.45f*k;}}
   float gx=u*(GW-1),gy=vv*(GHH-1);int ix=gx,iy=gy;float fx=gx-ix,fy=gy-iy;auto G=[&](int a,int b){return glyph[(size_t)g*GW*GHH+min(b,GHH-1)*GW+min(a,GW-1)]/255.f;};float a=(G(ix,iy)*(1-fx)+G(ix+1,iy)*fx)*(1-fy)+(G(ix,iy+1)*(1-fx)+G(ix+1,iy+1)*fx)*fy;s.alb=mix(V(.055f,.012f,.012f)*(tp?1.4f:.9f),V(.95f,.88f,.70f),a)*sh;s.emi=V(.95f,.80f,.55f)*(a*.38f*sh);if(fabsf(v-.5f)<.011f){s.alb=V(.004f);s.emi=V(0);}}break;}
 case M_BULB:{int g=(in.tag+(int)m.seed)%3;static const V c[3]={V(1.f,.55f,.18f),V(1.f,.60f,.22f),V(1.f,.48f,.14f)};s.emi=c[g]*(7.5f*gTw[g]+.3f);s.alb=c[g]*.5f;s.ro=.2f;break;}
 case M_BRASS:s.alb=V(.89f,.62f,.27f);s.me=1;s.ro=.20f+.12f*vn(p*40);s.n=norm(n+vng(p*60)*.02f);break;
 case M_SNOW:s.alb=V(.74f,.82f,.95f);s.n=norm(n+vng(p*120)*.12f+vng(p*20)*.05f);s.wrap=.3f;s.ro=.9f;break;
 case M_NIGHT:{float y=p.y;V c=mix(V(.10f,.22f,.52f),V(.018f,.045f,.16f),ss(.4f,2.6f,y));float st=vn(p*34);if(st>.90f&&y>.9f)c+=V(.9f)*(st-.90f)*8;s.alb=V(0);s.emi=c*1.25f;break;}
 case M_EYEB:s.alb=V(.90f,.87f,.80f);s.ro=.16f;s.f0=.05f;break;
 case M_GLOSS:s.ro=.13f;s.f0=.05f;break;
 case M_CANE:{float a=uv.y*m.seed+uv.x;a-=floorf(a);s.alb=a<.52f?V(.62f,.020f,.022f):V(.88f,.82f,.72f);s.n=norm(n+vng(p*30)*.03f);s.ro=.24f;s.f0=.05f;break;}
 default:s.ro=.7f;}
 return s;}
