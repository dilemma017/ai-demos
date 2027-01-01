// Hairline caustics, sparks and trails. Premultiplied light leaves the actor's opacity intact.
const emission={
 transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
 blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,blendEquation:T.AddEquation,side:T.DoubleSide
}
const lightTime={value:0},response={value:0},strike={value:0}
const sparksGeo=new T.BufferGeometry(),seeds=[],source=[]
for(let i=0;i<1660;i++){
 const j=i<545?-2:(i-545)%22-1
 const event=j===-2?-4:j===-1?-.056:cuts[j].t
 source.push(rnd(),rnd(),rnd());seeds.push(event,rnd(),rnd(),rnd())
}
sparksGeo.setAttribute('position',new T.Float32BufferAttribute(source,3))
sparksGeo.setAttribute('seed4',new T.Float32BufferAttribute(seeds,4))
const particles=new T.Points(sparksGeo,new T.ShaderMaterial({...emission,
 uniforms:{lightTime,response,strike,origin:{value:V()},height:{value:H}},
 vertexShader:`
 attribute vec4 seed4;
 uniform vec3 origin;
 uniform float lightTime,response,strike,height;
 varying vec3 energy;
 varying float ambient;
 void main(){
  vec3 p;float size;
  vec3 warm=vec3(1.,.427,.053);
  vec3 cold=vec3(.039,.715,1.);
  ambient=step(seed4.x,-3.);
  if(ambient>.5){
   p=vec3((position.x-.5)*8.,position.y*4.-.3,-position.z*3.-.25);
   p.y+=.072*lightTime*(seed4.z-.34);
   p.x+=.1*sin(lightTime*.64+position.y*16.);
   size=.009+.016*seed4.z;
   energy=mix(warm,vec3(.46,.79,1.),seed4.w)*(.035+.12*seed4.y)*pow(.54+.46*sin(seed4.z*900.+lightTime*2.7),2.);
  }else{
   float a=lightTime-seed4.x,life=.112+.433*seed4.z;
   if(a<0.||a>life||(seed4.x>1.3&&response<.01)){
    gl_Position=vec4(3.,3.,3.,1.);gl_PointSize=1.;energy=vec3(0.);return;}
   float f=a/life;
   float angle=(position.x-.5)*1.91;
   float v=.5+2.32*position.y;
   float dir=seed4.y>.5?1.:-1.;
   p=origin+vec3(dir*v*cos(angle)*a,v*sin(angle)*a+.56*a-2.85*a*a,(position.z-.41)*a*1.6);
   size=.006+.018*seed4.w;
   energy=mix(warm,cold,step(1.3,seed4.x)*step(.15,position.y))*pow(1.-f,1.71)*(1.75+5.88*seed4.w)*(1.+strike*.1);
  }
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  gl_PointSize=clamp(height*size/max(.1,gl_Position.w),1.45,58.);
 }`,fragmentShader:`
 varying vec3 energy;varying float ambient;
 void main(){
  vec2 q=gl_PointCoord-.5;
  float r=dot(q,q);
  float val=exp(-19.*r)*.38+exp(-74.*r)*2.1;
  gl_FragColor=vec4(energy*val,0.);
 }`}))
