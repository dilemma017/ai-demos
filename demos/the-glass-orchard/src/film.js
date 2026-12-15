import * as T from '/three.js'
const W=Number(new URLSearchParams(location.search).get('w')),H=W*9/16
const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true,powerPreference:'high-performance'})
renderer.setSize(W,H)
const gl=renderer.getContext(),dbg=gl.getExtension('WEBGL_debug_renderer_info')
window.info=gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)+' '+gl.drawingBufferWidth+'x'+gl.drawingBufferHeight
const world=new T.Scene(),camera=new T.PerspectiveCamera(31,W/H,.018,130)
const rt=new T.WebGLRenderTarget(W,H,{samples:4}), clock={value:0},focus={value:8},macro={value:0},flash={value:0}
const {sin,cos,PI,pow,exp,sqrt}=Math,tau=2*PI,V=(...a)=>new T.Vector3(...a)
let seed=822
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function S(a,b,x){x=T.MathUtils.clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)}
const mix=(a,b,t)=>a+(b-a)*t
function group(p,x=0,y=0,z=0){let a=new T.Group();a.position.set(x,y,z);p.add(a);return a}
const gemVS=`
varying vec3 P,N; varying vec2 U; varying float D;
void main(){
 vec4 v=modelViewMatrix*vec4(position,1.);
 D=-v.z;P=v.xyz;N=normalMatrix*normal;U=uv;
 gl_Position=projectionMatrix*v;
}`
const gemFS=`
uniform vec3 dye,tip;uniform float type,cut,t,foc,macro;
varying vec3 P,N; varying vec2 U; varying float D;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
vec3 studio(vec3 r){
 vec3 l=vec3(.025,.038,.085)+vec3(.16,.3,.38)*sq(r.y+.4);
 float k=abs(r.x+.34*r.z-.11*sin(t*1.1));
 l+=vec3(.85,.96,1.)*(1.-smoothstep(.085,.115,k))*smoothstep(-.4,.15,r.y);
 l+=vec3(1.,.73,.45)*1.6*(1.-smoothstep(.024,.043,abs(r.y+.4*r.x+.36)))*smoothstep(-.5,.1,r.x);
 l+=vec3(.28,.65,1.)*.95*(1.-smoothstep(.04,.11,abs(r.y-.15*r.z-.13)))*smoothstep(.25,.55,-r.x);
 l+=vec3(1.,.83,.63)*pow(sat(dot(r,normalize(vec3(-.72,.52,.33)))),18.)*2.;
 l+=vec3(1.,.39,.45)*pow(sat(dot(r,normalize(vec3(.8,.3,-.48)))),9.);
 return l;
}
void main(){
 vec3 n=normalize(N),f=normalize(cross(dFdx(P),dFdy(P))),v=-normalize(P);
 if(dot(n,v)<0.)n=-n;
 if(dot(f,v)<0.)f=-f;
 vec3 m=normalize(mix(n,f,cut));
 float nv=sat(dot(v,m)), rim=pow(1.-nv,3.);
 vec3 R=reflect(-v,m),a=refract(-v,m,.657);
 vec3 base=mix(dye,tip,smoothstep(.03,.98,U.y));
 vec3 env=studio(R);
 float q=dot(a,vec3(5.,9.,3.))+P.x*1.3+sin(7.*a.z+t*.55+P.y*2.);
 vec3 b=reflect(a,normalize(n+vec3(.29*sin(q),.24*cos(1.7*q),.2)));
 vec3 fire=.5+.5*cos(vec3(.0,2.1,4.2)+q*2.7);
 float facets=.17+.63*sq(sin(q+2.*b.x))+.52*pow(sat(.5+.5*cos(q*3.3)),8.);
 vec3 c=base*(facets+.6*studio(b)+.26*m.y)+env*(.16+.52*rim)+rim*(base+.24);
 c+=fire*pow(abs(sin(q*1.6)),9.)*.19;
 if(type==1.){
 float edge=pow(1.-abs(sin(U.x*6.283185)),18.);
 float vein=pow(sat(1.-abs(cos(U.x*6.283185))),28.);
 c+=base*(edge*.4+vein*.42)+vec3(.36,.29,.15)*vein;
 c+=.07*base*sin(U.x*280.+U.y*15.);
 }
 if(type==2.)c=base*(.32+env*1.1+rim+.42*nv)+env*.14;
 if(type==3.)c=base*(.4+nv*.5)+env*.105+rim*.28;
 if(type==4.){
 float bands=pow(sat(1.-abs(nv-.43)),12.);
 c=base*(.57+.42*sin(m.y*6.-.4)+bands*.88+studio(b)*.33)+env*.48+vec3(1.,.66,.25)*(.6*rim+.58*pow(sat(-n.y+.28),5.));
 float rose=cos(12.*atan(n.y,n.x)+t*3.);
 float ring=length(n.xy);
 float rays=smoothstep(.15,.83,cos(ring*30.+rose*2.7-t*8.))*(1.-smoothstep(.37,.85,ring));
 c+=vec3(1.,.5,.1)*smoothstep(2.57,3.8,t)*(rays+.8*exp(-ring*6.));
 c+=vec3(1.,.74,.33)*pow(sat(dot(n,normalize(vec3(-.3,.42,1.)))),28.);
 }
 vec3 h=normalize(vec3(-.55,.65,.59));
 c+=vec3(1.,.97,.89)*pow(sat(dot(R,h)),180.)*2.;
 if(type!=3.)c=1.24*(1.-exp(-.98*c));
 if(type==1.)c=pow(max(c,vec3(0.)),vec3(1.19));
 float fog=1.-exp(-.171*max(0.,D-foc-.91));
 c=mix(c,vec3(.021,.067,.135),min(.96,fog));
 gl_FragColor=vec4(c,clamp(abs(D-foc)/max(D,.1)*(1.65+macro*.6)-.09,0.,1.));
}`
const mats=new Map()
function mat(color,tip=color,type=0,cut=.75){
 let id=[color,tip,type,cut].join()
 if(!mats.has(id)){
 const rgb=h=>new T.Color(h).convertLinearToSRGB()
 mats.set(id,new T.ShaderMaterial({side:T.DoubleSide,vertexShader:gemVS,fragmentShader:gemFS,uniforms:{dye:{value:rgb(color)},tip:{value:rgb(tip)},type:{value:type},cut:{value:cut},t:clock,foc:focus,macro}}))}
 return mats.get(id)
}
function obj(parent,geo,m,x=0,y=0,z=0,sx=1,sy=sx,sz=sx){
 const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);parent.add(o);return o
}
const round=new T.SphereGeometry(1,32,22),stone=new T.IcosahedronGeometry(1,2),bead=new T.IcosahedronGeometry(1,1)
const gold=mat(0xe6972f,0xffdc86,2,.29),jet=mat(0x020317,0x10253c,3,.02),stem=mat(0x06334e,0x269396,0,.4)
function line(p,a,b,u,w,m,n=10){
 let d=b.clone().sub(a),c=a.clone().lerp(b,.5),o=obj(p,new T.CylinderGeometry(w,u,d.length(),n),m,...c.toArray())
 o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o
}
// Closed lenticular cross sections along a cambered blade
function blade(flower=false,L=14,K=10){
 let p=[],u=[],ix=[]
 for(let i=0;i<=L;i++){
 let v=i/L, width=pow(Math.max(.00005,sin(PI*v)),flower?.55:.72)*(flower?.56+.8*v:1.12-.32*v)
 for(let j=0;j<=K;j++){
 let a=tau*j/K,x=cos(a)*width,z=sin(a)*width
 p.push(x,v,z*(flower?.28:.34)+(flower?1.12*v*v-.38*v+.47*x*x:.46*x*x+.48*v*v))
 u.push(j/K,v)
 if(i*j){let k=i*(K+1)+j;ix.push(k-K-2,k-1,k,k-K-2,k,k-K-1)}
 }}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();return g
}
const feather=blade(),petal=blade(true),small=blade(true,7,6)
const bird=group(world),body=group(bird,-.17,-.13),head=group(bird,.425,.24)
body.rotation.z=.59
const torso=new T.SphereGeometry(1,24,16)
let bp=torso.attributes.position
for(let i=0;i<bp.count;i++){let s=1+bp.getY(i)*.39;bp.setXYZ(i,bp.getX(i)*s,bp.getY(i),bp.getZ(i)*s)}
torso.computeVertexNormals()
obj(body,torso,mat(0x263097,0x06cebc),0,0,0,.42,.89,.395).rotation.z=-PI/2
obj(head,new T.IcosahedronGeometry(1,5),mat(0x124b91,0x10e2b9,0,.49),0,0,0,.416,.385,.369)
obj(body,stone,mat(0x9b195f,0xff695b),.44,-.244,0,.385,.224,.316)
const jewel=[0x6754da,0x2165f0,0x09d6e5,0x12d8a4,0xa6e565,0xffab34,0xfa406e,0xbe3197]
for(let i=0;i<8;i++){
 let x=-.635+i*.15,r=sqrt(1-(x/.89)**2)*(1+.39*x/.89)
 for(let j=0;j<20;j++){
 let a=tau*(j+.5*(i%2))/20, c=cos(a),s=sin(a),idx=c<-.2?Math.min(7,Math.floor(3+i*.69)):Math.min(4,Math.floor(i*.54))
 let h=group(body,x,.412*r*c,.385*r*s);h.rotation.x=a
 let o=obj(h,stone,mat(jewel[idx],jewel[Math.min(7,idx+1)],0,.59),0,0,0,.147,.037,.086*r)
 o.rotation.z=.18-.57*x
 }}
