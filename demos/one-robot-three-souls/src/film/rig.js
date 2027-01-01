const V=(...a)=>new T.Vector3(...a),Y=V(0,1,0),Z=V(0,0,1),{PI,sin,cos,sqrt,exp,abs}=Math,TAU=PI*2
let seed=58763,rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true,alpha:false,powerPreference:CPU?'low-power':'high-performance'})
renderer.setSize(W,H);renderer.setClearColor(0,0)
const gl=renderer.getContext(),device=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
renderer.toneMapping=T.NoToneMapping;renderer.autoClear=false
renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.type=T.PCFSoftShadowMap
console.log('Native',renderer.domElement.width,renderer.domElement.height)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,W/H,.035,50)
function add(parent,o,x=0,y=0,z=0){parent.add(o);o.position.set(x,y,z);return o}
const group=(p,...a)=>add(p,new T.Group(),...a)
const mesh=(p,g,m,...a)=>{let o=add(p,new T.Mesh(g,m),...a);o.castShadow=o.receiveShadow=true;return o}
const mat=(color,metalness=.1,roughness=.38,map=null)=>new T.MeshStandardMaterial({color,metalness,roughness,map})
const basic=color=>new T.MeshBasicMaterial({color})
function surface(w,h,paint){
 const c=document.createElement('canvas');c.width=w;c.height=h
 paint(c.getContext('2d'),w,h)
 let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex
}
let env=surface(1024,512,(c,w,h)=>{
 c.fillStyle='#182133';c.fillRect(0,0,w,h)
 for(let [x,y,a,b,col] of [[120,50,68,220,'#ffdea4'],[655,52,170,135,'#ffe9d0'],[310,66,34,205,'#82dfff'],[876,88,60,205,'#cfffff'],[450,180,120,38,'#f59664'],[0,0,1024,30,'#fffffa'],[0,315,1024,5,'#bc9463']]){c.fillStyle=col;c.fillRect(x,y,a,b)}
})
env.mapping=T.EquirectangularReflectionMapping;scene.environment=env
let varnish=surface(2048,2048,(c,w,h)=>{
 let img=c.createImageData(w,h)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 let a=x+2.6*sin(.018*y)+5*sin(.004*y+.007*x),b=y+.031*x+5*sin(.026*x+.009*y)+12*sin(.021*x)
 let f=.844+.036*sin(.11*b+2*sin(.018*b)+sin(.04*a))+.023*sin(.25*b)+.052*sin(a*.39+.7*sin(.12*a))+.042*sin(a*2.2)+.074*rnd()-.062*Math.pow(.5+.5*cos(a*.56+.85*sin(a*.042)),9)
 img.data.set([235*f,157*f*f,86*f*f,255],4*(y*w+x))}
 c.putImageData(img,0,0)
})
varnish.wrapS=varnish.wrapT=T.RepeatWrapping
const gold=mat(0xf6b457,.86,.22),bronze=mat(0x93532b,.73,.31),jet=mat(0x131320,.64,.27),wood=mat(0x45201a,.23,.32,varnish),maple=mat(0xcf9d65,.18,.27,varnish),ivory=mat(0xffefd7,.12,.24),cream=mat(0xfad191,.25,.32),silver=mat(0xdedacc,.78,.26),jade=mat(0x05516a,.63,.18),black=mat(0x08060b,.05,.52),spark=basic(0xffdb87)
maple.bumpMap=varnish;maple.bumpScale=.00011;maple.envMapIntensity=.52
wood.envMapIntensity=.54;ivory.envMapIntensity=.34;cream.envMapIntensity=.6;gold.envMapIntensity=1.35
const sphere=new T.SphereGeometry(1,36,26),boxGeo=new T.BoxGeometry()
function oval(p,m,x,y,z,w,h=w,d=w){let o=mesh(p,sphere,m,x,y,z);o.scale.set(w,h,d);return o}
function box(p,m,x,y,z,w,h,d){let o=mesh(p,boxGeo,m,x,y,z);o.scale.set(w,h,d);return o}
function band(p,m,x,y,z,r,d,horizontal=true){let o=mesh(p,new T.TorusGeometry(r,d,10,r> .8?288:64),m,x,y,z);if(horizontal)o.rotation.x=PI/2;return o}
function rod(p,m,a,b,r,r2=r,n=24){let l=b.clone().sub(a);let o=mesh(p,new T.CylinderGeometry(r2,r,l.length(),n),m);o.position.lerpVectors(a,b,.5);o.quaternion.setFromUnitVectors(Y,l.normalize());return o}
function line(p,m,points,r,n=32){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>V(...a))),n,r,7,false),m)}
function turn(p,m,profile,x=0,y=0,z=0){return mesh(p,new T.LatheGeometry(profile.map(([y,r])=>new T.Vector2(r,y)),56),m,x,y,z)}
function plate(p,m,shape,z,depth,bevel=.004){return mesh(p,new T.ExtrudeGeometry(shape,{depth,bevelThickness:bevel,bevelSize:bevel,bevelSegments:4,curveSegments:26}),m,0,0,z)}
function makePlayer(id){
const shoes=[],gears=[],armatures=[]
const stage=group(scene),actor=group(stage)
const cello=group(actor,-.072,.162,.566)
cello.rotation.order='YXZ';cello.rotation.set(-.303,-.115,-.163)
rod(cello,silver,V(0,-.183,0),V(),.005)
turn(cello,jet,[[-.033,.008],[-.029,.015],[-.022,.013],[-.018,.016],[.014,.016]])
const ribs=[[.133,0,.24,.051,.24,.18],[.24,.263,.199,.307,.183,.334],[.178,.347,.187,.36,.19,.367],[.086,.352,.102,.525,.164,.511],[.156,.524,.153,.535,.158,.552],[.218,.715,.097,.786,0,.786]]
let outline=new T.Shape();outline.moveTo(0,0)
for(const [x,y,a,b,c,d] of ribs)outline.bezierCurveTo(x,y,a,b,c,d)
for(let i=ribs.length-1;i>=0;i--){
 let [x,y,a,b]=ribs[i],[,,, ,c,d]=ribs[i-1]||[0,0,0,0,0,0];outline.bezierCurveTo(-a,b,-x,y,-c,d)}
plate(cello,wood,outline,-.066,.13)
for(let z of [-.072,.068])plate(cello,maple,outline,z,.007)
for(let [f,m,r] of [[.989,gold,.0014],[.973,wood,.0022],[.962,cream,.0009]]){
const pts=outline.getPoints(32).map(v=>V(f*v.x,.4+f*(v.y-.4),.0797))
mesh(cello,new T.TubeGeometry(new T.CatmullRomCurve3(pts),460,r,6,true),m)}
// A continuous arched soundboard. A simple extrusion triangulates the outline
// in large facets which catch the key light as a discontinuity in the close-up.
function archZ(x,y){
 let span=.129+.060*exp(-(((y-.207)/.108)**2))+.033*exp(-(((y-.635)/.093)**2))
 let taper=clamp1(1-(x/span)**2)
 return .07912+.0218*Math.pow(taper,1.53)*Math.pow(Math.max(0,sin(PI*y/.786)),.76)
}
function clamp1(x){return Math.max(0,Math.min(1,x))}
const grid=[],uvs=[],links=[],nx=96,ny=180
let edge=[new T.Vector2(.0001,0)]
for(let j=0;j<ribs.length;j++){
 const [x,y,a,b,c,d]=ribs[j]
 let curve=new T.CubicBezierCurve(edge[edge.length-1],new T.Vector2(x,y),new T.Vector2(a,b),new T.Vector2(c,d))
 for(let i=1;i<=30;i++)edge.push(curve.getPoint(i/30))
}
// The C bout doubles back near the corners. Run the central rows along a monotone
// spine and interpolate quadratically to the exact outline to keep all quads face-up.
const spine=[0,.18,.323,.348,.535,.558,.786]
for(let j=0;j<=ny;j++){
 const l=Math.min(5,Math.floor(j/30)),u=j/30-l
 const mid=spine[l]*(1-u)+spine[l+1]*u,maxX=Math.max(edge[j].x,.00001)
 for(let i=0;i<=nx;i++){
  const a1=i/nx*2-1,x=a1*maxX,y=mid+(edge[j].y-mid)*a1*a1,z=archZ(x,y)
  grid.push(x,y,z);uvs.push(x+.5,y+.022)
  let a=j*(nx+1)+i
  if(j&&i)links.push(a-nx-2,a-nx-1,a-1,a-1,a-nx-1,a)
 }
}
for(let j=0;j<links.length;j+=3){
 const a=links[j]*3,b=links[j+1]*3,c=links[j+2]*3
 const signedArea=(grid[b]-grid[a])*(grid[c+1]-grid[a+1])-(grid[b+1]-grid[a+1])*(grid[c]-grid[a])
 if(!(signedArea>0))throw Error('Inverted face on soundboard '+j/3)
}
let topGeo=new T.BufferGeometry();topGeo.setAttribute('position',new T.Float32BufferAttribute(grid,3))
topGeo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));topGeo.setIndex(links);topGeo.computeVertexNormals()
const spruce=mat(0xbb8143,.12,.298,varnish)
spruce.envMapIntensity=.46;spruce.bumpMap=varnish;spruce.bumpScale=.000046
const arch=mesh(cello,topGeo,spruce)
for(let side of [-1,1]){
 const f=group(cello,side*.098,.418,0);f.scale.x=side
 const sh=new T.Shape()
 sh.moveTo(-.035,.10);sh.bezierCurveTo(.019,.12,-.024,-.118,.046,-.093)
 sh.bezierCurveTo(-.01,-.086,.017,.127,-.035,.10)
 plate(f,black,sh,0,.00048,.00054)
 for(const [x,y] of [[-.033,.098],[.043,-.092]]){
  oval(f,black,x,y,-.00015,.01,.011,.00055)
  band(f,bronze,x,y,-.0003,.011,.00083,false)
 }
 box(f,black,.003,0,.0001,.032,.002,.001).rotation.z=.22
 for(let o of f.children){
  o.updateMatrix()
  let geo=o.geometry.clone().applyMatrix4(o.matrix),p=geo.attributes.position
  for(let n=0;n<p.count;n++)p.setZ(n,p.getZ(n)+archZ(p.getX(n)+.098,p.getY(n)+.418)+.00085)
  geo.computeVertexNormals()
  o.geometry=geo;o.position.set(0,0,0);o.quaternion.identity();o.scale.set(1,1,1)
 }
}
rod(cello,wood,V(0,.724,0),V(0,1.311,.008),.041,.023)
rod(cello,jet,V(0,.536,.108),V(0,1.25,.04),.041,.021,48).scale.z=.54
rod(cello,jet,V(-.021,1.247,.05),V(.021,1.247,.05),.0054)
rod(cello,bronze,V(-.02,1.241,.051),V(.02,1.241,.051),.0014)
turn(cello,jet,[[.036,.009],[.09,.018],[.18,.023],[.25,.04],[.265,.04],[.276,0]],0,0,.117).scale.z=.4
line(cello,gold,[[0,.079,.124],[0,.16,.13],[0,.256,.136]],.002)
oval(cello,jade,0,.201,.133,.013,.024,.004)
// Carved, heart-pierced bridge cut across the four individual string seats.
let bridge=group(cello,0,.396,.0986)
bridge.rotation.x=PI/2
const bridgeWood=mat(0xffdfac,.04,.5,varnish)
const blank=new T.Shape()
blank.moveTo(-.048,0);blank.lineTo(-.023,0);blank.lineTo(-.023,.004)
blank.bezierCurveTo(-.024,.007,-.032,.005,-.031,.012)
blank.bezierCurveTo(-.029,.025,-.022,.028,0,.028)
blank.bezierCurveTo(.022,.028,.029,.025,.031,.012)
blank.bezierCurveTo(.032,.005,.024,.007,.023,.004)
blank.lineTo(.023,0);blank.lineTo(.048,0);blank.lineTo(.048,.004)
blank.bezierCurveTo(.046,.008,.037,.005,.037,.011)
blank.bezierCurveTo(.038,.019,.04,.03,.044,.036)
blank.lineTo(.05,.037);blank.lineTo(.049,.041)
blank.bezierCurveTo(.041,.041,.039,.037,.036,.034)
blank.bezierCurveTo(.023,.026,.008,.04,.021,.048)
blank.bezierCurveTo(.027,.051,.035,.048,.036,.045)
blank.lineTo(.049,.048);blank.lineTo(.045,.071)
blank.quadraticCurveTo(0,.093,-.045,.071)
blank.lineTo(-.049,.048);blank.lineTo(-.036,.045)
blank.bezierCurveTo(-.035,.048,-.027,.051,-.021,.048)
blank.bezierCurveTo(-.008,.04,-.023,.026,-.036,.034)
blank.bezierCurveTo(-.039,.037,-.041,.041,-.049,.041)
blank.lineTo(-.05,.037);blank.lineTo(-.044,.036)
blank.bezierCurveTo(-.04,.03,-.038,.019,-.037,.011)
blank.bezierCurveTo(-.037,.005,-.046,.008,-.048,.004);blank.closePath()
const cutout=new T.Path()
cutout.moveTo(0,.043);cutout.bezierCurveTo(-.004,.05,-.015,.05,-.012,.059)
cutout.bezierCurveTo(-.01,.066,-.002,.063,0,.057)
cutout.bezierCurveTo(.002,.063,.01,.066,.012,.059)
cutout.bezierCurveTo(.015,.05,.004,.05,0,.043)
blank.holes.push(cutout)
plate(bridge,bridgeWood,blank,0,.009,.00075)
for(let i=0;i<4;i++){let a=i-1.5;oval(bridge,cream,.021*a,.0823-.003*a*a,.0048,.0027,.00175,.0049)}
const strings=[]
function course(i,y){let a=i-1.5,u=(y-.391)/.858;return V(a*(.021-.012*u),y,(.183-.003*a*a)*(1-u)+.055*u)}
for(let i=0;i<4;i++){
 let a=i-1.5,b=1.13+.042*i,s=i%2?1:-1
 for(let [u,v] of [[V(a*.018,.245,.135),V(a*.021,.391,.183-.003*a*a)],[V(a*.009,1.249,.055),V(s*.012,1.274+.032*i,.008)]])rod(cello,i? silver:cream,u,v,.0014-i*.00017,.0014-i*.00017,8)
 const r=.00112-i*.00013, tube=mesh(cello,new T.CylinderGeometry(r,r,.858,12,100,true),i===0?cream:silver)
 tube.frustumCulled=false
 strings.push({tube,r,src:tube.geometry.attributes.position.array.slice()})
 oval(cello,gold,a*.018,.246,.138,.005,.009,.005)
 let y=1.274+.032*i
 rod(cello,jet,V(0,y,0),V(.061*s,y,0),.007)
 oval(cello,wood,.065*s,y,0,.019,.016,.009);oval(cello,gold,.066*s,y,.009,.006)
}
rod(cello,maple,V(0,1.245,0),V(0,1.4,-.014),.024,.027)
oval(cello,maple,0,1.419,0,.034,.052,.04)
for(let s of [-1,1]){
let points=[];for(let j=0;j<=60;j++){let q=j*.187,r=.034*(1-j/69);points.push([s*.034,1.42+r*sin(q),r*cos(q)])}
line(cello,maple,points,.006,70);oval(cello,gold,.039*s,1.42,0,.006)}
const bow=group(cello)
const pernambuco=mat(0x9d5226,.25,.266,varnish)
line(bow,pernambuco,[[-.096,0,.025],[.05,0,.024],[.27,0,.018],[.46,0,.0165],[.60,0,.019],[.68,0,.024]],.0048,96)
rod(bow,gold,V(-.101,0,.024),V(-.078,0,.024),.007)
box(bow,jet,-.041,0,.012,.06,.017,.026)
oval(bow,gold,-.037,0,.026,.005)
const silk=mat(0xffedc4,.2,.4)
box(bow,silk,.336,0,0,.702,.011,.0014)
for(let i=-8;i<=8;i++)rod(bow,i%4?ivory:cream,V(-.013,.00063*i,.00076),V(.683,.00063*i,.00076),.00019,.00018,5)
for(let s of [-1,1]){
 const peg=group(bow,-.038,.009*s,.014)
 peg.rotation.x=-s*PI/2
 band(peg,gold,0,0,0,.0078,.0012,false);oval(peg,jade,0,0,.0001,.0068,.0068,.001)
 oval(peg,ivory,0,0,.0008,.003,.003,.0008)
}
for(let x of [-.012,.042,.068,.071,.074,.634,.638,.642,.65,.653,.656]){
 let o=band(bow,gold,x,0,x<.1?.024:.022,.005,.00091,false);o.rotation.y=PI/2
}
rod(bow,silver,V(.046,0,.024),V(.068,0,.023),.0062)
for(let i=0;i<12;i++){
 let b=band(bow,bronze,.047+.0017*i,0,.024-i*.00008,.0063,.00032,false);b.rotation.y=PI/2
}
line(bow,wood,[[.67,0,.024],[.685,0,.018],[.687,0,.001]],.006)
for(let i=0;i<9;i++)rod(bow,i%2?gold:jet,V(i*.006,0,.024),V(i*.006+.006,0,.024),.007)