particles.frustumCulled=false;scene.add(particles)
const streaks=[]
const segments=112
function makeStreak(k){
 let g=new T.BufferGeometry(),index=[],uv=[]
 for(let i=0;i<=segments;i++){
  const n=2*i;uv.push(i/segments,-1,i/segments,1)
  if(i)index.push(n-2,n-1,n,n,n-1,n+1)
 }
 g.setIndex(index);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 for(let a of ['position','direction'])g.setAttribute(a,new T.BufferAttribute(new Float32Array(6*(segments+1)),3).setUsage(T.DynamicDrawUsage))
 let u={hue:{value:V()},flow:{value:0},gain:{value:0},width:{value:0},fine:{value:+(k!==0)}}
 let m=new T.ShaderMaterial({...emission,uniforms:u,vertexShader:`
 uniform float width;
 attribute vec3 direction;
 varying vec2 v;
 void main(){
  v=uv;
  vec4 p=modelViewMatrix*vec4(position,1.);
  vec3 tangent=(modelViewMatrix*vec4(direction,0.)).xyz;
  vec2 normal=normalize(vec2(-tangent.y,tangent.x)+.000001);
  p.xy+=width*normal*uv.y*(.19+.81*pow(max(0.,sin(uv.x*3.14159)),.36));
  gl_Position=projectionMatrix*p;
 }`,fragmentShader:`
 varying vec2 v;uniform vec3 hue;uniform float flow,gain,fine;
 void main(){
  float a=abs(v.y),u=v.x;
  float tail=smoothstep(.0,.08,u)*smoothstep(.0,.02,1.-u);
  float s=pow(.5+.5*cos(u*63.+flow*1.82),13.);
  float filament=exp(-a*a*mix(634.,45.,fine));
  float mist=.52*exp(-a*7.5)+.19*exp(-a*a*6.);
  float silk=.43+.53*pow(.5+.5*sin(v.y*98.+4.*sin(4.5*v.y-13.*u)+flow),2.);
  vec3 col=hue*(filament*1.6+mist*silk*1.63)+vec3(.56,.58,.54)*filament*filament;
  gl_FragColor=vec4(col*gain*tail*(.87+.28*s),0.);
 }`})
 m.forceSinglePass=true
 const o=new T.Mesh(g,m);o.frustumCulled=false;scene.add(o);return {g,o,u,k}
}
for(let n=0;n<5;n++)streaks.push([0,1,2,3].map(makeStreak))
const bursts=[{t:-.114,l:.79,v:0,sep:1,p:67},...cuts.filter(c=>c.sep)]
function illuminate(t,isReflection,a){
 const blue=isReflection?ease(1.308,1.495,t):0
 browLight.material.uniforms.brightness.value=isReflection?.76*bell(2.805,.091,t):.53*bell(1.823,.096,t)+.211*bell(2.916,.065,t)
 browLight.material.uniforms.colorLight.value.copy(isReflection?V(.10,.82,1.):V(1.,.61,.14))
 lightTime.value=t;response.value=blue;strike.value=a.accent
 const src=contact.getWorldPosition(V());src.z+=.015
 hit.position.copy(src);hit.position.z+=.069;hit.position.x-=.038
 hit.color.setHex(0xff9b31).lerp(new T.Color(0x24dfff),blue)
 hit.intensity=(.003+.047*clamp(a.effect,0,1.2))*(1-a.lift)
 rim.intensity=3.85+blue*2.7;kicker.intensity=2.81-blue*1.018
 back.intensity=.32+blue*.73
 softbox.intensity=.49+blue*.29
 bounce.color.setHex(0xffbb79).lerp(new T.Color(0x52dfff),blue)
 bounce.intensity=.025+.194*blue*(.49+a.effect)
 const play=1-ease(1.05,1.14,t)
 bowGlow.material.uniforms.tint.value.copy(blue>.05?V(.026,.72,1.):V(1.,.51,.068))
 bowGlow.material.uniforms.lum.value=play*.32+.85*blue*ease(1.4,1.44,t)*(1-ease(2.59,2.77,t))*(.8+.59*a.effect)
 gemGlow.emissive.setHex(0x00b8ed);gemGlow.emissiveIntensity=blue*(.44+a.accent*.35)
 particles.material.uniforms.origin.value.copy(src)
 for(let row of streaks)for(const e of row)e.o.visible=false
 let use=0
 for(let j=0;j<bursts.length;j++){
  const c=bursts[j],age=t-c.t+.011,d=c.v?.639:c.t<.36?.38:.414
  if(age<0||age>d||c.v&&!isReflection)continue
  const side=j%2?1:-1,polarity=cos(j*3.4),q=age/d
  const length=(c.v?2.31:c.t<.36?.87:1.602)*(.94+.1*sin(j*77.9))
  const start=Math.max(0,(age-(c.v?.313:.187))/d),end=1-(1-q)**1.68
  const weight=c.l*(1-ease(.23,1,q))*ease(0,.034,q)
  for(const {g,o,u,k} of streaks[use++]){
   o.visible=true
   u.width.value=(k?.026:.074)*(c.v?1.46:.83)
   u.gain.value=(k?.72:2.22)*weight
   u.flow.value=age*16+3.1*j
   u.hue.value.copy(c.v?(k===2?V(1,.605,.08):V(.015,.72,1.)):k===2?V(1,.18,.015):V(1,.452,.038))
   const ribbon=f=>{
    const f1=Math.max(0,mix(start,end,f))
    const turn=f1*5.45+.22*sin(j*1.3),amp=f1*(c.v?.739:.515)
    const w=sin(turn*1.7-j*.42+k*2.1+t*1.5)
    let y=src.y+amp*(.76*sin(turn+j*2.28)+.45*polarity+.21)
    let z=src.z-.8*f1+.57*sin(turn+.52)*f1
    let x=src.x+side*length*(f1+.081*f1*sin(6.6*f1+j*.68))
    y+=k*.014*w*ease(0,.13,f1);z+=k*.016*cos(turn+1.6*k)
    return V(x,y,z)
   }
   for(let i=0;i<=segments;i++){
    const s=i/segments,p=ribbon(s),dr=ribbon(s+.001).sub(p)
    for(let n=2*i;n<=2*i+1;n++){g.attributes.position.setXYZ(n,p.x,p.y,p.z);g.attributes.direction.setXYZ(n,dr.x,dr.y,dr.z)}
   }
   g.attributes.position.needsUpdate=g.attributes.direction.needsUpdate=true
  }
 }
 return src
}

