import * as T from '/three';
const pi=Math.PI,tau=2*pi,{sin,cos,sqrt,abs,pow}=Math;
let seed=74623;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const mix=(a,b,t)=>a+(b-a)*t, sm=(a,b,t)=>{let x=Math.max(0,Math.min(1,(t-a)/(b-a)));return x*x*(3-2*x)};
const stone=0,cream=1,gold=2,tile=3,blue=4,wood=5,leaf=6,glow=7,red=8,marble=9,screen=10,grass=11;
let pos=[],data=[],part=0;
function tri(a,b,c,k){pos.push(...a,...b,...c);for(let i=0;i<3;i++)data.push(k,part)}
function quad(a,b,c,d,k){tri(a,b,c,k);tri(a,c,d,k)}
function box(x,y,z,w,h,d,k=0){
 let pts=Array.from({length:8},(_,i)=>[x+(i&1?w:-w)*.5,y+(i&2?h:-h)*.5,z+(i&4?d:-d)*.5]);
 for(let f of [[0,2,3,1],[4,5,7,6],[1,3,7,5],[0,4,6,2],[2,6,7,3],[0,1,5,4]])quad(...f.map(i=>pts[i]),k)
}
function lathe(x,y,z,profile,k,n=24,rib=0){
 function at(i,j){let [r,h]=profile[j],a=i*tau/n;r*=1+rib*(i%2);return [x+r*cos(a),y+h,z+r*sin(a)]}
 for(let i=0;i<n;i++)for(let j=1;j<profile.length;j++)quad(at(i,j-1),at(i,j),at(i+1,j),at(i+1,j-1),profile[j][2]??k)
}
function drum(x,y,z,r,h,k,n=24){lathe(x,y,z,[[r,0],[r,h],[0,h]],k,n)}
function rod(a,b,r,k,n=5){
 let u=new T.Vector3(...a),v=new T.Vector3(...b),D=v.clone().sub(u).normalize(),A=D.clone().cross(abs(D.y)>.95?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize().multiplyScalar(r),B=D.clone().cross(A);
 function at(p,i){return p.clone().addScaledVector(A,cos(i*tau/n)).addScaledVector(B,sin(i*tau/n)).toArray()}
 for(let j=0;j<n;j++)quad(at(u,j),at(v,j),at(v,j+1),at(u,j+1),k)
}
function onion(x,y,z,r){
 let P=[[1,0],[1,.066,2],[.93,.11,4],[.91,.25,3],[.99,.29,2],[.99,.32,1],[.89,.36,2]];
 for(let i=1;i<=27;i++){let a=i/27;P.push([.89*pow(1-a,.72)*(1+1.48*a-1.6*a*a),.36+1.21*a, i===3||i===5||i===24?2:3])}
 P.push([.07,1.56,2],[.02,1.68,2],[.08,1.73,2],[.06,1.8,2],[.016,1.83,2],[.002,2.1,2]);
 lathe(x,y,z,P.map(([a,b,k])=>[a*r,b*r,k]),tile,96,.012);
 for(let i=0;i<24;i++){let a=i*tau/24;function at(j,offset){let [rad,h]=P[j];return [x+rad*r*1.013*cos(a+offset),y+h*r,z+rad*r*1.013*sin(a+offset)]}
 for(let j=7;j<33;j++)quad(at(j,-.006),at(j,.006),at(j+1,.006),at(j+1,-.006),gold)}
}
function spire(x,z,y,r){
 let p=[[1,0],[1,.04],[.8,.07,2],[.7,.12],[.59,.48],[.64,.49,2],[.62,.51,4],[.59,.52,2],[.52,.68],[.93,.71,2],[1,.73,1],[1,.74,2],[.53,.745],[.51,.91,4],[.71,.924,1],[.75,.94,2],[.7,.95,1]];
 lathe(x,0,z,p.map(([a,b,k])=>[a*r,b*y,k]),cream,16);
 for(let i=0;i<12;i++){
 let a=tau*i/12,X=x+.72*r*cos(a),Z=z+.72*r*sin(a);
 drum(X,.74*y,Z,.065*r,.173*y,cream,6);drum(X,.74*y,Z,.085*r,.024*y,gold,6);
 }
 onion(x,.95*y,z,.71*r)
}
function arch(x,y,z,w,h,depth=1,axis=false,ornate=false){
 let r=w*.442,s=h*.515,top=h*.89;
 let at=(a,b,c)=>axis?[x+c,y+b,z+a]:[x+a,y+b,z+c];
 function point(t,off,d){
 let v=abs(t),a=r*(1+off)*sin(t*pi/2),b=s+(top-s)*(cos(t*pi/2)-.24*v*(1-v))*(1+off);
 return at(a,b,d)}
 for(let i=-16;i<16;i++){
 let a=i/16,b=(i+1)/16;
 for(let d of [0,-depth])quad(point(a,0,d),point(b,0,d),at(r*sin(b*pi/2),h,d),at(r*sin(a*pi/2),h,d),stone);
 quad(point(a,0,0),point(a,0,-depth),point(b,0,-depth),point(b,0,0),cream);
 for(let [lo,hi,k] of [[-.018,.015,2],[.015,.079,4],[.079,.105,1]])quad(point(a,lo,.033),point(b,lo,.033),point(b,hi,.033),point(a,hi,.033),k===4&&i%2?3:k);
 if(ornate){let mid=(a+b)/2;tri(point(a,-.015,.01),point(b,-.015,.01),point(mid,-.09,.01),gold)}
 }
 for(let sign of [-1,1]){
 let [X,Y,Z]=at(sign*(w/2+r)*.5,h*.5,-depth*.5);
 box(X,Y,Z,axis?depth:w/2-r,h,axis?w/2-r:depth,stone);
 [X,Y,Z]=at(sign*r,0,.026);
 lathe(X,Y,Z,[[.064*w,0],[.064*w,.09*h],[.045*w,.11*h,2],[.036*w,.14*h],[.031*w,.45*h],[.056*w,.475*h,2],[.058*w,.52*h,1],[0,.52*h]],cream,10)
 }
}
function cornice(x,y,z,w,d){
 for(let [dw,dy,dh,k] of [[0,0,.17,4],[.12,.15,.09,2],[.36,.3,.22,1],[.46,.44,.07,2]])box(x,y+dy,z,w+dw,dh,d+dw,k);
 let n=Math.round(w/.49);
 for(let i=0;i<n;i++){let X=x+w*((i+.5)/n-.5);box(X,y+.57,z+d*.5,.27,.25,.19,1);if(i%2===0)lathe(X,y+.67,z+d*.5,[[.14,0],[0,.23]],gold,4)}
}
function facade(x,y,z,w,h,count,depth){
 for(let i=0;i<count;i++)arch(x+w*((i+.5)/count-.5),y,z,w/count,h,.8,false,true);
 box(x,y+h/2,z-depth,w,h,.35,wood);
 if(count>1&&depth>1){
 for(let i=0;i<count;i++){
 let X=x+w*((i+.5)/count-.5),Z=z-depth+.21;
 let R=Math.min(w/count*.24,h*.226);
 let P=(j,r)=>[X+cos(j*tau/16)*r,y+h*.54+sin(j*tau/16)*r,Z];
 for(let j=0;j<16;j++){
 rod(P(j,R),P(j+1,R),R*.025,2);
 rod(P(j,R),P(j+6,R),R*.022,3);
 }
 lathe(X,y+h*.54,Z+.02,[[.001,-.15],[.114,0],[.01,.19]],glow,6);
 for(let j of [-1,1])box(X+j*R*1.35,y+h*.36,Z,.052,h*.71,.05,2);
 }
 }
 box(x,y+h-.17,z-depth/2,w,.34,depth,stone);cornice(x,y+h,z-depth/2,w,depth)
}
function palm(x,z,h){
 let Y=.36,X=x+.27*sin(x*3),Z=z+.23;
 rod([x,Y,z],[X,h,Z],.11,5,8);
 for(let i=0;i<14;i++){
 let a=i*2.399,dx=cos(a),dz=sin(a),L=(.32+.25*rand())*h,E=.22+.65*rand();
 const at=(u,side=0)=>[X+L*dx*u-dz*side,h+L*(E*u-.72*u*u)-abs(side)*.76,Z+L*dz*u+dx*side];
 for(let j=0;j<12;j++){let t=j/12,b=(j+1)/12;
 for(let sign of [-1,1]){let end=sign*L*(.067+.064*rand())*sin(pi*(t+.05));quad(at(t),at(b),at(b+.09,end*.76),at(t+.13,end),rand()<.25?11:6)}}
 }
}
function palace(){
 part=1;
 box(0,-.35,0,35,1,26,0);box(0,.18,0,34.65,.16,25.6,9);
 for(let s of [-1,1]){
 for(let i=0;i<4;i++){let x=s*(4+i*2.05);
 box(x,.28,2,.07,.07,19,4)}
 for(let i=0;i<4;i++){let z=-4+i*4.25;
 box(s*6,.33,z,5.6,.24,3.8,1);box(s*6,.5,z,5.28,.17,3.48,6);
 for(let j=0;j<15;j++){let x=s*(3.52+rand()*5.04),zz=z+(rand()-.5)*3.2;
 lathe(x,.53,zz,[[.23,0],[.32,.22],[.16,.33],[0,.4]],rand()>.42?11:6,7)}
 palm(s*6.9,z,3.9+rand()*1.7);
 for(let j=0;j<165;j++){
 let X=s*(3.46+rand()*5.1),Z=z+rand()*3.24-1.62,h=.72+rand()*.28;
 for(let n=0;n<5;n++){
 let a=n*2.39+X;tri([X-.047,.56,Z],[X+.05,.56,Z],[X+.21*cos(a),h-.05,Z+.21*sin(a)],n%2?6:11);
 }
 if(j%3===0)lathe(X,h-.047,Z,[[.018,-.054],[.077,0],[.035,.059],[0,.072]],j%4?8:1,5);
 }
 for(let j of [-1,1]){let X=s*3.47,Z=z+j*1.52;drum(X,.32,Z,.145,.49,2,8);drum(X,.81,Z,.135,.28,7,8);lathe(X,1.08,Z,[[.19,0],[.192,.045],[.051,.15],[0,.24]],2,8);for(let n=0;n<6;n++)drum(X+.133*cos(n*pi/3),.8,Z+.133*sin(n*pi/3),.012,.29,5,4)}
 }}
 for(let i=0;i<4;i++)box(0,.27-i*.19,13+i*.34,17-i*.22,.19,.72,1);
 for(let s of [-1,1]){box(s*2.61,.3,2,.28,.21,18.3,1);box(s*2.46,.34,2,.038,.13,18,2)}
 for(let z of [-7,11])box(0,.3,z,5,.22,.21,1);
 part=0;
 facade(0,.23,-7.2,9.3,8.35,1,5);
 box(0,4,-11.25,8,7.9,.45,4);
 // Sunburst over the recessed garden gate
 facade(0,.27,-10.65,7.8,3.55,3,.54);
 for(let i=0;i<32;i++){
 let P=(j,r,z=-10.89)=>[r*cos(j*tau/32),5.41+r*sin(j*tau/32),z];
 for(let rad of [1.32,1.44,.43,.33])rod(P(i,rad),P(i+1,rad),.038,gold);
 rod(P(i,.39),P(i+4,1.32),.041,i%2?gold:tile);
 rod(P(i,.39),P(i-4,1.32),.034,gold);
 }
 for(let s of [-1,1])for(let i=0;i<7;i++){
 let x=s*(1.71+i*.29);rod([x,.28,-10.95],[x,7.4-i*.38,-10.95],.044,i%2?2:3)
 }
 for(let s of [-1,1]){
 spire(s*4.56,-7.3,10.05,.82);
 for(let i=0;i<4;i++)box(s*(4.17-i*.13),4.61,-7.1,.07,7.99,.09,[2,3,1,2][i]);
 }
 facade(0,8.95,-7.65,8.62,2.18,7,4.7);
 drum(0,11.44,-10,4.34,.73,cream,64);onion(0,12,-10,4.42);
 for(let s of [-1,1]){
 facade(s*9.39,.24,-7.65,9.4,4.43,3,4.55);
 facade(s*9.39,5.1,-8.04,9.2,2.67,5,4);
 onion(s*8.15,8.12,-10,2.25);onion(s*12.23,8.13,-10,1.52);
 spire(s*14.37,-8.8,14.45,1.31);
 spire(s*16.07,7.7,9.6,1.12);
 for(let i=0;i<6;i++)arch(s*11.74,.23,-5.66+i*3.04,3.04,3.75, s<0?1:-1,true,true);
 box(s*14.15,3.99,1.9,5.02,.34,18.5,cream);
 box(s*14.15,4.19,1.9,5.16,.085,18.5,gold);
 for(let i=0;i<36;i++)box(s*11.68,4.36,-7+i*.51,.23,.38,.32,1);
 for(let i=0;i<5;i++)onion(s*14.08,4.22,-5.37+i*3.15,1.17);
 facade(s*13.72,.23,11.86,6.52,4.61,2,2.4);
 onion(s*13.12,5.26,10.01,2.12);
 spire(s*10.51,11.12,6.2,.72)
 }
 // Perforated bronze star screen around a clear opening.
 part=2;
 for(let i=0;i<24;i++){
 let a=i*tau/24,b=(i+1)*tau/24;
 const P=(u,r,z=16)=>[cos(u)*r,4.3+sin(u)*r,z];
 let R=j=>j%2?1.06:1.55;
 for(let [dr,k,r] of [[0,2,.049],[.107,3,.061],[.213,2,.033],[.37,5,.106]]){
 rod(P(a,R(i)+dr),P(b,R(i+1)+dr),r,k,8)}
 for(let j=0;j<4;j++){
 let A=P(a,1.91+j*.52),B=P(b,1.91+j*.52),C=P(a,2.43+j*.52),D=P(b,2.43+j*.52);
 rod(A,D,.056,2);rod(B,C,.052,5);rod(A,B,.048,3);
 }
 }
}

const common=`
uniform float t,pass,H;
uniform mat4 lightVP,mirrorVP;
uniform sampler2D shadows,reflection;
uniform vec3 eye;
const vec3 sun=vec3(-.727,.478,.493);
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){return noise(p)*.55+noise(p*2.15+1.93)*.27+noise(p*4.29)*.13+noise(p*8.01)*.05;}
float born(vec3 p,float id){
 if(id>1.5)return -.08+.37*sin(atan(p.y-4.3,p.x)*3.+length(p.xy-vec2(0,4.3))*3.)+.15*(p.y-4.3);
 if(id>.5)return -.65+.16*p.y-.067*p.z+.25*sin(p.x*2.);
 return .29+p.y*.342-.059*p.z+.57*sin(.58*p.x+.6*p.y+.24*p.z)+.22*cos(1.63*p.y+p.x*.72)+.15*sin(3.*p.x+1.8*p.z);}
float death(vec3 p,float id){
 if(id>1.5||p.x<(id>.5?9.27:5.24))return 99.;
 return 9.16+.124*(18.-p.x)-.029*p.z-.057*p.y+.28*sin(.84*p.y+.7*p.x+.35*p.z);}
float shade(vec3 p,vec3 n){
 vec3 q=(lightVP*vec4(p+n*.028,1.)).xyz*.5+.5;
 if(max(abs(q.x-.5),abs(q.y-.5))>.498)return 1.;
 float s=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
 float d=textureLod(shadows,q.xy+vec2(float(i),float(j))*.00034,0.).r;
 s+=smoothstep(-.00048,.00006,d-q.z+.00027);}
 return s/9.;}
vec3 fog(vec3 c,vec3 p){float f=max(0.,length(p-eye)-17.);
 return mix(c,vec3(1.,.693,.461),1.-exp(-.0038*f));}
vec3 sky(vec3 d){
 float y=clamp(d.y+.07,0.,1.);float g=distance(d,normalize(vec3(-.444,.138,-1.)));
 vec3 c=mix(vec3(1.04,.691,.458),vec3(.22,.56,.67),smoothstep(.013,.371,y));
 c=mix(c,vec3(.031,.153,.33),smoothstep(.33,1.,y));
 vec2 st=d.xz/max(.01,d.y+.085);
 float wisps=fbm(st*vec2(.58,2.)+vec2(t*.012,0.));
 c=mix(c,vec3(1.,.81,.61),smoothstep(.52,.87,wisps)*smoothstep(.02,.24,y)*.84);
 return c+vec3(1.,.61,.235)*(.32*exp(-g*5.)+.72*exp(-g*23.)+1.15*(1.-smoothstep(.038,.039,g)));}
`;
const vert=`attribute vec2 info;varying vec3 p;varying vec2 id;
void main(){p=position;id=info;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
const frag=common+`
varying vec3 p;varying vec2 id;
float diamond(vec2 uv){vec2 a=abs(fract(uv)-.5);return a.x+a.y;}
void main(){
 vec3 N=normalize(cross(dFdx(p),dFdy(p))),V=normalize(eye-p);
 float k=floor(id.x+.5);
 if(id.y>1.5&&t>2.)discard;
 vec2 uv=abs(N.y)>.85?p.xz:vec2(abs(N.x)>abs(N.z)?p.z:p.x,p.y);
 float grain=hash(floor((p.xy+p.z*vec2(.741,.423))*58.));
 float a=min(t-born(p,id.y),death(p,id.y)-t)+.24*(grain-.5)+.22*(noise(uv*5.)-.5);
 if(a<0.)discard;
 if(pass>1.5){gl_FragColor=vec4(1.);return;}
 if(pass>.5&&p.y<.334)discard;
 float d=dot(N,sun),l=max(d,0.),s=shade(p,N);
 float pat=diamond(uv*vec2(3.43,2.7));
 vec3 base=vec3(.92,.654,.418);
 if(k==1.)base=vec3(1.,.846,.603);
 if(k==2.)base=vec3(1.,.646,.18);
 if(k==3.){
 vec2 tc=uv*vec2(2.6,3.8);float m=diamond(tc);
 base=mix(vec3(.015,.39,.42),vec3(.06,.79,.78),.18+.8*noise(floor(tc*3.)));
 base=mix(base,vec3(.45,.94,.86),.47*smoothstep(.031,.0,abs(m-.45)));
 if(m<.108)base=vec3(.98,.698,.29);}
 if(k==4.){base=vec3(.033,.186,.274);if(abs(pat-.35)<.04||pat<.1)base=vec3(.81,.543,.18);}
 if(k==5.)base=vec3(.172,.084,.132);
 if(k==8.)base=vec3(1.43,.197,.173);
 if(k==6.)base=vec3(.04,.265,.196);
 if(k==11.)base=vec3(.299,.444,.133);
 if(k==9.)base=mix(vec3(.98,.8,.58),vec3(.68,.454,.278),.39*step(.97,max(fract(p.x),fract(p.z))));
 if(k<1.){
 float gr=abs(fract(uv.y*1.92)-.5);float gn=abs(fract(uv.x*1.21+floor(uv.y*1.92)*.5)-.5);
 base*=1.-.097*smoothstep(.475,.5,max(gr,gn));
 if(p.y>6.2&&abs(p.x)<4.4&&p.z> -7.3&&max(gr,gn)<.46)base*=.94+.08*cos(pat*22.);}
 base*=.917+grain*.092+.079*noise(uv*2.);
 float ao=.64+.36*smoothstep(.15,1.4,p.y);
 vec3 amb=vec3(.428,.393,.478)+vec3(.11,.145,.191)*N.y+vec3(.123,.045,.02)*max(-N.y,0.);
 vec3 col=base*ao*(amb+vec3(.826,.715,.483)*l*s);
 col+=vec3(.067,.017,.041)*(1.-s);
 float spec=pow(max(0.,dot(N,normalize(sun+V))),k==2.?28.:48.);
 col+=spec*s*(k==2.?1.54:k==3.?.51:.065)*vec3(1.,.85,.56);
 if(k==2.)col+=vec3(.281,.122,.019)*pow(1.-abs(dot(N,V)),2.);
 if(k==7.)col=vec3(2.4,1.13,.37);
 if(k==9. || k==11. || k==6.){
 vec2 l=vec2(abs(p.x)-3.47,abs(mod(p.z+6.125,4.25)-2.125)-1.52);
 col+=vec3(.57,.24,.048)*exp(-length(l)*2.65);}
 if(k==5.)col+=.036*cos(p.x*24.);
 col+=vec3(1.22,.65,.16)*exp(-a*7.)*(.44+grain);
 gl_FragColor=vec4(fog(col,p),1.);}
`;
const sand=common+`
varying vec3 p;
void main(){
 vec3 n=normalize(cross(dFdx(p),dFdy(p)));
 vec2 q=p.xz;float dist=length(p-eye);
 float wave=q.y*26.+q.x*6.+4.*sin(q.x*.73+q.y*.45)+1.4*sin(q.x*1.74+.44*q.y);
 float front=exp(-pow(abs((t-8.48)*10.-q.x+.39*(q.y-17.))*.29,2.));
 wave-=front*3.+t*.55;
 float r=sin(wave)*.6+.4*sin(2.*wave);
 float clean=1.-smoothstep(.24,2.9,fwidth(wave));
 float s=shade(p,n);float l=clamp(dot(n,sun)+clean*r*.12,0.,1.);
 vec3 c=mix(vec3(.446,.172,.151),vec3(1.055,.687,.363),pow(l*s,.83));
 c+=.053*(noise(q*1.25)-.5)+.052*(hash(floor(q*66.))-.5);
 c+=vec3(.299,.213,.094)*front*(.5+.5*r);
 c=mix(c,vec3(1.,.736,.501),1.-exp(-max(0.,dist-23.)*.014));
 gl_FragColor=vec4(c,1.);}
`;
const water=common+`
varying vec3 p;
void main(){
 vec4 cp=mirrorVP*vec4(p,1.);vec2 uv=cp.xy/cp.w*.5+.5;
 vec2 q=p.xz*vec2(5.,16.);
 float a=fbm(q+vec2(.46*t,2.*t))-.5;
 float b=fbm(q*.5-vec2(0.,2.2*t))-.5;
 vec3 refl=texture2D(reflection,uv+vec2(b*.016,a*.068)).rgb;
 float fres=pow(1.-normalize(eye-p).y,2.);
 vec3 c=mix(vec3(.036,.488,.509)+.088*sin(18.*a+7.*b),refl,.27+.56*fres);
 c+=vec3(1.,.77,.38)*smoothstep(.34,.438,a+b*.32);
 gl_FragColor=vec4(c,1.);}
`;

const scarf=`
vec3 silk(vec2 uv,float time){
 float u=uv.x,v=uv.y;float a=6.28*(u*2.35-time*.61),b=u*5.7;
 float lift=smoothstep(.0,.13,u);
 float twist=1.1*sin(6.6*u-time*1.83)+.39;
 float w=(v-.5)*7.4*(.45+.55*lift);
 float x=13.2+4.4*sin(b)-u*u*18.+.57*sin(a)+w*sin(twist);
 float y=4.+5.9*sin(3.55*u)+4.8*u+1.33*sin(a+.84*v)+w*cos(twist);
 float z=1.+38.*u+w*.64+1.1*sin(1.33*a+v*3.);
 float ripple=sin(u*43.-time*6.7+v*6.)*.29+.12*sin(39.*v+7.*u-time*4.);
 return vec3(x+ripple,y+ripple,z+ripple);}
float head(float time){return (time-8.99)*.202;}
float tail(float time){return max(0.,(time-10.69)*.387);}
`;
const clothV=common+scarf+`
varying vec2 tex;varying vec3 p;
void main(){tex=position.xy; p=silk(tex,t);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}
`;
const clothF=common+scarf+`
varying vec2 tex;varying vec3 p;
void main(){
 float u=tex.x,v=tex.y;float dist=min(v,1.-v);
 float edge=min(head(t)-u,u-tail(t));float g=hash(floor(tex*vec2(1888.,546.)));
 if(edge+.027*(g-.5)<0.)discard;
 vec3 N=normalize(cross(dFdx(p),dFdy(p)));
 vec2 uv=vec2(u*19.,v*4.);vec2 q=fract(uv)-.5;
 float m=abs(q.x)+abs(q.y);float rose=length(q)+.071*cos(8.*atan(q.y,q.x));
 vec3 amber=vec3(1.,.703,.205);
 vec3 c=mix(vec3(.019,.324,.423),vec3(.039,.904,.765),.5+.42*cos(m*14.));
 if(m<.405)c=vec3(.76,.051,.081)+vec3(.168,.083,.05)*cos(rose*39.);
 if(abs(m-.424)<.021||abs(rose-.205)<.02||rose<.108)c=amber;
 if(dist<.129)c=vec3(.775,.084,.093);
 if(dist<.11)c=vec3(.035,.143,.27);
 if(abs(dist-.111)<.009||abs(dist-.017)<.008||abs(dist-.059-.024*sin(284.*u))<.007)c=amber;
 c*=.649+.47*abs(dot(N,sun))+.1*g+.08*sin(1400.*v);
 c+=vec3(.29,.181,.113)*pow(1.-abs(dot(N,normalize(eye-p))),3.);
 c+=vec3(1.,.57,.18)*exp(-abs(edge)*104.);
 gl_FragColor=vec4(c,1.);}
`;
const grainV=common+scarf+`
attribute vec2 info;varying vec4 light;
void main(){
 float r=info.x,h=fract(r*117.32),j=fract(r*718.12);float id=info.y;
 vec3 p=position;
 float arrival=born(p,id)-t+.3*(r-.5);
 float leave=t-death(p,id)+.45*(h-.5);
 float alpha=1.,size=.026+.044*j,blink=pow(max(0.,sin(213.*r+t*(7.+h*11.))),14.);
 vec3 c=vec3(1.,.452+.27*h,.079+.26*h);
 if(id==5.){p+=vec3(.68*t+sin(t*.72+j*38.),.69*sin(t*.71+h*42.)+.057*t,.7*sin(t+h*28.));alpha=.175+.48*blink;size*=.66;}else if(id==3.){
 float age=(t-6.28-h*1.57)*.41;
 p.x+=age*46.-24.;p.y+=1.34*age+sin(p.x*.61+5.*r)*.55+.47;
 alpha=smoothstep(.06,.32,age)*(1.-smoothstep(.59,1.07,age));size*=.67;
 }else if(id==4.){
 float u=mix(tail(t),head(t),h);
 float e=fract(3.*t*.08+17.1*r);
 p=silk(vec2(u,j>.5?1.:0.),t)+vec3(e*2.9,e*e*5.+sin(29.*r+t)*e,e*3.)*e;
 alpha=(1.-e)*smoothstep(9.,9.85,t)*(1.-smoothstep(12.32,13.55,t));
 }else if(leave>-.14){
 float a=smoothstep(-.14,1.43,leave);float u=max(0.,head(t)*(.58+.42*r));
 vec3 target=silk(vec2(u,h),t);
 p=mix(p,target,a)+sin(a*3.14159)*vec3(3.7*sin(r*27.+a*5.),3.+4.*h+2.*cos(11.*j+7.*a),4.*cos(8.*j+a*2.));
 alpha=1.-smoothstep(.81,1.48,leave);
 if(j>.66)c=mix(c,j>.83?vec3(.12,.95,.89):vec3(1.,.158,.064),a);
 }else{
 float a=clamp(arrival/(id==2.?1.12:2.55),0.,1.);float side=p.x>0.?1.:-1.;
 float curve=sin(a*3.14159);
 if(id==2.){p.xy+=a*vec2(4.*r-2.,-3.*h);p.z+=.52*a*j;size*=.36;}
 else{
 float phase=p.z*.29+p.x*.18+a*6.2+h*1.94;
 p.x+=a*side*(5.+11.*j)+curve*3.*sin(phase);
 p.z+=a*10.*h+curve*4.4*cos(phase);
 p.y=mix(p.y,.15+r*.67,a*a)+curve*(2.5*sin(phase)+1.4+3.1*j);
 }
 alpha=smoothstep(-.24,.04,arrival)*(1.-smoothstep(.72,1.,a));
 }
 vec4 cp=projectionMatrix*viewMatrix*vec4(p,1.);
 gl_Position=cp;gl_PointSize=clamp(H*size*(.62+1.39*blink)/cp.w,1.,H*.014);
 light=vec4(c*(.63+blink*1.65),alpha*(.54+.46*j));
 if(alpha<.012)gl_Position=vec4(2.,2.,2.,1.);}
`;
const grainF=`varying vec4 light;
void main(){vec2 a=abs(gl_PointCoord-.5)*2.;float r=dot(a,a);
 float m=exp(-r*4.3)+.33*exp(-min(a.x,a.y)*21.)*(1.-max(a.x,a.y));
 gl_FragColor=vec4(light.rgb,m*light.a);}`;
const postF=common+`
uniform sampler2D frame;varying vec2 q;
void main(){
 vec3 c=texture2D(frame,q).rgb;vec3 glow=vec3(0.);
 for(int i=1;i<=5;i++){
 vec3 b=textureLod(frame,q,float(i+1)).rgb;
 glow+=max(vec3(0.),b-vec3(.77,.655,.48))*.114;}
 c+=glow*vec3(1.,.728,.484);
 c*=1.067;c-=.035;
 c=1.-(1.-min(c,.78))*exp(-max(vec3(0.),c-.78)*4.57);
 c*=1.04-.58*dot(q-.5,q-.5);
 c+=vec3(.0,.013,.043)*(1.-c.r);
 c+=.014*(hash(gl_FragCoord.xy+fract(t*7.))-.5);
 gl_FragColor=vec4(c,1.);}
`;

function dune(x,z){
 let d=Math.max(abs(x)-17.1,abs(z)-12.8);
 let a=sin(x*.199+z*.394+1.29*sin(x*.195)),b=sin(x*.328-z*.209+1.23*sin(z*.304));
 let high=sm(19,54,d);
 return -.28+sm(-.42,5,d)*(.65+.62*a+.47*b+.22*sin(x*.64+z*.11)+high*(4.4+3.1*sin(x*.112+z*.124)+1.4*b))+.041*sin(x*.77+z*2.1)
}
function buffer(p,i){
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));if(i)g.setAttribute('info',new T.Float32BufferAttribute(i,2));return g
}
function particles(){
 let list=[],seeds=[],area=[],total=0;
 for(let i=0;i<pos.length;i+=9){
 let a=new T.Vector3().fromArray(pos,i),b=new T.Vector3().fromArray(pos,i+3),c=new T.Vector3().fromArray(pos,i+6);
 let k=data[i/3*2+1];total+=b.sub(a).cross(c.sub(a)).length()*(k===2?9:k===1?.26:1);
 area.push(total)}
 let j=0;
 for(let n=0;n<392000;n++){
 let q=total*(n+rand())/392000;while(area[j]<q)j++;
 let a=rand(),b=rand();if(a+b>1){a=1-a;b=1-b}
 for(let k=0;k<3;k++)list.push(pos[9*j+k]*a+pos[9*j+3+k]*b+pos[9*j+6+k]*(1-a-b));
 seeds.push(rand(),data[6*j+1])
 }
 for(let i=0;i<38500;i++){let x=rand()*8-4,z=14+rand()*11;list.push(x,dune(x,z)+rand()*.45,z);seeds.push(rand(),3)}
 for(let i=0;i<19400;i++){list.push(0,0,0);seeds.push(rand(),4)}
 for(let i=0;i<5200;i++){list.push(rand()*51-31,rand()**2*9+.5,rand()*34-8);seeds.push(rand(),5)}
 return buffer(list,seeds)
}
window.render=async function(W,H,times){
 const R=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 R.setSize(W,H);const gl=R.getContext(),dbg=gl.getExtension('WEBGL_debug_renderer_info');
 console.log('Native',gl.drawingBufferWidth,gl.drawingBufferHeight,dbg&&gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL));
 const world=new T.Scene(),eye=new T.PerspectiveCamera(42,W/H,.045,320),mirror=eye.clone(),lamp=new T.OrthographicCamera(-29,29,25,-25,.1,134);
 lamp.position.set(-49,32,33);lamp.lookAt(0,3,0);lamp.updateMatrixWorld();
 const vp=c=>new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);
 let sh=new T.WebGLRenderTarget(3072,3072,{depthTexture:new T.DepthTexture(3072,3072)}),
 ref=new T.WebGLRenderTarget(W/2,H/2),im=new T.WebGLRenderTarget(W,H,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,samples:2});
 let U={};for(let [k,v] of Object.entries({t:0,pass:0,H,lightVP:vp(lamp),mirrorVP:vp(mirror),eye:eye.position,shadows:null,reflection:null,frame:null}))U[k]={value:v};
 function mat(v,f,opts={}){return new T.ShaderMaterial({vertexShader:v,fragmentShader:f,uniforms:U,side:T.DoubleSide,...opts})}
 function mesh(g,m){let o=new T.Mesh(g,m);o.frustumCulled=false;world.add(o);return o}
 palace();console.log('triangles',pos.length/9);let house=mesh(buffer(pos,data),mat(vert,frag));
 let dust=new T.Points(particles(),mat(grainV,grainF,{transparent:true,blending:T.AdditiveBlending,depthWrite:false}));dust.frustumCulled=false;world.add(dust);pos=[];data=[];
 let plane=new T.PlaneGeometry(1,1,680,550),A=plane.attributes.position;
 for(let i=0;i<A.count;i++){
 let xx=A.getX(i)*2,zz=A.getY(i)*2;
 let x=xx*45+xx**5*111,z=zz*38+zz**5*(zz>0?36:139);
 A.setXYZ(i,x,dune(x,z),z)}
 let land=mesh(plane,mat(vert,sand));
 let pool=mesh(new T.PlaneGeometry(4.99,17.92).rotateX(-pi/2).translate(0,.334,2),mat(vert,water));
 let scarfObj=mesh(new T.PlaneGeometry(1.68,1,355,62).translate(.84,.5,0),mat(clothV,clothF));
 let skybox=mesh(new T.SphereGeometry(215,48,32),mat(vert,common+'varying vec3 p;void main(){gl_FragColor=vec4(sky(normalize(p-eye)),1.);}',{depthWrite:false}));skybox.renderOrder=-5;
 let post=new T.Mesh(new T.PlaneGeometry(2,2),mat('varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}',postF));post.frustumCulled=false;
 let bytes=new Uint8Array(W*H*4);
 for(let [i,t] of times.entries()){
 let a=sm(0,3.56,t),b=sm(2.07,8.94,t),c=sm(5.3,14.6,t);
 eye.position.set(-.11+.11*a-3.74*b+11.7*c,4.35-.89*a+10.13*b-1.6*c,20.61-8.44*a+35.62*b-1.42*c);
 let look=new T.Vector3(.08-1.27*b+2.29*c,4.03+.76*a+1.82*b+.44*c,-7+6*b);
 eye.fov=43+4*a-8.4*b-.4*c;eye.updateProjectionMatrix();eye.lookAt(look);eye.updateMatrixWorld();
 mirror.position.copy(eye.position);mirror.position.y=.668-eye.position.y;mirror.lookAt(look.x,.668-look.y,look.z);mirror.fov=eye.fov;mirror.updateProjectionMatrix();mirror.updateMatrixWorld();
 U.t.value=t;U.pass.value=2;U.eye.value=lamp.position;U.shadows.value=null;U.frame.value=null;U.reflection.value=null;
 pool.visible=dust.visible=land.visible=skybox.visible=scarfObj.visible=false;
 R.setRenderTarget(sh);R.render(world,lamp);
 U.pass.value=1;U.shadows.value=sh.depthTexture;U.eye.value=mirror.position;U.mirrorVP.value=vp(mirror);
 skybox.visible=true;scarfObj.visible=t>=8.94&&t<13.97;R.setRenderTarget(ref);R.render(world,mirror);
 U.reflection.value=ref.texture;U.pass.value=0;U.eye.value=eye.position;
 land.visible=pool.visible=dust.visible=true;
 R.setRenderTarget(im);R.render(world,eye);
 U.frame.value=im.texture;R.setRenderTarget(null);R.render(post,eye);
 gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
 if(gl.isContextLost()||gl.getError())throw Error('GL error');
 let reply=await fetch('/frame/'+i,{method:'POST',body:bytes});if(!reply.ok)throw Error('Frame rejected')
 }
};
