import {RoundedBoxGeometry} from '../node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js'
import * as T from '../node_modules/three/build/three.module.js'
const W=+new URLSearchParams(location.search).get('w'),H=W*9/16, gl=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'})
gl.setSize(W,H);document.body.appendChild(gl.domElement)
const ctx=gl.getContext(),info=ctx.getExtension('WEBGL_debug_renderer_info')
if(info) console.log(ctx.getParameter(info.UNMASKED_RENDERER_WEBGL))
const scene=new T.Scene(),cam=new T.PerspectiveCamera(48,16/9,.11,1400),mirror=cam.clone()
const V=(...a)=>new T.Vector3(...a),M=()=>new T.Matrix4(),{cos,sin,PI,abs,max,min,sqrt}=Math,tau=PI*2
let seed=471;function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const pick=a=>a[Math.floor(rnd()*a.length)],cl=x=>max(0,min(1,x)),sm=x=>cl(x)**2*(3-2*cl(x)),mix=(x,y,t)=>x+(y-x)*t
const base=(p,x,y,z)=>M().makeBasis(x,y,z).setPosition(p),move=(x,y,z)=>M().makeTranslation(x,y,z),rot=a=>M().makeRotationZ(a),yaw=a=>M().makeRotationY(a),roll=a=>M().makeRotationX(a)
const R=119,L=tau*R,B=30
function frame(s,h=0,z=0){
 const a=s/R,b=PI*(sm((s-282)/(L-390))+sm((s-L-282)/(L-390)))
 return yaw(a).multiply(move(0,0,R)).multiply(roll(b)).multiply(move(0,h,z))
}
function point(m){return V().setFromMatrixPosition(m)}
const RT=(w,h,samples=0)=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,samples})
const world=RT(W,H,4),ref=RT(W/2,H/2),glow=RT(W/2,H/2)
glow.texture.generateMipmaps=true;glow.texture.minFilter=T.LinearMipMapLinearFilter
const U={time:{value:0},flip:{value:0},wide:{value:0},refl:{value:null},eye:{value:V()},head:{value:V()},res:{value:new T.Vector2(W,H)}}
const noise=`
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
`
let mat=new T.ShaderMaterial({uniforms:U,vertexShader:`
attribute vec4 paint;
varying vec4 C;varying vec3 N,P,Q,D;varying vec2 v;
void main(){
 mat4 m=modelMatrix*instanceMatrix;N=normalize(mat3(m)*normal);P=(m*vec4(position,1)).xyz;
 D=vec3(length(m[0].xyz),length(m[1].xyz),length(m[2].xyz));Q=position*D;C=paint;v=uv;
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`,fragmentShader:noise+`
varying vec4 C;varying vec3 N,P,Q,D;varying vec2 v;
uniform float time,flip,wide;uniform vec3 head;uniform vec2 res;uniform sampler2D refl;
void main(){
 if(flip>.5&&P.y<.793)discard;
 vec3 E=cameraPosition-P;float d=length(E);E/=d;
 vec3 n=normalize(N),r=reflect(-E,n);float f=pow(1.-abs(dot(E,n)),3.);
 float k=C.w,light=.57+.38*max(0.,dot(n,normalize(vec3(-.5,1.,.2))))+.17*n.z;
 vec3 col=C.xyz*light+vec3(.038,.084,.14)*f;
 float dist=distance(P,head), pool=exp(-dist*.27);
 float spec=pow(max(0.,dot(r,normalize(vec3(.4,.8,-.4)))),18.);
 if(k<.5)col+=spec*vec3(.15,.26,.4)+pool*vec3(.14,.08,.05);
 else if(k<1.5)col=C.xyz;
 else if(k<2.5){
 // Office windows. Coordinates in architectural units on each facade.
 float w=abs(Q.x)<D.x*.49999?D.x:D.z;
 vec2 grid=vec2(floor(w/.88),floor(D.y/1.26));vec2 uv=v*grid;
 vec2 id=floor(uv)+vec2(0.,floor(P.y*.72)*step(D.y,1.42));vec2 q=fract(uv);
 float h=hash(id+floor(D.xy*9.)),strip=hash(vec2(id.y,D.x)),b=hash(floor(id/vec2(3,1))+D.zy);
 float lit=step(.49,h*.46+strip*.32+b*.22);
 float mask=step(.08,q.x)*step(.23,q.y)*step(q.y,.87)*step(q.x,.94);
 vec3 tint=mix(vec3(.21,.64,1.),vec3(1.,.61,.28),step(.5,b));
 tint=mix(tint,vec3(.88,.96,1.),step(.83,h));
 vec3 glass=vec3(.045,.11,.21)+.085*strip+f*vec3(.10,.19,.25);
 glass+=tint*lit*(.24+.74*h)*(.58+.42*q.y)*mix(.42,1.,step(.19,hash(floor(uv*vec2(4,2)))));
 float far= smoothstep(.35,1.3,length(fwidth(uv)));
 col=mix(col,glass,mask*.94);col=mix(col,C.rgb*.8+vec3(.10,.11,.125),far*.78);
 col*=.6+.4*v.y;
 if(abs(Q.y)>.49999*D.y)col=C.xyz*1.25;
 }
 else if(k<3.5){
 vec2 p=P.xz;
 float grit=hash(floor(p*95.)),wet=noise(p*2.)+.5*noise(p*6.);
 col+=vec3(.012,.026,.043)*wet+.035*grit;
 if(flip<.5&&abs(P.y-.785)<.022&&wide<.2){
 vec2 u=gl_FragCoord.xy/res;float w=(noise(p*vec2(8,33))-.5)*.021+.003*grit;
 vec3 rr=texture2D(refl,vec2(u.x,1.-u.y)+vec2(w*.26,w)).rgb;
 col+=rr*(.36+.44*f)*(.36+.51*wet)*(1.-smoothstep(4.6,6.3,time));
 }
 col+=pool*vec3(.67,.3,.06);
 }
 else if(k<4.5){
 col=C.rgb*(light+.23)+spec*.7+vec3(.22,.37,.59)*f;
 col+=vec3(.28,.11,.07)*pow(.5+.5*sin(P.x*.6+P.z*.15),6.);
 }
 else if(k<5.5){
 // backlit enamel advertising panels
 vec2 q=v-.5;
 float disc=length(q*vec2(1.,1.43));
 float wave=sin(q.x*13.+time*1.5+q.y*2.)*.042;
 float bars=step(.57,fract((q.y+wave)*13.))*step(q.y,.0);
 float mark=step(disc,.36)*(1.-bars);
 if(C.b>1.3){
 vec2 a=q*2.;
 mark=step(abs(length(a)-.61),.043)+step(abs(length(a-vec2(.26*sin(time),.26*cos(time)))-.26),.03);
 }else if(C.g>1.){
 mark=step(abs(q.y-.12*sin(q.x*16.+time)),.036)+step(abs(q.y-.12*sin(q.x*16.+time)-.14),.027)+step(abs(q.y-.12*sin(q.x*16.+time)+.14),.027);
 }
 col=C.rgb*(.063+mark*.8)+vec3(.13,.01,.1)+.09*(1.-v.y);
 }
 else if(k<6.5){
 col=C.rgb*(.76+.3*v.y)+vec3(.3,.51,.73)*f;
 }
 else if(k<7.5)col=C.rgb*(.65+.35*cos(time*4.+P.x*.14));
 else {
 float theta=mod(atan(P.x,P.z)-.38+6.283185,6.283185);
 float a=clamp((time-10.58)*1.08,0.,6.4);
 float delta=min(theta,6.283185-theta);
 float lit=1.-smoothstep(a-.27,a,delta);
 float crest=exp(-abs(delta-a+.14)*8.);
 col=C.rgb*(.64+.24*lit)+lit*vec3(1.46,.38,.04)+vec3(2.5,1.56,.31)*crest;
 if(P.y< -1.&&abs(C.b-1.01)<.04)col+=lit*vec3(.12,.22,.93);
 }
 float mist=(1.-exp(-d*mix(.0095,.00077,wide)));
 vec3 haze=mix(vec3(.07,.14,.266),vec3(.208,.14,.27),.5+.5*E.x);
 col=mix(col,haze,mist*.91);
 gl_FragColor=vec4(col,1.);
}`})
let batch=[],root=M(),geo=new T.BoxGeometry()
function box(x,y,z,a,b,c,color,k=0,r=null){
 let m=root.clone().multiply(move(x,y,z));if(r)m.multiply(r)
 batch.push([m.scale(V(a,b,c)),...color,k])
}
function flush(parent=scene,g=geo){
 let geom=g.clone(),obj=new T.InstancedMesh(geom,mat,batch.length),arr=[]
 batch.forEach(([m,...c],i)=>{obj.setMatrixAt(i,m);arr.push(...c)})
 geom.setAttribute('paint',new T.InstancedBufferAttribute(new Float32Array(arr),4));obj.frustumCulled=false;parent.add(obj);batch=[];return obj
}
const ink=[.045,.055,.095],alloy=[.22,.31,.405],silver=[.61,.72,.8],mint=[.12,1.43,1.8],amber=[1.93,.78,.19],pink=[1.65,.095,.46],ivory=[1.61,1.37,.94],violet=[.68,.22,1.46],red=[.84,.022,.042],cream=[.99,.79,.43],navy=[.07,.14,.23]
const neon=[mint,amber,pink,violet,ivory]
function beam(a,b,w,h,c,k=0,up=V(0,1,0)){
 let x=b.clone().sub(a).normalize(),z=V().crossVectors(x,up).normalize(),y=V().crossVectors(z,x)
 root=base(a.clone().lerp(b,.5),x,y,z);box(0,0,0,a.distanceTo(b)+.012,h,w,c,k)
}
// Ribbon slabs, curbs, express lanes, double-sided waterfront.
function ribbon(s,h,z,ds,w,th,c,k){
 let a=frame(s,h,z),b=frame(s+ds,h,z)
 beam(point(a),point(b),w,th,c,k,V(0,1,0).transformDirection(a))
}
for(let i=0;i<600;i++){
 let s=i*L/600-110,ds=L/600
 root=frame(s+ds/2);box(0,0,0,ds*1.27,1.42,60,ink)
 for(let z of [-29.8,29.8]){
 box(0,0,z,ds*1.28,1.85,.56,alloy);box(0,0,z+Math.sign(z)*.3,ds*1.28,.72,.19,[.025,.61,1.01],8)
 }
}
for(let i=0;i<1200;i++){
 let s=i*L/600-110,ds=L/600
 root=frame(s+ds/2,-.01); // deck top y=.76
 box(0,.745,0,ds*1.27,.1,59,ink,3)
 for(let z of [-8,8]){
 if(i%3!==0)box(0,.82,z,ds*.96,.02,.10,cream)
 box(0,.83,z+Math.sign(z)*2.6,ds*1.15,.095,.18,alloy)
 }
 for(let z of [-5,5])box(0,.82,z,ds*1.08,.06,.33,z>0?[.06,.71,1.12]:[1.13,.37,.05],8)
 if(i%4===0)for(let z of [-29,29])box(0,.93,z,.66,.23,.22,i%24?ivory:pink,1)
}

