// ---------- shared light, mist and noise ----------
const COMMON=`
uniform float uT,uMist,uGlow;uniform vec3 uCam,uSun,uSunV,uSunC,uGate;uniform mat4 uSM;uniform sampler2DShadow uShadow;uniform sampler2D uNoise;uniform vec4 uFoot[2];uniform vec4 uSheepP;
#define PI 3.14159265
float hash1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 hash2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 skyCol(vec3 d){float mu=max(dot(d,uSunV),0.),h=clamp(d.y,0.,1.);vec3 hz=mix(vec3(.60,.68,.71),vec3(1.02,.925,.77),smoothstep(-.35,1.,dot(normalize(d.xz+1e-5),normalize(uSunV.xz))));
 vec3 c=mix(hz,vec3(.30,.44,.62),1.-exp(-h*2.6));c+=vec3(1.,.74,.45)*(.30*pow(mu,5.)+.70*pow(mu,28.)+2.2*pow(mu,260.));return c;}
vec3 ambient(vec3 n){vec3 up=vec3(.56,.70,.86),dn=vec3(.15,.17,.12);vec3 a=mix(dn,up,n.y*.5+.5);a+=vec3(.36,.28,.17)*max(0.,dot(n,normalize(vec3(uSunV.x,.15,uSunV.z))));return a;}
float gobo(vec3 w){vec2 s=normalize(uSun.xz);vec2 q=w.xz-uSun.xz/uSun.y*w.y;q=vec2(dot(q,vec2(-s.y,s.x))*.034,dot(q,s)*.011);float a=texture(uNoise,q+.13).r*.7+texture(uNoise,q*3.1).g*.35;return mix(.22,1.,smoothstep(.36,.56,a));}
float shadowAt(vec3 w,vec3 n){float gb=gobo(w);vec4 s=uSM*vec4(w+n*.035,1.);vec3 p=s.xyz*.5+.5;vec2 e=abs(s.xy);float m=max(e.x,e.y);if(m>=1.||p.z>1.)return gb;p.z-=.0009;float r=0.;vec2 t=vec2(1.15)/vec2(textureSize(uShadow,0));
 r+=texture(uShadow,vec3(p.xy+t*vec2(-1.3,-.4),p.z));r+=texture(uShadow,vec3(p.xy+t*vec2(.4,-1.3),p.z));r+=texture(uShadow,vec3(p.xy+t*vec2(1.3,.4),p.z));r+=texture(uShadow,vec3(p.xy+t*vec2(-.4,1.3),p.z));return gb*mix(r*.25,1.,smoothstep(.85,1.,m));}
// soft contact shadow of the boots and the sheep: a small blocker under a big bright sky
float contact(vec3 w){float a=1.;for(int i=0;i<2;i++){vec4 f=uFoot[i];if(f.y>5.)continue;float c=cos(f.w),s=sin(f.w);vec2 d=w.xz-f.xz;vec2 q=vec2(c*d.x+s*d.y,-s*d.x+c*d.y+.07);float h=max(f.y-w.y,0.);float r=length(q/vec2(.055+h*.42,.15+h*.42));a*=1.-.86/(1.+h*5.5)*smoothstep(1.25,.25,r);}
 vec2 d=(rot(uSheepP.w)*(w.xz-uSheepP.xz))/vec2(.40,.72);a*=1.-.45*exp(-dot(d,d)*1.3);return a;}
// mist: a thin general haze and a drifting layer close to the ground
float mistDens(vec2 p){vec2 q=p*.021+vec2(uT*.0045,uT*.0012);float a=texture(uNoise,q).r,b=texture(uNoise,q*2.7+vec2(-uT*.004,.3)).g;return smoothstep(.30,.78,a*.68+b*.36);}
float fogT(vec3 w){vec3 v=w-uCam;float L=length(v);float y0=uCam.y,y1=w.y;float k=1.05,dy=y1-y0;float e0=exp(-k*max(y0,0.)),e1=exp(-k*max(y1,0.));float I=abs(dy)>.01?abs(e0-e1)/(k*abs(dy)):e0;
 float k2=.10,g0=exp(-k2*max(y0,0.)),g1=exp(-k2*max(y1,0.));float I2=abs(dy)>.01?abs(g0-g1)/(k2*abs(dy)):g0;
 float n=0.;if(L>3.){n=mistDens(uCam.xz+v.xz*.35)*.25+mistDens(uCam.xz+v.xz*.65)*.35+mistDens(uCam.xz+v.xz*.93)*.40;}else n=.4;
 float far=smoothstep(2.,16.,L);return exp(-uMist*(L*I*(.012+.135*n*far)+L*I2*.0150*(.7+.6*n)));}
vec3 fogCol(vec3 d){float mu=max(dot(d,uSunV),0.);vec3 c=mix(vec3(.60,.68,.71),vec3(1.0,.915,.77),smoothstep(-.35,1.,dot(normalize(d.xz+1e-5),normalize(uSunV.xz))));c+=vec3(1.,.74,.45)*(.30*pow(mu,5.)+.62*pow(mu,24.)+.5*pow(mu,120.));return c*vec3(.93,.95,.96)*mix(.80,1.,smoothstep(-.9,.0,d.y));}
vec3 addFog(vec3 c,vec3 w){float t=fogT(w);vec3 d=normalize(w-uCam);return mix(fogCol(d),c,t);}
// cheaper versions for the many corners of the grass
float shadow1(vec3 w){float gb=gobo(w);vec4 s=uSM*vec4(w+vec3(0,.03,0),1.);vec3 p=s.xyz*.5+.5;if(max(abs(s.x),abs(s.y))>=.98)return gb;return gb*textureLod(uShadow,vec3(p.xy,p.z-.0012),0.);}
vec4 fogG(vec3 w){vec3 v=w-uCam;float L=length(v);float y0=max(uCam.y,0.),y1=max(w.y,0.),dy=max(y0-y1,.01);float I=(exp(-1.05*y1)-exp(-1.05*y0))/(1.05*dy),I2=(exp(-.1*y1)-exp(-.1*y0))/(.1*dy);if(uCam.y<w.y+.02){I=exp(-1.05*y0);I2=exp(-.1*y0);}float n=.4;if(L>3.)n=mistDens(uCam.xz+v.xz*.70);float t=exp(-uMist*(L*I*(.012+.135*n*smoothstep(2.,16.,L))+L*I2*.0150*(.7+.6*n)));return vec4(fogCol(v/L),t);}
vec4 fogV(vec3 w){return vec4(fogCol(normalize(w-uCam)),fogT(w));}
vec3 gateLight(vec3 w,vec3 n){vec3 l=uGate-w;float d2=dot(l,l);l/=sqrt(d2);return vec3(1.,.62,.26)*uGlow*2.3*max(dot(n,l)*.75+.25,0.)/(1.+d2*.55);}
float ggx(float nh,float r){float a=r*r;a*=a;float d=nh*nh*(a-1.)+1.;return a/(PI*d*d);}
// wet dielectric: sun glint plus the bright sky mirrored at grazing angles
vec3 wetSpec(vec3 n,vec3 v,float rough,float sh,float occ){vec3 h=normalize(v+uSun);float nl=max(dot(n,uSun),0.),nv=max(dot(n,v),.02),f=.04+.96*pow(1.-nv,5.)*(1.-rough*.72);float fs=.04+.96*pow(1.-max(dot(h,v),0.),5.);
 vec3 r=reflect(-v,n);r.y=abs(r.y);vec3 e=mix(skyCol(normalize(r)),ambient(n),rough*rough);float vis=1./(4.*mix(nv,1.,rough*rough*.5)*mix(nl,1.,rough*rough*.5)+.05);
 return e*f*occ+uSunC*sh*nl*min(ggx(max(dot(n,h),0.),max(rough,.06))*fs*vis,14.);}
`;
const SH={};
// ---- stones: slabs of the field, gate, old walls. One instanced shader, everything in object space
SH.stoneV=`
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec4 i0;layout(location=3)in vec4 i1;layout(location=4)in vec4 i2;
// i0: position, seed   i1: angle*dir, axis, number, kind (0 slab, 1 pit, 2 crater, 3 threshold, 4 block)  i2: size (blocks) or moss/look, yaw
uniform mat4 VP;out vec3 W,N,L,LN;flat out vec4 I;flat out vec2 S;flat out vec3 X,Y,Z;
out vec4 Fg;void main(){vec3 q=p,m=n;float k=i1.w;S=vec2(i0.w,i2.z);
 vec3 bend=vec3(0);if(k>3.5){q=p*i2.xyz;m=normalize(n/i2.xyz);}
 // chipped, uneven outline
 vec2 sd=vec2(i0.w*3.17,i0.w*1.73);float a=textureLod(uNoise,(q.xz+q.yy*.31)*.11+sd,0.).r-.5,b=textureLod(uNoise,(q.zx+q.yy*.7)*.37+sd,0.).g-.5;
 float edge=k>3.5?1.:smoothstep(.55,.94,max(abs(q.x),abs(q.z)));float cr=smoothstep(.62,.95,abs(q.x))*smoothstep(.62,.95,abs(q.z));if(k<3.5)q.xz-=sign(q.xz)*cr*(.035+.10*max(0.,b+.1+a));q+=m*(a*.085+b*.050)*edge*(k>3.5?1.5:1.);if(k<3.5)q.y+=(a*.030+b*.012)*(q.y>0.?1.:-.35)*(1.-edge*.5);if(k<3.5)q.xz=mix(q.xz,clamp(q.xz,-.955,.955),.6);
 L=q;LN=m;float c=cos(i1.x),s=sin(i1.x);mat3 R=i1.y<.5?mat3(1,0,0,0,c,s,0,-s,c):mat3(c,s,0,-s,c,0,0,0,1);
 if(k>3.5||k==3.){float cy=cos(i2.w),sy=sin(i2.w);R=mat3(cy,0,sy,0,1,0,-sy,0,cy);if(k>3.5)R=R*mat3(c,s,0,-s,c,0,0,0,1);}
 W=R*q+i0.xyz;N=R*m;X=R[0];Y=R[1];Z=R[2];I=vec4(i1.x,i1.y,i1.z,k);gl_Position=VP*vec4(W,1);Fg=fogV(W);}`;
