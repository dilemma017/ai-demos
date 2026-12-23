// ---------- shaders ----------
// MAT: 0 terrain 1 road 2 simple/metal 3 car 4 leaf 5 ocean 6 sky 7 far hills 8 particles   ERA: 0..3
const GL_COMMON=`
#define PI 3.14159265
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;
uniform sampler2D tSky,tNoise,tRock,tAsph,tWater,tLeaf,tShadowN,tCol,tDep,tLut;uniform sampler2DShadow tShadow;
uniform vec3 uCam,uSun;uniform float uTime,uFrame;uniform mat4 uVP,uPVP,uSh;uniform vec4 uRes;uniform vec2 uJit;
const vec3 SUNC=vec3(1.,.44,.165)*9.;
float sat(float x){return clamp(x,0.,1.);}
vec3 dec(vec3 e){vec3 p=pow(e,vec3(2.2));return p/(1.004-p);}
vec2 skyUV(vec3 d){float a=atan(d.x,d.z);if(abs(a)>PI*.5)a=sign(a)*PI-a;return vec2(a/PI+.5,1.-sqrt(max(asin(clamp(d.y,.0,1.)),0.)/(PI*.5)));}
vec3 skyRaw(vec3 d,float lod){return dec(textureLod(tSky,skyUV(d)*vec2(1.,.996)+vec2(0.,.0015),lod).rgb);}
#if ERA==0
vec3 sky(vec3 d,float l){vec3 c=skyRaw(d,l);return c*mix(vec3(.97,.955,1.0),vec3(1.03,.865,.80),smoothstep(.45,1.6,c.r));}
#elif ERA==1
vec3 sky(vec3 d,float l){vec3 c=skyRaw(d,max(l,1.6));float g=dot(c,vec3(.3,.6,.1));c=mix(vec3(g),c,.80);c=pow(c,vec3(.80))*.92;return mix(c,vec3(.30,.50,.74)*(.55+.6*g),.30*smoothstep(.0,.3,d.y));}
#elif ERA==2
vec3 sky(vec3 d,float l){vec3 c=skyRaw(d,max(l,3.));float g=dot(c,vec3(.35,.55,.1));return mix(vec3(g)*vec3(1.10,.93,.62),c,.30)*1.15;}
#else
vec3 sky(vec3 d,float l){vec2 u=skyUV(d);u=(floor(u*vec2(384.,96.))+.5)/vec2(384.,96.);vec3 c=dec(textureLod(tSky,u,3.2).rgb);c=c*.95;c=c/(c+.55)*1.25;return pow(c,vec3(1.,1.06,.92));}
#endif
#if ERA==3
vec3 skyFog(vec3 d){return sky(normalize(vec3(d.x,max(d.y,.02),d.z)),5.);}
#else
vec3 skyFog(vec3 d){return sky(normalize(vec3(d.x,.035,d.z)),5.);}
#endif
vec3 amb(vec3 n){vec3 sh=normalize(vec3(uSun.x,0.,uSun.z));float f=dot(n,sh)*.5+.5;return mix(vec3(.050,.040,.040),vec3(.215,.205,.30),n.y*.5+.5)+vec3(.62,.30,.155)*f*f*.55;}
vec3 fog(vec3 c,vec3 r){float d=length(r);vec3 v=r/d;
#if ERA==3
 float a=smoothstep(95.,235.,d);
#elif ERA==2
 float a=1.-exp(-d*.00125);
#else
 float hy=(uCam.y+r.y*.5)/90.;float a=1.-exp(-d*.00036*exp(-max(hy-.2,0.))-pow(d*.00016,2.));
#endif
 return mix(c,skyFog(v),a);}
float ign(vec2 p){p+=5.588238*mod(uFrame,64.);return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
#ifndef VSH
float shadow(vec3 r,vec3 n){vec4 s=uSh*vec4(r+n*.05,1.);vec3 p=s.xyz*.5+.5;if(p.x<0.||p.x>1.||p.y<0.||p.y>1.||p.z>1.)return 1.;float e=smoothstep(.0,.06,min(min(p.x,1.-p.x),min(p.y,1.-p.y)));
#if ERA==0
 float a=ign(gl_FragCoord.xy)*6.283,s0=0.;vec2 o=vec2(cos(a),sin(a))*1.6/2048.;s0=texture(tShadow,vec3(p.xy+o,p.z-.0011))+texture(tShadow,vec3(p.xy-o,p.z-.0011))+texture(tShadow,vec3(p.xy+vec2(-o.y,o.x)*.5,p.z-.0011))+texture(tShadow,vec3(p.xy+vec2(o.y,-o.x)*.5,p.z-.0011));return mix(1.,s0*.25,e);
#elif ERA==1
 return mix(1.,texture(tShadow,vec3(p.xy,p.z-.0016)),e);
#else
 vec2 q=(floor(p.xy*512.)+.5)/512.;return textureLod(tShadowN,q,0.).r<p.z-.003?0.:1.;
#endif
}
#endif
float ggx(float nh,float a){float a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(PI*d*d);}
`;
const VS=`#version 300 es
#define VSH 1
`+`//DEF
`+GL_COMMON+`
layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec3 aU;
layout(location=3)in vec3 iP;layout(location=4)in vec4 iR;
uniform vec3 uOff,uPOff;uniform mat4 uM,uPM;uniform float uSpin;
out vec3 vR,vN,vL;out vec2 vUV;flat out float vId;flat out vec4 vI;out vec4 vC,vPC;out float vW;
vec2 rot(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
void main(){vec3 p=aP,n=aN;vL=aP;vUV=aU.xy;vId=aU.z;vI=vec4(0.);vec3 r,pr;
#if INST
 vI=iR;p*=iR.y;
 #if MAT==4
 float sway=sin(uTime*1.7+iR.z*30.+p.y*.25)*.012*p.y*p.y*.12;p.x+=sway;p.z+=sway*.6;
 #endif
 p.xz=rot(p.xz,iR.x);n.xz=rot(n.xz,iR.x);r=p+(iP+uOff);pr=p+(iP+uPOff);
#elif MAT==3||defined(MODEL)
 vec4 q=uM*vec4(p,1.);r=q.xyz;n=mat3(uM)*n;pr=(uPM*vec4(p,1.)).xyz;
#elif MAT==7
 r=p-vec3(0.,uCam.y,0.);pr=r;
#else
 r=p+uOff;pr=p+uPOff;
#endif
 vR=r;vN=n;vec4 c=uVP*vec4(r,1.);vC=c;vPC=uPVP*vec4(pr,1.);
#if DEPTHONLY
 c=uSh*vec4(r,1.);
#elif ERA==3
 vec2 g=uRes.xy*.5;c.xy=floor(c.xy/c.w*g+.5)/g*c.w; // whole-pixel vertices
#endif
 c.xy+=uJit*c.w;gl_Position=c;vW=c.w;
#if ERA==3 && MAT!=5
 vUV*=vW;vL*=vW; // screen-linear texture coordinates
#endif
}`;
const FS=`#version 300 es
`+`//DEF
`+GL_COMMON+`
in vec3 vR,vN,vL;in vec2 vUV;flat in float vId;flat in vec4 vI;in vec4 vC,vPC;in float vW;
layout(location=0)out vec4 oC;
#if ERA==0&&!DEPTHONLY
layout(location=1)out vec2 oV;
#endif
uniform vec3 uCol,uCol2;uniform float uType,uLit,uBrake,uSpin,uFlash;uniform vec4 uCar[8];uniform vec4 uLP[10];uniform vec3 uLC[10];uniform vec4 uMe;
float bx(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
float aa(float d){float w=fwidth(d)+1e-5;return sat(.5-d/w);}
vec2 uvA(){
#if ERA==3&&MAT!=5
 return vUV/vW;
#else
 return vUV;
#endif
}
vec3 loc(){
#if ERA==3
 return vL/vW;
#else
 return vL;
#endif
}
#if DEPTHONLY
void main(){
#if MAT==4
 if(vId>.5&&texture(tLeaf,vUV).a<.4)discard;
#endif
 oC=vec4(length(vR));}
#else
#if ERA==0
#define OUT(c) oC=vec4(c,1.);oV=(vC.xy/vC.w-vPC.xy/vPC.w)*.5
#else
#define OUT(c) oC=vec4(c,1.)
#endif
float linz(float d){return 2.*.4*24000./(24000.4-(2.*d-1.)*23999.6);}
#if MAT==0
void main(){vec3 n=normalize(vN),v=normalize(vR);vec3 w=vR+uCam;float u=vUV.x,dist=length(vR);
#if ERA==0||ERA==1
 float sl=1.-n.y;vec2 wq=vec2(w.x*.8+w.y*1.3,w.z);vec4 ns=texture(tNoise,wq/37.),n2=texture(tNoise,wq.yx/9.3);
 vec3 bl=pow(abs(n)+.001,vec3(4.));bl/=bl.x+bl.y+bl.z;float rs=ERA==0?5.2:7.;
 vec3 ta=texture(tRock,w.zy/rs).rgb,tb=texture(tRock,w.xy/rs).rgb,tc=texture(tRock,w.xz/rs).rgb;float h=ta.z*bl.x+tb.z*bl.z+tc.z*bl.y;
 float rock=smoothstep(.20,.42,sl+.16*(ns.x-.5)+.10*(h-.5));rock=max(rock,smoothstep(3.2,1.2,w.y));
 vec3 soil=mix(vec3(.150,.110,.066),vec3(.205,.165,.080),n2.x);vec3 gr=mix(vec3(.052,.066,.022),vec3(.130,.122,.045),ns.y);float g=smoothstep(.34,.62,ns.x*.7+n2.x*.4)*smoothstep(9.3,11.5,abs(u));
 vec3 gnd=mix(soil,gr,g)*(.62+.62*n2.y);vec3 rk=mix(vec3(.115,.090,.072),vec3(.300,.235,.175),h*.75+.25*ns.x)*(.55+.65*n2.x);rk=mix(rk,vec3(.09,.092,.055),smoothstep(.55,.8,ns.y)*.5);
 float sc=smoothstep(.50,.66,texture(tNoise,wq/4.7+.3).x*.6+ns.y*.5);gnd=mix(gnd,vec3(.040,.048,.020)*(.5+n2.x),sc*.8*smoothstep(9.6,12.,abs(u)));vec3 al=mix(gnd,rk,rock);al*=mix(.45,1.,smoothstep(.4,4.5,w.y));float ao=mix(1.,.45+.75*h,rock);
 #if ERA==0
 vec3 dn=vec3(0.,(ta.y-.5)*1.,(ta.x-.5))*bl.x+vec3(tb.x-.5,tb.y-.5,0.)*bl.z+vec3(tc.x-.5,0.,tc.y-.5)*bl.y;n=normalize(n+dn*(rock*1.5+.35)*smoothstep(240.,30.,dist));
 ao*=mix(.55,1.,smoothstep(9.,11.8,abs(u)));
 #endif
#elif ERA==2
 vec2 q=floor(w.xz*12.)/12.;vec4 ns=texture(tNoise,w.xz/21.);vec3 ta=texture(tRock,w.zy/9.).rgb;float rock=step(.30,1.-n.y);vec3 al=mix(mix(vec3(.19,.15,.085),vec3(.135,.125,.06),step(.5,ns.x)*.6+.4*ns.y),vec3(.27,.22,.155)*(.4+.9*ta.z),rock);float ao=1.;n=normalize(n+vec3(0.,ta.y-.5,ta.x-.5)*rock*1.8);
#else
 vec2 q=uvA();vec2 t=(floor(vec2(q.x,q.y)*3.)+.5)/3.;float k=textureLod(tNoise,t/24.,0.).x;float rock=step(n.y,.70);
 vec3 al=mix(mix(vec3(.30,.25,.11),vec3(.17,.23,.08),step(.52,k)),mix(vec3(.30,.21,.15),vec3(.46,.34,.24),step(.5,textureLod(tNoise,vec2(t.y,w.y*.6)/11.,0.).x)),rock);float ao=1.;
#endif
#if ERA==3
 vec3 c=al*(.42+.85*max(dot(n,normalize(vec3(-.35,.65,-.2))),0.));c*=vec3(1.05,.86,.80);
#else
 float sh=shadow(vR,n);float nl=max(dot(n,uSun),0.);
 vec3 c=al*(SUNC*nl*sh*(ERA==2?.75:1.)+amb(n)*ao*(ERA==2?.62:1.6)*mix(1.,sh,ERA==2?.62:.0));
 #if ERA==0
 float f=pow(1.-sat(dot(n,-v)),4.);vec3 R=reflect(v,n);c+=sky(vec3(R.x,abs(R.y),R.z),5.)*f*.10*ao;
 #endif
#endif
 OUT(fog(c,vR));}
#elif MAT==1
vec3 ssr(vec3 p,vec3 R,float j,out float k){float t=length(p)*.018+.10;t*=.75+.6*j;k=0.;float pt=0.;for(int i=0;i<20;i++){vec4 c=uVP*vec4(p+R*t,1.);vec2 u=c.xy/c.w*.5+.5;if(u.x<0.||u.x>1.||u.y>1.||u.y<0.)return vec3(0.);float z=linz(textureLod(tDep,u,0.).r);float dz=c.w-z;
   if(dz>0.&&dz<.35+(t-pt)*1.6){float a=pt,b=t;for(int q=0;q<4;q++){float m=(a+b)*.5;c=uVP*vec4(p+R*m,1.);u=c.xy/c.w*.5+.5;if(c.w>linz(textureLod(tDep,u,0.).r))b=m;else a=m;}k=smoothstep(0.,.05,min(u.x,1.-u.x))*smoothstep(1.,.93,u.y);return min(textureLod(tCol,u,0.).rgb,vec3(14.));}
   pt=t;t*=1.33;}return vec3(0.);}
void main(){vec2 q=uvA();float u=q.x,z=q.y;vec3 v=normalize(vR);float dist=length(vR);vec3 n=normalize(vN);
#if ERA==3
 q=(floor(q*vec2(7.,3.2))+.5)/vec2(7.,3.2);u=q.x;z=q.y;
 float k=textureLod(tNoise,q/13.,0.).z;vec3 al=mix(vec3(.225,.215,.235),vec3(.30,.285,.30),step(.5,k));
 float w=step(abs(abs(u)-3.5),.085)*step(mod(z,10.),4.)+step(abs(abs(u)-7.14),.085);float y=step(abs(u),.15);al=mix(al,vec3(.82,.80,.74),min(w,1.));al=mix(al,vec3(.86,.62,.12),y);if(abs(u)>7.6)al=vec3(.36,.30,.21);
 float ck=0.;for(int i=0;i<8;i++){vec3 d=vR-uCar[i].xyz;if(uCar[i].w>0.&&abs(d.x)<uCar[i].w*.52&&abs(d.z)<uCar[i].w*1.15)ck=1.;}if(ck>0.&&mod(gl_FragCoord.x+gl_FragCoord.y,2.)<1.)al*=.12;
 vec3 c=al*vec3(1.05,.90,.88)*1.12;c+=vec3(.55,.30,.12)*pow(sat(dot(normalize(vec3(v.x,0.,v.z)),normalize(vec3(uSun.x,0.,uSun.z)))),60.)*.5*smoothstep(8.,90.,dist);
 OUT(fog(c,vR));
#else
 float fw=max(fwidth(u),.004),fz=max(fwidth(z),.01);
 vec4 a1=texture(tNoise,vec2(u/11.,z/31.25)),a2=texture(tNoise,vec2(u/3.1,z/7.8125));vec3 as=texture(tAsph,vec2(u,z)/1.25).rgb;
 float ln=abs(mod(u+7.,3.5)-1.75);float rut=exp(-pow((ln-.80)/.30,2.));
 float wear=smoothstep(.20,.55,a2.x+.35*as.z);
 float dsh=smoothstep(-fz,fz,2.-abs(mod(z,10.)-2.));dsh=smoothstep(-fz,fz,min(mod(z,10.),4.-mod(z,10.)));
 float w=sat((.075+fw*.5-abs(abs(u)-3.5))/fw)*dsh+sat((.075+fw*.5-abs(abs(u)-7.14))/fw);float y=sat((.055+fw*.5-abs(abs(u)-.15))/fw);w*=mix(1.,wear,.45);y*=mix(1.,wear,.45);
 vec3 al=mix(vec3(.030,.030,.033),vec3(.062,.060,.060),as.z)*(.65+.7*a1.x);float patchy=step(.60,texture(tNoise,vec2(floor(u/3.5)*.31+.1,floor(z/25.)*.173)).x);al*=mix(1.,.66,patchy);al*=1.-.22*rut;
 float edge=smoothstep(7.3,8.3,abs(u));al=mix(al,vec3(.085,.068,.050)*(.6+.8*a2.y),edge*.8);
 al=mix(al,vec3(.50,.49,.46),w);al=mix(al,vec3(.52,.33,.05),y);
 float ao=1.;for(int i=0;i<8;i++){if(uCar[i].w<=0.)continue;vec3 d=vR-uCar[i].xyz;vec2 b=max(abs(d.xz)-vec2(uCar[i].w*.40,uCar[i].w*.95),0.);ao*=1.-(ERA==2?.0:.88)*exp(-dot(b,b)*7.);}
 float sh=shadow(vR,n);
 #if ERA==0
 float pv=a1.x*.62+a1.y*.10+a2.x*.24+rut*.17-edge*.18+.05*(1.-as.z);float pud=smoothstep(.50,.63,pv);float damp=smoothstep(.22,.5,pv);
 float fade=smoothstep(95.,6.,dist);vec2 dn=(as.xy-.5)*(1.-pud)*1.05*fade;float j=ign(gl_FragCoord.xy),j2=fract(j*7.13+.37);
 float r=mix(mix(.44,.26,damp),.022,pud);r=mix(r,.42,max(w,y)*.5*(1.-pud));
 // capillary shimmer on standing water
 vec2 rip=(texture(tWater,vec2(u,z)*.42+uTime*.22).xy-.5)*.030*pud*fade;
 vec3 N=normalize(n+vec3(dn.x+rip.x,0.,dn.y+rip.y));float jr=(sqrt(j2)*.5);float an=j*6.283;vec3 Nj=normalize(N+vec3(cos(an),0.,sin(an))*jr*r*.55);
 float nv=max(dot(N,-v),.02);vec3 R=reflect(v,Nj);R.y=abs(R.y)+.002;R=normalize(R);
 float F=.022+.978*pow(1.-nv,5.);F*=mix(mix(.34,.62,damp),1.,pud);
 float side=smoothstep(.05,-.55,R.x/(abs(R.z)+.25));float hel=side*(.10+.26*a1.y)+.02;vec3 env=mix(sky(R,r*7.),vec3(.050,.042,.036),smoothstep(hel+.05,hel-.03,R.y)*step(.03,side));
 float k;vec3 s=ssr(vR,R,j,k);env=mix(env,s,k);
 vec3 H=normalize(uSun-v);float nh=max(dot(N,H),0.);float al2=max(r*r*1.15,.0035)+.010;float sp=min(ggx(nh,sqrt(al2)*.62),260.)*F*.25;
 vec3 c=al*mix(1.,.55,damp)*(SUNC*max(n.y*uSun.y+dot(n.xz,uSun.xz),0.)*sh+amb(n)*1.55)*ao;
 c+=env*F*mix(1.,ao,.75);c+=SUNC*sp*sh*max(uSun.y*2.6,0.)*ao;
 for(int i=0;i<10;i++){vec3 L=uLP[i].xyz-vR;float d2=dot(L,L);if(uLP[i].w<=0.||d2>9000.)continue;vec3 l=L/sqrt(d2);vec3 hh=normalize(l-v);float q1=ggx(max(dot(N,hh),0.),max(r*.75,.10));float dif=max(l.y,0.);c+=uLC[i]*(q1*F*.55+al*dif*.5)*uLP[i].w/(d2+1.2)*ao;}
 #elif ERA==1
 vec3 N=normalize(n+vec3(as.x-.5,0.,as.y-.5)*.30*smoothstep(50.,5.,dist));vec3 R=reflect(v,N);R.y=abs(R.y);float F=.03+.6*pow(1.-max(dot(N,-v),0.),5.);
 float damp=smoothstep(.45,.62,a1.x);vec3 H=normalize(uSun-v);
 vec3 c=al*1.75*(SUNC*max(dot(n,uSun),0.)*sh*1.1+amb(n)*1.9)*ao+sky(R,4.)*F*mix(.30,.75,damp)*ao+SUNC*ggx(max(dot(N,H),0.),.16)*F*.035*sh;
 #else
 vec3 N=normalize(n+vec3(as.x-.5,0.,as.y-.5)*1.3*smoothstep(60.,4.,dist));vec3 H=normalize(uSun-v);float sp=pow(max(dot(N,H),0.),46.)*step(as.z,2.);
 vec3 c=al*vec3(1.5,1.32,1.0)*1.5*(SUNC*max(dot(n,uSun),0.)*sh*1.25+amb(n)*mix(.42,1.45,sh))+SUNC*vec3(.9,.9,.8)*sp*.34*sh;
 #endif
 OUT(fog(c,vR));
#endif
}
#elif MAT==2
void main(){vec3 n=normalize(vN),v=normalize(vR);if(dot(n,v)>0.)n=-n;vec3 al=vec3(.20);float met=0.,ro=.5;vec3 em=vec3(0.);float id=vId;vec2 uv=uvA();
 if(id<5.5){al=vec3(.16,.165,.17);met=.6;ro=.42;}else if(id>8.5&&id<9.5){em=vec3(1.,.70,.38)*(ERA==0?9.:ERA==3?1.4:4.);al=vec3(.5);}
 else if(id<10.5){float k=vI.w;vec2 p=uv;p.x=k>0.?p.x:1.-p.x;float s=abs(p.y-.5)*1.1;float ch=step(.5,fract((p.x+s)*1.5+.12));al=mix(vec3(.02),vec3(.85,.62,.06),ch);if(vN.z>.5)al=vec3(.22);ro=.35;}
 else if(id<11.5){al=vec3(.42,.36,.29);vec3 l=loc();vec2 c=vec2(abs(vN.x)>.5?l.z:l.x,l.y);c=vec2(mod(c.x+5.,2.),mod(c.y+4.,2.7));float w=step(abs(c.x-1.),.42)*step(abs(c.y-1.5),.62);float on=step(.42,fract(sin(dot(floor(vec2(l.x+l.z,l.y)*.42),vec2(12.9,78.2))+vI.z*40.)*4375.5));al=mix(al,vec3(.04),w);em=vec3(1.,.55,.22)*w*on*(ERA==3?.8:2.3);}
 else if(id<12.5){al=vec3(.24,.115,.07);}
 else if(id<13.5){al=vec3(.36,.37,.385);met=.9;ro=.30;}
#if ERA==3
 vec3 c=al*(.45+.8*max(dot(n,normalize(vec3(-.35,.65,-.4))),0.))*vec3(1.05,.9,.86)*1.5+em;
#else
 float sh=shadow(vR,n);vec3 R=reflect(v,n);R.y=abs(R.y);vec3 c=al*(1.-met*.75)*(SUNC*max(dot(n,uSun),0.)*sh+amb(n)*(ERA==2?.7:1.5));float F=mix(.04,.55,met)+.45*pow(1.-max(dot(n,-v),0.),5.);
 vec3 H=normalize(uSun-v);c+=sky(R,ro*8.)*F*(ERA==0?.72:ERA==1?.45:.25)*mix(vec3(1.),al*2.,met)+SUNC*ggx(max(dot(n,H),0.),ro)*F*.25*sh*max(dot(n,uSun),0.)+em;
#endif
 OUT(fog(c,vR));}
#elif MAT==3
`+/*car*/`
struct M{vec3 al;float met,ro,cc;vec3 em;float gl;};
M paint(vec3 l,vec2 uv,float id){M m;m.al=uCol;m.met=.55;m.ro=.34;m.cc=1.;m.em=vec3(0.);m.gl=0.;float ax=abs(l.x);float me=step(uType,.5),tr=step(3.5,uType),suv=step(1.5,uType)*step(uType,2.5),hat=step(2.5,uType)*step(uType,3.5);
 vec3 blk=vec3(.012);
 #if ERA==3
 float q=9.;l=(floor(l*q)+.5)/q;ax=abs(l.x);
 #elif ERA==2
 float q=70.;l=(floor(l*q)+.5)/q;ax=abs(l.x);
 #endif
 if(id<.5){ // body shell
  float h=uv.y;float yb=me>.5?.17:.24;
  if(h<1.01){float sill=aa(l.y-(yb+.10));m.al=mix(m.al,blk,sill);m.cc=mix(m.cc,.25,sill);
   float d=1.;d=min(d,max(abs(l.z+.62)-.006,max(l.y-.95,.32-l.y)));d=min(d,max(abs(l.z-.62)-.006,max(l.y-.95,.32-l.y)));d=min(d,max(abs(l.z+(me>.5?1.86:1.75))-.006,.35-l.y));
   float g=aa(d);m.al*=1.-.9*g;m.cc*=1.-g;
   float hd=bx(vec2(l.z+.42,l.y-(me>.5?.70:.86)),vec2(.095,.011));float hh=aa(hd);m.al=mix(m.al,blk+.02,hh*.8);}
  else {float d=abs(ax-.56)-.005;d=max(d,.95-l.z);float g=aa(d);m.al*=1.-.85*g;}
 }else if(id<1.5){ // rear
  if(me>.5){
   float d=bx(vec2(ax,l.y-.735),vec2(.885,.056))-.012;float b=aa(d);m.al=mix(m.al,blk,b);m.met=mix(m.met,0.,b);m.ro=mix(m.ro,.12,b);
   float s=abs(l.y-.746)-.0125;s=max(s,ax-.872);s=max(s,.055-ax);float hk=bx(vec2(ax-.835,l.y-.722),vec2(.040,.034))-.004;hk=max(hk,-(bx(vec2(ax-.822,l.y-.717),vec2(.032,.017))));s=min(s,hk);
   float L=aa(s);float rib=.72+.28*smoothstep(-.4,.4,sin(ax*210.));float gl=exp(-max(s,0.)*42.)*b;m.em+=vec3(1.,.030,.018)*(L*rib*(3.6+9.*uBrake)+gl*(.30+.8*uBrake));m.em+=vec3(1.,.25,.12)*L*(.6+2.*uBrake);
   float lo=aa(l.y-.415+.02*smoothstep(.5,.9,ax));m.al=mix(m.al,blk*1.6,lo);m.met*=1.-lo;m.cc=mix(m.cc,.22,lo);m.ro=mix(m.ro,.5,lo);
   float fin=aa(abs(mod(ax+.0675,.135)-.0675)-.007)*step(l.y,.33)*step(ax,.45);m.al+=fin*.03;
   float vent=bx(vec2(ax-.80,l.y-.50),vec2(.030,.075))-.01;vent=aa(vent);m.al=mix(m.al,blk*.5,vent);m.cc*=1.-vent;m.em+=vec3(.8,.02,.01)*aa(bx(vec2(ax-.80,l.y-.415),vec2(.055,.009)))*.35;
   float pr=aa(bx(vec2(ax,l.y-.545),vec2(.275,.070))-.012);m.al=mix(m.al,blk*1.5,pr);m.met*=1.-pr;m.cc*=1.-pr*.6;float pl=aa(bx(vec2(ax,l.y-.545),vec2(.245,.050))-.006);m.al=mix(m.al,vec3(.62,.61,.57),pl);
   vec2 g=vec2((l.x+.178)/.0132,(l.y-.516)/.0118);float tx=0.;if(g.x>0.&&g.x<27.&&g.y>0.&&g.y<5.){int ci=int(g.x)/4,cx1=int(g.x)%4,cy1=int(g.y);int gl0=ci==0?29842:ci==1?31143:ci==2?27501:ci==4?23186:ci==5?27565:ci==6?31183:0;if(cx1<3)tx=float((gl0>>(cy1*3+(2-cx1)))&1);}m.al=mix(m.al,blk,tx*pl);m.em+=pl*vec3(.30,.27,.22)*.22;
   float se=aa(abs(l.y-.655)-.005)*step(ax,.93);se=max(se,aa(abs(ax-.70)-.004)*step(.655,l.y)*step(.80,l.y));m.al*=1.-.85*se;
  }else{
   float y0=suv>.5?.98:hat>.5?.90:.86;float a0=suv>.5?.80:hat>.5?.72:.66;
   float d=bx(vec2(ax-a0-.08,l.y-y0),vec2(.16,.085))-.01;float b=aa(d);m.al=mix(m.al,vec3(.10,.008,.008),b);m.met*=1.-b;m.ro=mix(m.ro,.1,b);
   float s=abs(d+.026)-.009;float L=aa(s);m.em+=vec3(1.,.035,.018)*(L*3.6+b*.35);
   float w=aa(bx(vec2(ax,l.y-y0-.0),vec2(a0-.09,.010)));m.em+=vec3(.7,.02,.01)*w*.7*(1.-hat);m.al*=1.-.6*w;
   float pr=aa(bx(vec2(ax,l.y-.70),vec2(.255,.060)));m.al=mix(m.al,vec3(.60,.59,.55),pr);m.met*=1.-pr;float lo=aa(l.y-.44);m.al=mix(m.al,blk*1.8,lo);m.cc=mix(m.cc,.2,lo);m.met*=1.-lo;
   float se=aa(abs(l.y-.56)-.005)+aa(abs(ax-.69)-.004)*step(.56,l.y);m.al*=1.-.8*sat(se);
  }
 }else if(id<2.5){ // front
  float y0=tr>.5?1.05:me>.5?.58:suv>.5?.90:.74;float a0=tr>.5?.95:.70;float d=bx(vec2(ax-a0,l.y-y0),tr>.5?vec2(.15,.10):vec2(.17,.055))-.01;float b=aa(d);m.al=mix(m.al,vec3(.05),b);m.em+=vec3(1.,.86,.66)*b*(ERA==3?1.5:26.);
  float gr=aa(bx(vec2(ax,l.y-y0+.24),vec2(.58,.10))-.02);m.al=mix(m.al,blk,gr);m.cc*=1.-gr*.7;
  if(tr>.5){float ws=aa(bx(vec2(ax,l.y-2.02),vec2(1.0,.42))-.03);m.al=mix(m.al,blk,ws);m.gl=ws;}
 }else if(id<3.5){ // glasshouse
  vec4 w;vec2 s;float zz=l.z;if(me>.5){w=vec4(-1.70,-.63,.33,1.10);s=vec2(-1.02,.74);}else if(suv>.5){w=vec4(-2.12,-1.90,.32,1.08);s=vec2(-1.70,.78);}else if(hat>.5){w=vec4(-1.86,-1.48,.34,1.04);s=vec2(-1.28,.74);}else{w=vec4(-1.62,-.93,.36,1.12);s=vec2(-1.22,.80);}
  float ph=uv.x;float slope=me>.5?.62:suv>.5?.80:.70;float rw=max(max(w.x-zz,zz-w.y),ax-slope);float ws=max(max(w.z-zz,zz-w.w),ax-.70);float sd=max(max(s.x-zz+(l.y-.9)*.9,zz-s.y+(l.y-.9)*1.5),ph-.62);sd=max(sd,-(abs(zz+.18)-.028));
  if(suv>.5){rw=max(max(.0+zz+1.86,1.24-l.y),max(ax-.68,l.y-1.62));}
  if(hat>.5){rw=max(max(zz+1.46,1.08-l.y),max(ax-.62,l.y-1.42));}
  float g=aa(min(min(rw,ws),sd));if(me>.5){float rf=aa(.30-ph)*step(-.66,zz)*step(zz,.36);m.al=mix(m.al,blk*1.5,rf);m.met*=1.-rf;m.ro=mix(m.ro,.2,rf);}
  m.gl=g;m.al=mix(m.al,vec3(.010,.012,.013),g);m.met*=1.-g;float df=aa(abs(mod(l.y,.042)-.021)-.0016)*aa(rw+.05)*g;m.al+=df*.03;if(uType<3.5){float bl=aa(bx(vec2(ax,l.y-(me>.5?1.165:suv>.5?1.66:hat>.5?1.47:1.40)),vec2(.13,.008)))*step(zz,-.55);m.em+=vec3(1.,.02,.01)*bl*(.4+6.*uBrake);}
 }else if(id<4.5){ // wheel
  float r=uv.y;m.cc=0.;if(r>.80){float tread=step(.55,abs(fract(uv.x*46.+abs(l.x)*3.)-.5)*2.);m.al=vec3(.022+.016*tread);m.met=0.;m.ro=.62;}else{float sp=ERA==3?step(.5,fract(uv.x*5.)):.5+.22*sin(uv.x*31.4+uSpin);m.al=vec3(.23,.235,.25)*mix(.35,1.,sp)*smoothstep(.0,.2,r);m.met=.85;m.ro=.3;}
 }else if(id<5.5){m.al=blk;m.cc=.1;m.met=0.;m.ro=.6;}
 else if(id<6.5){m.al=vec3(.50,.49,.47);m.met=0.;m.cc=.35;m.ro=.4;if(l.z<-4.09){float g=aa(abs(ax)-.010)+aa(abs(ax-.55)-.012)+aa(abs(ax-1.12)-.02)+aa(abs(l.y-1.05)-.02)+aa(abs(l.y-3.36)-.02);m.al*=1.-.7*sat(g);float st=aa(bx(vec2(ax,l.y-1.16),vec2(1.1,.035)));m.al=mix(m.al,mix(vec3(.5,.02,.01),vec3(.7),step(.5,fract(ax*2.2))),st);m.em+=vec3(.8,.03,.02)*st*step(fract(ax*2.2),.5)*.25;}}
 else if(id<7.5){m.al=uCol*.9;}
 else {m.al=vec3(.05);m.met=.8;m.ro=.25;m.cc=0.;float b=aa(bx(vec2(ax-.95,l.y-.62),vec2(.17,.055)))*step(.5,tr);m.al=mix(m.al,vec3(.1,.0,.0),b);m.em+=vec3(1.,.035,.018)*b*3.2;}
 return m;}
vec3 envC(vec3 R,float lod){vec3 s=sky(vec3(R.x,max(R.y,.004),R.z),lod);float side=smoothstep(.1,-.5,R.x);float hel=.02+side*.42;vec3 dk=mix(vec3(.040,.034,.030),vec3(.085,.060,.045),sat(R.z*.5+.5));s=mix(dk,s,smoothstep(hel-.10,hel+.10,R.y));vec3 gd=skyFog(vec3(R.x,0.,R.z))*(.10+.30*pow(1.-abs(R.y),6.))+.012;return mix(gd,s,smoothstep(-.03,.03,R.y));}
void main(){vec3 l=loc();vec2 uv=uvA();vec3 n=normalize(vN),v=normalize(vR);if(dot(n,v)>.0)n=-n;float dist=length(vR);
#if ERA<3
 if(vId<.5&&uType<3.5||vId>4.5&&vId<5.5&&false){vec2 a=uType<.5?vec2(-1.46,1.36):uType<1.5?vec2(-1.38,1.42):uType<2.5?vec2(-1.36,1.40):vec2(-1.2,1.28);float wr=uType<.5?.35:uType<1.5?.33:uType<2.5?.37:.32;float d=min(length(l.zy-vec2(a.x,wr)),length(l.zy-vec2(a.y,wr)));if(d<wr*1.13&&abs(l.x)>.55)discard;}
#endif
 M m=paint(l,uv,vId);
#if ERA==3
 if(vId<.5){vec2 a=vec2(-1.46,1.36);float d=min(length(l.zy-vec2(a.x,.34)),length(l.zy-vec2(a.y,.34)));if(d<.40&&uType<3.5)m.al=vec3(.03);}
 vec3 c=m.al*(.40+.95*max(dot(n,normalize(vec3(-.45,.75,-.55))),0.))*vec3(1.12,1.,.98)*1.25+m.em*.32;if(m.gl>.5)c=mix(vec3(.05,.06,.13),vec3(.36,.30,.42),step(.80,fract(l.x*1.1+l.z*.9+.15)));c+=uFlash;OUT(fog(c,vR));
#else
 float nv=max(dot(n,-v),.02);vec3 R=reflect(v,n);float sh=shadow(vR,n);vec3 H=normalize(uSun-v);float nl=max(dot(n,uSun),0.);float hy=sat((l.y)*1.3);float ao=mix(.30,1.,hy);if(vId>4.5&&vId<5.5)ao*=.4;
 #if ERA==0
 // beads of water and flake
 vec3 nb=n;if(vId<3.5&&dist<30.){vec2 q=(vId>.5&&vId<2.5?l.xy:vId>2.5?l.xz:abs(n.y)>.6?l.xz:l.zy)*34.;vec2 c0=floor(q);vec2 h=fract(sin(vec2(dot(c0,vec2(127.1,311.7)),dot(c0,vec2(269.5,183.3))))*43758.5);vec2 d=fract(q)-.5-(h-.5)*.55;float rr=.10+.24*h.x;float k=step(length(d),rr)*step(.40,h.y)*smoothstep(30.,7.,dist);nb=normalize(n+(vId>.5&&vId<2.5?vec3(d,0.):abs(n.y)>.6||vId>2.5?vec3(d.x,0.,d.y):vec3(0.,d.y,d.x))*k*2.1);}
 vec3 base=m.al*(1.-m.met*.55);vec3 c=base*(SUNC*nl*sh+amb(n)*1.7*ao);
 vec3 F0=mix(vec3(.04),m.al*1.3,m.met);c+=envC(R,m.ro*8.)*F0*mix(.4,1.,m.met)*ao*1.25;c+=F0*SUNC*ggx(max(dot(n,H),0.),m.ro*m.ro+.05)*.20*sh*nl;
 vec3 Rb=reflect(v,nb);float Fc=(.045+.955*pow(1.-max(dot(nb,-v),0.),5.));float cc=max(m.cc,m.gl);c+=envC(Rb,.6)*Fc*cc*mix(.55,1.,ao)*1.35;c+=SUNC*min(ggx(max(dot(nb,H),0.),.045),120.)*Fc*.22*cc*sh*step(0.,dot(n,uSun)+.15);
 c+=m.em;
 #elif ERA==1
 vec3 c=m.al*1.25*(SUNC*nl*sh*.9+amb(n)*2.0*mix(.7,1.,ao));float Fc=.06+.75*pow(1.-nv,4.);c+=envC(R,3.4)*Fc*max(m.cc,m.gl)*.95+SUNC*ggx(max(dot(n,H),0.),.10)*Fc*.10*sh+m.em*.8;
 #else
 vec3 c=m.al*vec3(.95,1.2,1.75)*2.3*(SUNC*nl*sh*.9+amb(n)*1.25*mix(.6,1.,ao));float sp=pow(max(dot(n,normalize(normalize(vec3(.3,.8,-.7))-v)),0.),38.);c+=envC(R,4.6)*(.05+.40*pow(1.-nv,3.))*max(m.cc,m.gl)*vec3(1.1,.95,.7)+vec3(1.,.9,.65)*sp*.85*max(m.cc,m.gl)+m.em*.75;
 #endif
 c+=uFlash;OUT(fog(c,vR));
#endif
}
#elif MAT==4
void main(){vec2 uv=uvA();vec3 n=normalize(vN),v=normalize(vR);vec3 al;float leaf=step(.5,vId);float tr=0.;float rnd=vI.z;
#if ERA==3
 vec4 t=textureLod(tLeaf,(floor(uv*vec2(256.,160.))+.5)/vec2(256.,160.),1.);
#elif ERA==2
 vec4 t=texture(tLeaf,uv,1.5);
#else
 vec4 t=texture(tLeaf,uv,ERA==0?-.9:-.3);
#endif
 #if ERA==3
 if(vId<1.5&&uv.x<.377&&leaf>.5){t.a=1.;t.rgb=mix(vec3(.070,.135,.050),vec3(.165,.225,.075),step(.5,fract(uv.y*11.+abs(uv.x-.1875)*16.)));}
#endif
 if(leaf>.5){float cut=ERA==0?.38:ERA==3?.16:.5;if(t.a<cut)discard;al=t.rgb*t.rgb*1.5+t.rgb*.09;al=mix(vec3(dot(al,vec3(.35,.5,.15))),al,.82);al*=mix(vec3(.85,.95,.85),vec3(1.22,1.02,.80),rnd);if(vId>1.5&&vId<2.5)al*=vec3(1.4,1.,.6)*.62;tr=1.;}
 else{float b=smoothstep(.35,.5,abs(fract(vL.y/max(vW*float(ERA==3),1.)*2.6)-.5));al=mix(vec3(.13,.098,.07),vec3(.070,.052,.038),b);}
 if(vId>5.5){vec3 w=vR+uCam;vec3 k=texture(tRock,w.zy/3.+w.xy/4.).rgb;al=mix(vec3(.10,.08,.065),vec3(.30,.245,.19),k.z);tr=0.;n=normalize(n+(k-.5)*(ERA==0?1.1:.3));}
 float h=sat((loc().y)*.55+.12);if(vId>1.5&&vId<2.5||leaf<.5)h=1.;
#if ERA==3
 vec3 c=al*(.55+.7*max(n.y,0.))*vec3(1.2,1.,.85)*2.1*mix(.6,1.,h);if(leaf>.5)c+=vec3(.25,.12,.02)*pow(sat(dot(v,uSun)),6.)*.6;
#else
 float sh=shadow(vR,n);float ao=mix(.28,1.,h);float nl=dot(n,uSun);
 vec3 c=al*(SUNC*max(nl,0.)*sh+amb(tr>.5?normalize(n+vec3(0.,.4,0.)):n)*ao*(ERA==2?.75:1.75)*mix(1.,mix(.45,1.,sh),ERA==2?1.:0.));
 #if ERA==0
 if(tr>.5){float vs=pow(sat(dot(v,uSun)),5.);c+=al*vec3(1.05,.92,.55)*SUNC*(.03+.17*vs)*sh*ao*mix(.35,1.,h);}float f=pow(1.-abs(dot(n,v)),4.);c+=skyFog(v)*f*.035*ao;
 #elif ERA==1
 if(tr>.5)c+=al*vec3(1.1,1.0,.5)*SUNC*.030*sh;
 #endif
#endif
 OUT(fog(c,vR));}
#elif MAT==5
void main(){vec3 v=normalize(vR);float d=length(vR);vec3 w=vR+uCam;
#if ERA==3
 vec2 t=floor(w.xz/vec2(3.,5.));float g=step(.62,textureLod(tNoise,t/41.+vec2(0.,floor(uTime*3.)*.013),0.).x);vec3 c=mix(vec3(.12,.17,.30),vec3(.30,.30,.42),g);float s=pow(sat(dot(normalize(vec3(v.x,0.,v.z)),normalize(vec3(uSun.x,0.,uSun.z)))),90.);c+=vec3(1.,.60,.22)*s*(.35+.65*g);c=mix(c,skyFog(v),smoothstep(300.,2600.,d));OUT(c);
#else
 vec2 a=(texture(tWater,w.xz/23.+uTime*vec2(.012,-.02)).xy-.5),b=(texture(tWater,w.zx/7.7+uTime*vec2(-.03,-.041)).xy-.5),e=(texture(tWater,w.xz/131.+uTime*vec2(.002,-.006)).xy-.5);
 vec2 s=(a*.55+b*.45*smoothstep(500.,40.,d)+e*.8)*(ERA==0?.42:.30)*mix(1.,.45,smoothstep(100.,3000.,d));vec3 n=normalize(vec3(s.x,1.,s.y));vec3 R=reflect(v,n);R.y=abs(R.y);R=normalize(R+vec3(0.,.03,0.));
 float F=.02+.98*pow(1.-max(dot(n,-v),0.),5.);F=min(F,.86);vec3 deep=vec3(.012,.034,.040);vec3 c=mix(deep*1.6,sky(R,ERA==0?2.8:4.),F);
 vec3 H=normalize(uSun-v);float ro=mix(.09,.20,smoothstep(80.,3000.,d));c+=SUNC*min(ggx(max(dot(n,H),0.),ro),40.)*F*(ERA==0?.16:.09);
 vec4 lu=textureLod(tLut,vec2(fract(w.z/6000.),.5),0.);float sh=w.x-lu.x-lu.z;
 #if ERA<2
 float sw=sin(uTime*.8+w.z*.05+3.*texture(tNoise,w.xz/90.).x);float fo=smoothstep(7.5+2.5*sw,-1.,sh)*smoothstep(.36,.72,texture(tNoise,w.xz/11.+vec2(uTime*.02,0.)).x+.38*smoothstep(5.,0.,sh));float ln=exp(-pow((sh-13.-3.*sw)/1.1,2.))*smoothstep(.45,.7,texture(tNoise,w.xz/17.).x);c=mix(c,vec3(.62,.50,.45)*(ERA==0?.85:1.),sat(fo*.9+ln*.55));
 #endif
 float fa=1.-exp(-d*.00020);c=mix(c,skyFog(v),fa*.92);OUT(c);
#endif
}
#elif MAT==6
uniform mat4 uIVP;in vec2 vP;
void main(){}
#elif MAT==7
void main(){vec3 v=normalize(vR);float d=length(vR);vec3 n=normalize(vN);vec2 vUVq=uvA();float k=texture(tNoise,vUVq*vec2(26.,2.2)).x;vec3 al=mix(vec3(.055,.058,.040),vec3(.13,.105,.080),k);vec3 c=al*(amb(vec3(0.,1.,0.))*1.6+.12);
#if ERA<3
 vec2 g=vUV*vec2(1500.,60.);vec2 ce=floor(g);float h=fract(sin(dot(ce,vec2(12.98,78.23)))*43758.5);float tw=step(.955,h)*smoothstep(.42,.0,vUV.y)*step(vId,.5)*smoothstep(.42,.6,texture(tNoise,vec2(vUV.x*7.,.3)).x);c+=vec3(1.,.62,.28)*tw*smoothstep(.5,.1,length(fract(g)-.5))*2.6;
#endif
 float f=vId<.5?.50:vId<1.5?.70:.84;
#if ERA==3
 f=vId<.5?.72:.86;c*=1.3;
#endif
 c=mix(c,sky(normalize(vec3(v.x,.03,v.z)),5.),f*(1.-.35*vUVq.y));OUT(c);}
#endif
#endif
`;
const VS_FULL=`#version 300 es
precision highp float;out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,.999999,1.);}`;
const FS_SKY=`#version 300 es
//DEF
`+GL_COMMON+`in vec2 uv;uniform mat4 uIVP;layout(location=0)out vec4 oC;
#if ERA==0
layout(location=1)out vec2 oV;
#endif
void main(){vec4 a=uIVP*vec4(uv*2.-1.-uJit,1.,1.);vec3 d=normalize(a.xyz/a.w);vec3 c=sky(d,0.);if(d.y<0.)c=skyFog(d);float m=dot(d,uSun);
#if ERA==0
 float s=acos(min(m,.9999999));c+=SUNC*(smoothstep(.0118,.0092,s)*24.+.055*exp(-s*30.)+.018*exp(-s*8.));vec4 p=uPVP*vec4(d,0.);oV=(uv-uJit*0.-(p.xy/p.w*.5+.5));
#elif ERA==1
 float s=acos(min(m,.9999999));c+=SUNC*(smoothstep(.0145,.0125,s)*8.+.09*exp(-s*16.));
#elif ERA==2
 float s=acos(min(m,.9999999));c+=SUNC*vec3(1.,1.25,1.5)*(smoothstep(.030,.020,s)*3.+.10*exp(-s*9.));
#else
 float s=acos(min(m,.9999999));c=mix(c,vec3(1.,.80,.42),step(s,.052));c=mix(c,vec3(1.,.93,.70),step(s,.040));
#endif
 oC=vec4(c,1.);}`;