for(let sign of [-1,1]){
 let eye=group(head,.113,.054,sign*.339);eye.rotation.y=sign*.29
 obj(eye,new T.TorusGeometry(.098,.011,8,32),gold)
 obj(eye,round,jet,0,0,0,.097,.097,.053)
 obj(eye,round,mat(0xffffff,0xffffff,2,0),-.023,.034,sign*.048,.019)
 for(let i=0;i<5;i++){
 let o=obj(head,feather,mat(0x10acbf,0x99fbe0,1),-.012,-.035-i*.023,sign*(.353-i*.007),.023,.24+i*.024,.043)
 o.rotation.z=1.39+i*.117
 }
}
const bill=group(head,.286,-.025);bill.rotation.z=-.235
line(bill,V(),V(.26,0,0),.093,.049,jet,16)
line(bill,V(.235,0,0),V(1.195,0,0),.052,.003,mat(0x121230,0x6a3851,2,.19),16)
line(bill,V(.11,.059,.011),V(1.19,0,.003),.011,.001,gold)
const tip=group(bill,1.195)
const tail=group(body,-.63,.02)
for(let i=-4;i<=4;i++){
 let a=group(tail);a.rotation.y=i*.095;a.rotation.z=.046*i-.07
 let o=obj(a,feather,mat(jewel[3],jewel[4-Math.abs(i)],1),0,0,0,.115,.85+.089*Math.abs(i),.102)
 o.rotation.order='ZXY';o.rotation.z=PI/2;o.rotation.y=1.42
}
const wings=[]
for(let s of [-1,1]){
 let socket=group(bird,-.09,.135,s*.24),wing=group(socket)
 wings.push({s,socket,wing})
 for(let row=0;row<3;row++){
 let total=[13,11,8][row]
 for(let i=0;i<total;i++){
 let k=i/(total-1),len=[2.04,1.24,.72][row]*(1-.52*k**1.8)
 let a=group(wing,-.015*k,.09*row,.045*row*s)
 a.rotation.z=.015+k*(.74+.13*row)
 let color=[0xbafaff,0x55e8ff,0x29bdea,0x5168ff,0x8c4dea,0xd956cb,0xfa70a5,0xffbe64][Math.floor(k*7)]
 let o=obj(a,feather,mat([0x0d7099,0x0b837f,0x174b72][row],color,1,.5),0,0,0,[.101,.112,.104][row],len,.092)
 o.rotation.y=-s*(.22+.43*k)
 if(!row)line(a,V(0,.09,.003),V(0,len*.976,.047),.009,.002,mat(0xb9f9ff,0xffe3af,2,.1),6)
 }}
}
const close=group(world),wide=group(world),iris=group(world)
const blue=[0x0b258f,0x458bff,0x83efff],pink=[0x8e125c,0xfe518c,0xffbfaf],lilac=[0x561b96,0xab55ef,0xffb7e9],aqua=[0x073967,0x04acb9,0x98f6e5]
let flowers=[]
function flower(parent,x,y,z,size,palette,hi=false){
 let root=group(parent,x,y,z);root.scale.setScalar(size)
 let crown=group(root);crown.rotation.x=.43+rand()*.45;crown.rotation.z=rand()*.86-.43
 let petals=[]
 for(let row=0;row<(hi?3:2);row++){
 let total=hi?10-row:7-row
 for(let i=0;i<total;i++){
 let stem=group(crown,0,.048*row);stem.rotation.y=tau*(i+.48*row)/total
 let l=(1-row*.177)*(.925+rand()*.12)
 let o=obj(stem,hi?petal:small,mat(palette[row==2?1:0],palette[row?2:1],1,.6),0,0,.036,.305*l,l,.214*l)
 petals.push([o,1.49-row*.34+rand()*.15])
 if(hi){
 for(let j of [-1,1]){
 let a=obj(o,round,mat(palette[1],palette[2],0,.22),j*.61,.62,.49,.087,.027,.114)
 }
 }
 }}
 obj(crown,stone,gold,0,.125,0,.188,.18,.188)
 if(hi)for(let i=0;i<36;i++){
 let a=i*2.39996,r=.046+.204*sqrt(i/36),v=V(cos(a)*r,.31+rand()*.15,sin(a)*r)
 line(crown,V(0,.06,0),v,.012,.006,gold,6);obj(crown,bead,gold,...v.toArray(),.028)
 }
 let q=rand()-.5
 line(root,V(q,-4,0),V(),.042,.029,stem,7)
 for(let i=0;i<3;i++){
 let a=group(root,q*(.18+i*.105),-1.11-i*.42,0);a.rotation.y=2.4*i+q
 obj(a,small,mat(0x062555,0x089792,1),0,0,0,.21,1,.21).rotation.x=.88
 }
 function open(v){for(let [o,r] of petals)o.rotation.x=.14+(r-.14)*v}
 open(1);return {root,crown,open}
}
let main=flower(close,.865,-.894,0,1.39,pink,true)
main.crown.rotation.set(.41,0,.19)
let drop=group(close,.745,-.047,.17)
obj(drop,new T.SphereGeometry(1,72,48),mat(0xff8410,0xffc530,4,.024),0,0,0,.194,.217,.194)
for(let i=0;i<23;i++){
 let a=rand()*tau,r=.155*sqrt(rand())
 obj(drop,bead,gold,r*cos(a),r*sin(a),.068,.004+rand()*.008)
}
for(let i=0;i<34;i++){
 let x=rand()*14-7,z=-3.3-rand()*6
 flower(close,x,-2.4+rand()*(x<1.6?1.32:4.7),z,.65+rand()*.97,[blue,blue,pink,lilac][i%4])
}
flower(close,-3.56,-1.62,1.05,1.14,blue,true)
flower(close,3.54,.1,-.72,1.26,blue,true)
flower(close,2.88,-1.84,1.4,1.24,lilac)
for(let j=0;j<10;j++)for(let i=0;i<10;i++){
 let x=(i-4.35)*2.16+rand()*1.08-.54,z=4.8-j*1.52+rand()*.92
 let y=-1.85+sin(x*.55+z*.52)*.46+rand()*.72-.065*z
 let f=flower(wide,x,y,z,.72+rand()*.62,[blue,pink,lilac,blue,pink,aqua][Math.floor(rand()*6)])
 f.at=6.28+.188*(x+10)+Math.abs(z-1.6*sin(x*.53))*.118+rand()*.18
 flowers.push(f)
}
for(let j=0;j<68;j++){
 const x=rand()*46-21,y=-4.5+rand()*2.45,z=-9-rand()*7
 flower(wide,x,y,z,1.3+rand()*.82,[blue,lilac,pink][j%3])
}
let rings=[]
for(let j=0;j<8;j++){
 let ring=group(iris,0,0,-.17*j)
 let blades=[],pal=[pink,blue,lilac,aqua,pink,blue,lilac,pink][j]
 for(let i=0;i<12;i++){
 let axis=group(ring);axis.rotation.z=i*tau/12
 let a=obj(axis,petal,mat(j%2?pal[1]:pal[0],pal[2],1,.7),0,.014,0,.27,1,.25)
 blades.push(a)
 for(let s of [-1,1]){let g=obj(a,feather,gold,.46*s,.04,.49,.026,.87,.084);g.rotation.z=-s*.18}
 obj(a,stone,gold,0,.74,.74,.099,.037,.14)
 }
 rings.push({ring,blades})
}
// Optical backdrop, points of light and diffraction spikes
const vs=`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`
const bg=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms:{t:clock},vertexShader:vs,fragmentShader:`
varying vec2 v;uniform float t;
void main(){
 vec2 p=v-.5;
 float h=length((p-vec2(.24+.08*sin(.9*t),.45))*vec2(1.37,1.));
 vec3 c=vec3(.012,.029,.086)+vec3(.04,.31,.36)*exp(-h*3.)+vec3(.22,.075,.22)*exp(-length(p+vec2(.51,-.25))*3.6);
 c+=vec3(.16,.3,.38)*pow(max(0.,1.-h),5.)*(.55+.45*sin((p.x-.56*p.y)*37.+sin(14.*p.x+t*.3)));
 gl_FragColor=vec4(c,0.);
}`}))
bg.frustumCulled=false;bg.renderOrder=-999;world.add(bg)
function spriteMaterial(star){
 const c=document.createElement('canvas');c.width=c.height=256
 const ctx=c.getContext('2d'),im=ctx.createImageData(256,256)
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
 let k=(y*256+x)*4,a=Math.abs(x-127.5)/128,b=Math.abs(y-127.5)/128,r=sqrt(a*a+b*b)
 let h=star?exp(-r*9)*.8+exp(-Math.min(a,b)*144)*exp(-r*4)*2+exp(-r*r*700):(.45+.44*exp(-((r-.76)**2)*130))*(1-S(.68,.92,r))
 im.data[k]=im.data[k+1]=im.data[k+2]=255;im.data[k+3]=255*Math.min(1,h)
 }
 ctx.putImageData(im,0,0);return new T.CanvasTexture(c)
}
const shine=spriteMaterial(true),circle=spriteMaterial(false)
function point(p,x,y,z,size,col,op,map=shine){
 let m=new T.SpriteMaterial({map,color:new T.Color(col).convertLinearToSRGB(),opacity:op,blending:T.AdditiveBlending,depthWrite:false,rotation:.19})
 let a=new T.Sprite(m);a.scale.setScalar(size);a.position.set(x,y,z);p.add(a);return a
}
let dust=[],glints=[]
for(let i=0;i<225;i++){
 let big=i<85,x=rand()*35-17,y=rand()*16-7,z=big?-11-rand()*6:-rand()*9
 let a=point(world,x,y,z,big?.24+rand()*1.64:.017+rand()*.095,[0xffb76b,0x4bddff,0xfa6dcf,0x7faffc][i%4],big?.14:.55,circle)
 dust.push({a,x,y})
}
function glint(p,x,y,z,size,phase){glints.push({a:point(p,x,y,z,size,0xffefd7,1),size,phase})}
glint(head,.08,.322,.2,.77,.1);glint(body,.23,-.27,.33,.79,.38);glint(drop,-.084,.124,.138,.93,.61)
glint(tail,-.79,0,.19,.68,.92)
for(let i=0;i<100;i+=3)glint(flowers[i].crown,0,.26,.15,1.26,rand())
for(let i=0;i<8;i++)glint(main.crown.children[i].children[0],0,.95,.8,.67,rand())
let sparks=[]
for(let i=0;i<290;i++){
 let a=point(wide,0,0,0,1,i%4?0xffbe5e:0xfff9be,1,i%6?circle:shine)
 sparks.push({a,delay:rand(),phase:rand()*tau,r:.24+rand(),size:i%6?.024+rand()*.064:.2+rand()*.48})
}
for(let f of flowers){
 f.spark=point(f.crown,0,.39,.2,1.9,0xffd277,1)
 for(let i=0;i<8;i++){
 let a=tau*i/8
 obj(f.crown,bead,gold,.17*sin(a),.218,.17*cos(a),.045)
 }
}
const post=new T.Scene()
let quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({vertexShader:vs,uniforms:{img:{value:rt.texture},aspect:{value:new T.Vector2(H/W,1)},flash,macro},fragmentShader:`
varying vec2 v;uniform sampler2D img;uniform vec2 aspect;uniform float flash,macro;
void main(){
 vec2 p=v-.5;
 vec2 uv=v;
 if(macro<0.){
 vec2 a=p/aspect;
 float theta=atan(a.y,a.x);
 float k=3.14159265/6.;
 float f=abs(mod(theta+k*.5,k)-k*.5);
 uv=.5+aspect*length(a)*.844*vec2(cos(f),sin(f));
 }
 vec4 px=texture2D(img,uv);
 vec3 c=px.rgb;float r=length(p);
 vec3 glow=vec3(0.);
 vec2 q=vec2(1.,0.);
 for(int i=1;i<=16;i++){
 q=mat2(-.737,.675,-.675,-.737)*q;
 vec2 dir=aspect*q;
 vec3 b=texture2D(img,uv+dir*float(i)*.00115).rgb;
 glow+=max(vec3(0.),b-.68);
 if(px.a>.015)c+=texture2D(img,uv+dir*sqrt(float(i))*.0029*px.a).rgb;
 }
 if(px.a>.015)c/=17.;
 c+=glow*.037;
 c+=vec3(.11,.083,.05)*exp(-9.*length((p-vec2(.31,.42))/aspect));
 c=mix(vec3(dot(c,vec3(.21,.72,.07))),c,1.14);
 if(macro<0.)c+=vec3(.75,.35,.08)*exp(-length(p/aspect)*24.);
 c*=1.06-.77*r*r;
 c=mix(c,vec3(1.,.945,.799),flash*(1.-r*.13));
 gl_FragColor=vec4(c,1.);
}`}))
quad.frustumCulled=false;post.add(quad)
const pixels=new Uint8Array(W*H*4)
window.paint=async(t,movie)=>{
 clock.value=t
 const opening=t<3.96,inside=t>=3.96&&t<6.12
 close.visible=opening;wide.visible=!opening&&!inside;iris.visible=inside;bird.visible=!inside
 const approach=S(.72,2.95,t),dive=S(2.06,3.985,t),zoom=S(3.28,4.06,t),wave=S(6.12,11.9,t)
 flash.value=.97*exp(-(((t-3.96)/.105)**2))+.99*exp(-(((t-6.12)/.12)**2))
 macro.value=dive*(1-S(5.96,6.6,t))
 let phase=tau*(3.28*t+.116*sin(3.1*t)+.07*sin(6*t)+.69*S(6,11.98,t))+.18
 wings.forEach(({s,socket,wing})=>{
 socket.rotation.order='ZXY'
 socket.rotation.z=.36+.20*cos(phase)+.15*sin(phase)
 socket.rotation.x=s*(1.16-.91*cos(phase))
 wing.rotation.y=s*(.45*sin(phase)-.12)
 })
 tail.rotation.z=.08*sin(phase-.9)+.09*sin(4*t)
 if(opening){
 bird.scale.setScalar(1)
 bird.rotation.set(.05*sin(t*4),-.14*(1-approach),(.072*sin(4*t)+.04)*(1-approach))
 bird.position.set(0,0,0)
 let dest=drop.position.clone().sub(tip.getWorldPosition(V()))
 bird.position.copy(dest).add(V((-.96+.14*sin(t*4))*(1-approach)-.095,.035+(.38+.14*sin(5*t))*(1-approach)+.012*sin(6*t),0))
 drop.scale.setScalar(1+.058*sin((t-2.57)*19)*S(2.6,2.86,t))
 const look=V(mix(-.56,.745,dive),mix(.075,-.047,dive),.17*dive)
 let dist=(9.14-.5*t-4.77*dive)*(1-.83*zoom)
 camera.position.copy(look).add(V((.164-.043*t)*dist,.085*dist,dist));camera.lookAt(look);focus.value=dist
 }else if(inside){
 let f=(t-3.96)/2.16
 camera.position.set(0,0,1.1+3.4*f);camera.lookAt(0,0,0);focus.value=camera.position.z+.13;macro.value=-.68
 rings.forEach(({ring,blades},j)=>{
 let v=S(-.16+j*.07,.27+j*.08,f),size=(.355+.426*j)*(.42+.74*v)*(1+S(.73,1.1,f))
 ring.scale.setScalar(size)
 ring.rotation.z=j*.32+f*(j%2?1:-1)*.52+f*f*1.14
 for(let b of blades){b.rotation.x=-1.52*(1-v)+.29*sin(7*f+j);b.position.y=.02+.42*S(.25,.99,f)*j/7+.86*S(.81,1.16,f)}
 })
 }else{
 let u=t-6.12,fly=S(6.12,11.64,t)
 for(let {a,delay,phase:p,r,size} of sparks){
 let age=(u*.63+delay)%1,v=t-age*1.67,h=v-6.12
 let theta=p+5*age
 a.position.set(-7.3+13.3*S(6.12,11.64,v)-1.12-age*r*1.6,1.07+.32*sin(3.4*h)+.53*S(10.36,11.8,v)-.65+age*r*sin(theta)-1.38*age*age,1.2+.63*sin(2.1*h)+age*r*cos(theta))
 a.material.opacity=1.48*(1-age)*S(0,.14,age)*(.76+.24*cos(12*t+p));a.scale.setScalar(size*(1+age))
 }
 for(let f of flowers){f.spark.material.opacity=exp(-(((t-f.at-.38)/.18)**2));f.open(S(f.at,f.at+.68,t));f.crown.rotation.y=.12*sin(t+f.at)}
 bird.scale.setScalar(1.14+.33*wave)
 bird.position.set(-7.3+13.3*fly,1.07+.32*sin(3.4*u)+.53*S(10.36,11.8,t),1.2+.63*sin(2.1*u))
 bird.rotation.set(.19*sin(3.1*u),-.22*cos(2.1*u)-.13,.14*cos(3.4*u)-.09)
 let look=V(-6.52+8.74*wave,.81-.58*wave,0)
 camera.position.copy(look).add(V(2-5*wave,1.74+4.35*wave,10.36+6.78*wave));camera.lookAt(look)
 focus.value=camera.position.distanceTo(bird.position)+.28
 }
 for(let {a,x,y} of dust){a.position.x=x+.48*sin(t*.4+y);a.position.y=y+.58*sin(x+t*.65);a.visible=!inside}
 for(let {a,size,phase:p} of glints){let h=Math.max(0,cos(t*3.86+tau*p))**17;a.material.opacity=.98*h;a.scale.setScalar(size*(.82+h));a.visible=h>.01}
 renderer.setRenderTarget(rt);renderer.render(world,camera)
 renderer.setRenderTarget(null);renderer.render(post,camera)
 if(gl.isContextLost())throw Error('context lost')
 if(!movie)return renderer.domElement.toDataURL()
 gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
 await fetch('/pixels',{method:'POST',body:pixels})
}