function building(w,h,d,facing,hero=false){
 let paint=pick([navy,[.18,.135,.21],[.155,.205,.28],[.15,.235,.275],ink]),lit=pick(neon)
 box(0,h/2,0,w,h,d,paint,2)
 for(let z of [-1,1])for(let x of [-1,1]){
 box(x*(w/2-.14),h*.5,z*d/2,.27,h,.24,alloy)
 if(rnd()<.28)box(x*(w/2-.13),h*.55,z*(d/2+.14),.12,h*.88,.09,lit,1)
 }
 for(let y of [1,h-.6,h])box(0,y,0,w+.34,.23,d+.36,alloy)
 if(rnd()<.66)box(0,h-.3,0,w+.16,.135,d+.16,lit,1)
 box(0,h+.66,0,w*.71,1.3,d*.67,paint)
 box(-w*.14,h+1.5,0,w*.24,.65,d*.48,alloy)
 if(h>12){
 box(w*.21,h+2.35,0,.13,4.7,.13,alloy)
 box(w*.21,h+4.7,0,.19,.29,.19,pink,7)
 }
 if(hero||rnd()<.33){
 let sz=min(6,h*.8,w*.67),z=facing*(d*.5+.28)
 box(0,sz*.64+2,z,sz,.99*sz, .35,ink)
 box(0,sz*.64+2,z+facing*.2,sz*.97,.95*sz,.08,lit,5)
 for(let j=0;j<5;j++)box(w*.41,2+j*.82,z,.36,.48,.4,j%2?pink:mint,1)
 box(0,1.55,z,w*.94,.22,.93,lit,1)
 }
}
for(let i=0;i<132;i++){
 let s=i*L/66-110,main=s<110
 for(let side of [-1,1])for(let row=0;row<2;row++){
 if(main&&side===1&&s>-76&&s<102)continue
 if(main&&side===-1&&s>25&&s<80&&row===0)continue
 if(i%5===3&&row===0)continue
 root=frame(s,.8,(15.8+9.3*row)*side)
 let h=(5+rnd()**2*(row?37:21))*(main?1.18:.82)*(1.-.73*sm((s%L-315)/120)*sm((650-s%L)/94))
 building(7+rnd()*2.2,h,6.6+rnd()*1.7,-side,main&&!row)
 }
 if(i%5===3){
 for(let j=-9;j<=9;j++){
 root=frame(s,.82,j*1.76)
 box(0,0,0,.12,.02,1.04,silver)
 if(abs(j)<=6)for(let x of [-3.6,3.6])box(x,.015,0,1.43,.03,.69,silver)
 }
 }
}
// street furniture
for(let s=-100;s<100;s+=9){
 root=frame(s,.8,-10.8)
 box(0,2.52,0,.107,5.04,.107,alloy);box(0,5,1.06,.14,.12,2.21,alloy)
 box(0,4.9,1.76,.29,.09,1.15,ivory,1)
 box(0,2.73,.09,.61,1.36,.18,navy)
 box(0,2.73,.2,.53,1.26,.08,pick(neon),5)
}
// stepped landmark, with guide track cantilevered off its west curtain wall
// Tunnel entrances keep the inward traffic lane under the tower.
for(let s of [26.9,82.1]){
 root=frame(s,.8,-7.55)
 box(0,1.32,0,.62,2.64,6.53,ink)
 box(0,2.72,0,1.32,.19,6.66,amber,1)
 for(let z of [-3.34,3.34])box(0,1.33,z,1.3,2.65,.18,alloy)
}
for(let s of [32.5,43.5,54.5,65.5,76.5]){
 root=frame(s,.8,-5.7)
 let sign=Math.sign(54.5-s),end=abs(s-54.5)>20
 for(let j=0;j<30;j++){
 let y=j*1.39+.695
 let cut=end?11.8-sqrt(max(0,11.8**2-max(0,y-29.6)**2)):0
 if(cut>10.9)continue
 let x=sign*cut/2,w=11.42-cut
 box(x,y,0,w,1.39,18,navy,2)
 box(x,y+.66,0,w+.12,.105,18.42,alloy)
 if(j%6===0)box(x,y+.55,0,w+.19,.093,18.55,j===24?pink:mint,1)
 for(let a of [-1,1])box(x+a*(w/2-.23),y,9.25,.25,1.39,.35,ink)
 }
 if(!end){
 box(0,41.8,0,11.61,.3,18.73,alloy)
 for(let j of [-4,-2,0,2,4]){
 box(j,42.11,3.28,.13,.48,.12,ink)
 box(j,42.4,3.28,.18,.18,.18,mint,1)
 box(j,41.98,-1.92,.05,.024,10,navy)
 }
 box(0,41.81,9.39,11.61,.123,.14,amber,1)
 for(let q of [-3,0,3]){
 box(q,42.57,-6,2.4,1.7,3.8,navy)
 box(q,43.48,-6,2.12,.19,3.6,silver)
 for(let a=-4;a<=4;a++)box(q+.23*a,43.6,-6,.12,.08,3.24,ink)
 }
 }
}
flush()
const start=-62,arc=12*PI/2
function route(u){
 let s,h,z=0,a=0
 if(u<0){s=14+u;h=1.07;z=3.45*sin(u*.089)*sm(-u/17)}
 else if(u<arc){a=u/12;s=14+12*sin(a);h=1.07+12*(1-cos(a))}
 else if(u<arc+18){s=26;h=13.07+u-arc;a=PI/2}
 else if(u<2*arc+18){a=PI/2-(u-arc-18)/12;s=38-12*sin(a);h=31.07+12*cos(a)}
 else {
 let q=u-2*arc-18
 if(q<33){s=38+q;h=43.07}
 else if(q<33+arc){a=-(q-33)/12;s=71-12*sin(a);h=31.07+12*cos(a)}
 else if(q<51+arc){a=-PI/2;s=83;h=31.07-(q-33-arc)}
 else if(q<51+2*arc){a=-PI/2+(q-51-arc)/12;s=95+12*sin(a);h=13.07-12*cos(a)}
 else {s=95+q-51-2*arc;h=1.07}
 }
 return frame(s,h,z).multiply(rot(a))
}
function track(u){
 let m=route(u),x=point(route(u+.01)).sub(point(route(u-.01))).normalize(),up=V(0,1,0).transformDirection(m),z=V().crossVectors(x,up).normalize()
 return base(point(m),x,V().crossVectors(z,x),z)
}
for(let u=-115;u<153;u+=.34){
 let m=track(u),b=track(u+.34)
 for(let z of [-.79,.79]){
 let local=v=>V(0,0,z).applyMatrix4(v)
 beam(local(m),local(b),.145,.135,silver,4,V(0,1,0).transformDirection(m))
 }
 root=m; box(0,-.17,0,.4,.18,2.36,alloy)
 if(Math.round(u/.34)%2===0)box(0,-.077,0,.21,.12,2.6,ink)
 if(u>0&&u<143){
 for(let z of [-1.23,1.23])box(0,-.19,z,.39,.093,.076,amber,1)
 if(Math.round(u/.34)%6===0)box(0,-.99,0,.3,1.72,1.68,alloy)
 }
}
for(let s=105;s<2*L-101;s+=1.2){
 for(let z of [-.79,.79])ribbon(s,1.07,z,1.2,.135,.11,silver,4)
 ribbon(s,.9,0,1.2,2.36,.16,alloy,0)
}
flush()
// Continuous cars travelling across the twist
const cars=[]
for(let j=0;j<96;j++){
 let side=j%2?1:-1,z=side*(j%4<2?6.6:9.33),s=j*L*2/96-92
 root=M()
 let c=pick([cream,red,navy,alloy,silver])
 box(0,.37,0,2.76,.51,1.21,c,4);box(-.16,.76,0,1.59,.48,1.08,ink,4)
 box(-.17,1.02,0,1.51,.1,1.11,c,4)
 for(let k of [-1,1]){
 box(1.39,.4,k*.42,.065,.17,.29,ivory,1)
 box(-1.39,.41,k*.42,.065,.17,.28,pink,1)
 for(let x of [-.89,.89])box(x,.23,k*.55,.43,.45,.2,ink)
 }
 cars.push({obj:flush(),s,z,side})
}
// Streamlined streetcar
const tram=new T.Group();scene.add(tram)
root=M()
const carmine=[.65,.006,.014],warm=[1.14,.716,.31]
box(0,.53,0,8.35,.48,2.34,ink)
for(let x of [-2.64,2.64])for(let z of [-1.12,1.12])box(x,.49,z*.74,1.62,.27,.12,ink)
flush(tram)
 box(0,1.097,0,8.48,1.06,2.62,red,4)