// particles: spray, sparks, halos, debris
const VS_PART=`#version 300 es
#define VSH 1
//DEF
`+GL_COMMON+`layout(location=3)in vec4 iA;layout(location=4)in vec4 iB;layout(location=5)in vec4 iC;out vec2 vU;out vec4 vB,vK;out float vZ;out vec3 vR;uniform vec3 uRt,uUp;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vU=q;vB=iB;vK=iC;float a=iB.y,c=cos(a),s=sin(a);vec2 r=vec2(c*q.x-s*q.y,s*q.x+c*q.y)*iA.w;r.x*=iB.w;vec3 p=iA.xyz+uRt*r.x+uUp*r.y;vR=p;vec4 h=uVP*vec4(p,1.);h.xy+=uJit*h.w;vZ=h.w;gl_Position=h;}`;
const FS_PART=`#version 300 es
//DEF
`+GL_COMMON+`in vec2 vU;in vec4 vB,vK;in float vZ;in vec3 vR;layout(location=0)out vec4 oC;
#if ERA==0
layout(location=1)out vec2 oV;
#endif
float linz(float d){return 2.*.4*24000./(24000.4-(2.*d-1.)*23999.6);}
void main(){float r=length(vU);if(r>1.)discard;float k=vK.w,a=vB.x;vec3 v=normalize(vR);vec4 o;
#if ERA==0
 float sz=linz(textureLod(tDep,gl_FragCoord.xy*uRes.zw,0.).r);float soft=sat((sz-vZ)/(k<.5?.8:.25)+.15);
#else
 float soft=1.;
#endif
 if(k<.5){ // water mist, lit from behind
  float n=texture(tNoise,vU*.16+vB.z).x*texture(tNoise,vU*.42+vB.z*1.7+.3).x*2.6;float d=sat(pow(1.-r,1.35)*n)*a*soft;float ph=pow(sat(dot(v,uSun)),10.);vec3 c=skyFog(v)*.62+vec3(.05,.05,.07)+vec3(9.,6.1,3.7)*(.018+.125*ph);o=vec4(c*d,d*.80);}
 else if(k<1.5){float d=exp(-r*r*5.)*a*soft;o=vec4(vK.rgb*d,0.);} // glow
 else if(k<2.5){float d=smoothstep(1.,.2,r)*a;o=vec4(vK.rgb*d,0.);} // spark
 else{float d=step(max(abs(vU.x),abs(vU.y)*1.5),.7)*a;o=vec4(vK.rgb*(amb(vec3(0.,1.,0.))*1.4+SUNC*.06)*d,d);}
 oC=o;
#if ERA==0
 oV=vec2(0.);
#endif
}`;
const FS_TAA=`#version 300 es
precision highp float;in vec2 uv;uniform sampler2D tA,tB,tV,tD;uniform vec4 uRes;uniform float uReset;out vec4 o;
vec3 tm(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}vec3 itm(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),1e-3);}
void main(){vec3 c=tm(texture(tA,uv).rgb);if(uReset>.5){o=vec4(itm(c),1.);return;}
 vec3 mn=c,mx=c,m1=c,m2=c*c;float bd=texture(tD,uv).r;vec2 bo=vec2(0.);
 for(int i=0;i<8;i++){vec2 k=vec2(i<3?-1:i<5?0:1,i==0||i==3||i==5?-1:i==1||i==6?0:1)*uRes.zw;vec3 s=tm(texture(tA,uv+k).rgb);m1+=s;m2+=s*s;float d=texture(tD,uv+k).r;if(d<bd){bd=d;bo=k;}}
 m1/=9.;vec3 sg=sqrt(max(m2/9.-m1*m1,0.));mn=m1-sg*1.35;mx=m1+sg*1.35;vec2 vel=texture(tV,uv+bo).rg;vec2 p=uv-vel;if(p.x<0.||p.x>1.||p.y<0.||p.y>1.){o=vec4(itm(c),1.);return;}
 vec3 h=clamp(tm(texture(tB,p).rgb),mn,mx);float w=mix(.86,.62,clamp(length(vel*uRes.xy)/30.,0.,1.));o=vec4(itm(mix(c,h,w)),1.);}`;