// A seat, paired mechanical legs, turned shins and articulated sabatons
turn(actor,jet,[[0,.227],[.034,.22],[.06,.1],[.14,.046],[.427,.04],[.48,.186],[.508,.19],[.516,0]],0,0,-.074)
for(let y of [.04,.45,.501])band(actor,gold,0,y,-.074,y==.45?.11:.19,.006)
function hinge(p,r){
 oval(p,jet,0,0,0,r);band(p,gold,0,0,0,r*.98,r*.049,false)
 for(let s of [-1,1]){
 let hub=group(p,s*r*.78,0,0);hub.rotation.y=s*PI/2
 oval(hub,bronze,0,0,0,r*.73,r*.73,r*.28)
 band(hub,gold,0,0,r*.18,r*.56,r*.063,false)
 oval(hub,jade,0,0,r*.24,r*.4,r*.4,r*.128)
 oval(hub,gold,0,0,r*.35,r*.131)}
}
function segment(p,r,lower=false){
 let g=group(p)
 rod(g,bronze,V(),V(0,1,0),r*.48,r*.41)
 let shell=turn(g,lower?ivory:wood,[[.114,r*.56],[.148,r*.81],[.22,r],[.37,r*1.025],[.476,r*.966],[.73,r*.71],[.82,r*.66],[.865,r*.55]])
 for(let [y,rad] of [[.132,.76],[.19,.95],[.766,.7],[.81,.68],[.866,.57]])band(g,gold,0,y,0,r*rad,.003)
 for(let i of [-1,1]){
 let strip=group(g);strip.rotation.y=i*.72
 line(strip,gold,[[0,.176,r*.9],[0,.32,r*1.03],[0,.48,r*.964],[0,.786,r*.68]],.002)
 }
 return g
}
function place(g,a,b){g.position.copy(a);let v=b.clone().sub(a);g.scale.y=v.length();g.quaternion.setFromUnitVectors(Y,v.normalize())}
for(let s of [-1,1]){
 let hip=V(s*.095,.575,-.034),knee=V(s*.306,.56,.317),ankle=V(s*.325,.091,s==1?.203:.367)
 place(segment(actor,.098),hip,knee);place(segment(actor,.068,true),knee,ankle)
 hinge(group(actor,...knee),.084);hinge(group(actor,...ankle),.05)
 let shoe=group(actor,...ankle);shoes.push(shoe);shoe.rotation.y=.34*s
 oval(shoe,jet,0,-.047,.048,.067,.048,.143);oval(shoe,wood,0,-.025,.035,.063,.052,.113)
 oval(shoe,ivory,0,-.039,.116,.061,.041,.08)
 let sole=band(shoe,gold,0,-.071,.06,.059,.004);sole.scale.y=2.1
}
oval(actor,wood,0,.62,0,.167,.137,.122)
const torso=group(actor,0,.68,-.027)
turn(torso,jet,[[0,.117],[.188,.066],[.343,.12],[.436,.106],[.556,.056],[.635,.054]])
for(let i=0;i<8;i++){let r=.1-.02*sin(i*.49)
 band(torso,i%2?bronze:gold,0,.037+.028*i,0,r,.01)}
