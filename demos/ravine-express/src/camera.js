const glass=shader(`
vec2 a=(v-.5)*vec2(1.7778,1.);float r=length(a);
float fog=exp(-pow(abs(t-7.26)*6.,2.))*.92;
float sun=exp(-length(a-vec2(.31,.135))*4.)*warm;
float glint=0.;
for(int i=0;i<2;i++){
vec2 p=a*(i==0?9.:17.);p.y+=.18*t;
vec2 id=floor(p);float n1=hash(id);vec2 q=fract(p)-.2-.6*vec2(n1,hash(id+8.));q.x*=1.24;
float rad=.207*n1;float d=length(q);if(n1>.64)glint+=smoothstep(.0,.033,rad-d)*(.04+.39*pow(max(0.,q.y/rad),3.)+.32*exp(-length(q+vec2(.03,.086))*37.));}
float dr=glint*(.035+.965*smoothstep(7.06,7.23,t)*(1.-smoothstep(7.4,9.3,t)));
float vig=.315*smoothstep(.43,1.09,r);
float f=fog*(.64+.48*fb(a*6.+t*11.));float A=vig+dr+f+sun*.26;
vec3 c=(vec3(.074,.042,.118)*vig+vec3(1.,.992,.921)*dr+vec3(.87,.968,.959)*f+vec3(1.,.797,.344)*sun*.26)/max(A,.001);
gl_FragColor=vec4(c,min(A,1.));`,true)
glass.depthTest=false;glass.vertexShader='varying vec3 wp;varying vec2 v;void main(){wp=position;v=uv;gl_Position=vec4(position.xy,0.,1.);}'
const overlay=obj(scene,new T.PlaneGeometry(2,2),glass);overlay.renderOrder=100;overlay.frustumCulled=false
function render(t){
let s=t*20,p=pos(s),dir=pos(s+1).sub(pos(s-1)).normalize(),yaw=-atan2(dir.x,-dir.z),pitch=Math.asin(dir.y)
let bank= Math.atan(-(center(s+4)-2*center(s)+center(s-4))*1.35)*(.91-.68*bell(123,21,s)-.36*bell(0,35,s))+.042*sin(3*t)
plane.position.copy(p);plane.rotation.set(pitch,yaw,bank,'YXZ')
shade.position.set(p.x,.038,p.z);shade.rotation.y=yaw;shade.visible=s<147
wave(t);time.value=t;let a=warm.value=sm(6.88,7.79,t)
scene.fog.density=mix(.023,.0057,a);scene.fog.color.copy(C(0xb7d2ce)).lerp(C(0xffdebc),a)
ambient.intensity=1.47+a*.31;sun.intensity=(2.42+.41*a)*(1-.68*bell(6.56,.33,t))
rim.intensity=1.5+.62*a;sun.position.copy(p).add(V(-9,15,4));sun.target.position.copy(p);rim.position.copy(p).add(V(7,5,-12));rim.target.position.copy(p)
let target=p.clone()
if(t<2.8){
let u=t/2.8,b=-.68-1.79*u,d=9.65-2.95*sin(PI*u)
camera.position.copy(p).add(V(d*sin(b),1.02-.47*sin(PI*u)+2.21*sm(.56,1,u),-d*cos(b)).applyQuaternion(plane.quaternion))
target.y+=.24;target.z-=.18
camera.fov=45;camera.lookAt(target);camera.rotateZ(.56*bank+.038*sin(2*t))
}else{
let out=sm(7.3,12.7,t),trail=9.02+2.6*bell(3,1,t)+out*7.9+5.25*sm(12,14,t),q=pos(s-trail)
q.x+=2.66*bell(3.12,.93,t)-1.32*bell(5.1,.61,t)+out*4.85*sin((t-8)*.89)
q.y+=1.13+3.85*bell(3,.82,t)+1.55*bell(6,.57,t)+out*(3.25+3.3*sin(t*.71))+3.7*sm(12,14,t)
camera.position.copy(q)
target.x+=dir.x*1.52;target.y+=.62+a*1.45;target.z-=1.4
camera.fov=54+5*bell(6.8,.67,t)-5*out;camera.lookAt(target);camera.rotateZ(bank*.35+.064*sin(2*t))
}
camera.updateProjectionMatrix();sky.position.copy(camera.position)
for(let [o,y,i] of balloons){o.position.y=y+.25*(t-8)+.37*sin(i+t*.63);o.rotation.z=.036*sin(i+t*.82);o.rotation.y=i+t*.034}
for(let [o,y,i] of spray){o.position.y=y+.28*sin(3*t+i)}
mist(t);renderer.render(scene,camera)
}
window.draw=t=>{render(t);return renderer.domElement.toDataURL('image/jpeg',.965)}

const flecks=new T.BufferGeometry(),dots=new Float32Array(1500*3),spec=[]
for(let i=0;i<1500;i++)spec.push([rr(-1,1),R(),rr(-1,1),R()])
flecks.setAttribute('position',new T.BufferAttribute(dots,3))
const beads=new T.Points(flecks,new T.PointsMaterial({color:0xfffce4,transparent:true,opacity:.48,map:shadowTexture,size:.109,depthWrite:false,blending:T.AdditiveBlending}))
beads.frustumCulled=false;beads.renderOrder=5;scene.add(beads)
function mist(t){
for(let i=0;i<spec.length;i++){
let [x,y,z,k]=spec[i],h=(y+t*(1.8+.7*k))%1
if(i<880){dots[3*i]=gateX+x*(9+1.6*h);dots[3*i+1]=1+7*h*(1-h)*(1+k);dots[3*i+2]=-134+z*2.7+h*4.6}
else {let s=94+z*36;dots[3*i]=center(s)+x*7.9;dots[3*i+1]=.093+(y+t*.8)%1*.42;dots[3*i+2]=-s}
}flecks.attributes.position.needsUpdate=true
}
window.check=()=>{
let near={};let records=[]
for(let [name,l] of [['rocks',stone],['branches',needles],['leaves',leaf]]){
for(let [,m] of l.list){let p=V().setFromMatrixPosition(m),r=V().setFromMatrixScale(m)
if(-p.z<0||-p.z>183||abs(p.x-center(-p.z))>6+r.x||abs(p.y-height(-p.z))>5+r.y)continue
records.push([name,p,m.clone().invert()])}}
let closest=99
for(let f=0;f<840;f++){
let t=f/60,s=t*20,dir=pos(s+1).sub(pos(s-1)).normalize(),yaw=-atan2(dir.x,-dir.z),pitch=Math.asin(dir.y)
let bank= Math.atan(-(center(s+4)-2*center(s)+center(s-4))*1.35)*(.91-.68*bell(123,21,s)-.36*bell(0,35,s))+.042*sin(3*t)
let q=new T.Euler(pitch,yaw,bank,'YXZ'),p=pos(s)
let local=records.filter(([,a])=>abs(a.z+s)<9)
for(let x=-4.5;x<=4.51;x+=.5)for(let y of [-.4,1.27]){
let point=V(x,y+.045*abs(x),-.6).applyEuler(q).add(p)
if(s<145)closest=min(closest,point.y)
for(let [name,a,m] of local){if(point.clone().applyMatrix4(m).length()<1)near[name]=[f,x,a.toArray()]}
for(let [o,Y,i] of balloons){let a=o.position,r=o.scale.x;if(abs(s+a.z)>r+4)continue;let d=point.distanceTo(V(a.x,Y+.25*(t-8)-1.68*r,a.z))-.16*r;near.basket=min(near.basket||99,d)}
}}
return {near,closest}}