flush(tram,new RoundedBoxGeometry(1,1,1,4,.083))
box(0,2.01,0,7.97,1.74,1.36,warm,6)
box(0,3.11,0,8.61,.39,2.68,red,4)
box(0,3.35,0,8.36,.16,2.51,carmine,4)
box(0,3.47,0,7.99,.13,2.24,alloy,4)
for(let side of [-1,1]){
 let z=side*1.32
 for(let x of [-4.18,-3.22,-2.16,-1.08,0,1.08,2.16,3.22,4.18]){
 box(x,2.25,z,.112,1.37,.1,red,4)
 box(x,2.25,z-.065*side,.174,1.37,.047,ink)
 }
 for(let x of [-3.7,3.7]){
 box(x,1.15,z,.86,1.12,.08,carmine,4)
 box(x,1.78,z,.043,2.38,.13,alloy)
 }
 for(let y of [.76,1.57,2.91,3.23])box(0,y,z,8.51,.056,.091,y<2?cream:silver,4)
 box(0,1.38,z,8.47,.077,.055,cream,4)
 box(0,2.69,z,8.48,.036,.046,alloy)
 box(0,2.83,z-.21*side,8.37,.081,.099,ivory,1)
 for(let x=-3;x<=3;x+=.87){
 box(x,2.22,side*.88,.028,1.31,.028,cream)
 if(rnd()<.79){
 let y=1.97+rnd()*.33
 box(x+.26,y-.49,side*.94,.43,.67,.33,pick([ink,navy,alloy]))
 for(let q of [-1,1])box(x+.26+.206*q,y-.481,side*.94,.12,.52,.17,navy,0,rot(q*.116))
 flush(tram,new RoundedBoxGeometry(1,1,1,2,.079));box(x+.26,y,side*.94,.29,.34,.29,[.29,.125,.064])
 box(x+.26,y+.106,side*.95,.329,.21,.32,ink);flush(tram,new T.SphereGeometry(.5,14,9))
 }
 }
 let x=side*4.25
 for(let a of [-1,1]){
 box(x,2.24,a*1.22,.13,1.41,.19,red,4)
 box(x,1.04,a*.83,.18,.38,.38,ink)
 box(x+side*.12,1.04,a*.83,.1,.25,.25,side>0?[3.5,2.8,1.5]:pink,1)
 box(x,2.24,a*.58,.07,1.21,1.03,[.13,.24,.31],6)
 box(x+side*.064,2.21,a*.61,.035,.038,.72,ink,0,roll(.61*a))
 }
 box(x,2.21,0,.125,1.35,.083,ink)
 box(x,3.05,0,.22,.42,1.33,ink)
 box(x+side*.12,3.05,0,.022,.23,1.11,amber,1)
 box(x,1.48,0,.13,.076,2.6,cream)
 box(x,.65,0,.39,.19,2.53,alloy)
 box(x,.49,0,.37,.11,2.34,ink)
 box(2.66*side,3.63,0,1.48,.28,1.66,ink)
 for(let j=-4;j<=4;j++)box(2.66*side+j*.16,3.78,0,.093,.058,1.41,alloy)
 for(let y of [3.91,4.53])for(let a of [-1,1])
 box(a*.57,y,side*.39,1.33,.072,.076,ink,0,rot((y<4?-1:1)*a*.49))
}
flush(tram)
 for(let side of [-1,1]){
 for(let x of [-3.02,-2.25,2.25,3.02]){
 box(x,.34,side*.97,.67,.67,.16,ink)
 box(x,.34,side*1.062,.42,.42,.052,alloy)
 box(x,.34,side*1.094,.19,.19,.064,ink)
 }
 for(let a of [-1,1]){
 box(a*4.415,1.04,side*.83,.14,.4,.4,silver)
 box(a*4.48,1.04,side*.83,.09,.295,.295,a===1?[3.5,2.8,1.5]:pink,1)
 }
 box(0,1.1,side*1.342,.43,.43,.035,cream)
 box(0,1.1,side*1.368,.31,.31,.035,carmine)
 }