SH.stoneF=`in vec4 Fg;
in vec3 W,N,L,LN;flat in vec4 I;flat in vec2 S;flat in vec3 X,Y,Z;uniform sampler2D uRock,uRockN,uGround,uGroundN,uDig;uniform float uHi;out vec4 o;
void main(){float k=I.w;vec3 an=abs(LN);float sd=S.x;vec2 uv;vec3 T,B;float topF=0.,under=0.;
 if(an.y>an.x&&an.y>an.z){uv=L.xz;T=X;B=Z;topF=step(0.,LN.y);under=1.-topF;}else if(an.x>an.z){uv=L.zy;T=Z;B=Y;}else{uv=L.xy;T=X;B=Y;}
 vec2 so=vec2(fract(sd*7.31),fract(sd*3.77));vec2 u1=rot(sd*6.283)*uv*(k>3.5?.42:.30)+so;vec3 rk=texture(uRock,u1).rgb;rk=pow(rk,vec3(2.2));vec3 r2=pow(texture(uRock,u1.yx*2.9+so.yx).rgb,vec3(2.2));float lum=dot(rk,vec3(.35,.5,.15)),lu2=dot(r2,vec3(.35,.5,.15));
 vec4 ns=texture(uNoise,uv*.17+so*3.1),nm=texture(uNoise,uv*.9+so*5.3);
 bool carved=(k<2.5&&under>.5)||k==3.;
 // pale weathered stone, lifted from the dark scan
 vec3 tone=mix(vec3(.50,.49,.45),vec3(.56,.51,.42),ns.b);vec3 alb=tone*(.40+3.2*lum+2.2*(lu2-.06))*mix(.80,1.14,fract(sd*17.3));alb=mix(alb,rk*3.4,.35);alb=min(alb,vec3(.66));
 vec3 tn=vec3(texture(uRockN,u1).xy*2.-1.,1.);vec3 tn2=vec3(texture(uRockN,u1.yx*2.9+so.yx).xy*2.-1.,1.);tn.xy=tn.xy*rot(-sd*6.283)*1.05+tn2.xy*.45;float rough=.62+.2*nm.r;float occ=1.;
 // lichen
 float li=smoothstep(.60,.66,texture(uNoise,uv*.55+so*9.).b+.10*(nm.g-.5));alb=mix(alb,mix(vec3(.50,.52,.42),vec3(.58,.47,.20),step(.72,ns.g)),li*(carved?.22:.45));
 float dEdge=k<3.5?min(HALFW-abs(L.x),HALFW-abs(L.z)):.4;
 // moss from the scanned forest floor
 float mh=texture(uNoise,uv*2.3+so).g;float mossy;if(k>3.5)mossy=smoothstep(.45,.75,ns.r+.35*N.y-.10+(mh-.5)*.4);else if(carved)mossy=smoothstep(.62,.80,ns.r*.45+(mh-.5)*.35+smoothstep(.22,.0,dEdge)*.62);else mossy=smoothstep(.40,.60,ns.r*.62+(mh-.5)*.5+.33+smoothstep(.30,.0,dEdge)*.16-.10*li);
 if(under>.5&&!carved)mossy=0.;
 vec2 ug=uv*.62+so*2.;vec3 gr=pow(texture(uGround,ug).rgb,vec3(2.2));vec3 gf=texture(uGround,ug.yx*3.7+.3).rgb;gr*=.45+1.0*dot(gf,vec3(.5,.6,.1));vec3 moss=gr*vec3(.42,.56,.30);moss=mix(moss,vec3(.075,.115,.022)*(.5+1.2*mh),.45);
 if(mossy>.01){alb=mix(alb,moss,mossy);vec3 gn=vec3(texture(uGroundN,ug).xy*2.-1.,1.);tn.xy=mix(tn.xy,gn.xy*1.9+(vec2(nm.r,nm.g)-.5)*.5,mossy);rough=mix(rough,.95,mossy);occ*=1.-.35*mossy*(1.-mh);}
 // the number: a v-cut with a trace of old paint
 float num=I.z;
 if(carved&&num>.5&&num<8.5){vec2 q=k==3.?L.xz:I.y<.5?vec2(L.x,-L.z):vec2(-L.x,L.z);vec2 c=q/1.62+.5;
  if(c.x>0.&&c.x<1.&&c.y>0.&&c.y<1.){vec2 a=vec2((num-1.+c.x)/8.,c.y);vec2 gx=dFdx(c),gy=dFdy(c);gx.x/=8.;gy.x/=8.;float e=1./256.;
   #define DG(ox,oy) clamp((textureGrad(uDig,a+vec2(ox/8.,oy),gx,gy).r-.5)*36.4,0.,13.)
   float raw=(textureGrad(uDig,a,gx,gy).r-.5)*36.4;float h=DG(0.,0.),hx=DG(e*2.,0.)-DG(-e*2.,0.),hy=DG(0.,e*2.)-DG(0.,-e*2.);vec2 g=vec2(hx,hy)/4.*.82;vec2 gl=k==3.?g:I.y<.5?vec2(g.x,-g.y):vec2(-g.x,g.y);
   float in_=smoothstep(-.6,.9,raw);vec3 pc=num<1.5?vec3(.030,.120,.42):num<2.5?vec3(.020,.215,.055):num<3.5?vec3(.47,.030,.018):num<4.5?vec3(.060,.030,.30):num<5.5?vec3(.33,.055,.012):num<6.5?vec3(.0,.23,.24):num<7.5?vec3(.018,.018,.022):vec3(.17,.16,.18);
   float wear=smoothstep(.30,.62,texture(uNoise,uv*1.3+so*2.7).r*.7+nm.b*.38+.09);float dp=smoothstep(0.,9.,h);vec3 cut=alb*mix(vec3(.62,.58,.52),vec3(.26,.23,.19),dp);float flake=smoothstep(.40,.60,texture(uNoise,uv*3.7+so).r*.6+nm.g*.45);cut=mix(cut,pc*(.55+5.5*lu2)*mix(1.15,.62,dp),mix(.62,.95,wear*.6+flake*.4));alb=mix(alb,cut,in_);tn.xy=mix(tn.xy,tn.xy*.55+gl*2.3,in_);occ*=1.-in_*(.16+.045*h);rough=mix(rough,.50,in_);float rim=smoothstep(2.6,0.,abs(raw+1.3));alb*=1.+.22*rim*(1.-in_);mossy*=1.-in_;}}
 // under a mined slab: a round bronze thing somebody buried here long ago
 float pit=0.;if((k==1.||k==2.)&&topF>.5){float r=length(L.xz);float w=S.y;pit=smoothstep(.80*w+.001,.77*w,r);if(pit>0.){float sp=fract(r*5.2-atan(L.z,L.x)/6.2832);float coil=smoothstep(.12,.30,sp)*smoothstep(.95,.72,sp);vec3 br=mix(vec3(.34,.13,.035),vec3(.10,.26,.20),smoothstep(.55,.75,nm.r+.1*ns.g));vec3 pc=mix(vec3(.012,.009,.006),br*1.7,coil);if(k==2.)pc=mix(vec3(.030,.019,.011),vec3(.075,.050,.030),nm.g)*(.4+r);
   alb=mix(alb,pc,pit);occ*=mix(1.,.55+.45*coil,pit);rough=mix(rough,k==2.?.95:.34,pit);tn.xy=mix(tn.xy,k==2.?(nm.xy-.5)*2.:normalize(L.xz+1e-4)*(sp-.55)*2.2,pit);float ring=smoothstep(.035,.0,abs(r-.80*w));alb=mix(alb,vec3(.42,.055,.02)*.9,ring*.8*step(.1,w));}}
 if(under>.5&&k==0.&&num<.5){}
 // damp edges and earth on what has just been turned up
 float damp_=smoothstep(.34,.02,dEdge+(ns.g-.5)*.4);if(carved){alb*=mix(1.,.55,damp_*.8);alb=mix(alb,alb*vec3(.46,.36,.26),smoothstep(.35,1.05,ns.b*.6+damp_*.42+(nm.r-.5)*.5)*.8*(1.-pit));rough*=mix(1.,.62,damp_);}
 if(topF<.5&&under<.5){alb*=.62;occ*=.75;}
 vec3 n=normalize(N+T*tn.x*.62+B*tn.y*.62);if(k<3.5)n=normalize(N+(T*tn.x+B*tn.y)*.62);vec3 v=normalize(uCam-W);float sh=shadowAt(W,N);float ct=N.y>.5?contact(W):1.;
 // wet stone: film of dew, stronger in patches
 float wet=smoothstep(.35,.75,ns.g*.7+ns.b*.45)*(1.-mossy);rough=mix(rough,.30,wet*.62);alb*=mix(1.,.74,wet);
 occ*=smoothstep(-.10,.10,W.y+.04)*.45+.55;
 vec3 c=alb*(ambient(n)*occ*ct+uSunC*sh*max(dot(n,uSun),0.)*(.5+.5*ct)+gateLight(W,n));c+=wetSpec(n,v,rough,sh,occ*ct)*(1.-.78*mossy)*(1.-pit*.4);
 if(mossy>.2){float gl=step(.986,hash1(floor(uv*330.)+sd))*mossy;float tw=pow(max(0.,dot(reflect(-uSun,normalize(n+(vec3(hash2(floor(uv*330.)+3.),.5)-.5).xzy*1.6)),v)),18.);c+=uSunC*gl*tw*5.*sh;}
 c*=1.+uHi*step(.5,S.y)*(k==0.?1.:0.);
 o=vec4(mix(Fg.rgb,c,Fg.a),1);}`.replace(/HALFW/g,'.96');
SH.stoneD=`in vec3 W;out vec4 o;void main(){o=vec4(1);}`;
// ---- ground
SH.groundV=`layout(location=0)in vec2 p;uniform mat4 VP;uniform vec4 uField;out vec3 W;float gh(vec2 q){return 0.;}
out vec4 Fg;void main(){vec2 q=p+floor(uCam.xz/4.)*4.;float e=max(max(abs(q.x)-uField.x,q.y-uField.y),uField.z-q.y);float a=textureLod(uNoise,q*.011,0.).r-.5,b=textureLod(uNoise,q*.043+.3,0.).g-.5;float s=smoothstep(.5,7.,e)*smoothstep(2.6,8.,length(q-vec2(0.,uGate.z-1.4)));float y=-.015+s*(a*1.5+b*.30+.04)+smoothstep(26.,120.,e)*(4.5+a*9.);W=vec3(q.x,y,q.y);gl_Position=VP*vec4(W,1);Fg=fogV(W);}`;
SH.groundF=`in vec4 Fg;in vec3 W;uniform sampler2D uGround,uGroundN,uPit;uniform vec4 uGrid;uniform vec4 uField,uMud;out vec4 o;
void main(){vec2 u=W.xz*.36;float L=length(W-uCam);vec4 ns=texture(uNoise,W.xz*.06);vec3 a=pow(texture(uGround,u).rgb,vec3(2.2)),b=pow(texture(uGround,rot(1.1)*u*.37+.4).rgb,vec3(2.2));vec3 c=mix(a,b,.45)*vec3(.40,.50,.27);
 float e=max(max(abs(W.x)-uField.x,W.z-uField.y),uField.z-W.z);{vec2 gc=vec2(W.x/2.3+uGrid.x,-W.z/2.3-.5),id=floor(gc);if(id.x>=0.&&id.y>=0.&&id.x<uGrid.y&&id.y<uGrid.z){vec2 q=abs(fract(gc)-.5)*2.3;if(max(q.x,q.y)<.948&&texelFetch(uPit,ivec2(id),0).r>.5)discard;}}vec2 lc=abs(vec2(fract(W.x/2.3+(fract(uField.x/2.3)>.25?.5:0.)),fract(W.z/2.3+.5))-.5)*2.3;float un=smoothstep(.93,.80,max(lc.x,lc.y))*smoothstep(.35,-.1,e);c=mix(c,a*vec3(.15,.125,.08),un);c=mix(c,c*vec3(.62,.80,.55),smoothstep(.35,-.1,e)*(1.-un));
 vec3 tn=vec3(texture(uGroundN,u).xy*2.-1.,0.);float rough=.92;
 float md=smoothstep(1.55,.75,length((W.xz-uMud.xy)*vec2(.75,1.))+(texture(uNoise,W.xz*.21).r-.5)*.9);float pud=0.;if(md>0.){float h=texture(uNoise,W.xz*.13+.31).g*.72+texture(uNoise,W.xz*.9).r*.28;c=mix(c,vec3(.052,.034,.021)*(.6+.8*h),md);pud=smoothstep(.47,.40,h)*md;rough=mix(rough,.40,md);rough=mix(rough,.05,pud);tn.xy=mix(tn.xy,(vec2(texture(uNoise,W.xz*1.1).r,texture(uNoise,W.xz*1.1+.02).r)-.5)*3.*(1.-pud),md);}
 vec3 far=mix(vec3(.080,.125,.034),vec3(.130,.150,.050),ns.r);c=mix(c,far*(.75+1.1*dot(a,vec3(.5))),smoothstep(7.,26.,L)*(1.-md)*(1.-.45*abs(normalize(W-uCam).y)));vec3 n=normalize(vec3(tn.x*.6,1.,tn.y*.6));float sh=shadowAt(W,vec3(0,1,0)),ct=contact(W);vec3 v=normalize(uCam-W);
 vec3 col=c*(ambient(n)*.62*ct+uSunC*sh*max(dot(n,uSun),0.)*.9+gateLight(W,n)*.42*ct*ct);if(md>.01)col+=wetSpec(n,v,rough,sh,.9*ct)*md;
 // backlit far meadow
 col+=far*uSunC*pow(max(dot(-v,uSunV),0.),3.)*.35*smoothstep(8.,30.,L);
 o=vec4(mix(Fg.rgb,col,Fg.a),1);}`;
// ---- the bed of earth under a slab while it turns
SH.pitV=`layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 a;uniform mat4 VP;out vec3 W,N;out vec4 Fg;void main(){W=vec3(a.x+p.x*.968,.016+(p.y-1.)*.52,a.y+p.z*.968);N=-n;Fg=fogV(W);gl_Position=VP*vec4(W,1);}`;
SH.pitF=`in vec3 W,N;in vec4 Fg;uniform sampler2D uGround;out vec4 o;void main(){vec3 n=normalize(N);vec2 u=abs(n.y)>.5?W.xz:abs(n.x)>.5?W.zy:W.xy;vec3 a=pow(texture(uGround,u*.62).rgb,vec3(2.2));vec4 b=texture(uNoise,u*.5);float d=clamp(-W.y,0.,1.);vec3 c=a*mix(vec3(.24,.18,.115),vec3(.12,.085,.055),b.r)*(.55+.9*b.g);c=mix(c,a*vec3(.16,.22,.08),smoothstep(.10,.0,d+(b.g-.5)*.12)*step(abs(n.y),.5));
 float occ=exp(-d*2.1);float sh=shadowAt(W,n);vec3 col=c*(ambient(vec3(n.x*.4,1.,n.z*.4))*occ*.8+uSunC*sh*max(dot(n,uSun),0.)*.9);o=vec4(mix(Fg.rgb,col,Fg.a),1);}`;
// ---- grass: every blade is geometry
SH.grassV=`layout(location=0)in vec2 p;layout(location=1)in vec4 a;layout(location=2)in vec4 b;// p: side -1..1, t 0..1 ; a: x,z,height,lean dir ; b: lean, width, hue, rnd
uniform mat4 VP;uniform vec2 uOff;uniform vec4 uField,uMud;uniform vec3 uLod;uniform vec4 uTread[2];out vec3 W,N;out vec4 C;out float Tt,Sh;
out vec4 Fg;void main(){vec2 r=a.xy+uOff;float h=a.z;float e=max(max(abs(r.x)-uField.x,r.y-uField.y),uField.z-r.y);float D=length(vec3(r.x,0,r.y)-uCam);
 float keep=1.;
 #ifdef OUTER
 if(e<.12)keep=0.;h*=mix(.42,1.,smoothstep(.1,3.2,e))*(.75+.6*textureLod(uNoise,r*.045,0.).r);float gm=length((r-uMud.xy)*vec2(.75,1.));h*=smoothstep(.95,2.0,gm);if(gm<1.0)keep=0.;vec2 st=abs(r-vec2(0,0));if(max(st.x,st.y)<1.02)keep=0.;vec2 gt=abs(r-uMud.zw);if(max(gt.x,gt.y)<1.02)keep=0.;h*=mix(.4,1.,smoothstep(.9,2.6,min(length(max(abs(r)-.9,0.)),length(max(abs(r-uMud.zw)-vec2(.9,2.5),0.))) ));
 #endif
 if(keep<.5){gl_Position=vec4(2,2,2,1);W=vec3(0);N=W;C=vec4(0);Tt=Sh=0.;Fg=vec4(0);return;}
 float wide=1.+max(0.,D*uLod.y-uLod.z)*.085;
 float an=textureLod(uNoise,r*.011,0.).r-.5,bn=textureLod(uNoise,r*.043+.3,0.).g-.5;float s=smoothstep(.5,7.,e)*smoothstep(2.6,8.,length(r-vec2(0.,uGate.z-1.4)));float gy=-.02+s*(an*1.5+bn*.30+.04)+smoothstep(26.,120.,e)*(4.5+an*9.);
 float t=p.y;vec2 ld=vec2(cos(a.w),sin(a.w));float wd=(textureLod(uNoise,r*.03-vec2(uT*.035,uT*.012),0.).g-.45)*1.5+.10*sin(uT*1.7+b.w*40.+r.x*2.);
 vec2 bend=ld*b.x*h+vec2(.9,-.35)*wd*h*.26;
 for(int i=0;i<2;i++){vec2 q=r-uTread[i].xz;float d=length(q);float k=smoothstep(.27,.06,d)*smoothstep(.12,.0,uTread[i].y);h*=1.-.75*k;bend+=q/(d+.01)*k*h*.9;}
 vec3 w=vec3(r.x,gy,r.y);w.xz+=bend*t*t;w.y+=h*(t-.42*t*t*min(1.,length(bend)/max(h,.01)*.9));
 vec3 tang=normalize(vec3(bend*2.*t,h*(1.-.84*t*min(1.,length(bend)/max(h,.01)*.9))).xzy);vec3 v=normalize(uCam-w);vec3 side=normalize(mix(vec3(-ld.y,0.,ld.x),normalize(cross(tang,v)),.45+.45*smoothstep(3.,14.,D)));float wd2=b.y*wide*(1.-pow(t,2.2))*(.55+.45*smoothstep(0.,.25,t));w+=side*p.x*wd2;
 N=normalize(cross(side,tang));if(dot(N,v)<0.)N=-N;N=normalize(N+side*p.x*.55);W=w;Sh=shadow1(w);Tt=t;C=vec4(b.z,b.w,h,e);gl_Position=keep*VP*vec4(w,1);if(keep<.5)gl_Position=vec4(2,2,2,1);Fg=fogG(W);}`;
