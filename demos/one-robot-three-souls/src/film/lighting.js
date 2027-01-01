// Hairline caustics, sparks and trails. Premultiplied light leaves the actor's opacity intact.
const emission={
 transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
 blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,blendEquation:T.AddEquation,side:T.DoubleSide
}
const streaks=[]
const segments=172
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

for(let n=0;n<26;n++)streaks.push([0,1,2,3].map(makeStreak))
const flame=V(1,.052,.009),amber=V(1,.473,.048),ice=V(.055,.524,1),orchid=V(.527,.029,1),pearl=V(1,.818,.452)
let chain=0
function stroke(t,hue,gain,width,trace,split=1,thin=4){
 if(gain<.004)return
 if(chain>=streaks.length)throw Error('Trail pool '+t)
 const row=streaks[chain++]
 for(const {g,o,u,k} of row){
  if(k>=thin)break
  o.visible=true
  u.width.value=width*(k?.332:1)
  u.gain.value=(k?.44:1.524)*gain;u.flow.value=13.22*t+k
  u.hue.value.copy(hue).lerp(amber,k===2?.37:0)
  const pp=g.attributes.position,dp=g.attributes.direction
  let prev=trace(0),here=prev
  for(let i=0;i<=segments;i++){
    const f=i/segments,w=f*19.+k*1.94+t*2.7
    let next=trace((i+1)/segments)
    if(k){
     const delta=width*split*k*.225*sin(PI*f)
     next.x+=delta*.38*sin(w*1.43);next.y+=delta*cos(w);next.z+=delta*sin(w)
    }
    const tangent=next.clone().sub(prev)
    for(let n=2*i;n<=2*i+1;n++){
     pp.setXYZ(n,here.x,here.y,here.z);dp.setXYZ(n,tangent.x,tangent.y,tangent.z)
    }
    prev=here;here=next
  }
  pp.needsUpdate=dp.needsUpdate=true
 }
}
for(const p of players){
 const {bow,head}=p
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
p.hair=bowGlow.material.uniforms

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
head.add(browLight);p.gem=browLight.material.uniforms

 for(const n of p.notes){
  pose(n.t,p,true)
  n.src=p.source.clone()
  n.tip=p.tip.clone()
  n.owner=p.id
 }
}
// Load the launch coordinates once. A spark remains attached to its own note,
// even if an adjacent note is played on another course or by another musician.
const dustGeo=new T.BufferGeometry(),dust=[],birth=[],motion=[],where=[],timeU={value:0},gainU={value:1}
function mote(v,b,m,x){
 dust.push(...v);birth.push(...b);motion.push(...m);where.push(...x)
}
for(let j=0;j<3200;j++){
 mote([rnd(),rnd(),rnd()],[-1,0,0,rnd()],[.2+rnd(),rnd(),rnd()],[rnd(),rnd(),rnd()])
}
for(let n of SCORE){
 const wave=n.art==='pluck'?2:n.part==='canto'||n.scene==='swan'||n.part==='centre'?1:0
 for(let j=0;j<(n.t>=54.28?150:(wave===1?52:24));j++){
  let a=(rnd()-.5)*2.12,l=.21+2.42*rnd(),sign=rnd()<.5?1:-1
  mote([rnd(),rnd(),rnd()],[n.t-.004,wave,n.l,rnd()],[sign*cos(a)*l,.81+sin(a)*l,(rnd()-.53)*1.6],[...n.src])
 }
}
for(let i=0;i<6640;i++){
 const a=rnd()*TAU,r=.6+4.74*rnd(),rev=i%2
 let launch=i<3500?48.112+rnd()*3.79:54.269+rnd()*.82
 let x=cos(a)*r,y=i<3500?.04:2.79-.208*x*x,z=sin(a)*r-1.11
 const speed=1.6+rnd()*4.1
 mote([rnd(),rnd(),rnd()],[launch,i<3500?3:4,1,rnd()],[.27*x,speed,(rnd()-.56)*1.36],[x,y,z])
}
for(let i=0;i<4500;i++){
 const id=i%2?1:-1,a=rnd()*TAU,z=rnd(),h=rnd()*1.63
 let r=(.14+rnd()*.37)*(1.22-.33*h),type=i%4<2?5:6
 mote([rnd(),rnd(),rnd()],[type===5?(id<0?43.83:41.91)+h*.35:55.16+.42*(1.55-h),type,id,rnd()],[a,r,h],[1.48*id,h,-.1+z*.55])
}
for(const [k,v,n] of [['position',dust,3],['seed4',birth,4],['velocity',motion,3],['birthplace',where,3]])dustGeo.setAttribute(k,new T.Float32BufferAttribute(v,n))
const dustCloud=new T.Points(dustGeo,new T.ShaderMaterial({...emission,
 uniforms:{timeU,gainU,height:{value:H}},
 vertexShader:`
 attribute vec4 seed4;
 attribute vec3 velocity,birthplace;
 uniform float timeU,height,gainU;
 varying vec3 energy;
 void main(){
  vec3 p;float size;
  float t=timeU,age=t-seed4.x,k=seed4.y,j=seed4.w;
  vec3 warm=vec3(1.,.392,.057),cold=vec3(.052,.51,1.),violet=vec3(.55,.05,1.);
  if(seed4.x<0.){
   p=vec3((position.x-.5)*13.2,fract(position.y+.015*t*(j-.3))*5.3-.1,-position.z*6.6-.31);
   p.x+=.13*sin(t*.84+position.y*16.);
   size=.009+.023*j;
   energy=mix(warm,vec3(.48,.79,1.),velocity.y)*(.053+.57*velocity.z)*pow(.51+.49*sin(j*440.+t*1.8),3.)*gainU;
  }else{
   float life=k<.5?.163+.431*j:k<1.5?.97+j*.59:k<2.5?.203+.562*j:k<3.5?1.31+j:k<4.5?1.1+.824*j:.53+.42*j;
   if(age<0.||age>life){
    gl_Position=vec4(3.,3.,3.,1.);gl_PointSize=1.;energy=vec3(0.);return;}
   float f=age/life;
   float lum=1.;
   vec3 tint=warm;
   if(k<.5){
    p=birthplace+velocity*age+vec3(0.,-2.85*age*age,0.);
    tint=mix(warm,vec3(1.,.035,.004),position.y);
    lum=seed4.z*pow(1.-f,1.79)*4.27;
   }else if(k<1.5){
    p=birthplace+velocity*age*.37+vec3(.24*sin(5.*age)*age,.18*age,0.);
    tint=mix(cold,warm,step(.5,position.y));lum=.96*pow(1.-f,1.16);
   }else if(k<2.5){
    p=birthplace+velocity*age*.57+vec3(0.,.42*age-1.18*age*age,0.);
    tint=mix(violet,vec3(1.,.27,.85),position.y);lum=1.98*(1.-f);
   }else if(k<4.5){
    p=birthplace+velocity*age;
    if(k<3.5){
     p.y-=.692*age*age;
     tint=mix(warm,mix(violet,cold,step(.55,position.z)),step(.4,position.y));
    }else{
     p.y-=age*velocity.y*.81+1.6*age*age;
     p.x+=age*.27*sin(t*4.9+j*44.);
     tint=mix(warm,vec3(1.,.891,.389),j);
    }
    lum=pow(1.-f,1.34)*(.36+2.83*position.y);
   }else{
    float s=seed4.z,r=velocity.y,a=velocity.x;
    tint=s<0.?vec3(1.,.105,.013):violet;
    if(k<5.5){
      p=birthplace+vec3(cos(a+8.*f)*r*(2.5-2.*f),.21*(f-1.),sin(a+8.*f)*r*(2.5-2.*f));
    }else{
      p=mix(birthplace+vec3(cos(a)*r,0.,sin(a)*r),vec3(-.06,1.07,.224),smoothstep(.0,1.,f));
      p.y+=.49*sin(f*3.14159)*(.45+position.y);
    }
    lum=1.73*sin(3.14159*f);
   }
   size=.007+.012*position.x;
   if(k>2.5)size*=1.33;
   energy=tint*(lum*(.28+1.4*position.x));
  }
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  if(p.y<0.)energy=vec3(0.);
  gl_PointSize=clamp(height*size/max(.1,gl_Position.w),1.31,73.);
 }`,fragmentShader:`
 varying vec3 energy;
 void main(){
  vec2 q=gl_PointCoord-.5;
  float r=dot(q,q);
  gl_FragColor=vec4(energy*(exp(-19.*r)*.38+exp(-74.*r)*2.1),0.);
 }`}))
