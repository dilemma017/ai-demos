const SUN=vnorm([-.55,.62,.56]);
const HR=17,XO=36,ZO=23.2; // roof opening
const GL_COMMON=`
const vec3 SUN=vec3(${SUN.map(x=>x.toFixed(5))});
const vec3 SUNC=vec3(1.,.905,.75)*2.7; const vec3 SKYC=vec3(.50,.66,.96)*.62;
uniform vec3 uEye; uniform float uCG;
float roofLit(vec3 p){ vec2 q=(p+SUN*((${HR.toFixed(1)}-p.y)/SUN.y)).xz; vec2 d=abs(q)-vec2(${XO.toFixed(1)},${ZO.toFixed(1)})+7.; float s=length(max(d,0.))+min(max(d.x,d.y),0.)-7.; return 1.-smoothstep(-.14,.14,s); }
vec3 haze(vec3 c,vec3 p){ float d=max(distance(uEye,p)-18.,0.); return mix(c,vec3(.72,.80,.92)*.95,1.-exp(-d*.0010)); }
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
`;
const SH={
lit:[`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 aC;uniform mat4 uVP,uM;out vec3 vP,vN;out vec4 vC;void main(){vec4 p=uM*vec4(aP,1.);vP=p.xyz;vN=mat3(uM)*aN;vC=aC;gl_Position=uVP*p;}`,
GL_COMMON+`in vec3 vP,vN;in vec4 vC;uniform sampler2D uNoise;out vec4 o;void main(){vec3 n=normalize(vN);float l=roofLit(vP);float nz=texture(uNoise,vP.xz*.13+vP.y*.21).r-.5;
 vec3 a=vC.rgb*(1.+nz*.35);vec3 c=a*(SUNC*max(dot(n,SUN),0.)*l*min(1.,vC.a*1.4)+SKYC*(.55+.45*n.y)*vC.a*(.75+.25*l)+vec3(.30,.24,.34)*(.5-.5*n.y)*vC.a*.4);o=vec4(haze(c,vP),1.);}`],
ground:[`layout(location=0)in vec3 aP;uniform mat4 uVP;out vec3 vP;void main(){vP=aP;gl_Position=uVP*vec4(aP,1.);}`,
GL_COMMON+`in vec3 vP;uniform sampler2D uNoise,uMarks;uniform vec3 uCourt,uSurr;
uniform int uHN;uniform vec4 uHB[12];uniform vec3 uHE[72];uniform mat4 uBI[12];uniform vec4 uBH[12];uniform vec4 uDM[12];uniform float uReview;out vec4 o;
float band(float x,float a,float b,float w){return clamp((x-a)/w+.5,0.,1.)*clamp((b-x)/w+.5,0.,1.);}
float lines(vec2 q,vec2 w){ // q=abs(x),abs(z)
 float L=11.88,W=5.46,I=4.08,S=6.42;float t=.06;
 float r=band(q.x,L-.12,L,w.x)*band(q.y,-1.,W,w.y);
 r=max(r,band(q.y,W-t,W,w.y)*band(q.x,-1.,L,w.x));r=max(r,band(q.y,I-t,I,w.y)*band(q.x,-1.,L,w.x));
 r=max(r,band(q.x,S-t,S,w.x)*band(q.y,-1.,I,w.y));r=max(r,band(q.y,-1.,t*.5,w.y)*band(q.x,-1.,S,w.x));
 r=max(r,band(q.y,-1.,t*.5,w.y)*band(q.x,L-.3,L,w.x));return r;}
void main(){vec2 p=vP.xz;
 if(uCG>.5){ vec2 g=.06*vec2(1.),c=floor(p/g+1e-3),w=fwidth(p);vec2 pp=mix(p,(c+.5)*g,uReview);vec2 q=abs(pp);
  float in_=step(q.x,11.88)*step(q.y,5.46);vec3 a=mix(vec3(.012,.018,.075),vec3(.045,.055,.36),in_);
  a=mix(a,vec3(.93),lines(q,mix(w,vec2(.001),uReview)));
  vec2 f=abs(fract(p/g+.5)-.5)*g;float gr=max(1.-smoothstep(0.,1.6,f.x/w.x),1.-smoothstep(0.,1.6,f.y/w.y));a=mix(a,a*.62+.02,gr*uReview*smoothstep(.02,.006,w.x));
  float ao=length(p-vec2(12.1,2.));a*=1.-.35*smoothstep(2.,20.,ao);
  for(int i=0;i<12;i++){vec4 m=uDM[i];if(m.w<=0.)continue;vec2 d=abs(pp-m.xy);if(max(d.x,d.y)<.18)a=vec3(1.,.145,.025);}
  for(int i=0;i<uHN;i++){vec4 b=uHB[i];vec2 e=p-b.xy;if(dot(e,e)>b.z*b.z)continue;float s=1e3;for(int k=0;k<6;k++){vec3 E=uHE[i*6+k];s=min(s,dot(E.xy,p)+E.z);}a*=1.-.5*smoothstep(-.03,.03,s);}
  o=vec4(a,1.);return;}
 vec2 w=max(fwidth(p),vec2(.004));vec2 q=abs(p);
 vec4 n1=texture(uNoise,p*.021),n2=texture(uNoise,p*.17+.3),n3=texture(uNoise,p*1.7),n4=texture(uNoise,vec2(p.x*.9,p.y*.07));
 float in_=clamp((11.88-q.x)/w.x+.5,0.,1.)*clamp((5.46-q.y)/w.y+.5,0.,1.);
 vec3 a=mix(uSurr,uCourt,in_);
 a*=.93+.20*(n1.r-.5)*1.6+.16*(n2.g-.5)+.22*(n3.b-.5);
 float se=min(abs(mod(p.x+3.05,6.1)-3.05),abs(mod(p.y+2.6,6.1)-3.05));a*=1.-.12*(1.-smoothstep(.0,.02+w.y,se))*step(6.,q.x+q.y);
 // wear along the baselines : streaks follow the slides (z)
 float wr=exp(-pow((q.x-12.75)/.62,2.))*smoothstep(6.6,3.6,q.y)*(.35+1.1*smoothstep(.35,.75,n4.g))+.35*exp(-pow((q.x-12.7)/1.3,2.))*smoothstep(7.,3.,q.y);
 a=mix(a,mix(vec3(.60,.57,.62),uSurr*1.25,.35),clamp(wr*.24,0.,.5));
 float ln=lines(q,w);float lw=.86-.35*smoothstep(.45,.8,n3.r)*(.4+wr)-.15*n2.r;a=mix(a,vec3(.86,.86,.84),ln*clamp(lw,0.,1.));
 vec2 mk=texture(uMarks,p/vec2(40.,22.)+.5).rg;a=mix(a,vec3(.70,.70,.78),mk.r*.42);a*=1.-mk.g*.45;
 for(int i=0;i<12;i++){vec4 m=uDM[i];if(m.w<=0.)continue;vec2 d=p-m.xy;if(dot(d,d)>.09)continue;float c=cos(m.z),s=sin(m.z);d=abs(vec2(c*d.x+s*d.y,-s*d.x+c*d.y));float e=max(d.x,d.y);float k=smoothstep(.185,.165,e)*(.55+.45*smoothstep(.10,.17,e))*(.6+.6*n3.g);a=mix(a,vec3(.88,.87,.88),k*m.w*.75);}
 float lit=roofLit(vP);
 vec3 V=normalize(uEye-vP);float ao=1.;float refl=0.;vec3 R=reflect(-V,normalize(vec3((n3.r-.5)*.05,1.,(n3.g-.5)*.05)));
 float sh=1.;
 for(int i=0;i<uHN;i++){vec4 b=uHB[i];vec2 e=p-b.xy;if(dot(e,e)>b.z*b.z)continue;
  float s=1e3;for(int k=0;k<6;k++){vec3 E=uHE[i*6+k];s=min(s,dot(E.xy,p)+E.z);}
  vec3 l=(uBI[i]*vec4(vP,1.)).xyz;vec3 hf=uBH[i].xyz;float ds=length(max(abs(l)-hf,0.));
  float pen=max(.010*ds+.008,max(w.x,w.y)*.55);sh*=1.-smoothstep(-pen,pen,s);ao*=1.-.55*exp(-ds*4.5);
  if(uBH[i].w>0.){vec3 rd=(uBI[i]*vec4(R,0.)).xyz;vec3 iv=1./(rd+1e-5);vec3 t1=(-hf-l)*iv,t2=(hf-l)*iv;vec3 a1=min(t1,t2),b1=max(t1,t2);float tn=max(a1.x,max(a1.y,a1.z)),tf=min(b1.x,min(b1.y,b1.z));if(tf>max(tn,0.))refl+=smoothstep(0.,.25,tf-max(tn,0.))*exp(-max(tn,0.)*.75)*smoothstep(b.z*b.z,b.z*b.z*.55,dot(e,e));}
 }
 // net shadow
 float tt=-p.x/SUN.x;if(tt>0.){vec3 h=vP+SUN*tt;if(h.y<1.08&&abs(h.z)<6.4){float tape=smoothstep(.86,.88,h.y)*step(fract((h.z+6.4)/1.28),.58)*smoothstep(1.08,1.06,h.y);sh*=1.-max(tape,.38*step(h.y,.9));}}
 lit*=sh;
 vec3 c=a*(SUNC*SUN.y*lit+SKYC*ao*(.72+.28*lit));
 float F=.035+.55*pow(1.-max(V.y,0.),5.);vec3 env=mix(vec3(.26,.25,.27),vec3(.75,.87,1.1),smoothstep(.45,.8,R.y));
 c+=env*F*.42*ao*(1.-ln*.4);c=mix(c,vec3(.95),clamp(refl,0.,1.)*F*1.5*(.8+.4*n3.b));
 c+=SUNC*lit*.05*pow(max(dot(R,SUN),0.),6.)*(.7+.6*n2.r);
 o=vec4(haze(c,vP),1.);}`],
box:[`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;uniform mat4 uVP,uM;uniform float uShell;out vec3 vP,vN,vL,vLN;void main(){vL=aP;vLN=aN;vec4 p=uM*vec4(aP+aN*uShell,1.);vP=p.xyz;vN=mat3(uM)*aN;gl_Position=uVP*p;}`,
GL_COMMON+`in vec3 vP,vN,vL,vLN;uniform sampler2D uNoise,uScuff;uniform vec3 uH,uAlb,uBounce;uniform float uKind,uShell,uShellN,uSweat,uTime,uTowel,uGround,uFloor;uniform vec4 uDrop[28];out vec4 o;
void main(){vec3 n=normalize(vN),ln=normalize(vLN);vec3 a=uAlb;vec3 V=normalize(uEye-vP);
 vec2 uv=abs(ln.x)>.6?vL.zy:abs(ln.z)>.6?vL.xy+vec2(3.,0.):vL.xz+vec2(0.,5.);
 vec4 nz=texture(uNoise,uv*.9),nf=texture(uNoise,uv*4.3);
 float up=vL.y+uH.y;float spec=0.;float shT=1.;vec3 extra=vec3(0.);
 if(uCG>.5){float l=.45+.55*max(dot(n,normalize(vec3(-.4,.8,.5))),0.);o=vec4(uAlb*l,1.);return;}
 if(uKind<.5){ // player
  vec4 sc=texture(uScuff,vec2(uv.x/1.7+.5+step(.6,abs(ln.z))*.37,up/2.6));
  a*=1.-.045*(nz.r-.5)*2.-.03*(nf.g-.5);a=mix(a,vec3(.26,.25,.30),sc.r*.85);a=mix(a,uBounce*1.6,sc.g*.35);
  float du=smoothstep(.42+.25*nz.g,.0,up);a=mix(a,mix(vec3(.62,.58,.62),uBounce*1.7,.45),du*(.42+.5*nz.b));
  if(uTowel>.5){ // shadow of towel on the face
   float e=uH.y*2.-up; float ed=.60+.03*sin(vL.z*9.); vec2 q=vec2(vL.z-SUN.x*-.05,e);float s=smoothstep(.46,.40,abs(vL.z+.02))*smoothstep(ed+.10,ed+.02,e);shT=1.-.8*s*step(.6,abs(ln.x));}
  if(uSweat>.0&&abs(ln.x)>.6){ vec2 q=vec2(vL.z,up);vec2 g=vec2(0.);float cov=0.,rim=0.,tr=0.,ca=0.;
   for(int i=0;i<28;i++){vec4 D=uDrop[i];if(D.z<=0.)continue;vec2 d=q-D.xy;
    if(abs(d.x)<.05){ float th=D.z*.55*smoothstep(0.,.05,D.w);float wob=.006*sin(q.y*21.+D.x*50.);float t=smoothstep(th,th*.45,abs(d.x-wob))*step(0.,d.y)*smoothstep(D.w,D.w*.55,d.y);tr=max(tr,t);g.x+=t*(d.x-wob)/max(th,.001)*.35;}
    float k=d.y>0.?.72:1.12;vec2 e=vec2(d.x,d.y*k)/D.z;float r=length(e);if(r<1.){g+=e*(.35+.9*r*r);cov=1.;rim=max(rim,smoothstep(.62,1.,r));ca=max(ca,smoothstep(.75,.2,length(e-vec2(.25,-.42))));}
    vec2 e2=(d-vec2(.30,-.42)*D.z);float r2=length(e2)/D.z;tr=max(tr,0.);if(r>=1.)shT*=1.-.33*smoothstep(1.15,.55,r2);
   }
   // tiny static beads
   for(int L=0;L<2;L++){float s=L==0?17.:31.;vec2 c=floor(q*s),f=fract(q*s)-.5;float h=h21(c+float(L)*9.);vec2 ce=vec2(fract(h*13.)-.5,fract(h*37.)-.5)*.5;float ra=.12+.22*fract(h*91.);vec2 e=(f-ce)/ra;float r=length(e*vec2(1.,.9));if(h>.52&&r<1.&&cov<.5&&up>.35){g+=e*(.3+.7*r*r);cov=.9;rim=max(rim,smoothstep(.6,1.,r)*.8);ca=max(ca,smoothstep(.8,.2,length(e-vec2(.25,-.4)))*.8);}
    else if(h>.52&&cov<.5&&up>.35){float r2=length(e-vec2(.3,-.42));shT*=1.-.25*smoothstep(1.1,.6,r2);}}
   float wet=max(cov,tr);
   if(wet>0.){vec3 t1=normalize(cross(vec3(0,1,0),n)),t2=vec3(0,1,0);float sg=ln.x>0.?-1.:1.;vec3 dn=normalize(n+t1*g.x*sg*-1.+t2*g.y);vec3 Hh=normalize(SUN+V);spec=pow(max(dot(dn,Hh),0.),180.)*4.*cov+pow(max(dot(dn,Hh),0.),60.)*.35*tr;
    a*=1.-.10*wet;a*=1.-.62*rim*smoothstep(-.6,.8,g.y+.2);extra+=vec3(.55,.52,.46)*ca*cov;extra+=vec3(.5,.62,.85)*pow(1.-max(dot(dn,V),0.),2.5)*.25*cov;}
  }
 } else if(uKind<1.5){ // ball felt
  float f=nf.r*.6+texture(uNoise,uv*13.).g*.6;a*=.80+.30*f;
  vec3 b=vL/uH;float sm=abs(abs(ln.x)>.6?length(b.yz-vec2(1.,0.))-1.05:abs(ln.y)>.6?length(b.xz-vec2(0.,1.))-1.05:length(b.xy-vec2(-1.,0.))-1.05);a=mix(a,vec3(.50,.50,.52),smoothstep(.13,.07,sm)*.55);
  if(uShellN>0.){float fz=texture(uNoise,uv*9.).b*.55+texture(uNoise,uv*21.).r*.45;if(fz<.40+.26*uShellN)discard;a=vec3(.93)*(.8+.35*uShellN);}
 } else { a*=1.+.12*(nz.g-.5)+.10*(nf.r-.5); }
 float lit=roofLit(vP);float nl=max(dot(n,SUN),0.);if(uKind>.5&&uKind<1.5)nl=max(dot(n,SUN)*.8+.2,0.)*.95;
 float hgt=max(vP.y-uFloor,0.);float ct=1.-.42*exp(-hgt*5.)*uGround*(1.-abs(n.y));
 vec3 c=a*(SUNC*nl*lit*shT+SKYC*(.60+.40*n.y)*ct+uBounce*SUNC*SUN.y*lit*(.5-.5*n.y)*.62*exp(-hgt*.25)*ct*uGround);
 float fr=pow(1.-max(dot(n,V),0.),5.);c+=vec3(.6,.7,.85)*fr*.10+SUNC*lit*spec+extra*lit*shT;
 o=vec4(haze(c,vP),1.);}`],
net:[`layout(location=0)in vec3 aP;uniform mat4 uVP;out vec3 vP;void main(){vP=aP;gl_Position=uVP*vec4(aP,1.);}`,
GL_COMMON+`in vec3 vP;out vec4 o;void main(){vec2 g=vP.zy/.05;vec2 w=fwidth(g)+1e-4;vec2 f=abs(fract(g)-.5);vec2 l=smoothstep(w*.5+.07,w*.5-.0+.02,.5-f)/max(vec2(1.),w*1.0);float a=clamp(max(l.x,l.y),0.,1.);a=max(a,.16);o=vec4(vec3(.035,.035,.045)+.02,a*.85);}`],
crowd:[`layout(location=0)in vec4 a0;layout(location=1)in vec4 a1;layout(location=2)in vec4 a2;layout(location=3)in vec4 a3;layout(location=4)in vec4 a4;layout(location=5)in vec4 a5;
uniform mat4 uVP;uniform vec3 uR,uU,uEye,uF;uniform vec4 uBall[32];uniform float uTime,uElo,uCheer,uCheerT,uTense,uApp,uFade;uniform vec3 uAnch[22];
out vec2 vUV;flat out vec3 cA,cB,cC,cD;flat out vec2 vLit;out vec3 vP;out float vH,vB;uniform float uSoftZ;
const vec2 AT=vec2(2624.,2576.);
float wrap(float a){return a-6.2831853*floor(a/6.2831853+.5);}
void main(){int vi=gl_VertexID;int part=vi/6;int k=vi%6;vec2 q=vec2(k==1||k==2||k==4?1.:0.,k==2||k==4||k==5?1.:0.); // 0..1
 float fc=a0.w,sc=a1.w;vec4 rnd=vec4(a2.w,a3.w,a4.w,a5.w);
 float special=a1.z; // >=100: always stands in pose (special-100) ; -1 empty seat
 float ct=uCheerT-rnd.x*.55-.05;float ch=(special<50.&&special>=0.&&rnd.y<uCheer&&ct>0.)?1.:0.;float stand=special>=100.?1.:ch;
 vec3 p=a0.xyz;float cs=cos(fc),sn=sin(fc);
 float t=uTime+rnd.z*40.;
 float bodyVar=a1.x;float pose=0.;
 if(stand>.5){pose=special>=100.?special-100.:mod(floor(rnd.z*6.)+ (rnd.y>.12?floor(uTime*(1.2+rnd.x*1.6)+rnd.z*9.)*2.:0.),6.);if(ch>.5&&uTense>.5)pose=rnd.x>.5?3.:pose;}
 else if(uApp>rnd.y&&bodyVar<12.5){bodyVar=mod(floor(t*5.),2.)<.5?10.:11.;}
 // idle
 vec2 sway=vec2(sin(t*.7+rnd.x*6.)*.018+sin(t*1.9+rnd.y*9.)*.007,sin(t*1.3+rnd.z*7.)*.004);
 if(ch>.5){float r=sst_(ct);float j=abs(sin(uTime*(5.5+rnd.x*3.)+rnd.z*30.))*.17*(rnd.w>.35?1.:.25)*uCheer;sway.y+=j-(1.-r)*.55;}
 vec3 tc=normalize(uEye-p);float camA=atan(tc.x,tc.z);
 vec3 off;vec2 uv;vec2 sz;
 float ei=uElo;
 if(part==0){
  float az=wrap(camA-fc);float fl=az<0.?-1.:1.;float v=floor(abs(az)/.5235988+.5);
  if(stand<.5){sz=vec2(1.10,1.43);off=vec3(0.,.76,0.);uv=(vec2(1344.,0.)+vec2(bodyVar,ei*7.+v)*vec2(80.,104.)+(fl>0.?vec2(q.x,1.-q.y):vec2(1.-q.x,1.-q.y))*vec2(79.,103.)+.5)/AT;}
  else{sz=vec2(1.10,2.20);off=vec3(0.,1.05,0.);uv=(vec2(0.,1456.)+vec2(pose+ei*8.,v)*vec2(80.,160.)+(fl>0.?vec2(q.x,1.-q.y):vec2(1.-q.x,1.-q.y))*vec2(79.,159.)+.5)/AT;}
  cA=a2.rgb;cB=a5.rgb;cC=a3.rgb;cD=stand>.5?vec3(.05):vec3(.045,.13,.20);
 } else {
  int ai=stand>.5?14+int(pose+.5):int(bodyVar+.5);vec3 an=uAnch[ai];off=vec3(cs*an.x+sn*an.z,an.y,-sn*an.x+cs*an.z);
  sz=vec2(.40);if(bodyVar>12.5&&stand<.5&&special<100.)sz=vec2(0.);
  // look at the ball, late by a personal delay
  float dl=(.10+.30*rnd.x)*30.;float i0=min(floor(dl),29.);vec4 b0=mix(uBall[int(i0)],uBall[int(i0)+1],dl-i0);vec4 b1=uBall[int(min(i0+4.,31.))];vec3 b=(b0.xyz*.65+b1.xyz*.35);
  vec3 d=b-(p+off);float yaw=wrap(atan(d.x,d.z)-fc)*1.6;yaw=clamp(yaw,-1.45,1.45)*(rnd.y>.955?.1:1.)+ (rnd.y>.955?(rnd.x-.5)*1.5:0.)+sin(t*.9)*.05*(1.-b0.w);
  float az=camA-(fc+yaw);az=az-6.2831853*floor(az/6.2831853);float v=mod(floor(az/.2617994+.5),24.);
  off+=uU*(.10*sz.y*0.);vec3 hc=vec3(0.,.10,0.);off+=hc;
  uv=(vec2(v,a1.y*2.+ei)*56.+vec2(q.x,1.-q.y)*55.+.5)/AT;
  cA=a5.rgb;float hr=rnd.w;cB=hr<.34?vec3(.035,.024,.018):hr<.6?vec3(.10,.055,.03):hr<.78?vec3(.30,.19,.09):hr<.9?vec3(.42,.40,.38):vec3(.22,.09,.04);cC=a4.rgb;cD=vec3(.02);
 }
 float rl=(rnd.x-.5)*.13;vec3 w=p+(off+uR*off.y*rl)*sc+(uR*((q.x-.5)*sz.x+(q.y-.5)*sz.y*rl)+uU*((q.y-.5)*sz.y-(q.x-.5)*sz.x*rl))*sc+uR*sway.x*(part==0?q.y:1.)*1.+vec3(0,1,0)*sway.y;
 vP=p+vec3(0.,.8,0.);vUV=uv;vLit=vec2(0.,1.);vB=smoothstep(0.,3.,p.z-uSoftZ)*1.3;vH=part==0?mix(stand>.5?.55:.30,1.,smoothstep(.12,stand>.5?.5:.62,q.y)):1.;
 gl_Position=uVP*vec4(w,1.);vec4 g2=uVP*vec4(w+tc*(part==0?.55:.62),1.);gl_Position.z=g2.z/g2.w*gl_Position.w;
 if(distance(uEye,p)<uFade)gl_Position=vec4(2.,2.,2.,1.);
}`.replace('void main(){int vi','float sst_(float x){x=clamp(x/.28,0.,1.);return x*x*(3.-2.*x);}\nvoid main(){int vi'),
GL_COMMON+`in vec2 vUV;flat in vec3 cA,cB,cC,cD;flat in vec2 vLit;in vec3 vP;in float vH,vB;uniform sampler2D uId,uLi;uniform float uBias;out vec4 o;void main(){vec3 l=texture(uLi,vUV,uBias+vB).rgb;if(l.r<.03)discard;vec3 id=texture(uId,vUV,uBias+vB).rgb;
 float s=id.r+id.g+id.b;float li=clamp(s-1.,0.,2.)*.5;vec3 a=(cA*id.r+cB*id.g+cC*id.b)*(1.-li)/max(1.,s*(1.-li)+li)+vec3(.62)*li+cD*max(1.-s,0.);
 float L=roofLit(vP);vec3 c=a*(SUNC*l.g*l.g*1.12*L+SKYC*l.b*(.82+.25*L)+vec3(.10,.085,.07)*l.b)*vH;o=vec4(haze(c,vP),l.r);}`],
towel:[`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aU;uniform mat4 uVP,uM;out vec3 vP,vN;out vec2 vU;void main(){vec4 p=uM*vec4(aP,1.);vP=p.xyz;vN=mat3(uM)*aN;vU=aU;gl_Position=uVP*p;}`,
GL_COMMON+`in vec3 vP,vN;in vec2 vU;uniform sampler2D uNoise;uniform vec3 uTow;out vec4 o;void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec4 f=texture(uNoise,vU*vec2(3.4,3.4)),f2=texture(uNoise,vU*11.);n=normalize(n+vec3(f2.r-.5,f2.g-.5,f2.b-.5)*.75);
 vec3 a=uTow*(.80+.38*f2.r+.10*(f.r-.5));float s=abs(vU.y);float st=smoothstep(.47,.475,s)*smoothstep(.505,.50,s)+smoothstep(.525,.53,s)*smoothstep(.56,.555,s);a=mix(a,vec3(.72,.71,.68),st);
 float hem=smoothstep(.612,.622,s);a*=1.-.25*hem;
 vec3 c=a*(SUNC*max(dot(n,SUN)*.85+.12,0.)*roofLit(vP)+SKYC*(.62+.38*n.y)+vec3(.12,.09,.10));o=vec4(haze(c,vP),1.);}`],
dust:[`layout(location=0)in vec4 a0;layout(location=1)in vec4 a1;uniform mat4 uVP;uniform vec3 uR,uU;out vec2 vQ;out vec4 vC;out vec3 vP;out float vS;void main(){int k=gl_VertexID%6;vec2 q=vec2(k==1||k==2||k==4?1.:-1.,k==2||k==4||k==5?1.:-1.);vQ=q;vC=a1;float c=cos(a1.w*7.),s=sin(a1.w*7.);vec2 r=vec2(c*q.x-s*q.y,s*q.x+c*q.y);vP=a0.xyz+(uR*r.x+uU*r.y)*a0.w;vS=a1.w;gl_Position=uVP*vec4(vP,1.);}`,
GL_COMMON+`in vec2 vQ;in vec4 vC;in vec3 vP;in float vS;uniform sampler2D uNoise;uniform vec3 uDust;out vec4 o;void main(){float r=dot(vQ,vQ);if(r>1.)discard;float n=texture(uNoise,vQ*.13+vS*3.7).r*.6+texture(uNoise,vQ*.31+vS*1.7).g*.55;float a=pow(1.-r,1.4)*smoothstep(.32,.85,n+ (1.-r)*.25)*vC.x*smoothstep(-.02,.10,vP.y);vec3 c=uDust*(SUNC*.62*roofLit(vP)+SKYC*.8);o=vec4(haze(c,vP),a);}`],
screen:[`layout(location=0)in vec3 aP;layout(location=1)in vec2 aU;uniform mat4 uVP;out vec2 vU;out vec3 vP;void main(){vU=aU;vP=aP;gl_Position=uVP*vec4(aP,1.);}`,
GL_COMMON+`in vec2 vU;in vec3 vP;uniform sampler2D uT;out vec4 o;void main(){vec3 c=texture(uT,vU).rgb;c=c*c*1.5+.012;o=vec4(haze(c,vP),1.);}`],
sky:[`out vec2 vQ;void main(){vec2 q=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);vQ=q;gl_Position=vec4(q,.9999,1.);}`,
GL_COMMON+`in vec2 vQ;uniform vec3 uCF,uCR,uCU;out vec4 o;void main(){vec3 d=normalize(uCF+uCR*vQ.x+uCU*vQ.y);if(uCG>.5){o=vec4(mix(vec3(.03,.05,.12),vec3(.01,.015,.04),clamp(d.y*2.,0.,1.)),1.);return;}o=vec4(mix(vec3(.75,.86,1.02),vec3(.24,.46,.92),smoothstep(0.,.7,d.y))*1.1,1.);}`]
};
const FSV=`out vec2 vU;void main(){vec2 q=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);vU=q*.5+.5;gl_Position=vec4(q,0.,1.);}`;
const POST={
half:`in vec2 vU;uniform sampler2D uC,uD;uniform vec2 uPx;uniform vec4 uFoc;uniform vec2 uNF;out vec4 o;float ld(float d){return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}
void main(){vec3 c=vec3(0);float m=1e9;for(int i=0;i<4;i++){vec2 u=vU+(vec2(i&1,i>>1)-.5)*uPx;c+=min(texture(uC,u).rgb,vec3(6.));m=min(m,ld(texture(uD,u).r));}float co=clamp(uFoc.y*(1./uFoc.x-1./m),-uFoc.z,uFoc.z);if(co<0.)co*=.42;if(abs(m-uFoc.x)<uFoc.w)co=0.;o=vec4(c*.25,co);}`,
dof:`in vec2 vU;uniform sampler2D uC;uniform vec2 uPx;uniform float uTap;out vec4 o;void main(){vec4 c0=texture(uC,vU);float mr=0.;vec3 s=c0.rgb;float w=1.;float far=max(c0.a,0.);
 float nearC=0.;float R=0.;for(int i=0;i<8;i++){float a=float(i)*.7854;vec4 t=texture(uC,vU+vec2(cos(a),sin(a))*uPx*9.);nearC=max(nearC,-t.a);R=max(R,abs(t.a));}
 float rad=max(max(abs(c0.a),nearC),0.);if(rad<.6){o=vec4(c0.rgb,abs(c0.a));return;}
 float mx=0.;int N=int(uTap);for(int i=1;i<N;i++){float f=sqrt(float(i)/float(N)),a=float(i)*2.39996;vec2 d=vec2(cos(a),sin(a))*f*rad;vec4 t=texture(uC,vU+d*uPx);float r=f*rad;float k=t.a<0.?smoothstep(r-1.,r+1.,-t.a):(smoothstep(r-1.,r+1.,min(t.a,max(c0.a,0.)+ (c0.a<0.?0.:0.) + step(c0.a+.01,t.a)*0.+max(t.a-c0.a,0.)*0.)));k=max(k,1e-3);s+=t.rgb*k*(1.+dot(t.rgb,vec3(.12)));w+=k*(1.+dot(t.rgb,vec3(.12)));if(t.a<0.)mx+=k;}
 o=vec4(s/w,max(abs(c0.a),min(1.,mx*3./float(N))*nearC));}`,
down:`in vec2 vU;uniform sampler2D uC;uniform vec2 uPx;uniform float uTh;out vec4 o;void main(){vec3 c=vec3(0);for(int i=0;i<4;i++)c+=min(texture(uC,vU+(vec2(i&1,i>>1)-.5)*uPx).rgb,vec3(8.));c*=.25;float l=max(c.r,max(c.g,c.b));o=vec4(c*smoothstep(uTh,uTh+1.,l),1.);}`,
blur:`in vec2 vU;uniform sampler2D uC;uniform vec2 uD;out vec4 o;void main(){vec3 c=texture(uC,vU).rgb*.2;for(int i=1;i<5;i++){float f=float(i)*1.6;float w=i==1?.17:i==2?.12:i==3?.07:.04;c+=(texture(uC,vU+uD*f).rgb+texture(uC,vU-uD*f).rgb)*w;}o=vec4(c,1.);}`,
tone:`in vec2 vU;uniform sampler2D uC,uB,uBl;uniform float uDof,uExp,uCG;out vec4 o;vec3 tm(vec3 x){x*=uExp;vec3 a=x*(x*1.95+.06),b=x*(x*1.72+.62)+.16;return clamp(a/b,0.,1.);}
void main(){vec3 c=texture(uC,vU).rgb;if(uDof>.5){vec2 hp=1./vec2(textureSize(uB,0));vec4 b=(texture(uB,vU+hp*vec2(.9,.35))+texture(uB,vU+hp*vec2(-.35,.9))+texture(uB,vU+hp*vec2(-.9,-.35))+texture(uB,vU+hp*vec2(.35,-.9)))*.25;c=mix(c,b.rgb,smoothstep(.5,1.3,b.a));}
 if(uCG<.5){c+=texture(uBl,vU).rgb*.10;c=tm(c);}
 c=pow(c,vec3(1./2.2));if(uCG<.5){float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.10);c=mix(c,c*c*(3.-2.*c),.16);}o=vec4(c,dot(c,vec3(.3,.59,.11)));}`,
fin:`in vec2 vU;uniform sampler2D uC,uHud;uniform vec2 uPx;uniform float uSeed,uHudA,uFadeK,uCG,uSharp;out vec4 o;float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){vec4 M=texture(uC,vU);vec3 n=vec3(0);vec4 N=texture(uC,vU+vec2(0,uPx.y)),S=texture(uC,vU-vec2(0,uPx.y)),E=texture(uC,vU+vec2(uPx.x,0)),W=texture(uC,vU-vec2(uPx.x,0));
 float mx=max(M.a,max(max(N.a,S.a),max(E.a,W.a))),mn=min(M.a,min(min(N.a,S.a),min(E.a,W.a)));vec3 c=M.rgb;float rg=mx-mn;
 if(rg>max(.045,mx*.11)){float hz=abs(N.a+S.a-2.*M.a),vt=abs(E.a+W.a-2.*M.a);bool H=hz>=vt;vec2 st=H?vec2(0,uPx.y):vec2(uPx.x,0);float a=H?S.a:W.a,b=H?N.a:E.a;if(abs(a-M.a)>abs(b-M.a))st=-st;
  vec2 al=H?vec2(uPx.x,0):vec2(0,uPx.y);vec2 u=vU+st*.5;float lm=.5*(M.a+(st.x+st.y>0.?b:a));float g=.25*max(abs(a-M.a),abs(b-M.a));vec2 u1=u,u2=u;float e1=0.,e2=0.;bool d1=false,d2=false;
  for(int i=0;i<7;i++){float k=i<3?1.:i<5?2.:3.;if(!d1){u1-=al*k;e1=texture(uC,u1).a-lm;d1=abs(e1)>=g;}if(!d2){u2+=al*k;e2=texture(uC,u2).a-lm;d2=abs(e2)>=g;}if(d1&&d2)break;}
  float l1=H?vU.x-u1.x:vU.y-u1.y,l2=H?u2.x-vU.x:u2.y-vU.y;float of=.5-min(l1,l2)/(l1+l2);bool gd=((l1<l2?e1:e2)<0.)!=(M.a-lm<0.);float sb=clamp(abs((N.a+S.a+E.a+W.a)*.25-M.a)/rg,0.,1.);sb=smoothstep(0.,1.,sb);sb=sb*sb*.55;of=max(gd?of:0.,sb);c=texture(uC,vU+st*of).rgb;}
 vec3 av=(N.rgb+S.rgb+E.rgb+W.rgb)*.25;c+=(M.rgb-av)*uSharp*(1.-smoothstep(.2,.5,rg));
 if(uCG<.5){vec2 q=vU-.5;c*=1.-.16*smoothstep(.12,.55,dot(q,q));c+=(h(vU*vec2(1931.,1087.)+uSeed)-.5)*.018;}
 c*=uFadeK;vec4 t=texture(uHud,vec2(vU.x,1.-vU.y));c=c*(1.-t.a*uHudA)+t.rgb*uHudA;o=vec4(c,1.);}`
};
function initShaders(){for(const k in SH)prog(k,SH[k][0],SH[k][1]);for(const k in POST)prog(k,FSV,POST[k])}
