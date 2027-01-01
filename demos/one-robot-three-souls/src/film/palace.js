// Unwrapped theatre interior on a cylinder. Coordinates use the actual camera ray,
// including its bounce from the black glass, so that parquet and boxes stay aligned.
const theatre=surface(6144,1536,(c,w,h)=>{
 c.fillStyle='#040911';c.fillRect(0,0,w,h)
 c.translate(w*.5,h);c.scale(1,-1)
 const rect=(x,y,a,b,color)=>{c.fillStyle=color;c.fillRect(x,y,a,b)}
 function grad(x,y,x2,y2,colors){const g=c.createLinearGradient(x,y,x2,y2);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
 function ellipse(x,y,rx,ry,col,spin=0){c.beginPath();c.ellipse(x,y,rx,ry,spin,0,TAU);c.fillStyle=col;c.fill()}
 function stroke(x,y,rx,ry,col,thick=1,start=0,end=TAU,rot=0){c.beginPath();c.ellipse(x,y,rx,ry,rot,start,end);c.strokeStyle=col;c.lineWidth=thick;c.stroke()}
 function dots(x,y,r,level){
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha=level
  let g=c.createRadialGradient(x,y,0,x,y,8*r)
  g.addColorStop(0,'#ffb448');g.addColorStop(.21,'#b7410d');g.addColorStop(.43,'#581b05');g.addColorStop(1,'#2d120000')
  ellipse(x,y,8*r,8*r,g);ellipse(x,y,r,r,'#fff0b2');ellipse(x,y,.62*r,.62*r,'#fff3db');c.restore()
 }
 function bead(x,y,r){
  ellipse(x,y,r,r,'#88522b');ellipse(x-r*.16,y+r*.25,r*.65,r*.45,'#d39b55')
  ellipse(x-r*.22,y+r*.39,r*.27,r*.23,'#f8dead')
 }
 function cornice(x,y,a,b){
  rect(x,y,a,b,grad(x,y,x,y+b,['#170e12','#744225','#2a140e','#966135','#d19751','#5a361e','#c58844','#351f14']))
  rect(x,y+b*.61,a,1.3,'#fec97b')
 }
 function pillar(x,y,hh,r){
  rect(x-r,y,r*2,hh,grad(x-r,y,x+r,y,['#341d16','#936131','#fac179','#855029','#382016','#522514']))
  for(let i=0;i<5;i++){rect(x-.76*r+i*.36*r,y,.1*r,hh,'#41201191')}
  for(let s of [0,1]){
   let z=y+s*hh
   cornice(x-1.42*r,z-6,2.84*r,12)
   for(let j=-1;j<2;j++)ellipse(x+j*.66*r,z-17*(2*s-1),r*.24,11,'#aa7231',-.28*j)
  }
 }
 function crest(x,y,k){
  c.save();c.translate(x,y);c.scale(k,k)
  for(let s of [-1,1]){
   c.save();c.scale(s,1)
   stroke(16,0,11,8,'#9b6036',2.2,-1.7,3)
   stroke(18,-2,7,5,'#db9247',.9,-1.7,3)
   for(let i=0;i<4;i++){ellipse(10+i*8,6+i*1.1,7,1.7,i%2?'#965128':'#db9654',.09+i*.28)}
   c.restore()
  }
  ellipse(0,0,6,9,'#b16d38');ellipse(0,1,4,6,'#321713');bead(0,3,2)
  c.restore()
 }
 function lamp(x,y,k){
  c.save();c.translate(x,y);c.scale(k,k)
  rect(-1,-18,2,24,'#c9924c')
  for(let i=-1;i<=1;i++){let a=i*11,b=6-abs(i)*6
   if(i)stroke(i*5.5,-2,5.5,6,'#eda451',1,PI,TAU)
   rect(a-1,b,2,8,'#d49762');dots(a,b+9,3.8,.96)
  }
  bead(0,-14,3);c.restore()
 }
 for(let sign of [-1,1]){
  c.save();c.scale(sign,1)
  for(let i=0;i<21;i++){
   let x=314+i*136
   for(let j=0;j<=5;j++){
    let y=24+201*j+3.4*i*i/3
    c.save();c.translate(x,y);c.transform(1,(i+.5)*.021,0,1,0,0)
    rect(0,-2,137,205,grad(0,0,0,197,['#0d080e','#200a0f','#321213','#161019','#100b16']))
    for(let s=0;s<14;s++){
     const a=10+s*8.6
     rect(a,28,8.7,149,grad(a,30,a+8.7,30,['#0e0710','#470e15','#280811']))
    }
    ellipse(68,79,49,81,'#060810')
    ellipse(68,114,42,35,'#0e0a12')
    for(let l=0;l<4;l++)stroke(68,95,52+l*3,63+l*3,l%2?'#99582b':'#3e2015',l%2?1.2:3,0,PI)
    for(let s of [-1,1]){
     for(let l=0;l<6;l++)stroke(68+s*42,157-l*3,42-l*2,27-l*2,l===0?'#ab632e':l%2?'#300811':'#591019',2,PI,TAU)
    }
    pillar(0,32,144,6.6)
    if(i%2===0)lamp(0,101,1.08)
    if(rnd()>.68)lamp(68,105,.72)
    rect(0,-4,137,44,'#341d19')
    cornice(0,-7,137,10);cornice(0,30,137,12)
    for(let k=0;k<=7;k++)bead(k*18,2,1.5)
    crest(68,16,1.3)
    for(let k=0;k<8;k++)ellipse(9+17*k,43,9,3,'#9c3220')
    for(let k=0;k<5;k++)if(rnd()>.1)dots(k*27.2+11,34,2.6,.41+rnd()*.54)
    c.restore()
   }
  }
  pillar(308,0,1020,18)
  pillar(279,0,1020,6)
  for(let y=42;y<1150;y+=202){cornice(271,y-23,57,15);lamp(302,y+56,1.58)}
  const shadow=grad(5,0,338,0,['#030818','#051223','#041121','#090d17','#130e14','#00000000'])
  rect(0,0,340,1260,shadow)
  for(let i=0;i<9;i++){
   const x=260-i*15
   rect(x,0,14.9,1100,grad(x,0,x+14.9,0,['#061420','#0a1a2a','#060e1a']))
  }
  c.restore()
 }
 for(let r=272;r<315;r+=16){stroke(0,326,r,r*1.3,'#835124',2,0,PI);for(let s of [-1,1])rect(s*r-1,8,2,318,'#593412')}
 crest(0,712,2.5)
})
theatre.wrapS=T.RepeatWrapping
theatre.minFilter=T.LinearMipmapLinearFilter;theatre.magFilter=T.LinearFilter
const key=add(scene,new T.DirectionalLight(0xffe6c6,1.85),-2.67,4.23,2.86)
key.target=add(scene,new T.Object3D(),0,.9,.13);key.castShadow=true
Object.assign(key.shadow.camera,{left:-1.24,right:1.24,top:1.18,bottom:-1.18,near:.1,far:10})
key.shadow.mapSize.set(MASTER?2048:1024,MASTER?2048:1024);key.shadow.normalBias=.0014;key.shadow.bias=-.00014
const rim=add(scene,new T.DirectionalLight(0x56deff,3.65),1.5,1.71,-2.61)
const kicker=add(scene,new T.DirectionalLight(0xff8a30,2.73),-2,.6,-1.6)
const fill=add(scene,new T.HemisphereLight(0xbedfff,0x985139,.314))
const hit=add(scene,new T.PointLight(0xff8a22,.07,.87),0,1,.62)
const back=add(scene,new T.PointLight(0x2267ff,.2,2.6),-.24,1.34,-.6)
const softbox=add(scene,new T.DirectionalLight(0xffddaa,.515),-.14,.052,3.1)
const bounce=add(scene,new T.PointLight(0x6abef1,.051,1.94),-.66,.49,.89)

// The light players keep the silhouette, moving mechanics and string positions
// of their source. A travelling cut through the material exposes a luminous edge.
function spectrum(p){
 const rush={value:0},at={value:0},shimmer={value:0},partial={value:0}
 const baseHue={value:p.id<0?V(1,.018,.004):V(.307,.019,1)}
 const wash={value:p.id<0?V(1,.293,.051):V(.491,.213,1)}
 const cache=new Map()
 p.spirit={rush,at,shimmer,partial}
 p.stage.traverse(o=>{
  if(!o.isMesh)return
  o.castShadow=false;o.receiveShadow=false
  const m=o.material
  const type=m===gold||m===silver||m===cream||m===spark?0:m===ivory?1:m===maple||m===wood||m.bumpMap?2:m===jade?3:4
  if(!cache.has(type)){
   let shader=new T.ShaderMaterial({blending:T.NoBlending,uniforms:{rush,at,shimmer,partial,baseHue,wash,kind:{value:type},origin:{value:p.stage.position}},
    vertexShader:`
    varying vec3 vPoint,vNormalW;
    void main(){
     vec4 v=modelMatrix*vec4(position,1.);
     vPoint=v.xyz;
     vNormalW=normalize(transpose(mat3(viewMatrix))*normalMatrix*normal);
     gl_Position=projectionMatrix*viewMatrix*v;
    }`,fragmentShader:`
    uniform float rush,at,shimmer,partial,kind;
    uniform vec3 baseHue,wash,origin;
    varying vec3 vPoint,vNormalW;
    float sq(float x){return x*x;}
    float hsh(vec3 p){
      vec3 a=fract(p*vec3(.1031,.11369,.13787));a+=dot(a,a.yzx+19.19);
      return fract((a.x+a.y)*a.z);
    }
    void main(){
     vec3 p=vPoint-origin,N=normalize(vNormalW),V=normalize(cameraPosition-vPoint);
     float view=clamp(dot(N,V),0.,1.);
     float rim=pow(1.-view,2.1);
     float facing=dot(N,normalize(vec3(-.6,.72,.44)));
     float lit=.12+.88*clamp(.65*facing+.45,0.,1.);
     float glint=pow(max(0.,dot(N,normalize(V+vec3(-.43,.68,.73)))),32.);
     float fold=sin(9.4*p.x+6.6*p.z-5.3*at)*.073+sin(p.y*19.7+6.*p.x+4.1*at)*.047;
     float lines=sin(100.*p.y+31.*p.x+24.*p.z+12.*fold-at*5.7);
     float sparkle=hsh(floor(p*220.));
     // A translucent shell, with depth writes for its closest surface only.
     // The travelling light hugs the instrument and never clips a horizontal
     // slice out of the body while appearing or returning to the porcelain.
     float dist=rush*2.235-.27-p.y+fold*.83+.042*(sparkle-.5);
     float phase=2.2*sin(12.6*p.z+8.9*p.x-3.1*at)+sin(11.9*p.y-2.37*at);
     float lattice=.5+.5*cos(24.3*p.y+17.1*p.z+10.43*p.x+phase+5.9*at);
     float faceted=pow(lattice,5.);
     float glow=pow(lattice,19.);
     float strength=smoothstep(.04,.973,rush);
     float edge=exp(-6.47*abs(dist))*(1.-smoothstep(.85,1.,rush))*.58;
     float contour=.12+.33*faceted+.59*rim+.18*step(.23,p.z)+.24*step(kind,.5);
     float materialize=clamp(strength*(1.+(1.-strength)*(.78*faceted-.179))+edge*.41,0.,1.);
     float fragment=exp(-6.8*sq(p.y-.806-.247*sin(at*5.2+p.x*4.7)-.189*cos(7.5*p.z-.8)));
     float breath=.64+.36*sin(at*10.4-7.7*p.x+5.25*p.z);
     float glimpse=clamp(contour*(.074+.82*fragment*breath),.012,.749);
     float veil=mix(materialize,glimpse*smoothstep(.04,.64,rush),partial);
     vec3 halo=.58*baseHue+.23*wash;
     vec3 color=baseHue*(.069+.19*lit+.019*lines);
     if(kind<.5)color=wash*(.29+.98*lit)+vec3(.45,.32,.19)*glint;
     else if(kind<1.5)color=baseHue*(.11+.38*lit)+wash*.17*lit+vec3(.39,.313,.316)*pow(lit,2.8);
     else if(kind<2.5)color=baseHue*(.037+.16*lit+.009*sin(p.x*480.+4.*p.y));
     else if(kind<3.5)color=wash*(.66+.8*lit)+vec3(.33);
     else color=baseHue*(.019+.061*lit);
     float filigree=pow(max(0.,lines),19.)*(.029+.047*lit);
     float fleck=smoothstep(.979,.999,sparkle)*pow(.5+.5*cos(p.y*37.+p.z*61.+at*8.),2.);
     color+=vec3(.91,.85,.81)*glint*.68+halo*(1.11*rim+.051*lit+filigree)+wash*fleck*.54;
     color+=wash*(edge*2.+1.72*pow(1.-view,7.))+.16*vec3(1.)*pow(1.-view,13.);
     color+=vec3(1.,.75,.39)*edge*1.18;
     color*=.598+shimmer*.198+.063*sin(at*2.43+p.y*5.7);
     color+=baseHue*glow*(.087+.34*partial)+wash*faceted*(1.-strength)*.22;
     gl_FragColor=vec4(color*veil,veil);
    }`})
   cache.set(type,shader)
  }
  o.material=cache.get(type)
 })
}
// Stars live on a distant sphere, independent of the moving roof.
// The bright band crosses the oculus at a slight diagonal.
const universe=surface(4096,2048,(c,w,h)=>{
 c.fillStyle='#03071b';c.fillRect(0,0,w,h)
 function glow(x,y,r,col,a){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,col);g.addColorStop(1,col+'00');c.globalAlpha=a
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
 c.globalCompositeOperation='lighter'
 for(let i=0;i<8700;i++){
  const x=rnd()*w,center=h*(.312+.15*sin(TAU*x/w+.034)+.037*sin(TAU*4*x/w+.24))
  const y=center+(rnd()+rnd()-1)*(rnd()>.64?275:122)
  const r=4+rnd()**3*155
  const col=rnd()<.42?'#306eff':rnd()<.59?'#b84dbb':rnd()>.52?'#48beff':'#ffc981'
  glow(x,y,r,col,.009+.019*rnd())
 }
 c.globalCompositeOperation='source-over'
 for(let i=0;i<1078;i++){
  const x=rnd()*w,y=h*(.312+.15*sin(TAU*x/w+.034)+.037*sin(TAU*4*x/w+.24))+(rnd()+rnd()-1)*92+29*sin(x*.02)
  glow(x,y,8+rnd()**3*94,'#050625',rnd()*.368)
 }
 c.globalCompositeOperation='lighter'
 for(let i=0;i<38800;i++){
  const x=rnd()*w,y=rnd()*h*.73,r=.34+rnd()**6*1.47
  let col=rnd()>.79?'#ffd596':rnd()>.4?'#b4d7ff':'#eaf6ff'
  if(r>1.46)glow(x,y,r*3.23,col,.22)
  c.globalAlpha=.37+rnd()*.6;c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
 }
 for(let i=0;i<506;i++){
  let x=rnd()*w,y=38+rnd()*(h*.62),r=1.44+rnd()**2*2.19
  let col=rnd()>.7?'#ffc676':'#9adeff'
  glow(x,y,r*6,col,.49)
  c.globalAlpha=.9;c.fillStyle='#fffffc'
  c.fillRect(x-.54,y-r*3,1.08,6*r);c.fillRect(x-2*r,y-.5,4*r,1.)
  c.beginPath();c.arc(x,y,r*.79,0,TAU);c.fill()
 }
})
universe.wrapS=T.RepeatWrapping
function mood(t){
 const fire=windowAt(2.84,3.54,11.38,12.41,t),pool=windowAt(11.53,12.86,20.53,21.21,t)
 const joy=windowAt(20.64,21.18,29.52,30.17,t)
 const volley=windowAt(29.55,30,37.31,37.84,t)
 const ruby=windowAt(29.86,30.21,31.72,32.25,t)+windowAt(35.93,36.03,36.36,36.61,t)
 const purple=windowAt(33.83,34.26,35.87,36.1,t)+windowAt(36.92,37.05,37.41,37.85,t)
 const dark=windowAt(37.47,37.91,37.984,38.26,t)
 const solo=windowAt(37.78,38.17,41.55,42.96,t)
 const boom=bell(48.21,.114,t),chorus=windowAt(48.08,48.77,55.16,56.58,t)
 const cosmo=windowAt(48.47,50.34,55.24,56.44,t)
 const chord=windowAt(54.18,54.46,55.268,56.25,t)
 const rise=windowAt(42.15,44.86,47.41,47.74,t)
 const coda=ease(55.42,56.51,t)
 const fuel=windowAt(37.85,38.23,47.264,47.791,t)
 return {t,fire,pool,joy,volley,ruby,purple,dark,solo,boom,chorus,cosmo,chord,rise,coda,fuel}
}
function lights(m){
 let {t,fire,pool,joy,volley,ruby,purple,dark,solo,boom,chorus,cosmo,chord,rise,coda,fuel}=m
 const {accent,effect}=lead.a,red=fire+.78*ruby,vio=joy+.87*purple
 const x=lead.source
 hit.position.copy(x).add(V(-.033,.043,.083))
 hit.color.setHex(0xffad48).lerp(new T.Color(0xff490d),red).lerp(new T.Color(0x9dfaff),pool).lerp(new T.Color(0xd586ff),vio)
 hit.intensity=.003+.054*clamp(effect,0,1.35)+.035*accent
 key.intensity=1.88+.67*chorus+.254*fire-.3*pool+.51*solo+.19*chord
 key.position.set(-2.67+1.39*pool+1.91*solo,4.23,2.86-.75*pool-1.6*solo)
 key.color.setHex(0xffe6c6).lerp(new T.Color(0xffd095),fire).lerp(new T.Color(0xbde7ff),pool).lerp(new T.Color(0xffdfbf),chord)
 rim.intensity=3.88+1.73*pool+1.63*vio+2.01*red+2.94*chorus
 rim.color.setHex(0x56deff).lerp(new T.Color(0xff390a),red).lerp(new T.Color(0x9861ff),vio+.4*rise).lerp(new T.Color(0xffaa34),chord)
 kicker.intensity=2.444+2.02*red+.9*chorus
 kicker.color.setHex(0xff8a30).lerp(new T.Color(0x166dff),pool+.541*solo).lerp(new T.Color(0xff60ce),vio)
 back.intensity=.285+.45*pool+.4*fire+.38*rise+1.4*chord
 back.color.setHex(0x177eff).lerp(new T.Color(0xff3011),red).lerp(new T.Color(0xad27ff),vio).lerp(new T.Color(0xff8f18),chord)
 softbox.intensity=.487-.395*solo+.128*accent-.11*pool-.16*coda
 bounce.color.setHex(0xffb363).lerp(new T.Color(0x32baff),pool+.94*solo).lerp(new T.Color(0xb543ff),vio)
 bounce.intensity=.041+.217*pool+.128*vio*accent+.129*chord
 jade.emissive.setHex(0x00b8ed);jade.emissiveIntensity=.107*pool+.475*solo+.26*accent+.44*chord+bell(56.227,.211,t)
}
function spiritLevel(t,id,mirror=false){
 const r=id<0
 const duel=r?windowAt(29.898,30.526,31.64,32.247,t)+windowAt(35.824,36.121,36.294,36.753,t):windowAt(33.76,34.426,35.626,36.05,t)+windowAt(36.827,37.11,37.313,37.684,t)
 const reveal=r?ease(44.036,44.672,t):ease(42.034,42.789,t)
 return Math.max(.699*duel,reveal*(mirror?1:1-ease(55.36,56.312,t)))
}
function setCast(t,ref){
 for(const p of [rouge,violet]){
  const h=spiritLevel(t,p.id,ref)
  p.stage.visible=h>.04
  p.spirit.rush.value=h
  p.spirit.at.value=t
  p.spirit.shimmer.value=(p.a?.effect||0)+bell(54.316,.28,t)
  p.spirit.partial.value=t<38?.983:0
 }
}