SH.grassF=`in vec4 Fg;in vec3 W,N;in vec4 C;in float Tt,Sh;out vec4 o;
void main(){vec3 n=normalize(N),v=normalize(uCam-W);float hue=C.x;vec3 g=mix(vec3(.040,.095,.014),vec3(.115,.165,.028),hue);g=mix(g,vec3(.30,.25,.095),smoothstep(.86,.97,C.y)*.85);g=mix(g,vec3(.26,.24,.08),smoothstep(.72,1.,Tt)*.30*step(.55,fract(C.y*7.)));
 float ao=mix(.16,1.,smoothstep(0.,.85,Tt))*mix(1.,.80,smoothstep(.1,.5,C.z));float sh=Sh*mix(.35,1.,smoothstep(.05,.8,Tt));float nl=dot(n,uSun);float tr=pow(max(dot(-v,uSun),0.),2.5);
 vec3 c=g*(ambient(normalize(n+vec3(0,1.2,0)))*ao*.95+uSunC*sh*(max(nl,0.)*.55+max(-nl,0.)*.35)+gateLight(W,vec3(0,1,0))*.7);c+=g*vec3(1.35,1.18,.42)*uSunC*sh*(.22+1.55*tr)*ao*.95;
 vec3 h=normalize(v+uSun);c+=uSunC*sh*ao*pow(max(dot(n,h),0.),48.)*.30;c+=skyCol(reflect(-v,n))*.10*ao*pow(1.-max(dot(n,v),0.),3.);
 // dew: single drops that catch the sun
 float dr=step(.80,fract(C.y*53.3))*smoothstep(.10,.0,abs(Tt-.55-.4*fract(C.y*17.)));c+=vec3(1.,.93,.80)*uSunC*dr*sh*(.10+2.2*pow(max(dot(-v,uSunV),0.),6.))*step(length(W-uCam),16.);
 o=vec4(mix(Fg.rgb,c,Fg.a),1);}`;
// ---- cards: seed heads, umbels, daisies, webs, trees
SH.cardV=`layout(location=0)in vec2 p;layout(location=1)in vec4 a;layout(location=2)in vec4 b;// a: x,y,z,height  b: width, tile, rnd, facing(0 camera,1 fixed yaw)
uniform mat4 VP;uniform float uTiles,uWind;out vec2 U;out vec3 W;out vec3 R;flat out vec4 K;
void main(){vec3 c=a.xyz;vec3 d=uCam-c;d.y=0.;d=normalize(d);vec3 s=vec3(d.z,0,-d.x);if(b.w>0.){s=vec3(cos(b.w),0,sin(b.w));}float t=p.y;float w=(textureLod(uNoise,c.xz*.03-vec2(uT*.035,uT*.012),0.).g-.45)*1.5+.13*sin(uT*1.5+b.z*50.);vec3 q=c+s*p.x*b.x*.5+vec3(0,a.w*t,0);q.xz+=vec2(.9,-.35)*w*uWind*a.w*t*t;
 U=vec2((b.y+p.x*.5*(fract(b.z*7.)>.5?1.:-1.)+.5)/uTiles,1.-t);W=q;K=vec4(b.yz,a.w,b.x);R=d;gl_Position=VP*vec4(q,1);}`;
SH.cardF=`in vec2 U;in vec3 W;in vec3 R;flat in vec4 K;uniform sampler2D uCard;uniform float uTree;out vec4 o;
void main(){vec4 t=texture(uCard,U);vec3 v=normalize(uCam-W);float mu=max(dot(-v,uSunV),0.);
 if(uTree>.5){float a=clamp((t.a-.42)/max(fwidth(t.a),.02)+.5,0.,1.);if(a<.02)discard;vec3 g=mix(vec3(.030,.048,.016),vec3(.10,.115,.030),t.g);vec3 c=g*(ambient(vec3(0,.3,0)+R*.4)*(.45+.6*t.g)+uSunC*(.05+.9*t.g*pow(mu,4.)));c+=vec3(.9,.62,.25)*uSunC*pow(mu,14.)*(1.-t.b)*.25;o=vec4(addFog(c,W),a);return;}
 float a=clamp((t.a-.35)/max(fwidth(t.a),.03)+.5,0.,1.);if(a<.03)discard;float sh=shadowAt(W,vec3(0,1,0));vec3 g=pow(t.rgb,vec3(2.2));vec3 c=g*(ambient(vec3(0,1,0))*.8+uSunC*sh*(.35+1.9*pow(mu,3.)))+vec3(1.,.95,.85)*uSunC*sh*pow(mu,8.)*.18*t.a;o=vec4(addFog(c,W),a);}`;
// ---- flags
SH.flagV=`layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec4 a;// p.x 0..1 along the cloth, a: xyz, rnd ; n.x: 1 cloth 0 stick
uniform mat4 VP;out vec3 W,N;out vec3 L;out vec4 Fg;void main(){vec3 q=p,m=n;if(p.z>5.){q.z=0.;float x=p.x,f=x*(.5+.5*x);float w=sin(x*9.-uT*4.2+a.w*30.)*.035*f+sin(x*5.-uT*2.7+a.w*9.)*.03*f;q=vec3(x*.27+.012,p.y-.05*x*x,w);float dw=cos(x*9.-uT*4.2+a.w*30.)*.30*f;m=normalize(vec3(-dw,0.,1.));L=vec3(1.,x,p.y);}else{L=vec3(0.,p.y,p.x);}
 float c=cos(a.w*1.2-.4),s=sin(a.w*1.2-.4);mat3 R=mat3(c,0,s,0,1,0,-s,0,c);q.x+=q.y*.10*(a.w-.5);W=R*q+a.xyz;N=R*m;gl_Position=VP*vec4(W,1);Fg=fogV(W);}`;
SH.flagF=`in vec4 Fg;in vec3 W,N,L;out vec4 o;void main(){vec3 n=normalize(N),v=normalize(uCam-W);if(dot(n,v)<0.)n=-n;float cl=step(.5,L.x);vec4 ns=texture(uNoise,W.xy*1.7+W.zx);vec3 a=cl>.5?mix(vec3(.56,.045,.022),vec3(.42,.075,.040),ns.r)*(.85+.3*ns.b):mix(vec3(.19,.135,.082),vec3(.30,.235,.16),ns.g);if(cl>.5){float wv=.92+.08*sin(L.y*420.)*sin(L.z*420.);a*=wv;}
 float sh=shadowAt(W,n);float nl=dot(n,uSun);vec3 c=a*(ambient(n)*.9+uSunC*sh*(max(nl,0.)+cl*.75*max(-nl,0.)));c+=wetSpec(n,v,.7,sh,1.)*.4;o=vec4(mix(Fg.rgb,c,Fg.a),1);}`;
// ---- boots and trousers
SH.bootV=`layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 r;uniform mat4 VP,uM;uniform vec3 uKnee,uAnk;out vec3 W,N,L;flat out float Rg;
// the foot is rigid, the shaft bends at the ankle towards the knee
out vec4 Fg;void main(){vec3 a=(uM*vec4(p,1)).xyz,na=mat3(uM)*n;vec3 up=normalize(uKnee-uAnk);vec3 fw=normalize(mat3(uM)*vec3(0,0,-1));vec3 sd=normalize(cross(fw,up));vec3 f2=cross(up,sd);vec3 q=p-vec3(0,.10,.012);vec3 b=uAnk+sd*q.x+up*q.y-f2*q.z;vec3 nb=sd*n.x+up*n.y-f2*n.z;W=mix(a,b,r.y);N=normalize(mix(na,nb,r.y));L=p;Rg=r.x;gl_Position=VP*vec4(W,1);Fg=fogV(W);}`;
SH.bootF=`in vec4 Fg;in vec3 W,N,L;flat in float Rg;uniform float uMudB;out vec4 o;void main(){vec3 n=normalize(N),v=normalize(uCam-W);vec4 a=texture(uNoise,L.xy*1.9+L.z*1.3),b=texture(uNoise,L.zy*6.+L.x*3.);
 vec3 c=vec3(.052,.066,.028)*(.85+.4*a.r);float rough=.34+.16*b.r;if(Rg>.5&&Rg<1.5){c=vec3(.030,.027,.022);rough=.75;}if(Rg>1.5&&Rg<2.5){c=vec3(.42,.38,.30);rough=.3;}if(Rg>2.5){c=vec3(.10,.085,.065)*(.8+.4*b.g);rough=.95;}
 float st=smoothstep(.0085,.0070,abs(L.y-.325));if(Rg<.5)c*=1.-.25*st;
 n=normalize(n+(vec3(b.r,b.g,b.b)-.5)*.10);
 // earth and a tide line of mud, grass seed and dew
 float md=smoothstep(.60,.72,b.r*.35+a.g*.45+smoothstep(.085,.012,L.y)*.55+uMudB*.35-.04*step(2.5,Rg)*9.);c=mix(c,vec3(.075,.050,.030)*(.7+.6*b.g),md);rough=mix(rough,.8,md);
 vec2 g=vec2(atan(L.x,L.z+.0)*.08,L.y)*150.;vec2 id=floor(g),f=fract(g)-.5;vec2 h=hash2(id);float dr=step(.80,h.x)*smoothstep(.36*h.y+.05,.0,length(f-(h-.5)*.4))*(1.-md)*step(Rg,.5);n=normalize(n+vec3(f.x,-f.y,0.)*dr*1.3);rough=mix(rough,.06,dr);
 float sh=shadowAt(W,n);float occ=smoothstep(-.02,.10,L.y)*.5+.5;if(Rg>2.5)occ*=.4;vec3 col=c*(ambient(n)*occ+uSunC*sh*max(dot(n,uSun),0.)+gateLight(W,n));col+=wetSpec(n,v,rough,sh,occ);o=vec4(mix(Fg.rgb,col,Fg.a),1);}`;
SH.legV=`layout(location=0)in vec2 p;uniform mat4 VP;uniform vec3 uA,uKnee,uHip,uFw;out vec3 W,N;out vec2 U;// p.x angle, p.y 0 boot top .. 1 hip
out vec4 Fg;void main(){float s=p.y;vec3 a=uA,b=uKnee,c=uHip;vec3 d1=normalize(b-a),d2=normalize(c-b);float k=.44;vec3 P;vec3 D;if(s<k){float t=s/k;P=mix(a,b,t);D=normalize(mix(d1,normalize(d1+d2),smoothstep(.55,1.,t)));}else{float t=(s-k)/(1.-k);P=mix(b,c,t);D=normalize(mix(normalize(d1+d2),d2,smoothstep(0.,.35,t)));}
 vec3 sd=normalize(cross(uFw,D)),f=cross(D,sd);float r=mix(mix(.052,.066,smoothstep(0.,.16,s)),mix(.076,.098,smoothstep(k,1.,s)),smoothstep(k-.12,k+.05,s));if(s>1.2)r=.1;
 float an=p.x*6.28318;float w=.0065*sin(s*70.+cos(an)*2.4)*exp(-pow((s-k)/.16,2.))+.004*sin(s*38.+an*2.)+.006*sin(s*52.+an)*exp(-pow((s-.10)/.07,2.));r+=w;vec3 q=sd*cos(an)+f*sin(an);W=P+q*r+f*.018*exp(-pow((s-k)/.10,2.));N=normalize(q-D*cos(s*70.+cos(an)*2.4)*.45*exp(-pow((s-k)/.16,2.))-D*.25*cos(s*38.+an*2.));U=vec2(p.x,s);gl_Position=VP*vec4(W,1);Fg=fogV(W);}`;
SH.legF=`in vec4 Fg;in vec3 W,N;in vec2 U;out vec4 o;void main(){vec3 n=normalize(N),v=normalize(uCam-W);vec4 a=texture(uNoise,U*vec2(1.,2.2));vec2 t=U*vec2(520.,900.);float tw=.5+.5*sin(t.x+t.y);tw=mix(tw,.5,smoothstep(.4,1.6,fwidth(t.x+t.y)));vec3 c=mix(vec3(.030,.033,.036),vec3(.056,.058,.058),a.r)*(.70+.6*tw);c*=mix(.62,1.,smoothstep(.02,.22,U.y));float sh=shadowAt(W,n);vec3 col=c*(ambient(n)+uSunC*sh*max(dot(n,uSun)*.85+.15,0.));col+=c*uSunC*sh*pow(1.-max(dot(n,v),0.),3.)*.8;o=vec4(mix(Fg.rgb,col,Fg.a),1);}`;
// ---- the sheep: skin pass and wool shells
const SKIN=`layout(location=0)in vec3 p;layout(location=1)in vec4 n;layout(location=2)in vec4 r;// n.w wool, r: region, bone a, bone b, weight
uniform mat4 VP,uB[15];`;
SH.sheepV=SKIN+`out vec3 W,N,L;out float Rg,Wo;out vec4 Fg;void main(){mat4 m=uB[int(r.y+.5)]*(1.-r.w)+uB[int(r.z+.5)]*r.w;W=(m*vec4(p,1)).xyz;N=normalize(mat3(m)*n.xyz);L=p;Rg=r.x;Wo=n.w;gl_Position=VP*vec4(W,1);Fg=fogV(W);}`;
SH.sheepF=`in vec4 Fg;in vec3 W,N,L;in float Rg,Wo;out vec4 o;void main(){vec3 n=normalize(N),v=normalize(uCam-W);vec4 a=texture(uNoise,L.zy*4.+L.x*2.),b=texture(uNoise,vec2(L.x*7.+L.z*2.,L.y*3.));
 vec3 c=mix(vec3(.30,.255,.19),vec3(.019,.016,.014)*(.7+.8*b.r),clamp(Rg,0.,1.));float rough=.7;if(Rg>1.5){c=vec3(.028,.024,.020);rough=.45;}
 // eyes: amber with a level pupil
 vec3 e=vec3(abs(L.x),L.y,L.z)-vec3(.066,1.048,-.705);float ed=length(e*vec3(1.,1.15,.85));float eye=smoothstep(.0165,.0145,ed);float lid=smoothstep(.024,.018,ed)*(1.-eye);c*=1.-.6*lid;if(eye>0.){vec3 ir=vec3(.30,.17,.045);float pu=smoothstep(.0052,.0038,abs(e.y))*smoothstep(.0115,.0095,abs(e.z));c=mix(c,mix(ir,vec3(.004),pu),eye);rough=mix(rough,.05,eye);n=normalize(mix(n,normalize(vec3(sign(L.x),.1,-.35)),0.));}
 float nose=smoothstep(.040,.020,length(vec3(L.x*.9,L.y-.932,L.z+.870)));c=mix(c,vec3(.040,.030,.028),nose);rough=mix(rough,.35,nose);
 n=normalize(n+(vec3(b.g,a.g,a.b)-.5)*.35*(1.-eye));float sh=shadowAt(W,n);float occ=.55+.45*smoothstep(.0,.55,L.y);vec3 col=c*(ambient(n)*occ+uSunC*sh*max(dot(n,uSun),0.));col+=wetSpec(n,v,rough,sh,occ)*mix(.35,1.,max(eye,nose));
 float rim=pow(1.-max(dot(n,v),0.),3.);col+=vec3(.20,.17,.14)*uSunC*sh*rim*.35*pow(max(dot(-v,uSunV),0.),1.5);o=vec4(mix(Fg.rgb,col,Fg.a),1);}`;
