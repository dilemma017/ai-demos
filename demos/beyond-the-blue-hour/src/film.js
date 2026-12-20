import * as T from './three.module.js';
const {sin,cos,PI,abs,pow,sqrt,exp,floor,max,min}=Math, TAU=2*PI,V=T.Vector3;
let seed=334137; const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296), clamp=x=>max(0,min(1,x)),sm=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const scene=new T.Scene(),camera=new T.PerspectiveCamera(56,16/9,.06,1900);
const bytes=new Uint8Array(512*512*4);for(let i=0;i<bytes.length;i++)bytes[i]=rand()*256;
let tex=new T.DataTexture(bytes,512,512);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
const U={time:{value:0},sun:{value:0},noiseMap:{value:tex},resolution:{value:new T.Vector2()}};
const common=`
uniform float time,sun;
uniform vec2 resolution;
uniform sampler2D noiseMap;
const vec3 ice=vec3(.38,.76,1.25),gold=vec3(1.33,.68,.24);
float sq(float x){return x*x;}
float sat(float v){return clamp(v,0.,1.);}
vec4 nv(vec2 p){return texture2D(noiseMap,(p+.5)/512.);}
float n(vec2 p){return nv(p).r;}
const mat2 M=mat2(1.65,1.21,-1.21,1.65);
float fb(vec2 p){
 float v=.48*n(p);p=M*p+24.;v+=.26*n(p);p=M*p;v+=.14*n(p);p=M*p;v+=.075*n(p);p=M*p;v+=.045*n(p);return v;
}
float rise(){return smoothstep(5.,13.7,time);}
vec2 amber(){return vec2(.298-.031*rise(),-.088+.428*rise());}
vec3 sunDir(){return normalize(vec3(amber(),-1.));}
vec2 blue(){return vec2(-.274+.009*time/14.,.423+.014*sin(.24*time));}
vec3 ray(vec2 q){return normalize(vec3(q,-1.));}
varying vec3 wp;
`;
const world=`varying vec3 wp;
void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`;
function shader(frag,vert=world,options={}){return new T.ShaderMaterial({uniforms:U,vertexShader:vert,fragmentShader:common+frag,...options})}
function mesh(g,m,parent=scene){let o=new T.Mesh(g,m);parent.add(o);return o}
const sky=shader(`
vec3 disk(vec2 q,vec2 c,float r,float t,vec3 cold,vec3 hot){
 vec2 p=(q-c)/r;float d=length(p),a=atan(p.y,p.x);
 vec2 dir=p/max(.0001,d);
 vec2 w=dir*6.8+vec2(.31*t,0.);
 float l=fb(w*2.+fb(w)*3.+vec2(.19*t,-.26*t));
 float stream=fb(dir*49.+vec2(l*3.,d*3.-.72*t));
 float off=max(0.,d-1.);
 vec3 col=cold*(.32*exp(-off*2.7)+(.74*l+.19)*exp(-17.*off)+.12*exp(-off*.62));
 if(d>1.8)return col;
 float flare=pow(sat((l-.23)*1.8),3.)*(.25+.8*stream);
 float rim=d-1.-(.009+.093*flare)*(stream*1.7+.3);
 col+=mix(cold,hot,stream*.5)*(1.08+flare*2.1)*exp(-abs(rim)*58.)*stream;
 col+=cold*exp(-off*7.)*pow(stream,3.)*2.5;
 // A filament curls off the limb and settles back into the corona.
 if(d>0.97){
  vec2 local=mat2(.798,-.603,.603,.798)*p;
  vec2 loop=local-vec2(.965,.07);
  float span=.205+.052*cos(t*.81);
  float bend=length(loop*vec2(1.34,.83))-.019*sin(atan(loop.y,loop.x)*4.+t);
  float arch=abs(bend-span+.027*(l-.5));
  col+=smoothstep(.97,1.02,d)*(cold+.23*hot)*(.31+stream)*(.79*exp(-arch*126.)+.23*exp(-arch*25.));
 }
 if(d<1.005){
  float z=sqrt(max(0.,1.-d*d));
  vec2 uv=p/(z+.84)*2.+vec2(t*.038,-t*.023);
  vec2 flow=vec2(fb(uv*3.1+t*.079),fb(uv*3.1+17.-t*.086));
  vec2 u=uv*7.+flow*2.2;
  float b=fb(u+vec2(.16*t,.04*t));
  float veins=fb(uv*32.+flow*7.+b*4.-.3*t);
  float cells=abs(n(uv*119.+flow*10.+veins*3.+t*.26)-.5);
  float hotline=1.-smoothstep(.0,.11,abs(veins-.54+.35*(b-.48)));
  float bright=sat((b-.24)*1.13+veins*.54+.24*cells-.17);
  vec3 body=mix(cold*.48,hot,bright*bright*1.37)*(.69+bright*.68);
  body+=hot*(.42*hotline*bright+pow(veins,6.)*1.9+.68*pow(1.-z,3.));
  body+=cold*(.16+cells*.34);
  col=mix(col,body+col*.25,1.-smoothstep(.996,1.003,d));
 }
 return col;
}
vec3 stars(vec2 p,float scale,float amount){
 vec2 f=fract(p*scale)-.5;vec4 k=nv(floor(p*scale));
 f-=(k.xy-.5)*.75;
 float sz=.019+.032*k.g;
 return mix(vec3(.48,.62,1.),vec3(1.,.79,.58),k.a)*step(.953,k.z)*amount*exp(-dot(f,f)/(sz*sz));
}
vec3 bridge(vec2 q){
 vec2 a=blue()+vec2(.155,-.041),b=amber()+vec2(-.105,.017);
 float u=(q.x-a.x)/(b.x-a.x);
 if(u<-.12||u>1.14)return vec3(0.);
 float v=q.y-mix(a.y,b.y,u)-.065*sin(5.3*u)-.015*sin(11.*u-time*.82);
 float width=.045+.103*sq(2.*u-1.);
 float y=v/width;
 float phase=14.*u-time*2.35;
 float side=smoothstep(-.12,.13,u)*(1.-smoothstep(.89,1.14,u));
 float cloud=fb(vec2(u*6.-time*1.42,y*1.3+sin(phase)));
 float base=exp(-abs(y)*.78)*(.52+cloud);
 vec3 tint=mix(vec3(.12,.58,1.6),vec3(1.65,.43,.073),smoothstep(.19,.89,u));
 vec3 col=tint*base*.54;
 for(int i=0;i<11;i++){
  float fi=float(i);
  float r=.255+.103*fi;
  float ph=phase+fi*2.4+.22*sin(u*13.+fi+time);
  float w=y-r*sin(ph)-.33*(cloud-.5);
  float grain=textureLod(noiseMap,vec2(u*29.-time*(4.+fi*.19),fi*19.+w*1.45)/512.,0.).b;
  float power=(.68+.54*cos(ph))*(.36+grain*.93);
  col+=(tint+vec3(.48,.45,.39))*(exp(-abs(w)*17.)+.23*exp(-abs(w)*4.))*power;
 }
 return col*side*smoothstep(4.3,8.6,time);
}
void main(){
 vec3 rd=normalize(wp-cameraPosition);
 vec2 q=rd.xy/max(.01,-rd.z);float h=max(.0,q.y);
 float haze=exp(-h*4.);
 vec3 col=mix(vec3(.008,.025,.072),vec3(.185,.39,.61),haze);
 float gas=fb(q*5.+fb(q*7.+time*.008)*2.);
 col+=gas*gas*vec3(.069,.099,.18)+stars(q,52.,1.55)+stars(q,119.,.71);
 col+=disk(q,blue(),.214,time,vec3(.029,.288,1.05),vec3(1.03,1.83,2.1));
 col+=disk(q,amber(),.158,time*.87+4.,vec3(1.37,.148,.003),vec3(2.55,1.67,.53))*(.27+.73*smoothstep(5.,9.2,time));
 col+=bridge(q);
 col+=sun*vec3(.74,.37,.11)*haze;
 gl_FragColor=vec4(col,1.);
}`,world,{side:T.BackSide,depthWrite:false});
mesh(new T.SphereGeometry(1300,48,32),sky).renderOrder=12;
function noise(x,z){
 const i=floor(x),j=floor(z),a=sm(0,1,x-i),b=sm(0,1,z-j);
 function get(i,j){return bytes[((i&511)+512*(j&511))*4]/255-.5}
 return (1-b)*((1-a)*get(i,j)+a*get(i+1,j))+b*((1-a)*get(i,j+1)+a*get(i+1,j+1))
}
function mountain(k,D,points){
 const nx=970,nz=184,pos=[],idx=[];
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
  const x=(i/nx-.5)*2.65,z=j/nz, u=x+.19*(z-.64)+.056*noise(x*5,z*3+k*8), ridge=.63+.22*noise(x*6.4,k*8);
  let y=-.6;
  for(let [center,h,slope] of points)y=max(y,h-abs(u-center)*slope);
  y-=abs(z-ridge)*.62;
  let a=u*9+43*k,b=z*4.8+3*k,amp=.114;
  for(let o=0;o<7;o++){
    y+=amp*(.31-abs(noise(a,b)) *1.8);
    let tmp=a;a=a*2.02+b*.32;b=b*2.09-tmp*.18;amp*=.541
  }
  pos.push(x*D,7+D*y,8-D*(.53+.74*z));
  if(i&&j){let o=j*(nx+1)+i;idx.push(o-nx-2,o-nx-1,o,o-nx-2,o,o-1)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
 const mat=shader(`
 varying vec3 norm;
 void main(){
  vec3 N=normalize(norm),dir=normalize(wp-cameraPosition);
  vec2 q=dir.xy/max(.01,-dir.z);
  float dist=length(wp-cameraPosition);
  vec2 uv=vec2(wp.x+.41*wp.z,wp.y+.65*wp.z)*180./${D.toFixed(1)};
  float fine=fb(uv*3.1),f=fb(uv*.43);
  float bed=fb(vec2(uv.x*1.1,uv.y*5.+uv.x*2.4));
  float height=(wp.y-6.)/${D.toFixed(1)};
  float snow=smoothstep(.35,.52,N.y+.46*(f-.5)+.57*(fine-.5)+.28*(bed-.5)+.51*height);
  float grain=.53+.34*f+.42*bed+.37*(fine-.5);
  float lit=sat(dot(N,normalize(vec3(-.72,.47,-.31)))+.19);
  vec3 rock=vec3(.039,.075,.132)*(.53+.81*N.y);
  vec3 color=mix(rock,vec3(.19,.376,.558),snow)*grain;
  color+=ice*lit*grain*(snow*.59+.094);
  float wash=smoothstep(.005,.21,.92*sun+height+.115*q.x-.423+.058*f);
  float direct=sat(dot(N,normalize(vec3(.81,.37,-.35)))+.13);
  color=mix(color,color*vec3(.72,.61,.58)+gold*(.021+snow*.14+direct*(.28+1.36*snow))*grain,wash);
  float fog=clamp(1.-exp(-dist*.00117)+.29*exp(-max(0.,q.y+.074)*10.),.01,.71);
  vec3 mist=mix(vec3(.228,.43,.65),vec3(.96,.53,.26),sun*.79);
  float ray=dot(q-amber(),vec2(.89,-.455));
  float shaft=sun*.29*exp(-abs(q.x-amber().x)*2.65)*smoothstep(.16,.61,fb(vec2(ray*31.,time*.24)));
  color=mix(color,mist,fog)+gold*shaft;
  color+=gold*sun*exp(-length(q-amber())*6.)*.55;
  gl_FragColor=vec4(color,1.);
 }`,`varying vec3 wp,norm;void main(){norm=normal;wp=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`);
 mesh(g,mat)
}
mountain(1,590,[[-.94,.39,.66],[-.64,.31,.81],[-.35,.193,1.03],[-.16,.145,.83],[.01,.151,.92],[.2,.121,.8],[.44,.274,1.17],[.68,.37,.93],[.94,.26,.9]]);
mountain(2,285,[[-.83,.41,.8],[-.55,.29,.88],[-.285,.12,.66],[-.09,.053,.68],[.28,.105,.69],[.51,.218,.76],[.71,.42,.93]]);
mountain(3,132,[[-.86,.41,.72],[-.52,.141,.68],[-.29,.043,.66],[.04,-.093,.75],[.45,.12,.68],[.67,.253,.73],[.94,.42,.77]]);
mountain(4,61,[[-.66,.214,.73],[-.48,.126,.77],[-.24,-.078,.46],[.38,-.035,.68],[.72,.23,.84]]);
const fogMat=shader(`
 void main(){
  vec2 u=(wp.xz+vec2(-time*1.26,time*.38))*.046;
  float v=fb(u+fb(u*2.));
  float depth=length(wp-cameraPosition);
  float alpha=smoothstep(.24,.74,v)*smoothstep(0.,60.,depth-25.)*(1.-smoothstep(190.,510.,depth));
  gl_FragColor=vec4(mix(vec3(.25,.49,.74),vec3(1.,.62,.35),sun)*(.5+v*.63),alpha*.61);
 }`,world,{transparent:true,side:T.DoubleSide,depthWrite:false});
for(let i=0;i<4;i++){let p=mesh(new T.PlaneGeometry(900,480),fogMat);p.rotation.x=-PI/2;p.position.set(0,-17+i*4.2,-246);p.renderOrder=i+20}
const metal=shader(`
 varying vec3 norm,paint;
 varying float type;
 void main(){
  vec3 N=normalize(norm),V=normalize(cameraPosition-wp),R=reflect(-V,N);
  if(dot(N,V)<0.)N=-N;
  vec2 uv=vec2(wp.x+wp.z*.718,wp.y+wp.z*.537);
  float defects=fb(uv*17.);
  float scratch=n(uv*vec2(12.,417.));
  float frost=smoothstep(.72,1.08,N.y+defects*.42-.21+.075*sin(wp.x*2.));
  float grain=.8+.24*defects+.13*scratch;
  vec3 base=paint*grain;
  vec3 lamp=vec3(-2.,1.4,1.)-wp;
  vec3 b=ray(blue()),a=sunDir();
  float occ=.48+.52*smoothstep(-3.,8.,wp.y);
  float blueLight=sat(dot(N,b))*.85+.33*sat(N.y)+.08;
  float redLight=sat(dot(N,a))+.23*sat(N.y);
  float warm=exp(-length(lamp)*.36)*sat(dot(normalize(lamp),N));
  float edge=pow(1.-sat(dot(N,V)),3.);
  vec3 fill=vec3(.08,.14,.23)+vec3(.56,.29,.12)*sat(dot(N,normalize(vec3(-.6,.02,.7))))*.46;
  vec3 col=base*(fill+ice*blueLight+gold*(redLight*sun+warm*1.35))*occ;
  float rb=length(R-b),rg=length(R-a);
  vec3 spec=ice*(.085*exp(-rb)+exp(-rb*rb*7.)*.66+1.36*(1.-smoothstep(.15,.26,rb)));
  spec+=gold*sun*(.14*exp(-rg)+exp(-rg*rg*7.)*.49+1.85*(1.-smoothstep(.105,.18,rg)));
  spec+=vec3(.91,.48,.21)*(.034+exp(-sq(R.y+.17)*82.)*.47)*sat(R.z);
  spec+=vec3(.36,.6,.77)*exp(-sq(R.y-.12)*26.)*(.25+.75*sat(-R.z));
  spec+=vec3(.03,.095,.17)*sat(R.y);
  float seam=abs(fract(wp.y*.48)-.5);
  if(type<.5)col*=.71+.29*smoothstep(.0,.015,seam);
  col+=spec*mix(vec3(.32+edge*.61),paint*1.23,step(1.5,type))*grain*occ;
  col+=edge*mix(ice,gold,sun)*.093;
  if(type<1.5)col=mix(col,(ice*.44+gold*sun*.65)*grain*(.67+.55*defects),frost*step(-1.,wp.y));
  float ao=.59+.41*smoothstep(-.4,2.1,wp.y);
  col*=ao;
  if(type>2.5)col=paint*(1.55+sin(time*2.+wp.z)*.04);
  vec2 q=-V.xy/max(.01,V.z);
  float dist=length(wp-cameraPosition);
  col+=dist*.0026*mix(ice,gold,sun);
  col+=gold*sun*.38*exp(-length(q-amber())*7.);
  gl_FragColor=vec4(col,1.);
 }`,`attribute vec3 tint;attribute float mode; varying float type;varying vec3 wp,norm,paint;
 void main(){type=mode;paint=tint;norm=mat3(modelMatrix)*normal;wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,{side:T.DoubleSide});
const zinc=[.154,.218,.268],iron=[.056,.087,.116],black=[.024,.034,.05],brass=[.865,.398,.129],copper=[.754,.219,.069],red=[.64,.073,.021],enamel=[.024,.359,.395],lamp=[2.5,1.07,.26],white=[.72,.808,.804],led=[.24,1.48,2.1];
const boxGeo=new T.BoxGeometry(),unit=new V(0,1,0),quat=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z)),v=p=>new V(...p);
function assembly(build){
 const xyz=[],normal=[],tint=[],mode=[],index=[];
 function part(g,color,p=[0,0,0],rot=quat(0,0,0),scale=[1,1,1],kind=(color===lamp||color===led?3:color===brass||color===copper?2:1)){
  const start=xyz.length/3,mat=new T.Matrix4().compose(v(p),rot,v(scale)),nm=new T.Matrix3().getNormalMatrix(mat),q=new V(),a=g.attributes;
  for(let i=0;i<a.position.count;i++){
   q.fromBufferAttribute(a.position,i).applyMatrix4(mat);xyz.push(q.x,q.y,q.z);
   q.fromBufferAttribute(a.normal,i).applyNormalMatrix(nm);normal.push(q.x,q.y,q.z);tint.push(...color);mode.push(kind);
  }
  for(let i=0;i<g.index.count;i++)index.push(start+g.index.array[i])
 }
 function box(p,s,c,r){part(boxGeo,c,p,r,s)}
 function bar(a,b,r,c,segments=12,r2=r){
  let A=v(a),B=v(b),D=B.clone().sub(A);
  part(new T.CylinderGeometry(r2,r,D.length(),segments),c,A.lerp(B,.5).toArray(),new T.Quaternion().setFromUnitVectors(unit,D.normalize()))
 }
 function ring(p,r,t,c,rot=quat(0,0,0),arc=TAU){part(new T.TorusGeometry(r,t,10,Math.ceil(112*arc/TAU),arc),c,p,rot)}
 build({part,box,bar,ring});
 let geo=new T.BufferGeometry();
 for(let [key,arr,k] of [['position',xyz,3],['normal',normal,3],['tint',tint,3],['mode',mode,1]])geo.setAttribute(key,new T.Float32BufferAttribute(arr,k));
 geo.setIndex(index);return mesh(geo,metal)
}
const domes=[-1,1].map(s=>assembly(({part,box,bar,ring})=>{
 function ball(a,b,r){return [s*r*cos(a),r*sin(a)*cos(b),-r*sin(a)*sin(b)]}
 for(let i=0;i<10;i++)for(let j=0;j<20;j++){
  const p=[],ind=[];
  for(let l=0;l<=5;l++)for(let m=0;m<=5;m++){
   let a=(i+.004+m*.1984)*PI/20,b=(j+.004+l*.1984)*PI/20-PI/2;
   p.push(...ball(a,b,15.92));let h=l*6+m;if(m*l)ind.push(h-7,h-1,h,h-7,h,h-6)
  }
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ind);g.computeVertexNormals();
  part(g,[.086,.132,.197].map(x=>x*(.79+.41*rand())),undefined,undefined,undefined,0)
 }
 for(let i=1;i<=10;i++){
  const a=i*PI/20;
  for(let j=0;j<40;j++){
   let b=j*PI/40-PI/2,c=b+PI/40;
   bar(ball(a,b,15.87),ball(a,c,15.87),i===10?.33:.116,zinc,8);
   if(i===10){
    const P=(u,r,x)=>[s*x,r*cos(u),-r*sin(u)];
    for(let x of [.03,.64]){
     bar(P(b,15.24,x),P(c,15.24,x),.117,iron);
     bar(P(b,15.2,x),P(c,15.91,x),.066,zinc)
    }
    bar(P(b,15.08,.04),P(c,15.08,.04),.048,brass);
    if(j%3===0)bar(P(b+.004,15.0,0),P(c-.014,15.0,0),.043,lamp);
    bar(P(b,15.82,-.24),P(b,15.19,-.24),.114,red);
   }
   if(j%2===0)bar(ball(a,b,15.81),ball(a-PI/20,b,15.81),.083,iron)
  }
 }
}));
function rail(box,bar,x0,x1,y,z){
 box([(x0+x1)/2,y-.12,z+.67],[x1-x0,.22,1.52],iron);
 box([(x0+x1)/2,y-.05,z],[x1-x0,.135,.09],red);
 for(let x=x0;x<=x1;x+=1.38){
  box([x,y+.56,z],[.079,1.17,.094],enamel);box([x,y+.104,z],[.15,.22,.16],zinc);
  box([x,y+1.08,z],[.14,.095,.14],brass);
  bar([x,y-.16,z],[x,y-1.6,z+1.28],.075,zinc)
 }
 for(let h of [.48,1.145]){
  bar([x0,y+h,z],[x1,y+h,z],h>1?.061:.034,enamel,20);
  for(let x=x0+.25;x<x1;x+=2.76)bar([x,y+h,z],[x+.094,y+h,z],h>1?.069:.04,brass,24)
 }
}
assembly(({box,bar,ring,part})=>{
 part(new T.CylinderGeometry(16.03,16.03,3.8,144,1,true),iron,[0,-1.89,0]);
 for(let i=0;i<120;i++){
  const a=TAU*i/120,x=sin(a)*15.8,z=cos(a)*15.8;
  box([x,-1.55,z],[.18,3.12,.21],zinc,quat(0,a,0));
  if(i%4===0)box([x,-.21,z],[1.07,.043,.33],lamp,quat(0,a,0))
 }
 bar([0,-3.3,0],[0,-2.86,0],16,iron,120);
 rail(box,bar,-12,10,.21,8.52);
 for(let z of [-8.7,-9.6])rail(box,bar,-12,12,-.72,z);
 for(let i=-11;i<12;i++){
  bar([i,-2.62,-8.7],[i+1,-.81,-8.7],.08,zinc);
  bar([i,-2.62,-8.7],[i-1,-.81,-8.7],.08,iron);
  if(i%3===0)box([i,-.44,-8.59],[.8,.055,.06],lamp)
 }
 for(let s of [-1,1]){
  for(let h of [-.42,2.43]){
   let x=s*(h>1?10:6.5);
   box([x,h-.15,0],[1.76,.29,18],iron);
   for(let z=-9;z<9;z+=1.5){
    box([x-s*.8,h+.5,z],[.07,1.05,.08],zinc);
    box([x,h-.2,z],[2,.36,.15],zinc);
    bar([x-s*.71,h-.23,z],[x+s*.78,h-1.8,z],.085,zinc);
    box([x-s*.94,h-.11,z],[.09,.075,.54],lamp)
   }
   for(let y of [.48,1.05])bar([x-s*.8,h+y,-9],[x-s*.8,h+y,9],.055,red)
  }
 }
 for(let [y,r,c] of [[-2.7,3.8,zinc],[-1.95,3.4,black],[-1.7,3.35,copper],[-1.55,3.24,iron],[-1.43,3.21,lamp],[-.21,3.12,zinc],[.05,3.24,iron],[.16,3.25,brass]]){
  bar([0,y-(c===lamp?.046:c===brass?.11:c===copper?.14:1.04),0],[0,y,0],r,c,88)
 }
});
const cradle=assembly(({box,bar})=>{
 bar([-2.03,4,0],[2.03,4,0],.592,black,64);
 for(let s of [-1,1]){
  box([s*1.85,1.99,0],[.64,4.24,1.65],enamel);
  box([s*2.19,2.05,0],[.06,3.78,1.14],iron);
  for(let i=0;i<12;i++)box([s*2.23,.66+i*.153,0],[.05,.063,.87],zinc);
  for(let [x,r,c] of [[1.87,1.16,iron],[2.25,1.07,brass],[2.36,.98,black],[2.39,.74,zinc],[2.45,.4,copper]]){
   bar([s*(x-.54),4,0],[s*x,4,0],r,c,68)
  }
  for(let i=0;i<24;i++)bar([s*2.3,4+.86*cos(i*PI/12),.86*sin(i*PI/12)],[s*2.414,4+.86*cos(i*PI/12),.86*sin(i*PI/12)],.045,brass,6)
 }
});
const scope=assembly(({box,bar,ring,part})=>{
 const tube=(a,b,r,c,r2=r)=>bar([0,0,a],[0,0,b],r,c,96,r2);
 tube(-7.4,-5.7,1.42,enamel);tube(-5.7,3.8,1.14,copper,.86);tube(-.98,.98,1.29,iron);tube(3.8,4.46,.92,zinc,.56);tube(4.4,5.13,.53,black);tube(5.1,5.56,.36,brass);
 tube(5.56,5.65,.354,black);tube(5.65,5.69,.294,enamel);
 tube(5.69,5.706,.233,black);ring([0,0,5.711],.234,.019,brass);
 tube(5.706,5.72,.181,[.025,.18,.29]);ring([0,0,5.723],.167,.009,led);
 for(let i=0;i<48;i++){
  let a=i*TAU/48;
  bar([.54*cos(a),.54*sin(a),4.63],[.54*cos(a),.54*sin(a),4.91],.026,zinc,6)
 }
 for(let z of [1.38,2.85,3.15])ring([0,0,z],1.026,.028,copper);

 for(let [z,r] of [[-7.37,1.43],[-7.12,1.43],[-5.86,1.43],[-5.7,1.42],[-5.32,1.18],[-3.4,1.14],[-1.28,1.07],[-.92,1.3],[.85,1.3],[1.3,1.03],[2.98,.99],[3.73,.98],[4.47,.56],[5,.53]]){
  tube(z-.054,z+.054,r+.037,brass);ring([0,0,z-.074],r,.037,black);
  if(r>1.25)for(let i=0;i<36;i++){let a=TAU*i/36;bar([r*cos(a),r*sin(a),z],[(r+.073)*cos(a),(r+.073)*sin(a),z],.042,zinc,6)}
 }
 for(let i=0;i<18;i++){
  const a=i*TAU/18,X=cos(a),Y=sin(a);
  bar([X*1.216,Y*1.216,-5.73],[X*1.06,Y*1.06,-.96],.052,i%3===0?brass:iron);
  bar([X*1.05,Y*1.05,.97],[X*.969,Y*.969,3.7],.047,i%3===0?brass:iron);
  for(let z of [-5.12,-3.37,-1.37,1.32,2.95])box([X*(1.056-z*.031),Y*(1.056-z*.031),z],[.159,.154,.139],zinc,quat(0,0,a))
 }
 for(let s of [-1,1]){
  let x=s*1.161;
  bar([x,.69,-5.6],[x,.69,3.96],.139,copper,32);
  for(let i=0;i<9;i++)bar([x,.69,-5.36+i*1.12],[x,.69,-5.22+i*1.12],.172,brass,24);
  for(let i=0;i<3;i++){
   let curve=new T.CatmullRomCurve3([[x,.69,3.91],[x,.69,4.27+i*.15],[x*.85,.51,4.68+i*.22],[x*.4,.26,4.79+i*.18]].map(v));
   part(new T.TubeGeometry(curve,24,.048,12),i===1?black:copper)
  }
 }
 for(let z of [1.32,3.07])box([0,1.15,z],[.34,.74,.24],iron);
 bar([0,1.51,-.47],[0,1.51,3.71],.195,enamel,36);for(let z of [-.47,1.32,3.07,3.65])bar([0,1.51,z],[0,1.51,z+.145],.224,brass,36)
});
barLens();
function barLens(){
 const g=new T.SphereGeometry(1,48,24);
 const lens=mesh(g,shader(`
 void main(){vec3 col=vec3(.012,.036,.048)+.038*ice;gl_FragColor=vec4(col,1.);}
 `),scope);
 lens.position.set(0,1.51,3.82);lens.scale.set(.18,.18,.086)
}
scope.position.set(0,4,0);
const snowGeo=new T.BufferGeometry(),dots=[];
for(let i=0;i<3650;i++)dots.push(rand()*68-34,rand()*37-9,rand()*50-45);
snowGeo.setAttribute('position',new T.Float32BufferAttribute(dots,3));
const snow=new T.Points(snowGeo,shader(`
 varying float alpha;
 void main(){
  vec2 p=gl_PointCoord-.5;
  float a=exp(-dot(p,p)*14.);
  gl_FragColor=vec4(mix(vec3(.64,.85,1.),vec3(1.,.84,.53),sun),a*alpha);
 }`,`
 uniform float time;
 uniform vec2 resolution;
 varying float alpha;
 void main(){
  vec3 p=position;
  p.x+=sin(p.y*.77+time*.84)+time*.58;p.y+=.36*cos(p.z+time*.93)-time*.468;
  vec4 mv=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*mv;
  gl_PointSize=clamp(69./max(.1,-mv.z),2.,12.)*resolution.y/1080.;
  alpha=(.35+.32*sin(p.x*14.+time))*(1.-smoothstep(27.,49.,-mv.z));
 }`,{transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
snow.renderOrder=31;scene.add(snow);
const screen=new T.Scene(), flat=new T.OrthographicCamera(-1,1,1,-1,0,1);
U.img={value:null};
mesh(new T.PlaneGeometry(2,2),shader(`
 uniform sampler2D img;
 vec3 src(vec2 uv,float lod){return textureLod(img,uv,lod).rgb;}
 void main(){
  vec2 uv=gl_FragCoord.xy/resolution;
  float bias=log2(resolution.x/1920.);
  vec3 c=src(uv,0.);
  vec3 glow=vec3(0.);
  for(int i=0;i<5;i++){
   float lod=float(i)*1.41+2.42+bias;
   vec2 r=vec2(.55*exp2(lod))/resolution;
   glow+=(src(uv+vec2(r.x,r.y),lod)+src(uv+vec2(r.x,-r.y),lod)+src(uv+vec2(-r.x,r.y),lod)+src(uv-vec2(r.x,r.y),lod))*.25;
  }
  c=c*.919+glow*.048;
  c*=1.11-.72*dot(uv-.5,uv-.5);
  c=pow(max(vec3(0.),c-.026),vec3(1.16));
  c=1.-exp(-c*1.36);
  c=pow(c,vec3(.84));
  c+=.008*(n(gl_FragCoord.xy+floor(time*60.)*19.)-.5);
  gl_FragColor=vec4(c,1.);
 }`,`void main(){gl_Position=vec4(position.xy,0.,1.);}`),screen);
let renderer,target,gl,pix;
window.init=(W,H)=>{
 const canvas=document.querySelector('canvas');renderer=new T.WebGLRenderer({canvas,antialias:false,preserveDrawingBuffer:true});renderer.setSize(W,H);
 gl=renderer.getContext();const ext=gl.getExtension('WEBGL_debug_renderer_info');console.log(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL));
 U.resolution.value.set(W,H);
 target=new T.WebGLRenderTarget(W,H,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter,samples:4});
 U.img.value=target.texture;pix=new Uint8Array(W*H*4)
};
window.draw=async t=>{
 U.time.value=t;U.sun.value=sm(7.92,12.73,t);
 let k=sm(-1.6,11.7,t),lift=sm(-1.37,10.96,t),approach=sm(-2,14.4,t),pan=sm(-1,9.96,t);
 let gap=1.52+13.18*sm(-1.78,10.4,t);
 domes[0].position.x=-gap;domes[1].position.x=gap;
 camera.position.set(-5.78+7.61*k,1.19+7.63*lift+.37*approach,11.32-3.68*approach);
 camera.rotation.set(.251-.057*pan+.011*sin(t*.4),-.422*(1-pan),-.038*(1-k),'YXZ');
 scope.rotation.set(.283+.132*sm(.2,7.4,t),.107+.144*sm(0,8.4,t),0,'YXZ');
 cradle.rotation.y=scope.rotation.y;
 renderer.setRenderTarget(target);renderer.render(scene,camera);
 renderer.setRenderTarget(null);renderer.render(screen,flat);
 gl.readPixels(0,0,pix.length/4/U.resolution.value.y,U.resolution.value.y,gl.RGBA,gl.UNSIGNED_BYTE,pix);
 if(gl.isContextLost()||gl.getError())throw Error('GPU readback failure');
 const res=await fetch('/pixels',{method:'POST',body:pix});if(!res.ok)throw Error('encoder');
};