dustCloud.frustumCulled=false;scene.add(dustCloud)

// Spherical lights rise from a pluck. World points, not screen overlays:
// the cello, porcelain hands and instrument all occlude the light as it moves.
const orbPool=Array.from({length:78},()=>{
 const uniforms={tint:{value:V()},gain:{value:0},r:{value:0},kind:{value:0}}
 let o=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({...emission,uniforms,
 vertexShader:`
 varying vec2 v;uniform float r;
 void main(){
  vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*r*3.47;
  gl_Position=projectionMatrix*p;v=position.xy*3.47;
 }`,fragmentShader:`
 varying vec2 v;uniform vec3 tint;uniform float gain,kind;
 void main(){
   float d=length(v);
   float edge=exp(-pow(abs(d-.868)*8.4,2.));
   float orb=1.-smoothstep(.877,1.01,d);
   vec3 col=tint*(.72*exp(-.59*d*d)+edge*1.77+orb*.82);
   vec2 dot1=v-vec2(-.317,.39);
   col+=vec3(.895,.727,1.)*(2.14*exp(-dot(dot1,dot1)*16.2)+orb*.117+.207*edge);
   vec3 soft=tint*(1.9*exp(-8.1*d*d)+.583*exp(-d*d*.65)+.189*exp(-abs(v.y)*23.-abs(v.x)*.93));
   soft+=vec3(.76,.49,.28)*exp(-17.4*d*d);
   gl_FragColor=vec4(mix(col,soft,kind)*gain,0.);
 }`}))
 o.frustumCulled=false;o.material.forceSinglePass=true;scene.add(o);return {o,uniforms}
})
let orbN=0
function orb(v,color,r,gain=1,kind=1){
 if(gain<.002)return
 if(orbN>=orbPool.length)throw Error('Insufficient lights '+orbN)
 let {o,uniforms:u}=orbPool[orbN++]
 o.visible=true;o.position.copy(v);u.tint.value.copy(color);u.gain.value=gain;u.r.value=r;u.kind.value=kind
}
const lanterns=Array.from({length:10},()=>V())
const amberLight={value:0}
lead.enamel.onBeforeCompile=shader=>{
 shader.uniforms.lanterns={value:lanterns}
 shader.uniforms.amberLight=amberLight
 shader.fragmentShader='uniform vec3 lanterns[10];uniform float amberLight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   if(amberLight>.002){
    vec3 nDir=inverseTransformDirection(normal,viewMatrix);
    vec3 toward=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
    vec3 point=cameraPosition-toward*length(vViewPosition);
    vec3 refl=reflect(-toward,nDir);
    float spec=0.;
    for(int k=0;k<10;k++){
     vec3 L=lanterns[k]-point;
     float f=max(0.,dot(normalize(L),refl));
     spec+=.49*pow(f,39.)+3.1*pow(f,462.)+1.23*pow(f,1627.);
    }
    outgoingLight+=vec3(1.,.51,.112)*spec*amberLight;
   }
   #include <opaque_fragment>
 `)
}
function pearls(m){
 let {t,pool,solo,joy,fuel,chorus,coda}=m
 for(const x of orbPool)x.o.visible=false
 orbN=0
 const breeze=pool+.43*solo
 amberLight.value=breeze
 if(breeze>.002){
  for(let i=0;i<42;i++){
   let a=i*2.39996+.417*(t-12.1), u=i<10?.423+.29*(i%3):1.412+2.581*((i*.42857)%1)
   let h=i<10?1.33+.31*cos(i*8.371+.83*t):.39+((i*.531625)%1)*1.779+.111*sin(i+t*2.)
   let loc=V(-.044+sin(a)*u,h,.042+cos(a)*u)
   if(i<10)lanterns[i].copy(loc)
   let intensity=(.59+.36*sin(i+t*2.36))*breeze
   orb(loc,i%5?amber:ice,.012+.009*(i%4),intensity,i%3?.98:.89)
  }
 }
 for(const p of [lead,violet]){
  if(p.id&&t<33.89||!p.id&&(t<21.016||t>31.28))continue
  let k=p.a.k
  for(let i=Math.max(0,k-8);i<=Math.min(k+1,p.notes.length-1);i++){
   const n=p.notes[i],dt=t-n.t
   let hero=n.t>24.61&&n.t<24.75,d=hero?1.163:n.d>.21?.91:.614
   if(dt<0||dt>d||n.art!=='pluck')continue
   const age=dt/d,arc=4*age*(1-age)
   const pos=n.src.clone()
   let s=i%2?1:-1
   pos.x+=hero?-1.31*age:s*(.414+.854*((i*.482)%1))*age
   pos.y+=(hero?1.027:.39+.38*((i*.27955)%1))*arc-(hero?.07:.594)*age
   pos.z+=(hero?.015:.245)*arc+.25*sin(i*1.571)*age
   let lum=ease(-.01,.028,dt)*(1-ease(.48,1,age))*(1-ease(54.058,54.29,t))*(1-m.dark)
   let tint=i%5?orchid:V(.913,.156,.796)
   orb(pos,tint,(hero?.052:n.d>.22?.034:.024)*(.65+.37*arc),lum,0)
   if(hero||n.d>.21){
    for(let j=1;j<5;j++)orb(pos.clone().add(V(-s*.024*j,-.015*j*4*(1-2*age),-.016*j)),tint,.017,lum*(.54-.1*j))
   }
  }
 }
 if(t>=25.39&&t<27.2)for(let i=0;i<4;i++){
   const q=unit(25.334+i*.283,26.121+i*.283,t)
   let x=-.641+.785*q
   orb(V(x,.031+.24*abs(sin(TAU*q))*(1.41-q),.691+.04*i),i%2?orchid:V(.934,.176,.862),.029,(1-ease(26.69,27.2,t))*sin(PI*q),.066)
 }
 for(const p of players){
  if(!p.a)continue
  const side=p.id,vis=side?spiritLevel(t,side,false):1
  if(vis<.01)continue
  let color=side<0?flame:side?orchid:amber.clone().lerp(flame,.66*m.fire).lerp(ice,pool+solo).lerp(orchid,joy)
  const {effect,accent,pizz}=p.a
  p.hair.tint.value.copy(color)
  p.hair.lum.value=(.035+.31*effect+.225*accent)*(1-pizz)*vis
  p.gem.colorLight.value.copy(side?color:ice.clone().lerp(amber,.45*m.fire+.7*m.chord))
  p.gem.brightness.value=.11*effect+.57*bell(21.207,.13,t)+1.62*bell(48.017,.09,t)+.95*bell(56.227,.183,t)+.48*bell(54.314,.14,t)
  orb(p.source,color,.057,(.52*effect+.61*accent)*vis)
  orb(p.heart,color,.079,(.036*effect+.255*m.chord+.43*bell(56.178,.201,t))*vis)
 }
}

function phrase(m){
 const {t,fire,pool,joy,volley,solo,chorus,cosmo,chord,boom,coda}=m
 timeU.value=t;gainU.value=.53+.56*pool+chorus
 pearls(m)
 for(const row of streaks)for(const e of row)e.o.visible=false
 chain=0
 for(const p of players){
  if(!p.a)continue
  const side=p.id,vis=side?spiritLevel(t,side,false):1
  if(vis<.09)continue
  let k=p.a.k
  for(let i=Math.max(0,k-8);i<=k;i++){
   const n=p.notes[i],dt=t-n.t+.007
   if(n.art==='pluck'||dt<0||dt>1.92)continue
   const short=n.d<.19,wide=n.d>.5
   let d=wide?Math.min(1.73,n.d+.49):n.d<.13?.389:.645
   if(dt>d||!fire&&short&&i%2&&side&&t>48)continue
   const q=dt/d,pol=i%2?1:-1
   const hue=side>0?orchid:short?i%3?flame:amber:side<0?flame:ice.clone().lerp(amber,.39+.36*sin(i*1.41))
   const expansion=(1-(1-q)**1.821),tail=Math.max(0,(dt-d*.46)/d/.92)
   let lum=(1-ease(.22,1,q))*ease(0,.039,q)*n.l*vis*(wide?.748:1.04)
   if(t>54.28)lum*=.62
   stroke(t,hue,lum,(wide?.077:.062),s=>{
    const f=mix(tail,expansion,s)
    const a=5.28*f+.39*sin(i*2.7)+dt*.5
    let x=pol*f*(wide?1.62:1.19+.167*cos(i*44))
    let y=(wide?.71:.37)*f*(.85*sin(a+i*1.904)+.56+.61*cos(i*3.03))
    let z=-.87*f+.534*f*sin(a+.35)
    return n.src.clone().add(V(x,y,z))
   },1,wide?4:3)
  }
 }
 // The two solo cadences shed an ember, then a violet strand. They later
 // circle independent torsos and draw the hands and instruments into existence.
 for(const p of [rouge,violet]){
  let s=p.id,hue=s===1?orchid:flame,release=s===1?29.39:11.386
  const depart=windowAt(release,release+.29,release+.74,release+1.358,t)
  if(depart>.001){
   let a=unit(release,release+1.31,t)
   const start=lead.source.clone()
   stroke(t,hue,depart*1.81,.122,f=>{
    const u=mix(Math.max(0,(a-.32)*1.32),1-(1-a)**2,f)
    let k=TAU*u
    return start.clone().add(V(s*(2.37*u-.211*sin(k)),.612*sin(k-.5)*Math.min(1,u*7)+.56*u,-1.13*u+.34*sin(k)))
   },1.64)
  }
  let flash=spiritLevel(t,s,false)
  const show=windowAt(s<0?29.67:30.08,30.34,37.36,37.825,t)
  const arrival=s===1?windowAt(41.38,42.23,42.715,43.32,t):windowAt(43.27,44.123,44.747,45.52,t)
  if(show+arrival>.02){
   const shine=show*(.448+.807*flash)+arrival*1.69
   for(let j=0;j<2;j++)stroke(t,hue,shine*(j?.382:.897),j?.077:.1,f=>{
    const angle=f*7.61+s*t*3.65+j*3.17
    const radius=.481+.11*sin(4*f-t)+j*.169
    let h=.162+f*1.475+.115*sin(t*4.3+s)
    return V(s*1.47+cos(angle)*radius,h,-.019+radius*sin(angle))
   },1.23)
  }
  let flight=windowAt(48.112,48.631,51.439,52.188,t)
  if(flight>.01){
   let v=unit(48.091,50.081,t)
   for(let j=0;j<3;j++){
    stroke(t,j===2?amber:hue,flight*1.34,.128,f=>{
      const u=mix(clamp((v-.62)*1.31),clamp(v*1.46),f)
      const yaw=u*3.39+.57*j-.68
      let r=1.48+u*7.7
      return V(s*r*cos(yaw),.736+(5.89+.31*j)*u+.34*sin(9.4*u),-.026-r*sin(yaw))
    },1.23)
   }
  }
  const fan=windowAt(54.228,54.46,55.167,55.814,t)
  if(fan>.01){
   const v=unit(54.188,54.672,t)
   for(let j=0;j<3;j++){
    const goldness=ease(54.288,54.743,t)
    let c=hue.clone().lerp(j===1?pearl:amber,goldness)
    stroke(t,c,(j?1.34:2.1)*fan,.152-j*.026,f=>{
     const x=mix(.194*ease(54.578,55.38,t),1-(1-v)**3,f)
     const a=PI*.5*x
     return V(s*(1.51+sin(PI*x)*(.648+.18*j))*cos(a),.711+(1.953+.195*j)*sin(a),.389-1.11*x+.334*sin(x*5.96))
    },1.74)
   }
   orb(V(0,2.888,-.66),amber,.55,fan*ease(54.378,54.662,t)*.84)
  }
  const absorb=windowAt(55.163,55.54,56.123,56.417,t)
  if(absorb>.01){
   let v=unit(55.132,56.176,t)
   const dst=lead.heart
   stroke(t,hue,absorb*1.71,.12,f=>{
    let x=mix(clamp((v-.443)*1.79),1-(1-v)**2,f)
    return dst.clone().add(V(s*(1-x)*1.588,.614*sin(x*PI)+.121*cos(x*8.15)*(1-x),.42*sin(x*TAU)*(1-x)))
   },1.883)
  }
 }
 // A visible relay between the scarlet bow and the central hand.
 const relay=windowAt(51.821,52.141,52.805,53.188,t)
 if(relay>.01){
  const k=unit(51.865,52.745,t)
  stroke(t,flame.clone().lerp(amber,k),relay*1.44,.102,f=>{
   const u=mix(clamp(1.44*(k-.53)),k,f)
   return rouge.source.clone().lerp(lead.source,u).add(V(0,.327*sin(u*PI),.121*sin(u*TAU)))
  },1.46)
 }
}