const FS_DOWN=`#version 300 es
precision highp float;in vec2 uv;uniform sampler2D tA;uniform vec4 uRes;uniform float uThr;out vec4 o;void main(){vec2 d=uRes.zw;vec3 c=texture(tA,uv+d*vec2(-1.,-1.)).rgb+texture(tA,uv+d*vec2(1.,-1.)).rgb+texture(tA,uv+d*vec2(-1.,1.)).rgb+texture(tA,uv+d).rgb;c*=.25;c=min(c,vec3(30.));if(uThr>0.){float m=max(c.r,max(c.g,c.b));c*=max(m-uThr,0.)/max(m,1e-4);}o=vec4(c,1.);}`;
const FS_UP=`#version 300 es
precision highp float;in vec2 uv;uniform sampler2D tA,tB;uniform vec4 uRes;uniform float uK;out vec4 o;void main(){vec2 d=uRes.zw;vec3 c=texture(tA,uv).rgb*4.;c+=(texture(tA,uv+vec2(d.x,0.)).rgb+texture(tA,uv-vec2(d.x,0.)).rgb+texture(tA,uv+vec2(0.,d.y)).rgb+texture(tA,uv-vec2(0.,d.y)).rgb)*2.;c+=texture(tA,uv+d).rgb+texture(tA,uv-d).rgb+texture(tA,uv+vec2(d.x,-d.y)).rgb+texture(tA,uv+vec2(-d.x,d.y)).rgb;o=vec4(texture(tB,uv).rgb+c/16.*uK,1.);}`;
const FS_POST=`#version 300 es
//DEF
precision highp float;in vec2 uv;uniform sampler2D tA,tB,tV,tH,tD;uniform vec4 uRes;uniform vec3 uSunS;uniform float uTime,uSpeed,uFrame;uniform vec4 uHud;layout(location=0)out vec4 o;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
float h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 c=uv-.5;vec3 k;
#if ERA==0
 vec2 v=texture(tV,uv).rg;float lv=length(v*uRes.xy);
 // widen to moving neighbours
 for(int i=0;i<4;i++){vec2 q=uv+vec2(i&1,i>>1)*uRes.zw*16.-uRes.zw*8.;vec2 w=texture(tV,q).rg;float l=length(w*uRes.xy);if(l>lv*1.6){v=w*.6;lv=l*.6;}}
 v*=.50;float m=min(1.,58./max(lv,1.));v*=m;float j=fract(52.9829189*fract(dot(gl_FragCoord.xy+uFrame*5.588,vec2(.06711056,.00583715))));
 k=vec3(0.);const int N=12;for(int i=0;i<N;i++){float t=(float(i)+j)/float(N)-.5;k+=min(texture(tA,uv+v*t).rgb,vec3(40.));}k/=float(N);
 vec3 b=texture(tB,uv).rgb;k=k*.95+b*.030;
 // lens: soft ghosting when the sun is in shot
 if(uSunS.z>0.){vec2 s=uSunS.xy-.5;vec2 a=vec2(uRes.x/uRes.y,1.);float g=0.;vec3 gh=vec3(0.);for(int i=0;i<3;i++){float f=i==0?-.42:i==1?-.78:.36;float rr=i==0?.055:i==1?.11:.03;float d=length((c-s*f)*a);gh+=smoothstep(rr,rr*.82,d)*(i==0?vec3(.9,.45,.2):i==1?vec3(.25,.42,.40):vec3(.8,.5,.3))*(.35+.65*smoothstep(rr*.5,rr,d));}k+=gh*.011*uSunS.z;k+=vec3(1.,.55,.28)*.055*uSunS.z*exp(-abs((c-s).y)*150.)*exp(-abs((c-s).x)*3.2);}
 k*=.90;k=mix(k,k*vec3(.93,1.,1.10),.5*(1.-smoothstep(.0,.5,dot(k,vec3(.33)))));k=aces(k*.95);float l=dot(k,vec3(.3,.59,.11));k=mix(vec3(l),k,1.07);k=pow(k,vec3(1./2.2));k=mix(k,k*k*(3.-2.*k),.22);
 k*=1.-.34*dot(c,c)*1.6;k+=(h1(uv*uRes.xy+fract(uTime)*77.)-.5)*.020;
#elif ERA==1
 vec2 p=uRes.zw;vec3 M=texture(tA,uv).rgb;vec3 a=texture(tA,uv+p*vec2(-.5,-.5)).rgb,b1=texture(tA,uv+p*vec2(.5,-.5)).rgb,d1=texture(tA,uv+p*vec2(-.5,.5)).rgb,e=texture(tA,uv+p*.5).rgb;k=mix(M,(a+b1+d1+e)*.25,.8);
 k=k*.96+texture(tB,uv).rgb*.030;k=aces(k*1.06);k=pow(k,vec3(1./2.2));float l=dot(k,vec3(.3,.59,.11));k=mix(vec3(l),k,1.16);k+=vec3(-.022,.012,.042)*(1.-l);k=mix(k,k*k*(3.-2.*k),.12);k*=1.-.18*dot(c,c);
#elif ERA==2
 k=texture(tA,uv).rgb;vec3 b=texture(tB,uv).rgb;k=k*.86+b*.22*vec3(1.1,.95,.72);k=k/(k+.62)*1.42;k=pow(max(k,0.),vec3(1./2.0));float l=dot(k,vec3(.3,.59,.11));k=mix(vec3(l)*vec3(1.09,.97,.72),k,.62);k=(k-.5)*1.12+.485;
#else
 k=texture(tA,uv).rgb;
#endif
 vec2 hu=(uv-uHud.xy)/uHud.zw;
#if ERA<3
 if(hu.x>0.&&hu.x<1.&&hu.y>0.&&hu.y<1.){vec4 h=texture(tH,vec2(hu.x,1.-hu.y));k=k*(1.-h.a)+h.rgb;}
#else
 if(hu.x>0.&&hu.x<1.&&hu.y>0.&&hu.y<1.){vec4 h=texelFetch(tH,ivec2(vec2(hu.x,1.-hu.y)*vec2(textureSize(tH,0))),0);k=mix(k,h.rgb,step(.5,h.a));}
 // 15-bit colour with ordered dither
 ivec2 q=ivec2(gl_FragCoord.xy)&3;int B=(q.x^q.y)*4;int d=((q.x^q.y)&1)*8+((q.y&1))*4+(((q.x^q.y)>>1)&1)*2+((q.y>>1)&1);k=floor(clamp(k,0.,1.)*31.+(float(d)+.5)/16.)/31.;
#endif
 o=vec4(k,1.);}`;