flush(tram,new T.SphereGeometry(.5,20,12))
for(let side of [-1,1]){
 for(let x of [-3.02,-2.25,2.25,3.02]){
 box(x,.34,side*1.136,.34,.083,.051,alloy)
 }
 for(let x of [-3.64,3.64]){
 box(x,1.39,side*1.38,.08,.28,.06,cream)
 box(x,.654,side*1.38,.94,.096,.18,ink)
 }
 for(let i=0;i<6;i++)box(3.83-i*.125,.951,side*1.366,.063,.17,.025,ink)
}
box(0,4.87,0,.17,.09,2.05,silver)
flush(tram)

// Starfield and cold moonlight
const sky=new T.Mesh(new T.SphereGeometry(1020,48,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:U,vertexShader:`
varying vec3 dir;
void main(){dir=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}
`,fragmentShader:noise+`
varying vec3 dir;uniform float wide;
void main(){
 vec3 n=normalize(dir);vec2 p=n.xy*4.+n.z;
 float cloud=noise(p)+.52*noise(p*2.7)+.24*noise(p*6.3)+.125*noise(p*15.);
 float band=exp(-abs(n.y+.24+.28*n.x)*4.);
 vec3 sky=vec3(.014,.028,.083)+band*(.43+.64*cloud)*vec3(.17,.34,.48)+pow(cloud*.68,3.)*vec3(.055,.078,.164);
 sky+=vec3(.34,.107,.166)*exp(-abs(n.y+.1)*5.);
 for(int i=0;i<3;i++){
 vec2 uv=p*(43.+float(i)*29.);float h=hash(floor(uv));
 sky+=vec3(.6,.81,1.)*smoothstep(.989,1.,h)*exp(-length(fract(uv)-.5)*12.)*2.;
 }
 gl_FragColor=vec4(sky,1.);
}`}))
sky.frustumCulled=false;sky.renderOrder=-2;scene.add(sky)
const screen=new T.OrthographicCamera(-1,1,1,-1,0,1)
function pass(body,uniforms){
 return new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{...U,...uniforms},depthTest:false,depthWrite:false,vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:noise+`varying vec2 u;uniform sampler2D pic,bloom;uniform float time,wide;uniform vec2 res;`+body}))
}
const bright=pass(`void main(){vec3 c=texture2D(pic,u).rgb;gl_FragColor=vec4(max(c-.57,0.),1.);}`,{pic:{value:world.texture}})
const final=pass(`
vec3 blur(float lod){
 vec2 a=exp2(lod)/res;
 return (textureLod(bloom,u+a,lod).rgb+textureLod(bloom,u-a,lod).rgb+textureLod(bloom,u+vec2(-a.x,a.y),lod).rgb+textureLod(bloom,u+vec2(a.x,-a.y),lod).rgb)*.25;
}
void main(){
 vec2 q=u-.5;vec3 c=texture2D(pic,u).rgb;
 c+=.31*blur(1.)+.42*blur(3.)+.55*blur(5.)+(.72+.47*wide)*blur(6.);
 for(int i=0;i<2;i++){
 float j=float(i);
 vec2 p=vec2(u.x-.12*u.y,u.y+time*(.97+j*.68))*vec2(235.+j*82.,12.);
 p.y+=hash(vec2(floor(p.x),j))*93.;
 float drop=step(.887,hash(floor(p)))*exp(-abs(fract(p.x)-.5)*19.)*max(0.,1.-abs(fract(p.y)-.5)*9.);
 c+=vec3(.55,.78,.97)*drop*(1.-wide)*.53;
 }
 c=(c-.116)*1.13+.099;
 c=mix(c,1.-.26*exp(-max(c-.74,0.)/.26),step(.74,c));
 c*=1.05-.57*dot(q,q);
 c+=(hash(gl_FragCoord.xy+time)-.5)*.021;
 gl_FragColor=vec4(c,1.);
}`,{pic:{value:world.texture},bloom:{value:glow.texture}})
function position(t){
 let u=start-14+t*15-((t>8.5)?(t-8.5)*7*sm((t-8.5)/2.3):0)
 let m=track(u),p=point(m),dir=V(1,0,0).transformDirection(m),up=V(0,1,0).transformDirection(m)
 let car=m.clone()
 let next=point(track(u+2.64)),prev=point(track(u-2.64))
 car.setPosition(next.lerp(prev,.5).addScaledVector(up,.04))
 car.decompose(tram.position,tram.quaternion,tram.scale)
 U.head.value.copy(V(4.5,1,0).applyMatrix4(car))
 for(let a of cars){
 let s=a.s+t*9*a.side
 if(s>2*L-110)s-=2*L
 if(s< -110)s+=2*L
 let cm=frame(s,.82,a.z).multiply(yaw(a.side===1?0:PI))
 cm.decompose(a.obj.position,a.obj.quaternion,a.obj.scale)
 a.obj.visible=!(s>27&&s<82&&a.side===-1)
 }
 let turn=sm((t-1.6)/3.35),climb=sm((t-4)/2.5),crest=sm((t-7)/2.2),pull=sm((t-8.19)/6.80)
 let local=frame(14,0),x=V(1,0,0).transformDirection(local),z=V(0,0,1).transformDirection(local)
 let view=V(9.7-10.7*turn,4.4+1.6*sin(t*1.1),9.2+4*turn).applyMatrix4(m)
 let side=p.clone().addScaledVector(x,-5.7-6.2*climb+11*crest).addScaledVector(z,14+4*climb+6*crest)
 side.y+=5.5+4*crest
 let target=p.clone().addScaledVector(up,1.84).addScaledVector(dir,.72)
 cam.position.copy(view.lerp(side,sm((t-3.1)/1.92)))
 cam.up.copy(V(0,1,0).lerp(up,.36*climb*(1-crest)))
 let far=V(102-228*pull,86+56*pull,348-11*pull)
 let k=(Math.exp(2.62*pull)-1)/(Math.exp(2.62)-1)
 cam.position.lerp(far,k)
 target.lerp(V(0,-2,0),sm((t-9.42)/5.46))
 cam.up.lerp(V(-.198,1,.05),pull)
 cam.lookAt(target)
 cam.fov=43+6*climb-7*pull;cam.updateProjectionMatrix()
 U.wide.value=sm((t-8.38)/4.5);U.time.value=t
 if(t<6.45){
 mirror.position.copy(cam.position);mirror.position.y=1.57-cam.position.y
 target.y=1.57-target.y;mirror.up.copy(cam.up);mirror.up.y*=-1;mirror.up.negate()
 mirror.lookAt(target);mirror.fov=cam.fov;mirror.updateProjectionMatrix()
 U.flip.value=1;U.refl.value=null;gl.setRenderTarget(ref);gl.render(scene,mirror);U.flip.value=0;U.refl.value=ref.texture
 }else U.refl.value=null
 gl.setRenderTarget(world);gl.render(scene,cam)
 gl.setRenderTarget(glow);gl.render(bright,screen)
 gl.setRenderTarget(null);gl.render(final,screen)
}
window.take=i=>{position(i/60);if(ctx.isContextLost()||gl.domElement.width!==W||gl.domElement.height!==H)throw Error('invalid framebuffer');return gl.domElement.toDataURL('image/jpeg',.992).split(',')[1]}