turn(torso,wood,[[.164,.096],[.199,.13],[.335,.174],[.437,.202],[.498,.159],[.536,.082]]).scale.z=.74
for(let s of [-1,1]){
 let panel=oval(torso,ivory,s*.087,.415,.04,.113,.123,.119);panel.rotation.z=-s*.44
 for(let j=0;j<4;j++)line(torso,gold,[[s*.006,.24+j*.038,.123],[s*.087,.316+j*.036,.166],[s*.179,.41+j*.024,.12]],.004)
}
for(let i=0;i<6;i++)band(torso,i%2?gold:bronze,0,.531+i*.016,0,.08-.008*sin(i*.57),.006)
oval(torso,gold,0,.419,.146,.041,.062,.015);oval(torso,jade,0,.419,.157,.028,.05,.016)
const chestJewel=group(torso,0,.419,.173)
const head=group(torso,0,.725,.044)
oval(head,wood,0,.005,-.026,.144,.184,.131)
const enamel=id?ivory:ivory.clone()
let mask=turn(head,enamel,[[-.169,0],[-.166,.026],[-.144,.061],[-.108,.088],[-.06,.111],[-.014,.125],[.055,.128],[.102,.112],[.139,.084],[.162,.053],[.17,0]],0,0,.033)
mask.scale.z=.92
// Fine kintsugi tracery, temple wheels and fan crown
for(let s of [-1,1]){
 let ear=group(head,s*.132,-.003,-.008);ear.rotation.y=s*1.34
 oval(ear,jet,0,0,0,.064,.083,.025)
 for(let [r,d,z] of [[.061,.005,.012],[.051,.002,.018],[.032,.006,.02],[.019,.002,.028]])band(ear,gold,0,0,z,r,d,false)
 oval(ear,jade,0,0,.025,.02,.02,.011)
 let train=group(ear,0,0,.026);gears.push(train)
 for(let i=0;i<16;i++){
   let tooth=group(train);tooth.rotation.z=i*PI/8
   box(tooth,gold,0,.037,.001,.0052,.006,.003)
 }
 for(let i=0;i<12;i++)oval(ear,gold,.042*cos(i*PI/6),.042*sin(i*PI/6),.021,.003)
 line(head,gold,[[0,-.165,.063],[s*.062,-.117,.089],[s*.097,-.053,.091],[s*.125,.024,.067],[s*.108,.11,.053],[s*.055,.164,.03],[0,.173,.027]],.0036)
 line(head,gold,[[s*.128,.04,.063],[s*.1,.088,.097],[s*.065,.115,.111],[0,.093,.142]],.0026)
}
oval(head,gold,0,.093,.142,.009,.023,.005)
oval(head,jade,0,.094,.146,.006,.013,.003)
for(let i=-8;i<=8;i++){
 let g=group(head,0,0,-.075);g.rotation.z=i*.144
 let h=.233+.032*cos(i*PI/4)-.006*abs(i)
 rod(g,gold,V(0,.122,0),V(0,h,0),.005,.0015)
 oval(g,i%2?gold:jade,0,h-.021,0,.007,.026,.004)
 oval(g,spark,0,h+.003,0,.0036)
}
band(head,gold,0,0,-.085,.202,.0026,false)
let limbs=[]
for(let s of [-1,1]){
 let shoulder=group(torso,s*.225,.462,0);hinge(shoulder,.086)
 oval(shoulder,ivory,s*.008,.028,0,.103,.08,.102)
 band(shoulder,gold,s*.008,.003,0,.099,.005)
 let elbow=group(actor),wrist=group(actor),hand=group(actor)
 hinge(elbow,.055);hinge(wrist,.035);armatures.push(elbow,wrist)
 oval(hand,ivory,0,0,.006,.049,.043,.027)
 let fingers=[]
 for(let i=0;i<4;i++){
 let g=group(hand,(i-1.5)*.021,.019,.004)
 fingers.push(g)
 let end=.061-abs(i-1.3)*.008
 oval(g,bronze,0,.012,0,.01)
 rod(g,ivory,V(0,.012,0),V(0,.038,-.012),.009,.008)
 oval(g,gold,0,.038,-.012,.008)
 rod(g,ivory,V(0,.038,-.012),V(0,end,-.041),.008,.006)
 oval(g,wood,0,end,-.041,.0068)}
 line(hand,ivory,[[s*.034,-.012,0],[s*.055,.017,-.024],[s*.047,.029,-.055]],.011)
 limbs.push({s,shoulder,elbow,wrist,hand,fingers,upper:segment(actor,.058),lower:segment(actor,.052,true)})
}
const contact=group(cello)