SH.woolV=SKIN+`uniform float uN,uWoolK;out vec3 W,N,L;out float H,Wv;flat out float Wl;out vec4 Fg;void main(){H=(float(gl_InstanceID)+.5)/uN;mat4 m=uB[int(r.y+.5)]*(1.-r.w)+uB[int(r.z+.5)]*r.w;float l=n.w;vec3 q=p;float bump=textureLod(uNoise,p.zy*.9+p.x*.6,0.).r-.5;vec3 d=normalize(n.xyz+vec3(0,-.35,.10)*H);q+=d*l*uWoolK*H*(1.+bump*.9)+n.xyz*bump*.035*smoothstep(.02,.05,l);W=(m*vec4(q,1)).xyz;N=normalize(mat3(m)*n.xyz);L=p+n.xyz*.0;Wl=l;gl_Position=VP*vec4(W,1);Wv=l;Fg=fogV(W);}`;
SH.woolF=`precision highp sampler3D;in vec4 Fg;in vec3 W,N,L;in float H,Wv;flat in float Wl;uniform sampler3D uWool;out vec4 o;
void main(){if(Wv<.004)discard;vec3 q=L;vec3 qw=q+(texture(uNoise,q.zy*2.1+q.x).rgb-.5)*.05;vec3 w=texture(uWool,qw*3.3+vec3(H*.05,H*.10,0.)).rgb;vec3 w3=texture(uWool,qw.zxy*6.1+vec3(H*.09,-H*.05,0.)).rgb;vec3 w2=texture(uWool,q*9.7+vec3(H*.22,-H*.16,H*.12)).rgb;
 float lock=1.-mix(w.r,w3.r,.42);float fib=w2.g;float d=lock*.98+fib*.50-.20;float th=H*H*.86+.05;float a=smoothstep(-.06,.10,d-th);float dist=length(uCam-W);float fade=smoothstep(4.,16.,dist);a=mix(a,step(H,.8)*1.,fade*.0);if(a<.35)discard;
 vec3 n=normalize(N),v=normalize(uCam-W);n=normalize(n+(w2.rgb-.5)*.7+(w.bgr-.5)*.5);float ao=mix(.30,1.,smoothstep(.0,.75,H))*mix(.72,1.05,lock);vec3 c=mix(vec3(.46,.385,.27),vec3(.76,.70,.585),smoothstep(.1,.9,H));float dirt=texture(uNoise,L.zy*1.3+.2).r;c=mix(c,vec3(.36,.30,.19),smoothstep(.55,.30,L.y)*.55+smoothstep(.55,.75,dirt)*.22);
 float sh=shadowAt(W,N);float nl=dot(n,uSun);vec3 col=c*(ambient(n)*ao*.95+uSunC*sh*max(nl*.8+.2,0.)*ao+gateLight(W,n));float mu=pow(max(dot(-v,uSunV),0.),1.6);float rim=pow(1.-abs(dot(normalize(N),v)),2.4);col+=c*vec3(1.1,.86,.56)*uSunC*rim*(.25+1.9*mu)*H*mix(.35,1.,sh);
 o=vec4(mix(Fg.rgb,col,Fg.a),1);}`;
// ---- flying earth, dew drops, birds of dust
SH.bitV=`layout(location=0)in vec4 a;layout(location=1)in vec4 b;uniform mat4 VP;uniform float uPx;out float Al,Kd,Rn;out vec3 W;void main(){W=a.xyz;Al=b.x;Kd=b.y;Rn=b.z;gl_Position=VP*vec4(W,1);gl_PointSize=clamp(a.w*uPx/gl_Position.w,1.,700.);}`;
SH.bitF=`in float Al,Kd,Rn;in vec3 W;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);if(Kd<.5){float e=.62+.38*texture(uNoise,p*.12+Rn*7.).r+.1*sin(atan(p.y,p.x)*3.+Rn*20.);if(r>e)discard;vec3 n=normalize(vec3(p.x,-p.y,.8));vec3 g=mix(vec3(.050,.033,.020),vec3(.095,.066,.040),texture(uNoise,p*.3+Rn).g);if(Rn>.80)g=vec3(.06,.12,.02);vec3 c=g*(ambient(n)+uSunC*.6*max(0.,-p.y*.5+.5));o=vec4(addFog(c,W),1.);}
 else{float a=smoothstep(1.,.0,r);a*=a*(.55+.75*texture(uNoise,p*.18+Rn*3.+uT*.01).r);vec3 d=normalize(W-uCam);vec3 c=Kd<1.5?mix(vec3(.17,.125,.085),fogCol(d),.25)*1.1:fogCol(d);o=vec4(c,a*Al);}}`;
SH.dewV=`layout(location=0)in vec4 a;uniform mat4 VP;uniform float uPx;out vec3 W;out float R;void main(){W=a.xyz;R=a.w;gl_Position=VP*vec4(W,1);float s=.0036*(.6+fract(R*13.)*.9)*uPx/gl_Position.w;gl_PointSize=clamp(s,0.,24.);if(s<1.1)gl_Position=vec4(2,2,2,1);}`;
SH.dewF=`in vec3 W;in float R;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;vec3 v=normalize(W-uCam);vec3 rt=normalize(cross(v,vec3(0,1,0))),up=cross(rt,v);float z=sqrt(1.-r);vec3 n=normalize(rt*p.x-up*p.y-v*z);vec3 rf=refract(v,n,.75);vec3 c=skyCol(normalize(vec3(rf.x,-rf.y+.1,rf.z)))*mix(.30,1.15,smoothstep(-.6,.7,p.y));c+=uSunC*pow(max(dot(reflect(v,n),uSun),0.),60.)*4.;c+=uSunC*pow(max(dot(rf,uSunV),0.),24.)*1.3;o=vec4(addFog(c,W),1);}`;
// ---- sky
SH.skyV=`layout(location=0)in vec2 p;uniform mat4 IVP;out vec3 D;void main(){vec4 a=IVP*vec4(p,1,1);D=a.xyz/a.w-uCam;gl_Position=vec4(p,.99999,1);}`;
SH.skyF=`in vec3 D;out vec4 o;void main(){vec3 d=normalize(D);vec3 c=skyCol(d);float mu=dot(d,uSunV);c+=vec3(1.,.82,.55)*22.*smoothstep(.99982,.99991,mu);if(d.y>.02){vec2 u=d.xz/(d.y+.12)*.045;float a=texture(uNoise,u+uT*.0004).r,b=texture(uNoise,u*vec2(2.1,5.)+.4).g;float cl=smoothstep(.50,.80,a*.62+b*.42)*smoothstep(.03,.25,d.y);c=mix(c,vec3(1.05,.93,.80)+vec3(1.,.6,.3)*pow(max(mu,0.),6.)*.6,cl*.55);}
 float g=exp(-max(d.y,0.)*14.);c=mix(c,fogCol(d),g*clamp(uMist*.9,0.,1.));o=vec4(c,1);}`;
// ---- warm light in the gate
SH.glowV=`layout(location=0)in vec2 p;uniform mat4 VP;uniform vec3 uC;uniform vec2 uSz;out vec2 U;out vec3 W;void main(){U=p;W=uC+vec3(p.x*uSz.x,p.y*uSz.y,0.);gl_Position=VP*vec4(W,1);}`;
SH.glowF=`in vec2 U;in vec3 W;uniform float uK;out vec4 o;void main(){float t=fogT(W);float n=texture(uNoise,U*.13+vec2(uT*.01,-uT*.02)).r;if(uK<.5){float r2=length(vec2(U.x*.95,(U.y+.55)*.62));float b=(.30+1.9*exp(-r2*r2*3.4))*(.55+.9*n);o=vec4(mix(vec3(1.25,.80,.42),vec3(2.0,1.55,.92),exp(-r2*r2*4.))*b*uGlow*mix(.6,1.,t),min(uGlow,1.)*clamp(.25+.8*exp(-r2*r2*1.6),0.,.96)*smoothstep(1.,.35,abs(U.x))*smoothstep(1.,.3,U.y));}else{float r=length(U);o=vec4(vec3(1.,.55,.20)*uGlow*.32*pow(max(0.,1.-r),2.2)*(.8+.4*n)*smoothstep(-.42,.02,U.y),0.);}}`;
// ---- picture
SH.fsV=`layout(location=0)in vec2 p;out vec2 U;void main(){U=p*.5+.5;gl_Position=vec4(p,0,1);}`;
SH.downF=`in vec2 U;uniform sampler2D uA;uniform vec2 uPxl;uniform float uFirst;out vec4 o;void main(){vec3 c=texture(uA,U+uPxl*vec2(-1,-1)).rgb+texture(uA,U+uPxl*vec2(1,-1)).rgb+texture(uA,U+uPxl*vec2(-1,1)).rgb+texture(uA,U+uPxl*vec2(1,1)).rgb;c*=.25;if(uFirst>.5){c=min(c,vec3(9.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(.75,1.9,l);}o=vec4(c,1);}`;
SH.upF=`in vec2 U;uniform sampler2D uA,uB;uniform vec2 uPxl;uniform float uMixK;out vec4 o;void main(){vec3 c=vec3(0);c+=texture(uB,U+uPxl*vec2(-1,-1)).rgb+texture(uB,U+uPxl*vec2(1,-1)).rgb+texture(uB,U+uPxl*vec2(-1,1)).rgb+texture(uB,U+uPxl*vec2(1,1)).rgb;c*=.125;c+=(texture(uB,U+uPxl*vec2(1.4,0)).rgb+texture(uB,U-uPxl*vec2(1.4,0)).rgb+texture(uB,U+uPxl*vec2(0,1.4)).rgb+texture(uB,U-uPxl*vec2(0,1.4)).rgb)*.125;o=vec4(texture(uA,U).rgb+c*uMixK,1);}`;
SH.rayF=`in vec2 U;uniform sampler2D uA;uniform vec2 uS;uniform float uK;out vec4 o;void main(){vec2 d=(uS-U)/22.;vec2 p=U+d*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));vec3 c=vec3(0);float w=1.;for(int i=0;i<22;i++){c+=min(texture(uA,p).rgb,vec3(5.))*w;w*=.945;p+=d;}o=vec4(c/12.*uK,1);}`;
SH.finF=`in vec2 U;uniform sampler2D uA,uB,uC;uniform vec2 uRes;uniform float uFrame,uExp,uBl,uSharp;out vec4 o;
vec3 tm(vec3 x){x*=uExp;const mat3 A=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);const mat3 B=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);
 x=A*max(x,0.);x=clamp((log2(max(x,1e-6))+12.47393)/16.5,0.,1.);vec3 x2=x*x,x4=x2*x2;x=15.5*x4*x2-40.14*x4*x+31.96*x4-6.868*x2*x+.4298*x2+.1191*x-.00232;float l=dot(x,vec3(.2126,.7152,.0722));x=l+(pow(max(x*vec3(1.03,1.,.965)+vec3(-.004,-.002,.004),0.),vec3(1.36))*1.13-l)*1.17;return clamp(B*x,0.,1.);}
void main(){vec3 c=texture(uA,U).rgb;vec2 px=1./uRes;if(uSharp>0.){vec3 b=(texture(uA,U+vec2(px.x,0)).rgb+texture(uA,U-vec2(px.x,0)).rgb+texture(uA,U+vec2(0,px.y)).rgb+texture(uA,U-vec2(0,px.y)).rgb)*.25;c=max(c+clamp((c-b)*uSharp,-.10*min(c,vec3(1.)),vec3(.12)),0.);}
 c+=texture(uB,U).rgb*uBl+texture(uC,U).rgb;vec2 q=U-.5;q.x*=min(uRes.x/uRes.y,1.8)*.62;c*=1.-.62*pow(length(q),2.6);c=tm(c);float g=hash1(gl_FragCoord.xy+fract(uFrame*.618)*917.)-.5+hash1(gl_FragCoord.xy*.71+fract(uFrame*.377)*517.)-.5;c+=g*.016*(1.-.5*c);o=vec4(c,1);}`;

// ---------- models and painted textures, made once at start ----------
const bin=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u.buffer};
function unpack(m){const q=new Int16Array(bin(m.v)),n=q.length,o=new Float32Array(n),k=m.k;for(let i=0;i<n;i++)o[i]=q[i]/32767*m.s[i%k];const ib=bin(m.i);return{v:o,i:m.n<65536?new Uint16Array(ib):new Uint32Array(ib),k,t:m.t,wide:m.n>=65536}}
const loadImg=s=>new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=j;i.src=s});
function noiseTex(){// four tiling fractal noises, equalised a little
 const N=256,d=new Uint8Array(N*N*4),r=rng(77);for(let c=0;c<4;c++){const f=new Float32Array(N*N);let amp=1;for(let o=0;o<6;o++){const g=(c===3?16:4)<<o;if(g>N)break;const v=new Float32Array(g*g);for(let i=0;i<g*g;i++)v[i]=r();
   for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x*g/N,w=y*g/N,a=u|0,b=w|0,fx=u-a,fy=w-b,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy),a1=(a+1)%g,b1=(b+1)%g;f[y*N+x]+=amp*((v[b*g+a]*(1-sx)+v[b*g+a1]*sx)*(1-sy)+(v[b1*g+a]*(1-sx)+v[b1*g+a1]*sx)*sy)}amp*=.55}
  const s=Float32Array.from(f).sort(),lo=s[N*N*.004|0],hi=s[N*N*.996|0];for(let i=0;i<N*N;i++)d[i*4+c]=clamp((f[i]-lo)/(hi-lo))*255}return{N,d}}