// Light travels along the bow as well as through the air. The hair stays legible at phone scale.
const bowGlow=new T.Mesh(new T.PlaneGeometry(.742,.045),new T.ShaderMaterial({...emission,
 uniforms:{lum:{value:0},tint:{value:V()}},
 vertexShader:`
 varying vec2 v;
 void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,fragmentShader:`
 varying vec2 v;uniform float lum;uniform vec3 tint;
 void main(){
  float a=abs(v.y-.5);
  float mask=smoothstep(.0,.076,v.x)*smoothstep(.0,.054,1.-v.x);
  float beam=exp(-19.*a*a)*.75+exp(-140.*a*a)*2.68;
  gl_FragColor=vec4((tint*beam+vec3(.62)*exp(-169.*a*a))*lum*mask,0.);
 }`}))
bowGlow.position.set(.325,0,.0022);bowGlow.material.forceSinglePass=true;bow.add(bowGlow)
const gemGlow=jade

// The original brow jewel briefly catches the stage light when each mask turns.
const glintPoint=new T.BufferGeometry()
glintPoint.setAttribute('position',new T.Float32BufferAttribute([0,.094,.154],3))
const browLight=new T.Points(glintPoint,new T.ShaderMaterial({...emission,
 uniforms:{brightness:{value:0},colorLight:{value:V()},height:{value:H}},
 vertexShader:`
 uniform float height;
 void main(){
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  gl_PointSize=height*.148/max(gl_Position.w,.1);
 }`,fragmentShader:`
 uniform vec3 colorLight;uniform float brightness;
 void main(){
  vec2 q=gl_PointCoord-.5;
  float r=length(q);
  float glow=2.2*exp(-r*15.)+1.5*exp(-r*r*132.)+.6*exp(-abs(q.y)*66.-abs(q.x)*8.);
  gl_FragColor=vec4((glow*colorLight+vec3(exp(-r*r*397.)))*brightness,0.);
 }`}))
head.add(browLight)