// Accessory detailing follows the A13 pattern so the same player reads in the macro.
for(const a of limbs){
 for(let side of [-1,1]){
  const h=group(a.shoulder,.008*a.s,.028,0),pts=[]
  for(let j=0;j<=20;j++){
   let th=-.31+(PI/2+.31)*j/20,phi=side*(.8-.2*sin(th))
   pts.push([.1032*sin(phi)*cos(th),.0802*sin(th),.1022*cos(phi)*cos(th)])
  }
  line(h,gold,pts,.00156)
  if(side>0)oval(h,gold,0,.0802,0,.0055,.0029,.0055)
 }
}
for(let i=-7;i<=7;i++){
 const harp=group(head,0,0,-.074)
 harp.rotation.z=(i+.5)*.144
 const h=.193+.018*cos((i+.5)*PI/4)-.004*abs(i)
 rod(harp,bronze,V(0,.15,0),V(0,h,0),.0025,.0016)
 oval(harp,gold,0,h,0,.0036)
}

stage.position.set(id*1.48,0,id?-.21:0)
stage.rotation.y=-id*.265
const player={id,stage,actor,torso,head,cello,mask,enamel,bow,limbs,strings,course,contact,shoes,gears,place,chestJewel}
if(id&&typeof spectrum==='function')spectrum(player)
stage.updateMatrixWorld(true)
return player
}
const lead=makePlayer(0),rouge=makePlayer(-1),violet=makePlayer(1),players=[lead,rouge,violet]