function woolTex(){const N=48,G=7,r=rng(9),pt=[],d=new Uint8Array(N*N*N*4),fine=new Float32Array(24*24*24);for(let i=0;i<G*G*G;i++)pt.push([r(),r(),r()]);for(let i=0;i<fine.length;i++)fine[i]=r();let k=0;
 for(let z=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){const px=x/N*G,py=y/N*G,pz=z/N*G,a=px|0,b=py|0,c=pz|0;let m=9,m2=9,id=0;for(let k=-1;k<2;k++)for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const q=((c+k+G)%G)*G*G+((b+j+G)%G)*G+(a+i+G)%G,p=pt[q],D=(a+i+p[0]-px)**2+(b+j+p[1]-py)**2+(c+k+p[2]-pz)**2;if(D<m){m2=m;m=D;id=q}else if(D<m2)m2=D}
  d[k++]=clamp(Math.sqrt(m)*1.05)*255;d[k++]=fine[(z>>1)*576+(y>>1)*24+(x>>1)]*255;d[k++]=pt[id][0]*255;d[k++]=255}return{N,d}}
// trees against the light: r unused, g light on the leaves, b how dense, a shape
function treeAtlas(T=4,S=512){const c=document.createElement('canvas');c.width=S*T;c.height=S;const g=c.getContext('2d');
 for(let k=0;k<T;k++){const r=rng(500+k*13),ox=S*k+S/2;g.save();g.beginPath();g.rect(S*k+2,0,S-4,S);g.clip();const tips=[];
  const br=(x,y,a,l,w,d)=>{const n=5;let px=x,py=y;for(let i=0;i<n;i++){a+=(r()-.5)*.28;const nx=px+Math.cos(a)*l/n,ny=py+Math.sin(a)*l/n;g.strokeStyle='rgb(0,18,255)';g.lineWidth=Math.max(.7,w*(1-.45*i/n));g.lineCap='round';g.beginPath();g.moveTo(px,py);g.lineTo(nx,ny);g.stroke();px=nx;py=ny;if(d>1&&i>1&&r()<.55)br(px,py,a+(r()<.5?-1:1)*(.5+r()*.6),l*(.45+r()*.25),w*.42,d-1);if(d<3)tips.push([px,py,d])}
   if(d>0){const m=2+(r()<.5);for(let i=0;i<m;i++)br(px,py,a+(i-(m-1)/2)*(.55+r()*.45)+(r()-.5)*.3,l*(.66+r()*.16),w*.58,d-1)}else tips.push([px,py,0])};
  const sl=k===3;br(ox,S-2,-Math.PI/2+(r()-.5)*.08,S*(sl?.26:.20),S*(sl?.030:.045),sl?4:5);
  const bare=k===2?.35:1;for(const t of tips.sort(()=>r()-.5)){const R=S*(.018+.022*r());const n=(k===2?5:13)*bare+2|0;for(let i=0;i<n;i++){const a=r()*TAU,q=Math.sqrt(r())*R*1.5,x=t[0]+Math.cos(a)*q*1.2,y=t[1]+Math.sin(a)*q*.8;const lt=clamp(.20+.55*(1-y/S)+.35*(r()-.5)-(y-t[1])/R*.12);g.fillStyle=`rgb(0,${lt*255|0},${120+r()*110|0})`;g.beginPath();g.ellipse(x,y,1.2+r()*2.1,.8+r()*1.2,r()*3,0,TAU);g.fill()}}
  g.restore()}return c}
// tall things in the meadow
function weedAtlas(){const T=6,w=128,h=512,c=document.createElement('canvas');c.width=T*w;c.height=h;const g=c.getContext('2d'),r=rng(31);
 const at=k=>{g.setTransform(1,0,0,1,k*w+w/2,h)};const stem=(b,H,l,col)=>{g.strokeStyle=col;g.lineWidth=l;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(b*.2,-H*.6,b,-H);g.stroke()};
 for(let k=0;k<2;k++){at(k);const b=k?16:-12,H=k?250:300;stem(b,H,2.6,'#8a8a4a');let x=b,y=-H;const L=k?200:160;for(let i=0;i<46;i++){const u=i/46,px=x+u*u*(k?14:-18),py=y-u*L;const l=(1-u)*(k?26:12)+4;for(const s of[-1,1]){const n=k?4:3;const a=s*(.35+r()*.35);g.strokeStyle='#9a9258';g.lineWidth=1;g.beginPath();g.moveTo(px,py);const ex=px+Math.sin(a)*l,ey=py-Math.cos(a)*l;g.lineTo(ex,ey);g.stroke();for(let j=1;j<=n;j++){g.fillStyle=['#b9a86a','#a99a5c','#c9b87c'][r()*3|0];g.beginPath();g.ellipse(px+(ex-px)*j/n,py+(ey-py)*j/n,2.2,5,a,0,TAU);g.fill()}}}}
 at(2);stem(6,330,3,'#5c7434');const um=(x,y,R,n)=>{for(let i=0;i<n;i++){const a=-Math.PI/2+(i/(n-1)-.5)*2.3,ex=x+Math.cos(a)*R,ey=y+Math.sin(a)*R*.62-R*.12;g.strokeStyle='#6c8440';g.lineWidth=1.3;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo((x+ex)/2,(y+ey)/2+3,ex,ey);g.stroke();for(let j=0;j<15;j++){g.fillStyle=['#f4f1e2','#e6e6d2','#fffdf0'][r()*3|0];const q=r()*TAU,p=Math.sqrt(r())*R*.20;g.beginPath();g.arc(ex+Math.cos(q)*p*1.3,ey+Math.sin(q)*p*.55,1.9,0,TAU);g.fill()}}};um(6,-330,52,11);g.strokeStyle='#5c7434';g.lineWidth=2;g.beginPath();g.moveTo(3,-190);g.quadraticCurveTo(-24,-230,-34,-290);g.stroke();um(-34,-290,26,7);for(let i=0;i<40;i++){g.strokeStyle='#54702e';g.lineWidth=2;const y=-30-r()*150,s=r()<.5?-1:1;g.beginPath();g.moveTo(2,y);g.quadraticCurveTo(s*18,y-12,s*(24+r()*28),y-4+r()*14);g.stroke()}
 at(3);for(let i=0;i<3;i++){const b=(i-1)*26,H=300+i*52-(i===1?-30:0);stem(b,H,2,'#5f7a30');g.fillStyle='#f2c81c';for(let j=0;j<5;j++){const a=j/5*TAU;g.beginPath();g.ellipse(b+Math.cos(a)*7,-H+Math.sin(a)*4,7.5,5,a,0,TAU);g.fill()}g.fillStyle='#c79a10';g.beginPath();g.arc(b,-H,3.5,0,TAU);g.fill()}
 at(4);for(let i=0;i<3;i++){const b=(i-1)*32+6,H=280+[60,130,20][i];stem(b,H,2.2,'#647c36');g.fillStyle='#fbfaf2';for(let j=0;j<16;j++){const a=j/16*TAU;g.beginPath();g.ellipse(b+Math.cos(a)*11,-H+Math.sin(a)*6,7,2.4,Math.atan2(Math.sin(a)*.6,Math.cos(a)),0,TAU);g.fill()}g.fillStyle='#e9b418';g.beginPath();g.ellipse(b,-H,6,4,0,0,TAU);g.fill()}
 at(5);stem(-4,360,3,'#7c7440');g.fillStyle='#7a5a34';for(let i=0;i<260;i++){const u=r();g.beginPath();g.ellipse(-4+(r()-.5)*22*Math.sin(Math.PI*Math.min(1,u*.9+.12)),-350-u*130,2.6,4.2,r(),0,TAU);g.fill()}
 return c}
function webCanvas(){const S=512,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),r=rng(12);g.translate(S/2,S/2);const n=17,A=[];for(let i=0;i<n;i++)A.push((i+r()*.4)/n*TAU);const R=A.map(a=>S*(.40+.09*r()));g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=1.3;A.forEach((a,i)=>{g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(a)*R[i],Math.sin(a)*R[i]);g.stroke()});
 for(let k=3;k<27;k++){for(let i=0;i<n;i++){const j=(i+1)%n,q=k/27*(1+.02*r()),a=A[i],b=A[j]+(j?0:TAU),x0=Math.cos(a)*R[i]*q,y0=Math.sin(a)*R[i]*q,x1=Math.cos(b)*R[j]*q,y1=Math.sin(b)*R[j]*q,mx=(x0+x1)/2*.95,my=(y0+y1)/2*.95+2;g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=1;g.beginPath();g.moveTo(x0,y0);g.quadraticCurveTo(mx,my,x1,y1);g.stroke();for(let d=0;d<5;d++){const t=(d+r()*.6)/5,X=(1-t)**2*x0+2*t*(1-t)*mx+t*t*x1,Y=(1-t)**2*y0+2*t*(1-t)*my+t*t*y1;g.fillStyle='#fff';g.beginPath();g.arc(X,Y,1.1+r()*1.3,0,TAU);g.fill()}}}return c}

