const gold=metal(0xffb408,32,0x96602a),red=metal(0xcd3020),cream=0xffefbf,iron=metal(0x263244),bronze=metal(0xd3873e),hide=0x552720,tyre=0x18202d
const hull=[[-2.15,.59],[-1.95,.72],[-1.52,.735],[-1.3,.69],[-.65,.685],[.2,.64],[.7,.58],[1.3,.47],[2.65,.265],[3.32,.19],[3.58,.075],[3.6,.01]]
function loft(p,arr,c){return obj(p,grid(64,arr.length-1,(u,v,i,j)=>{let [z,r]=arr[j];return [r*cos(TAU*u),r*sin(TAU*u),z]}),c)}
loft(plane,hull,gold)
loft(plane,[[-2.17,.588],[-2.11,.7],[-2.02,.755],[-1.5,.748]],red)
for(let [z,r] of [[-2.08,.72],[-1.52,.747],[-1.39,.715],[2.39,.311],[2.54,.29]])ring(plane,z>0?red:bronze,0,0,z,r,.026)
for(let i=0;i<32;i++){let a=TAU*i/32;ball(plane,iron,.752*cos(a),.752*sin(a),-1.6,.021);if(i%2==0)line(plane,iron,.083,[.2*cos(a),.2*sin(a),-2.16],[.52*cos(a),.52*sin(a),-2.16])}
ball(plane,tyre,0,0,-2.16,.592,.592,.035)
ring(plane,bronze,0,0,-2.195,.546,.027)
ball(plane,red,0,0,-2.4,.28,.28,.34)
ball(plane,cream,0,0,-2.695,.115,.115,.067)
const spin=group(plane,0,0,-2.32)
for(let k=0;k<8;k++){let g=group(spin);g.rotation.z=k*PI/8;let m=new T.MeshBasicMaterial({color:0x3d2730,transparent:true,opacity:.115,depthWrite:false});ball(g,m,0,0,0,.099,1.455,.034)}
const disc=obj(spin,new T.CircleGeometry(1.48,100),shader(`
vec2 p=v-.5;float l=length(p)*2.,a=atan(p.y,p.x);float q=.5+.5*cos(a*2.+t*31.+l*.6);
gl_FragColor=vec4(l>.895?vec3(1.,.82,.38):vec3(.15,.16,.18),.055+.16*pow(q,4.)+.18*smoothstep(.884,.902,l));`,true))
disc.castShadow=false
// Airfoil with stitched fabric ribs and painted wing tips
for(let upper of [false,true]){
let w=upper?4.56:4.29,y=upper?1.27:-.4,z=upper?-.77:-.42
const wing=grid(360,40,(u,v,i,j)=>{
let x=(u*2-1)*w, a=abs(x),b=TAU*v,chord=sqrt(max(.002,1-pow(max(0,(a-w+.39)/.39),2))),rib=pow(.5+.5*cos(x*TAU/.305),7)
let c=C(a>w-.45?0xd5371c:a>w-.62?0xffefc6:0xffbd0b).multiplyScalar((1-.09*rib)*(.99+.01*sin(141*a))*(j>20?.89:1))
if(cos(b)>.68&&cos(b)<.82&&a>2.6)c.multiplyScalar(.62)
return [x,y+.045*a+chord*(.093*sin(b)*(1-.32*cos(b))+.045*(1-cos(b)**2)+.012*rib),z+.78*cos(b)*chord+.037*a,c]})
let o=obj(plane,wing,vmat());o.castShadow=o.receiveShadow=true
for(let side of [-1,1]){
for(let i=1;i<=13;i++){let x=i*.305*side,a=abs(x);pipe(plane,i>12?cream:0xffce42,.008,[-.72,-.5,-.2,.18,.5,.72].map(q=>[x,y+.045*a+.014+.129*sqrt(1-(q/.78)**2)*(1-.25*q),z+q+.037*a]))}
}}
for(let side of [-1,1]){
for(let d of [-.47,.47]){
let A=[side*3.23,-.27,-.28+d],B=[side*3.35,1.41,-.63+d],E=[side*.81,1.29,-.74+d],F=[side*.66,-.37,-.395+d]
line(plane,iron,.043,A,B);line(plane,iron,.034,[side*.40,.32,-.61+d],E)
line(plane,iron,.012,A,E);line(plane,iron,.012,B,F)
for(let P of [A,B,E])ball(plane,bronze,...P,.078,.086,.068)
}
for(let z of [-1.34,.12])line(plane,iron,.054,[.4*side,-.41,z],[.79*side,-1.16,-.86])
let wheel=group(plane,.8*side,-1.16,-.86);wheel.rotation.y=PI/2
ring(wheel,tyre,0,0,0,.303,.121);ball(wheel,red,0,0,0,.255,.255,.103);ring(wheel,cream,0,0,.09*side,.167,.014);ball(wheel,bronze,0,0,.115*side,.096)
pipe(plane,bronze,.083,[[.68*side,-.13,-1.52],[.71*side,-.22,-1.28],[.72*side,-.32,-.95]])
pipe(plane,red,.048,[[side*.67,.03,-1.34],[side*.688,.024,-.65],[side*.63,.18,.2],[side*.47,.116,1.34],[side*.25,.07,2.77]])
// enamel envelope badge
let badge=group(plane,side*.466,-.02,1.39);badge.rotation.y=side*(PI/2-.16)
box(badge,red,0,0,0,.56,.355,.023);box(badge,cream,0,0,.017,.504,.301,.014)
for(let m of [-1,1])line(badge,hide,.015,[m*.25,.15,.029],[0,-.04,.029])
}
line(plane,iron,.07,[-.86,-1.16,-.86],[.86,-1.16,-.86])
ball(plane,gold,0,.05,2.96,1.49,.064,.61)
ball(plane,red,0,.527,3.05,.068,.812,.585).rotation.x=.26
ball(plane,cream,0,.63,3.12,.071,.138,.584).rotation.x=.26
line(plane,iron,.037,[0,-.14,2.84],[0,-.445,3.24]);ring(plane,tyre,0,-.44,3.24,.105,.049).rotation.y=PI/2
for(let s of [-1,1]){line(plane,iron,.012,[0,1.03,3.18],[s*1.1,.07,2.99]);line(plane,iron,.015,[0,-.18,3],[s*1.12,.06,2.97])}
ball(plane,hide,0,.583,.44,.432,.118,.614)
let lip=ring(plane,bronze,0,.62,.44,.43,.045);lip.rotation.x=PI/2;lip.scale.y=1.36
ball(plane,0x251e26,0,.642,.44,.394,.071,.542)
ball(plane,0x744132,0,.79,.53,.317,.318,.24)
const head=group(plane,0,1.138,.444)
ball(head,hide,0,0,.02,.299,.321,.302);ball(head,0xe09363,0,-.066,-.129,.25,.23,.216)
ball(head,0x59291e,0,.031,.087,.309,.311,.279)
pipe(head,0xab7247,.009,Array.from({length:14},(_,j)=>[0,.316*sin(j*.2+.18),.072+.307*cos(j*.2+.18)]))
ball(head,0x271e27,0,.04,-.015,.315,.062,.312)
ball(head,0xf5ab77,0,-.079,-.34,.059,.046,.054)
for(let k of [-1,1]){
ball(head,hide,k*.267,-.052,.021,.062,.166,.146)
ball(head,bronze,k*.317,-.049,.021,.026,.097,.097)
ball(head,bronze,k*.13,.035,-.299,.148,.115,.074)
ball(head,0x183648,k*.13,.035,-.317,.125,.09,.069)
ball(head,0xfffcce,k*.13-.035,.071,-.378,.044,.014,.009).rotation.z=.39
}
ball(plane,red,0,.889,.51,.342,.102,.301)
const scarf=obj(plane,grid(60,4,()=>[0,0,0]),vmat())
scarf.material.vertexColors=false;scarf.material.color=C(0xff301e);scarf.frustumCulled=false
function wave(t){let p=scarf.geometry.attributes.position
for(let j=0;j<=4;j++)for(let i=0;i<=60;i++){let u=i/60,a=14*u-19*t;p.setXYZ(j*61+i,.12+u*.36+.13*u*sin(a*.74),.9+.154*u+.106*u*sin(a)+.21*(j/4-.5)+.028*cos(a+2*j),.63+1.85*u-.06*abs(j-2)*u)}
p.needsUpdate=true;scarf.geometry.computeVertexNormals();spin.rotation.z=t*25;head.rotation.y=.27*sin(t*2.7)+.33*bell(10,1,t);head.rotation.z=.085*sin(3*t)}
for(let side of [-1,1]){for(let j=0;j<9;j++){let a=TAU*j/9
ball(plane,iron,side*.8+.099*side,.167*cos(a)-1.16,.167*sin(a)-.86,.015)}}
const drops=new T.MeshPhongMaterial({color:0xfff9d1,transparent:true,opacity:.52,shininess:78})
for(let i=0;i<145;i++){let x=rr(-4,4),q=rr(-.65,.65),r=rr(.006,.019);ball(plane,drops,x,1.27+.045*abs(x)+.142*sqrt(1-(q/.78)**2)*(1-.3*q),-.77+.037*abs(x)+q,r,r*.49,r*1.6).castShadow=false}