// ---------- the meadow ----------
const PLACES=[{sun:-.50,el:.135,mist:.72,seed:11,exp:1.0},{sun:.46,el:.125,mist:.95,seed:23,exp:1.02},{sun:-.22,el:.115,mist:1.5,seed:37,exp:1.04}];
class Gfx{
 constructor(cv,Q){this.cv=cv;const gl=this.gl=cv.getContext('webgl2',{antialias:false,alpha:false,preserveDrawingBuffer:!!(Q&&Q.has('film')),powerPreference:'high-performance'});if(!gl)throw new Error('no webgl2');if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float'))throw new Error('no float targets');gl.getExtension('OES_texture_float_linear');
  const X=this.X=new GLX(gl);const coarse=matchMedia('(pointer:coarse)').matches;this.film=!!(Q&&Q.has('film'));this.msO=Q&&Q.has('ms')?+Q.get('ms'):undefined;const AN=Q&&Q.has('an')?+Q.get('an'):3;
  // quality: 2 desktop card, 1 laptop, 0 phone. It is lowered by itself when frames take too long
  this.q=Q&&Q.has('q')?+Q.get('q'):this.film?2:coarse?0:2;this.scale=1;this.ms=[];
  const pg=(n,v,f,c)=>this['p'+n]=X.prog(v,f,c===undefined?COMMON:c);
  pg('stone',SH.stoneV,SH.stoneF);pg('stoneD',SH.stoneV,SH.stoneD);pg('ground',SH.groundV,SH.groundF);pg('pit',SH.pitV,SH.pitF);pg('grass',SH.grassV,SH.grassF);pg('outer','#define OUTER 1\n'+SH.grassV,SH.grassF);pg('card',SH.cardV,SH.cardF);pg('flag',SH.flagV,SH.flagF);pg('boot',SH.bootV,SH.bootF);pg('leg',SH.legV,SH.legF);pg('sheep',SH.sheepV,SH.sheepF);pg('wool',SH.woolV,SH.woolF);pg('bit',SH.bitV,SH.bitF);pg('dew',SH.dewV,SH.dewF);pg('sky',SH.skyV,SH.skyF);pg('glow',SH.glowV,SH.glowF);
  const H='';pg('down',SH.fsV,SH.downF,H);pg('up',SH.fsV,SH.upF,H);pg('ray',SH.fsV,SH.rayF,H);pg('fin',SH.fsV,SH.finF,'float hash1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}\n');
  for(const n of['boot','leg','sheep'])this['p'+n+'D']=X.prog(SH[n+'V'],SH.stoneD.replace('in vec3 W;',''),COMMON);
  // textures
  const R=gl.REPEAT,n=noiseTex();this.tNoise=X.tex({w:n.N,h:n.N,data:n.d,mip:1,wrap:R,aniso:4});const T={rock:1,ground:1,rockN:0,groundN:0,digits:2};this.wait=[];
  for(const k in T){this['t_'+k]=X.tex({w:1,h:1,data:new Uint8Array([128,128,120,255])});this.wait.push(loadImg(ASSET[k]).then(im=>{gl.deleteTexture(this['t_'+k]);this['t_'+k]=X.tex({src:im,mip:1,wrap:k==='digits'?gl.CLAMP_TO_EDGE:R,aniso:this.film?(k==='digits'?8:AN):k==='digits'?16:8});ASSET[k]=null}))}
  const w=woolTex(),t3=this.tWool=gl.createTexture();gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_3D,t3);gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA8,w.N,w.N,w.N,0,gl.RGBA,gl.UNSIGNED_BYTE,w.d);gl.generateMipmap(gl.TEXTURE_3D);for(const a of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])gl.texParameteri(gl.TEXTURE_3D,a,R);gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  this.tTree=X.tex({src:treeAtlas(),mip:1,aniso:4});this.tWeed=X.tex({src:weedAtlas(),mip:1,aniso:4});this.tWeb=X.tex({src:webCanvas(),mip:1,aniso:4});
  this.sh=X.fbo(this.q>1?2048:1024,this.q>1?2048:1024,{color:false,shadow:true});
  // meshes
  const EL=gl.ELEMENT_ARRAY_BUFFER,DY=gl.DYNAMIC_DRAW;const mk=(b,ib)=>{const vb=X.buf(b.v);return{va:X.vao([[0,3,vb,6,0],[1,3,vb,6,3],[2,4,ib,12,0,1],[3,4,ib,12,4,1],[4,4,ib,12,8,1]],X.buf(b.i,EL)),n:b.i.length}};
  this.iN=X.buf(new Float32Array(12*260),0,DY);this.iF=X.buf(new Float32Array(12*260),0,DY);this.dN=new Float32Array(12*260);this.dF=new Float32Array(12*260);const S=this.q>1?26:16;
  this.mN=mk(roundedBox(HALF,.11,HALF,.045,S,5,S),this.iN);this.mF=mk(roundedBox(HALF,.11,HALF,.035,8,3,8),this.iF);this.iB=X.buf(new Float32Array(12*140),0,DY);this.mB=mk(roundedBox(1,1,1,.16,9,9,9),this.iB);
  {const b=roundedBox(1,1,1,.02,1,1,1);this.iP=X.buf(new Float32Array(2*200),0,DY);const vb=X.buf(b.v);this.mPit={va:X.vao([[0,3,vb,6,0],[1,3,vb,6,3],[2,2,this.iP,2,0,1]],X.buf(b.i,EL)),n:b.i.length};this.tPit=X.tex({w:16,h:32,ifmt:gl.R8,fmt:gl.RED,data:new Uint8Array(512),mag:gl.NEAREST});this.dPit=new Uint8Array(512)}
  const quad=X.buf(new Float32Array([-1,-1,1,-1,-1,1,1,1]));this.vQ=X.vao([[0,2,quad,2,0]]);
  const gr=[],gi=[],G=72,co=t=>{const s=Math.sign(t),a=Math.abs(t);return s*(a*26+a*a*a*a*150)};for(let j=0;j<=G;j++)for(let i=0;i<=G;i++)gr.push(co(i/G*2-1),co(j/G*2-1));for(let j=0;j<G;j++)for(let i=0;i<G;i++){const a=j*(G+1)+i;gi.push(a,a+G+1,a+1,a+1,a+G+1,a+G+2)}this.mG={va:X.vao([[0,2,X.buf(new Float32Array(gr)),2,0]],X.buf(new Uint32Array(gi),EL)),n:gi.length};
  const strip=s=>{const o=[];for(let i=0;i<=s;i++){if(i===s)o.push(0,1);else o.push(-1,i/s,1,i/s)}return X.buf(new Float32Array(o))};this.st={hi:[strip(5),11],mid:[strip(3),7],lo:[strip(1),3]};
  this.card=X.buf(new Float32Array([-1,0,1,0,-1,1,1,1]));
  const bt=unpack(ASSET.boot),bb=X.buf(bt.v);this.mBoot={va:X.vao([[0,3,bb,8,0],[1,3,bb,8,3],[2,2,bb,8,6]],X.buf(bt.i,EL)),n:bt.t,ty:bt.wide?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT};
  const lg=[],li=[],LA=20,LS=40;for(let j=0;j<=LS;j++)for(let i=0;i<=LA;i++)lg.push(i/LA,j/LS);for(let j=0;j<LS;j++)for(let i=0;i<LA;i++){const a=j*(LA+1)+i;li.push(a,a+1,a+LA+1,a+1,a+LA+2,a+LA+1)}this.mLeg={va:X.vao([[0,2,X.buf(new Float32Array(lg)),2,0]],X.buf(new Uint16Array(li),EL)),n:li.length};
  const sp=a=>{const m=unpack(a),b=X.buf(m.v);return{va:X.vao([[0,3,b,11,0],[1,4,b,11,3],[2,4,b,11,7]],X.buf(m.i,EL)),n:m.t,ty:m.wide?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT}};this.mSheep=sp(ASSET.sheep);this.mSheepLo=sp(ASSET.sheepLo);
  {const v=[],id=[];const sb=roundedBox(.011,.30,.011,.004,1,6,1);for(let i=0;i<sb.v.length;i+=6)v.push(sb.v[i],sb.v[i+1]+.28,sb.v[i+2],sb.v[i+3],sb.v[i+4],sb.v[i+5]);id.push(...sb.i);const b0=v.length/6;for(let j=0;j<=4;j++)for(let i=0;i<=10;i++)v.push(i/10,.385+.17*j/4,9,0,0,1);for(let j=0;j<4;j++)for(let i=0;i<10;i++){const a=b0+j*11+i;id.push(a,a+1,a+12,a,a+12,a+11)}
   const vb=X.buf(new Float32Array(v));this.iFl=X.buf(new Float32Array(4*200),0,DY);this.mFl={va:X.vao([[0,3,vb,6,0],[1,3,vb,6,3],[2,4,this.iFl,4,0,1]],X.buf(new Uint16Array(id),EL)),n:id.length}}
  this.bBit=X.buf(new Float32Array(8*900),0,DY);this.vBit=X.vao([[0,4,this.bBit,8,0],[1,4,this.bBit,8,4]]);this.dBit=new Float32Array(8*900);this.parts=[];this.evN=0;
  this.outerPatch();this.f=null;this.tgt=null;this.frame=0;this.resize()}
 blades(list){return this.X.buf(new Float32Array(list))}
 grassVaos(buf){const o={};for(const k in this.st)o[k]=this.X.vao([[0,2,this.st[k][0],2,0],[1,4,buf,8,0,1],[2,4,buf,8,4,1]]);return o}
 outerPatch(){const r=rng(5),l=[],S=3,N=this.q>1?11500:this.q?7000:3600;for(let i=0;i<N;i++){const cl=r();l.push(r()*S,r()*S,(.13+.25*Math.pow(r(),1.4))*(cl<.06?1.35:1),r()*TAU,.18+.75*r()*r()+.15,.0021+.0024*r(),Math.pow(r(),1.2),r())}this.patch={S,N,v:this.grassVaos(this.blades(l))}}
 // everything that depends on the field: grass in the joints, stones, trees, plants
 build(g){const X=this.X,gl=this.gl;const kill=v=>v&&gl.deleteBuffer(v);kill(this.bGap);const pl=this.place=PLACES[g.level],r=rng(pl.seed*101);this.f=g.f;this.lv=g.level;this.fld=[g.W*P/2,-P/2,-(g.H+.5)*P,0];const W=g.W,H=g.H;
  const den=this.q>1?2300:this.q?1200:560;this.rows=[];const l=[];
  const blade=(x,z,cx,cz)=>{const dx=x-cx,dz=z-cz,ex=Math.abs(dx)-HALF,ez=Math.abs(dz)-HALF;const co=clamp(ex/.19)*clamp(ez/.19);const n=r();const near=1-clamp(Math.min(Math.abs(ex),Math.abs(ez))/.05);let h=.036+.052*r()+co*.05*r()+near*.03*r();if(n>.98)h+=.10*r();let a=r()*TAU;if(r()<.55)a=ex>ez?(dx>0?Math.PI:0):(dz>0?-Math.PI/2:Math.PI/2);a+=(r()-.5)*1.1;l.push(x,z,h,a,.35+.85*r(),.0019+.0020*r(),Math.pow(r(),1.1),r())};
  for(let row=-1;row<=H;row++){const s=l.length/8;const cells=row<0||row===H?[g.mid]:[...Array(W).keys()];const tmp=[];for(const c of cells){const[cx,cz]=g.pos(c,row);const n=den*(P*P-4*HALF*HALF)|0;for(let i=0;i<n;i++){let x,z;const w=(P/2-HALF)+.03;if(r()<P/(P+2*HALF)){x=(r()-.5)*P;z=(HALF-.03+r()*w)*(r()<.5?-1:1)}else{z=(r()-.5)*2*HALF;x=(HALF-.03+r()*w)*(r()<.5?-1:1)}tmp.push([cx+x,cz+z,cx,cz])}}
   for(let i=tmp.length-1;i>0;i--){const j=r()*(i+1)|0;[tmp[i],tmp[j]]=[tmp[j],tmp[i]]}for(const t of tmp)blade(...t);this.rows.push({s,n:l.length/8-s,z:-(row+1)*P})}
  this.bGap=this.blades(l);this.gapV=this.grassVaos(this.bGap);
  // dew drops on slabs and blades close to the ground
  if(this.q){const d=[];for(let i=0;i<l.length;i+=8*5){const t=.75;d.push(l[i]+Math.cos(l[i+3])*l[i+4]*l[i+2]*t*t,l[i+2]*(t-.3*t*t)-.01,l[i+1]+Math.sin(l[i+3])*l[i+4]*l[i+2]*t*t,r())}this.nDew=d.length/4;kill(this.bDew);this.bDew=X.buf(new Float32Array(d));this.vDew=X.vao([[0,4,this.bDew,4,0]])}
  // stones that are not slabs: the gate and what is left of old walls
  const B=[],bk=(x,y,z,sx,sy,sz,yaw=0,tilt=0)=>B.push(x,y,z,r()*9,tilt,0,0,4,sx,sy,sz,yaw);const gz=-(H+1)*P-1.55;this.gz=gz;
  for(const s of[-1,1]){let y=-.15;const hs=[.62,.50,.56,.44];hs.forEach((h,i)=>{bk(s*(1.24+(r()-.5)*.05),y+h,gz+(r()-.5)*.05,.36-.018*i+(r()-.5)*.03,h+.012,.40-.015*i,(r()-.5)*.09);y+=h*2-.01});this.gTop=y;bk(s*1.95,.24,gz+.10,.38,.40,.42,.3*s);bk(s*2.55,.10,gz-.1,.36,.28,.38,r());bk(s*3.25,.06,gz+.1,.42,.24,.36,r())}
  bk(0,this.gTop+.23,gz,1.86,.25,.47,.012,.018);bk(.06,this.gTop+.60,gz,1.25,.15,.36,-.02,-.01);
  const e=this.fld[0];for(let i=0;i<30;i++){const s=r()<.5?-1:1,z=3-r()*(H*P+10);if(r()<.55){const n=2+r()*4|0,x=s*(e+4.5+r()*9);let zz=z;for(let k=0;k<n;k++){const a=.25+.25*r();bk(x+(r()-.5)*.2,a*.55,zz,.30+.18*r(),a,.32+.2*r(),r()*.5);if(r()<.45)bk(x+(r()-.5)*.2,a*1.6,zz+.1,.26,.17,.28,r());zz-=.72}}else bk(s*(e+2.4+r()*14),.12+.2*r(),z,.3+.5*r(),.25+.5*r(),.3+.4*r(),r()*3,(r()-.5)*.3)}
  this.nB=Math.min(140,B.length/12);gl.bindBuffer(gl.ARRAY_BUFFER,this.iB);gl.bufferSubData(gl.ARRAY_BUFFER,0,new Float32Array(B.slice(0,this.nB*12)));this.gateB=14;
  // trees, far to near
  const t=[],cz=-(H*P)/2;const tr=(x,z,h,k)=>t.push([x,-.6,z,h,h*(k===3?.92:1.04),k,r(),0]);for(let i=0;i<64;i++){const a=r()*TAU,d=1;const lay=i%3;const R=[34,50,74][lay]+r()*13+H*P*.42;const x=Math.sin(a)*R,z=cz-Math.cos(a)*R;if(Math.abs(x)<3.5&&lay<2)continue;const da=angd(Math.atan2(x,-z),pl.sun);if(Math.abs(da)<.115&&lay<2)continue;tr(x,z,(lay===0?9.5:13)+r()*6,r()*4|0)}
  const sx=Math.sin(pl.sun),szn=-Math.cos(pl.sun);for(const[o,d,h,k]of[[-5.6,40,12.5,0],[7.8,44,14,1],[17,36,11,3],[-19,46,15,1]])tr(sx*d+(-szn)*o,szn*d+sx*o,h,k);
  t.sort((a,b)=>Math.hypot(b[0],b[2])-Math.hypot(a[0],a[2]));this.nT=t.length;kill(this.bT);this.bT=X.buf(new Float32Array(t.flat()));this.vT=X.vao([[0,2,this.card,2,0],[1,4,this.bT,8,0,1],[2,4,this.bT,8,4,1]]);
  // plants: rings of taller things around the field, thinner far away
  const w=[],NW=this.q>1?2600:this.q?1500:700;for(let i=0;i<NW;i++){const d=.35+Math.pow(r(),1.7)*20;const side=r();let x,z;const L=H*P+4,Q2=2*e;const u=r()*(2*L+2*Q2);if(u<L){x=-e-d;z=2-u}else if(u<2*L){x=e+d;z=2-(u-L)}else if(u<2*L+Q2){x=(u-2*L)-e;z=d+.2}else{x=(u-2*L-Q2)-e;z=this.fld[2]-d}if(Math.abs(x)<1.5&&(z>-1.5||z<this.fld[2]))continue;const cl=.5+.5*Math.sin(x*.7+z*.43)*Math.cos(z*.31-x*.2);let k=r()<.62?(r()<.5?0:1):cl>.6?2:cl<.32?3:r()<.5?4:5;let h=[.62,.70,.86,.46,.40,.62][k]*(.75+.45*r());if(d<1.2)h*=.72;w.push([x,-.03+smooth((d-.5)/6.5)*.06,z,h,h*.25,k,r(),0])}
  this.nW=w.length;kill(this.bW);this.bW=X.buf(new Float32Array(w.flat()));this.vW=X.vao([[0,2,this.card,2,0],[1,4,this.bW,8,0,1],[2,4,this.bW,8,4,1]]);
  const wb=[[-e-.85,.14,-2.3,.40,.40,0,r(),.35],[e+.95,.16,-3.4,.42,.42,0,r(),2.7],[-e-1.2,.13,-8.2,.42,.42,0,r(),.5],[-.93,1.62,gz+.18,.66,.62,0,.9,.02]];kill(this.bWb);this.nWb=wb.length;this.bWb=X.buf(new Float32Array(wb.flat()));this.vWb=X.vao([[0,2,this.card,2,0],[1,4,this.bWb,8,0,1],[2,4,this.bWb,8,4,1]]);
  const az=pl.sun;this.sunV=V.nrm([Math.sin(az)*Math.cos(pl.el),Math.sin(pl.el),-Math.cos(az)*Math.cos(pl.el)]);const se=.30;this.sun=V.nrm([Math.sin(az)*Math.cos(se),Math.sin(se),-Math.cos(az)*Math.cos(se)]);this.parts=[]}
 resize(){const X=this.X,gl=this.gl,s=this.film?1:this.rs||1,w=Math.max(64,Math.round(this.cv.width*s)),h=Math.max(64,Math.round(this.cv.height*s));if(this.tgt&&this.tgt.w===w&&this.tgt.h===h&&this.tgt.q===this.q)return;if(this.tgt){for(const f of[this.tgt.ms,this.tgt.hdr,...this.tgt.b,...this.tgt.u,this.tgt.r1,this.tgt.r2])X.free(f)}
  const ms=this.msO??(this.q>1?4:this.q?2:0);const t=this.tgt={w,h,q:this.q};t.hdr=X.fbo(w,h,{depth:!ms});t.ms=ms?X.fbo(w,h,{ms,depth:true}):null;t.b=[];t.u=[];let a=w,b=h;for(let i=0;i<6;i++){a=Math.max(2,a>>1);b=Math.max(2,b>>1);t.b.push(X.fbo(a,b,{}));t.u.push(X.fbo(a,b,{}))}t.r1=X.fbo(w>>2,h>>2,{});t.r2=X.fbo(w>>2,h>>2,{})}
 // lower the load by itself if the card cannot keep up
 adapt(dt){if(this.film)return;if((this.fr=(this.fr||0)+1)<90)return;this.ms.push(dt);if(this.ms.length<50)return;const m=this.ms.slice().sort((a,b)=>a-b)[25];this.ms=[];this.rs=this.rs||1;if(m>.021){if(this.up){this.cap=this.rs-.07;this.up=0}if(this.rs>.62)this.rs=Math.max(.6,this.rs-.14);else if(this.q>0){this.q--;this.rs=.85;this.outerPatch();this.f=null}this.good=0;this.resize()}else if(m<.0175&&this.rs<(this.cap||1)-.01&&(this.good=(this.good||0)+1)>6){this.good=0;this.up=1;this.rs=Math.min(this.cap||1,this.rs+.07);this.resize()}}
 // ---- particles from the events of the game: earth, grass, dust
 spawn(e,g){const r=this.pr||(this.pr=rng(3)),t=e.t,A=(x,y,z,vx,vy,vz,s,kind,life,gr=9.8)=>{if(this.parts.length>860)this.parts.shift();this.parts.push({t,x,y,z,vx,vy,vz,s,k:kind,life,r:r(),gr})};
  if(e.type==='turn'){const c=e.d>9?3:9;for(let i=0;i<c;i++)A(e.x+(r()-.5)*1.7,.05,e.z+(r()-.5)*1.7,(r()-.5)*.9,.7+r()*1.3,(r()-.5)*.9,.012+.022*r()*r(),0,1.1);if(this.q)for(let i=0;i<2;i++)A(e.x+(r()-.5)*1.2,.12,e.z+(r()-.5)*1.2,(r()-.5)*.25,.12,(r()-.5)*.25,.55+.4*r(),2,1.6,0)}
  if(e.type==='launch'){for(let i=0;i<330;i++){const a=r()*TAU,q=Math.pow(r(),.6),v=3+13*r();A(e.x+Math.cos(a)*q*.7,.0,e.z+Math.sin(a)*q*.7,Math.cos(a)*q*4.2,v,Math.sin(a)*q*4.2,.012+.075*Math.pow(r(),2.4),0,4.2)}for(let i=0;i<34;i++){const a=r()*TAU,q=r();A(e.x+Math.cos(a)*q,.2,e.z+Math.sin(a)*q,Math.cos(a)*q*1.7,.8+4.6*r(),Math.sin(a)*q*1.7,1.0+1.5*r(),1,2.6,1.3)}}
  if(e.type==='mud'){for(let i=0;i<80;i++){const a=r()*TAU,q=.5+r();A(Math.cos(a)*.3,.05,MUDZ+Math.sin(a)*.3,Math.cos(a)*q*2,1+3.2*r(),Math.sin(a)*q*2,.012+.04*r()*r(),0,1.4)}}
  if(e.type==='sink'||e.type==='touch'){for(let i=0;i<4;i++)A(e.x+(r()-.5)*.2,.09,e.z+(r()-.5)*.2,(r()-.5)*.6,.3+.4*r(),(r()-.5)*.6,.006+.006*r(),0,.6)}}
 instances(g){let a=0,b=0;const cx=g.camX,cz=g.camZ,N=this.dN,F=this.dF;const put=(D,o,...v)=>D.set(v,o*12);const lim=g.camY>6?0:this.q>1?7.2:4.6;
  const add=(x,y,z,sd,ang,ax,num,k,w,look,yaw)=>{const d=Math.hypot(x-cx,z-cz);if(d<lim)put(N,a++,x,y,z,sd,ang,ax,num,k,0,0,look,yaw);else put(F,b++,x,y,z,sd,ang,ax,num,k,0,0,look,yaw)};
  const tg=this.film?null:g.state==='idle'?g.pick():null;
  for(let i=0;i<g.slab.length;i++){const s=g.slab[i],c=i%g.W,r=(i-c)/g.W,[x,z]=g.pos(c,r),h=fract(Math.sin(i*12.9898+g.seed*3.1)*43758.5453);const u=s.st===2?1:clamp(s.ang/Math.PI);const y=lerp(-.04,-.066,u)-s.sink+.16*Math.sin(Math.min(s.ang,Math.PI))+(h-.5)*.016;const k=s.st===3?(s.crater?2:1):0;const hi=tg&&tg.c===c&&tg.r===r&&s.st===0?1:0;add(x,y,z,h+.01,s.ang*s.dir,s.axis,Math.max(0,g.f.num[i]),k,0,k?s.pit:hi,0)}
  add(0,-.055,0,.37,0,0,0,3,0,0,0);add(0,-.055,-(g.H+1)*P,.71,0,0,0,3,0,0,0);this.nN=a;this.nF=b;const gl=this.gl;gl.bindBuffer(gl.ARRAY_BUFFER,this.iN);gl.bufferSubData(gl.ARRAY_BUFFER,0,N.subarray(0,a*12));gl.bindBuffer(gl.ARRAY_BUFFER,this.iF);gl.bufferSubData(gl.ARRAY_BUFFER,0,F.subarray(0,b*12));
  this.dPit.fill(0);let np=0;const Pt=new Float32Array(400);g.slab.forEach((s,i)=>{if(s.st===1&&s.ang>.004){const c=i%g.W,r=(i-c)/g.W,q=g.pos(c,r);this.dPit[r*16+c]=255;Pt[np*2]=q[0];Pt[np*2+1]=q[1];np++}});this.nPit=np;gl.bindBuffer(gl.ARRAY_BUFFER,this.iP);gl.bufferSubData(gl.ARRAY_BUFFER,0,Pt.subarray(0,Math.max(2,np*2)));this.X.bind(9,this.tPit);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,16,32,gl.RED,gl.UNSIGNED_BYTE,this.dPit);
  let f=0;const L=new Float32Array(4*200);for(let i=0;i<g.flag.length;i++)if(g.flag[i]&&f<200){const c=i%g.W,r=(i-c)/g.W,[x,z]=g.pos(c,r),u=clamp((g.t-g.flagT[i])/.22);L.set([x+.02,.045+(1-u*u)*.75+(u>=1?.012*Math.exp(-(g.t-g.flagT[i]-.22)*12)*Math.sin((g.t-g.flagT[i])*60):0),z,fract(Math.sin(i*7.77)*999.3)],f*4);f++}this.nFl=f;gl.bindBuffer(gl.ARRAY_BUFFER,this.iFl);gl.bufferSubData(gl.ARRAY_BUFFER,0,L.subarray(0,Math.max(4,f*4)))}
 // ---- pose of the feet and legs
 legs(g){const o=[];const s=Math.sin(g.camYaw),c=Math.cos(g.camYaw);for(const f of g.feet){let x=f.x,y=f.y,z=f.z,yaw=f.yaw,toe=f.toe,hip;const q=f.q;
   if(g.state==='fly'){const u=g.stT;const v=M4.view(0,0,0,g.camYaw,g.camP,g.camRoll||0);const sw=Math.sin(u*3.1+q)*.10,dn=-.66+.05*Math.sin(u*2.3+q*2);const pt=(r,up,fw)=>[g.camX+v.r[0]*r+v.u[0]*up+v.f[0]*fw,g.camY+v.r[1]*r+v.u[1]*up+v.f[1]*fw,g.camZ+v.r[2]*r+v.u[2]*up+v.f[2]*fw];
     const an=pt(.17*q+sw*.4,dn+.02+sw*.5,1.06),kn=pt(.15*q,dn-.17,.70),hp=pt(.10*q,dn-.35,.32);const F=V.nrm(V.add(V.mul(v.u,.86),V.mul(v.f,.50+sw)));const Up=V.nrm(V.sub(kn,an));const R=V.nrm(V.crs(F,Up)),U=V.crs(R,F);const A=V.sub(an,V.mul(U,.10));o.push({m:new Float32Array([...R,0,...U,0,-F[0],-F[1],-F[2],0,...A,1]),an,kn,hp,fw:v.u,x,y:99,z,yaw});continue}
   if(g.state==='land'){const k=smooth((g.stT/LAND-.22)/.78);x=.13*q;z=lerp(MUDZ-1.05,-.02-(q>0?.14:0),k);y=.04+.12*Math.sin(k*Math.PI)*(q>0?1:.6);yaw=0;toe=lerp(.9,0,smooth(k*1.5))}
   const cy=Math.cos(yaw),sy=Math.sin(yaw),ct=Math.cos(toe),st=Math.sin(toe);const F=[sy*ct,st,-cy*ct],R=[cy,0,sy],U=V.crs(R,F).map(v=>v);const m=new Float32Array([...R,0,...U,0,-F[0],-F[1],-F[2],0,x,y,z,1]);
   // turn around the ankle, not around the sole
   const p=[0,.10,.012],w=[m[4]*p[1]+m[8]*p[2],m[5]*p[1]+m[9]*p[2],m[6]*p[1]+m[10]*p[2]],w0=[-(-sy*0)-sy*p[2]*1,p[1],cy*p[2]];m[12]+=w0[0]-w[0];m[13]+=w0[1]-w[1];m[14]+=w0[2]-w[2];const an=[x+w0[0],y+w0[1],z+w0[2]];
   const by=g.camYaw,bs=Math.sin(by),bc=Math.cos(by);let hy=g.camY-.80,hx=g.x+bc*.095*q-bs*.03,hz=g.z+bs*.095*q+bc*.03;if(g.state==='land'){hx=g.camX+.1*q;hz=g.camZ+.12;hy=Math.max(.16,g.camY-.70)}
   const lx=(an[0]-hx)*.12,lz=(an[2]-hz)*.12;hip=[hx+lx,hy,hz+lz];const d=V.sub(hip,an),D=Math.hypot(...d);let l=.45;if(D>.885)l=.45*D/.885;const bend=Math.min(.15,Math.sqrt(Math.max(0,l*l-D*D/4)));const dn=V.nrm(d);let f0=V.sub([sy,0,-cy],V.mul(dn,V.dot([sy,0,-cy],dn)));f0=V.nrm(f0);const kn=V.add(V.add(an,V.mul(d,.5)),V.mul(f0,bend));o.push({m,an,kn,hp:hip,fw:f0,x,y,z,yaw})}
  return o}
 // ---- pose of the sheep
 sheepPose(g){const s=g.sheep,c=Math.cos(s.yaw),n=Math.sin(s.yaw),mv=clamp(s.v/.5);const bob=.012*Math.cos(s.ph*TAU*2)*mv+.004*Math.sin(g.t*1.9);const Y=.052;const root=M4.mul(new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,s.x,Y+bob,s.z,1]),new Float32Array([c,0,n,0,0,1,0,0,-n,0,c,0,0,0,0,1]));
  const rx=(a,p)=>{const C=Math.cos(a),S=Math.sin(a);return new Float32Array([1,0,0,0,0,C,S,0,0,-S,C,0,0,p[1]-(C*p[1]-S*p[2]),p[2]-(S*p[1]+C*p[2]),1])},ry=(a,p)=>{const C=Math.cos(a),S=Math.sin(a);return new Float32Array([C,0,-S,0,0,1,0,0,S,0,C,0,p[0]-(C*p[0]+S*p[2]),0,p[2]-(-S*p[0]+C*p[2]),1])},rz=(a,p)=>{const C=Math.cos(a),S=Math.sin(a);return new Float32Array([C,S,0,0,-S,C,0,0,0,0,1,0,p[0]-(C*p[0]-S*p[1]),p[1]-(S*p[0]+C*p[1]),0,1])};
  const B=[];const graze=clamp(s.head),nod=.035*Math.sin(s.ph*TAU*2+1)*mv;const sway=M4.mul(root,rz(.018*Math.sin(s.ph*TAU)*mv,[0,.6,0]));const front=M4.mul(sway,rx(-.15*graze,[0,.7,.3]));B[0]=front;const np=[0,.76,-.32];
  const neck=M4.mul(front,M4.mul(ry(-s.hy*.55,np),rx(-1.60*graze+.40*s.hp-nod+.14*clamp(-s.head,0,1)-.10*mv,np)));B[1]=neck;const hp=[0,.985,-.575];const nib=graze>.8?.05*Math.sin(g.t*7)*Math.max(0,Math.sin(g.t*.9)):0;B[2]=M4.mul(neck,M4.mul(ry(-s.hy*.50,hp),rx(-.38*graze+.95*s.hp+nod*.6+.05*Math.sin(g.t*.7)+nib,hp)));
  const off=[.0,.5,.75,.25];for(let i=0;i<4;i++){const fr=i<2,sx=i%2?1:-1;const z0=fr?-.27:.25,H=[0,.50,z0],K=fr?[0,.297,-.262]:[0,.318,.318],A=fr?[0,.078,-.264]:[0,.078,.291];const ph=((s.ph+off[i])%1+1)%1;const st=.26;let fz=0,fy=0,fl=0;if(ph<.64){fz=lerp(-st,st,ph/.64)}else{const u=(ph-.64)/.36;fz=lerp(st,-st,smooth(u));fy=.095*Math.sin(Math.PI*u)*(1-.3*u);fl=Math.sin(Math.PI*u)*.9}fz*=mv;fy*=mv;fl*=mv;
   const T=[0,A[1]+fy-bob,A[2]+fz];let l1=Math.hypot(K[1]-H[1],K[2]-H[2]),l2=Math.hypot(A[1]-K[1],A[2]-K[2]);let dy=T[1]-H[1],dz=T[2]-H[2],D=Math.hypot(dy,dz);const M=(l1+l2)*.9995;if(D>M){dy*=M/D;dz*=M/D;D=M}const ca=clamp((l1*l1+D*D-l2*l2)/(2*l1*D),-1,1),aa=Math.acos(ca),base=Math.atan2(dz,-dy);const a1=base+(fr?-aa:aa);const k=[0,H[1]-Math.cos(a1)*l1,H[2]+Math.sin(a1)*l1];const r1=Math.atan2(K[2]-H[2],H[1]-K[1]),d1=a1-r1;const a2=Math.atan2(H[2]+dz-k[2],k[1]-(H[1]+dy)),r2=Math.atan2(A[2]-K[2],K[1]-A[1]),d2=a2-r2;
   // rotation about x: +angle moves a downward vector towards +z
   const up=M4.mul(sway,rx(-d1,H));B[3+i*3]=up;const kk=[0,k[1],k[2]];const lo=M4.mul(sway,M4.mul(new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,kk[1]-K[1],kk[2]-K[2],1]),rx(-d2,K)));B[4+i*3]=lo;const an=[0,H[1]+dy,H[2]+dz];B[5+i*3]=M4.mul(sway,M4.mul(new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,an[1]-A[1],an[2]-A[2],1]),rx(-(d2*.25+fl),A)))}
  const o=new Float32Array(240);B.forEach((m,i)=>o.set(m,i*16));return o}
 setAll(o){this.com=o}
 use(p,o){this.X.use(p,this.com);if(o)this.X.set(o)}
 draw(g){const gl=this.gl,X=this.X;if(this.f!==g.f&&(this.lv!==g.level||!this.gapV||this.f===null||this.fseed!==g.level))this.build(g);this.fseed=g.level;this.f=g.f;if(!this.tgt)this.resize();const tg=this.tgt,W=tg.w,H=tg.h,A=W/H,pl=this.place;this.frame++;
  const fov=g.fov=(g.filmFov||(A>1?1.10:1.32))*(1-.13*clamp(g.autoP||0));g.aspect=A;const zm=Math.min(1,fov/.95),cam=[g.camX,g.camY,g.camZ];const v=M4.view(...cam,g.camYaw,g.camP,g.camRoll||0),pr=M4.persp(fov,A,.05,420),vp=M4.mul(pr,v.m);
  if(g.ev!==this.evA||g.ev.length<this.evN)this.evN=0;this.evA=g.ev;for(;this.evN<g.ev.length;this.evN++){const e=g.ev[this.evN];if(!e.seen){e.seen=1;this.spawn(e,g)}}
  this.instances(g);const lg=this.legs(g),bones=this.sheepPose(g);
  // shadow view
  const S=this.sun,hi=g.camY>5,ext=hi?26:15,fw=[Math.sin(g.camYaw),0,-Math.cos(g.camYaw)];let ce=hi?[0,0,-(g.H+1)*P/2]:[cam[0]+fw[0]*10,0,cam[2]+fw[2]*10];const lv=M4.look([0,0,0],[-S[0],-S[1],-S[2]],[0,1,0]);const tx=2*ext/this.sh.w;let cx=lv[0]*ce[0]+lv[4]*ce[1]+lv[8]*ce[2],cy=lv[1]*ce[0]+lv[5]*ce[1]+lv[9]*ce[2],cz=lv[2]*ce[0]+lv[6]*ce[1]+lv[10]*ce[2];cx=Math.round(cx/tx)*tx;cy=Math.round(cy/tx)*tx;const sm=M4.mul(M4.ortho(cx-ext,cx+ext,cy-ext*.62,cy+ext*.62,-cz-45,-cz+45),lv);
  const uf=lg.flatMap(l=>[l.x,l.y,l.z,l.yaw]),q=g.sheep;const glow=1+.06*Math.sin(g.t*1.3)+.04*Math.sin(g.t*3.7);
  this.com={VP:vp,uT:g.t,uMist:pl.mist*(hi?.55:1)*(this.mistK||1),uGlow:glow,uCam:cam,uSun:S,uSunV:this.sunV,uSunC:[3.5,2.62,1.62],uGate:[0,1.2,this.gz-.1],uSM:sm,uShadow:1,uNoise:0,uFoot:uf,uSheepP:[q.x,0,q.z,q.yaw],uField:this.fld,uMud:[0,MUDZ,0,-(g.H+1)*P],uTread:uf,uRock:2,uRockN:3,uGround:4,uGroundN:5,uDig:6,uWool:7,uCard:8,uB:bones,uPit:9,uGrid:[g.mid+.5,g.W,g.H,0],uLod:[0,0,6]};
  X.bind(0,this.tNoise);X.bind(2,this.t_rock);X.bind(3,this.t_rockN);X.bind(4,this.t_ground);X.bind(5,this.t_groundN);X.bind(6,this.t_digits);gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_3D,this.tWool);X.bind(1,null);
  gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,this.sh.f);gl.viewport(0,0,this.sh.w,this.sh.h);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,2);gl.disable(gl.CULL_FACE);const U=gl.UNSIGNED_INT;
  const stones=(p,sh)=>{this.use(p,sh?{VP:sm}:{uHi:.10});gl.bindVertexArray(this.mN.va);if(this.nN)gl.drawElementsInstanced(gl.TRIANGLES,this.mN.n,U,0,this.nN);gl.bindVertexArray(this.mF.va);if(this.nF)gl.drawElementsInstanced(gl.TRIANGLES,this.mF.n,U,0,this.nF);gl.bindVertexArray(this.mB.va);gl.drawElementsInstanced(gl.TRIANGLES,this.mB.n,U,0,this.nB)};
  const legs=(pb,pl2,sh)=>{this.use(pb,sh?{VP:sm}:{uMudB:g.mud||0});gl.bindVertexArray(this.mBoot.va);for(const l of lg){X.set({uM:l.m,uKnee:l.kn,uAnk:l.an});gl.drawElements(gl.TRIANGLES,this.mBoot.n,this.mBoot.ty,0)}this.use(pl2,sh?{VP:sm}:0);gl.bindVertexArray(this.mLeg.va);for(const l of lg){const d=V.nrm(V.sub(l.kn,l.an));X.set({uA:V.add(l.an,V.mul(d,.232)),uKnee:l.kn,uHip:l.hp,uFw:l.fw});gl.drawElements(gl.TRIANGLES,this.mLeg.n,gl.UNSIGNED_SHORT,0)}};
  const sd=zm*Math.hypot(q.x-cam[0],q.z-cam[2],g.camY-1),near=sd<(this.q>1?15:9)&&this.q>0,ms=near?this.mSheep:this.mSheepLo;
  stones(this.pstoneD,1);if(!hi&&(g.state!=='land'||g.camY>.95))legs(this.pbootD,this.plegD,1);this.use(this.psheepD,{VP:sm});gl.bindVertexArray(this.mSheepLo.va);gl.drawElements(gl.TRIANGLES,this.mSheepLo.n,this.mSheepLo.ty,0);gl.disable(gl.POLYGON_OFFSET_FILL);
  X.bind(1,this.sh.d);
  // the picture
  const T=tg.ms||tg.hdr;gl.bindFramebuffer(gl.FRAMEBUFFER,T.f);gl.viewport(0,0,W,H);gl.clearColor(.8,.8,.75,1);gl.clear(16640);
  if(g.state!=='land'||g.camY>.95)legs(this.pboot,this.pleg);
  this.use(this.psheep);gl.bindVertexArray(ms.va);gl.drawElements(gl.TRIANGLES,ms.n,ms.ty,0);const NW=this.q>1?(sd<5?34:sd<9?24:12):this.q?(sd<9?16:9):8;this.use(this.pwool,{uN:NW,uWoolK:1});gl.drawElementsInstanced(gl.TRIANGLES,ms.n,ms.ty,0,NW);
  if(this.nFl){this.use(this.pflag);gl.bindVertexArray(this.mFl.va);gl.drawElementsInstanced(gl.TRIANGLES,this.mFl.n,gl.UNSIGNED_SHORT,0,this.nFl)}
  gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);stones(this.pstone);gl.disable(gl.CULL_FACE);
  // grass, near blades finer than far ones
  const bl=(vs,n0,n,D,off)=>{const k=D<4.5?'hi':D<11?'mid':'lo';if(n<1)return;const va=vs[k];gl.bindVertexArray(va);const s=this.st[k][1];if(off){gl.bindBuffer(gl.ARRAY_BUFFER,this.bGap);gl.vertexAttribPointer(1,4,gl.FLOAT,false,32,n0*32);gl.vertexAttribPointer(2,4,gl.FLOAT,false,32,n0*32+16)}gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,s,n)};
  const vis=(x,y,z,r)=>{const d=[x-cam[0],y-cam[1],z-cam[2]],f=V.dot(d,v.f);if(f<-r)return false;const th=Math.tan(fov/2),tw=th*A;return Math.abs(V.dot(d,v.r))<f*tw+r*Math.sqrt(1+tw*tw)&&Math.abs(V.dot(d,v.u))<f*th+r*Math.sqrt(1+th*th)};
  const L0=this.q>1?6:4.2;this.use(this.pgrass,{uOff:[0,0],uLod:[0,zm,L0]});for(const r of this.rows){let D=zm*Math.hypot(Math.max(0,Math.abs(r.z-cam[2])-P/2),g.camY);bl(this.gapV,r.s,Math.min(r.n,r.n*Math.pow(L0/Math.max(L0,D),1.25)|0),D,true)}
  this.use(this.pouter,{uLod:[0,zm,L0]});const S3=this.patch.S,RR=this.q>1?34:this.q?26:18,ci=Math.floor(cam[0]/S3),cj=Math.floor(cam[2]/S3),K=Math.ceil(RR/S3);for(let j=-K;j<=K;j++)for(let i=-K;i<=K;i++){const x=(ci+i)*S3,z=(cj+j)*S3;const e=Math.max(Math.max(Math.abs(x+S3/2)-this.fld[0],z+S3/2-this.fld[1]),this.fld[2]-z-S3/2);if(e<-S3/2)continue;if(!vis(x+S3/2,.2,z+S3/2,2.3))continue;let D=Math.hypot(Math.max(0,Math.abs(x+S3/2-cam[0])-1.5),Math.max(0,Math.abs(z+S3/2-cam[2])-1.5),g.camY-.3);if(D>RR)continue;D*=zm;X.set({uOff:[x,z]});bl(this.patch.v,0,this.patch.N*Math.pow(L0/Math.max(L0,D),1.35)|0,D)}
  if(this.nPit){gl.enable(gl.CULL_FACE);gl.cullFace(gl.FRONT);this.use(this.ppit);gl.bindVertexArray(this.mPit.va);gl.drawElementsInstanced(gl.TRIANGLES,this.mPit.n,U,0,this.nPit);gl.cullFace(gl.BACK);gl.disable(gl.CULL_FACE)}
  this.use(this.pground);gl.bindVertexArray(this.mG.va);gl.drawElements(gl.TRIANGLES,this.mG.n,U,0);
  gl.depthFunc(gl.LEQUAL);this.use(this.psky,{IVP:M4.inv(vp)});gl.bindVertexArray(this.vQ);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.depthFunc(gl.LESS);
  // cards with soft edges
  if(tg.ms)gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);X.bind(8,this.tTree);this.use(this.pcard,{uTiles:4,uWind:.02,uTree:1});gl.bindVertexArray(this.vT);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,this.nT);X.bind(8,this.tWeed);X.set({uTiles:6,uWind:.30,uTree:0});gl.bindVertexArray(this.vW);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,this.nW);gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
  if(this.q){X.bind(8,this.tWeb);X.set({uTiles:1,uWind:.03,uTree:0});gl.bindVertexArray(this.vWb);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,this.nWb)}
  this.use(this.pglow,{uC:[0,1.85,this.gz-3.5],uSz:[2.7,2.6],uK:0,uGlow:glow*(1-smooth((g.camY-3)/8))});gl.bindVertexArray(this.vQ);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.blendFunc(gl.ONE,gl.ONE);X.set({uC:[0,1.6,this.gz+.55],uSz:[4.6,4.2],uK:1,uGlow:glow*(1-smooth((g.camY-3)/8))});gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  const px=H/2/Math.tan(fov/2);if(this.q&&this.nDew&&g.camY<4){gl.disable(gl.BLEND);gl.depthMask(true);this.use(this.pdew,{uPx:px});gl.bindVertexArray(this.vDew);gl.drawArrays(gl.POINTS,0,this.nDew);gl.enable(gl.BLEND);gl.depthMask(false)}
  let n=0;const D=this.dBit;this.parts=this.parts.filter(p=>g.t-p.t<p.life);for(const pass of[0,1])for(const p of this.parts){if((p.k>0)!==(pass>0))continue;const t=g.t-p.t;if(t<0)continue;const dr=p.k?1/(1+t*1.6):1;let y=p.y+p.vy*t*dr-.5*p.gr*t*t;if(!p.k&&y<0)y=.004;const u=t/p.life;D.set([p.x+p.vx*t*dr,y,p.z+p.vz*t*dr,p.s*(p.k?(.6+u*1.5):2*Math.min(1,(1-u)*6)),p.k?(p.k===1?.55:.13)*Math.min(1,t*9)*Math.pow(1-u,1.4):1,p.k,p.r,0],n*8);n++}
  if(n){this.use(this.pbit,{uPx:px});gl.bindBuffer(gl.ARRAY_BUFFER,this.bBit);gl.bufferSubData(gl.ARRAY_BUFFER,0,D.subarray(0,n*8));gl.bindVertexArray(this.vBit);gl.drawArrays(gl.POINTS,0,n)}
  gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
  if(tg.ms){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,tg.ms.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,tg.hdr.f);gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.COLOR_BUFFER_BIT,gl.NEAREST)}
  // glow and shafts of light
  gl.bindVertexArray(this.vQ);const fs=(p,o,f)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,f?f.f:null);gl.viewport(0,0,f?f.w:this.cv.width,f?f.h:this.cv.height);X.use(p,o);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};let src=tg.hdr;tg.b.forEach((b,i)=>{X.bind(0,src.t);fs(this.pdown,{uA:0,uPxl:[.5/src.w,.5/src.h],uFirst:i?0:1},b);src=b});let up=tg.b[5];for(let i=4;i>=0;i--){X.bind(0,tg.b[i].t);X.bind(1,up.t);fs(this.pup,{uA:0,uB:1,uPxl:[1/up.w,1/up.h],uMixK:.95},tg.u[i]);up=tg.u[i]}
  const sp=V.dot(this.sunV,v.f);let sx=.5,sy=.5,sk=0;if(sp>.05){const h=Math.tan(fov/2);sx=.5+V.dot(this.sunV,v.r)/sp/h/A*.5;sy=.5+V.dot(this.sunV,v.u)/sp/h*.5;const o=Math.max(Math.abs(sx-.5),Math.abs(sy-.5));sk=smooth((sp-.05)/.5)*(1-smooth((o-.5)/.75))}
  X.bind(0,tg.b[1].t);fs(this.pray,{uA:0,uS:[sx,sy],uK:.13*sk},tg.r1);
  X.bind(0,tg.hdr.t);X.bind(1,up.t);X.bind(2,tg.r1.t);fs(this.pfin,{uA:0,uB:1,uC:2,uRes:[W,H],uFrame:this.film?Math.round(g.t*60):this.frame,uExp:pl.exp*(this.expK||1.14),uBl:.055,uSharp:this.q>1?.35:.6});gl.activeTexture(gl.TEXTURE0)}
}
const fract=x=>x-Math.floor(x);

