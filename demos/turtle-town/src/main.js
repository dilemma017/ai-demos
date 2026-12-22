import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {BokehPass} from 'three/addons/postprocessing/BokehPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {parts} from './parts1.js';import './town.js';import {pose} from './pose.js';import * as K from './kin.js';
import {shade,box,cyl,tube,rod,ball,lathe,tf} from './geo.js';import {MATS,woodMat,backdrop} from './look.js';import * as S from './sound.js';
const $=s=>document.querySelector(s),TAU=Math.PI*2,V=(...a)=>new T.Vector3(...a);
const R=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'});R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.02;document.body.prepend(R.domElement);
const sc=new T.Scene(),cam=new T.PerspectiveCamera(30,1,8,4000),bd=backdrop();
const dome=new T.Mesh(new T.SphereGeometry(1700,48,32),new T.MeshBasicMaterial({map:bd,side:T.BackSide,fog:false,color:'#ffffff'}));dome.position.y=120;sc.add(dome);sc.fog=new T.Fog('#54331f',900,2300);
{const es=new T.Scene(),b=(c,i,s,p)=>{const m=new T.Mesh(new T.BoxGeometry(...s),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i)}));m.position.set(...p);es.add(m)};es.add(new T.Mesh(new T.SphereGeometry(20,24,16),new T.MeshBasicMaterial({color:'#5b4030',side:T.BackSide})));b('#ffe0b0',9,[7,4,.2],[-4,8,9]);b('#ffd090',5,[.2,5,7],[-11,5,-2]);b('#bcd6ff',3.2,[.2,6,5],[11,5,3]);b('#fff0d8',5,[6,.2,6],[2,12,0]);b('#7a4a28',1,[40,.2,40],[0,-3,0]);
 const p=new T.PMREMGenerator(R);sc.environment=p.fromScene(es,.03).texture;sc.environmentIntensity=.62}
const key=new T.DirectionalLight('#ffd9a6',3.1);key.castShadow=true;key.shadow.mapSize.set(4096,4096);Object.assign(key.shadow.camera,{left:-210,right:210,top:210,bottom:-210,near:50,far:1100});key.shadow.bias=-.0004;key.shadow.normalBias=.5;key.shadow.radius=3.5;sc.add(key,key.target);
const rim=new T.DirectionalLight('#9fc3ff',1.05);sc.add(rim,rim.target);const fill=new T.PointLight('#ffbf7a',0,420,1.6);sc.add(fill);
// table and props
const table=new T.Group();sc.add(table);const mat=(k,seed=1,s=1)=>woodMat(MATS[k][1],MATS[k][2],MATS[k][3],MATS[k][4],seed,s);
const M=(g,m,cast=true)=>{const o=new T.Mesh(shade(g),m);o.castShadow=cast;o.receiveShadow=true;table.add(o);return o};
for(let i=0;i<9;i++)M(tf(box(2300,30,97.4,[0,0,0],[0,0,0],1.6),{p:[0,-15.02,-390+i*98]}),woodMat(['#a86b3c','#9c6034','#b07242','#a46739'][i%4],.95,.58,{},i*3.7+2,.33));
{const y=woodMat('#e9c77b',.5,.5,{},4);M(box(300,3,26,[-20,1.5,-150],[0,.05,0],.4),y);const tk=[];for(let i=0;i<=25;i++)tk.push(box(.6,.3,i%5?6:12,[-145+i*10,3.1,-141-(i%5?0:-0)-(i%5?0:3)],[0,0,0],0));const ink=mat('ink');for(const t of tk){const m=M(t,ink,false);m.rotation.y=.05;m.position.z=-1}
 const bk=[['#7d2f25',230,30,150],['#35544a',210,24,140],['#c08b3a',190,34,130]];let h=0;for(const[c,w,t,d]of bk){const r=(h%7)*.03-.06;M(box(w,t,d,[430,h+t/2,-290],[0,r,0],1.5),woodMat(c,.15,.75));M(box(w-5,t-6,d-1,[433,h+t/2,-287],[0,r,0],.3),woodMat('#efe2c4',.5,.9,{},3,.6));h+=t}
 const mug=woodMat('#d9d2c4',0,.25);M(tf(lathe([[0,0],[34,0],[38,6],[40,80],[37,82],[35,78],[33,8],[0,7]],56),{p:[-420,0,-250]}),mug);{const h=new T.Mesh(new T.TorusGeometry(22,4.6,20,48,Math.PI*1.06),mug);h.rotation.z=-Math.PI*.53;h.position.set(-383,42,-250);h.castShadow=true;table.add(h)}M(tf(cyl(35.6,0,1,48),{p:[-420,66,-250]}),woodMat('#3a1d10',0,.15));
 const pc=(x,z,r,c)=>{const g=[[rod([0,4,0],[130,4,0],4,4,6),woodMat(c,.1,.35)],[rod([130,4,0],[146,4,0],4,.9,12),woodMat('#e6c18b',.8,.7)],[rod([146,4,0],[149,4,0],.9,.2,8),mat('ink')],[rod([-10,4,0],[0,4,0],4.2,4.2,14),mat('brass')]];for(const[q,m]of g){const o=M(q,m);o.position.set(x,0,z);o.rotation.y=r}};pc(150,-205,.35,'#2f6f73');pc(-250,170,-.5,'#d0532f');
 M(tf(lathe([[0,0],[26,0],[36,54],[39,55],[39,63],[34,63],[32,56],[0,55]],48),{p:[210,0,-330]}),woodMat('#c56a42',.3,.8));const lf=mat('leafB',2),lf2=mat('leafA',3);for(let i=0;i<34;i++){const a=i*2.4,e=.35+(i%7)*.16,L=46+(i%5)*13;const o=M(ball(1,[0,L*.62,0],[8,L*.55,1.6],12),i%3?lf:lf2);o.position.set(210,56,-330);o.rotation.set(0,a,0);o.rotateZ(e)}}
// turtle
const turtle=new T.Group();sc.add(turtle);const links={},meshes=[];for(const k of Object.keys(pose(0))){links[k]=new T.Group();links[k].matrixAutoUpdate=false;turtle.add(links[k])}
const shared={};parts.forEach((p,i)=>{const seed=p.tram||p.town?1:(i*1.37)%9;const key=p.group+(p.tram||p.town?'t':i);const m=shared[key]??=mat(p.group,seed);const o=new T.Mesh(shade(p.geo),m);o.castShadow=p.group!=='glow';o.receiveShadow=true;o.userData=p;p.mesh=o;links[p.link].add(o);meshes.push(o)});
const stand=new T.Group();for(const x of[-32,8]){const m=new T.Mesh(shade(box(9,K.H+7,42,[x,(K.H-6.6)/2-3+3.5-3.5,0],[0,0,0],1)),mat('sleeper',5));m.scale.y=(K.H+3)/(K.H+7);m.castShadow=m.receiveShadow=true;stand.add(m)}sc.add(stand);stand.visible=false;
// state
let q=0,mode='idle',t=0,rate=0,explode=0,explodeT=0,shellOn=true,muted=false,near=0;const DUR=66,Q0=0,CR=.42;let auto=true;
const ZL={'Frame right':42,'Frame left':-42},LK={crank:[0,0,86],idler:[0,0,64],axF:[26,0,0],axR:[-26,0,0],ring:[0,42,0],vs:[0,72,0],rotor:[0,128,0],head:[56,0,0],rodH:[34,-26,0],tail:[-56,0,0],rodT:[-34,-26,0]};
for(const L of K.LEGS){LK['leg'+L.n]=[L.x>0?26:-26,0,L.s*84];LK['rk'+L.n]=[L.x>0?26:-26,0,L.s*58]}
const SHELL=/^(Shell|Scutes)/;
function place(q,wk){const P=pose(q),e=explode*explode*(3-2*explode);for(const k in links){links[k].matrix.copy(P[k]);const o=LK[k];if(e>0&&o){links[k].matrix.elements[12]+=o[0]*e;links[k].matrix.elements[13]+=o[1]*e;links[k].matrix.elements[14]+=o[2]*e}links[k].matrixWorldNeedsUpdate=true}
 for(const m of meshes){const p=m.userData;m.visible=shellOn||!SHELL.test(p.name);if(p.link==='body')m.position.set(0,e*(SHELL.test(p.name)?70:p.lift?(p.name.startsWith('Windmill cap')?128:104):p.name==='Deck and column'?22:0),e*(ZL[p.name]??0))}
 for(const m of meshes){const n=m.userData.name;if(m.userData.tram)m.position.y=e*46}
 if(wk){const w=K.walk(q),r=K.rest(q);turtle.position.set(wk.x+w.x,r.y,0);turtle.rotation.set(r.roll,0,r.pitch,'XZY')}else{turtle.position.set(0,3.2,0);turtle.rotation.set(0,0,0)}}
// cinematic camera, positions relative to the turtle
const KEYS=[[0,[470,62,300],[18,74,0],27],[9,[360,92,330],[12,84,0],27],[17,[215,168,285],[4,104,0],27],[24,[112,186,176],[2,120,6],27],[31,[-18,172,196],[0,122,6],27],[37,[-120,96,214],[-16,78,10],27],[43,[-104,34,205],[-20,50,20],27],[50,[-52,40,196],[-14,53,22],27],[56,[58,54,196],[10,60,24],27],[61,[190,96,300],[8,82,0],27],[66,[330,128,400],[4,86,0],27]];
const spl=i=>new T.CatmullRomCurve3(KEYS.map(k=>V(...k[i])),false,'centripetal'),cP=spl(1),cT=spl(2);
const uAt=t=>{const n=KEYS.length-1;let i=0;while(i<n-1&&t>KEYS[i+1][0])i++;const m=j=>{if(j<=0||j>=n)return 0;return 2/(KEYS[j+1][0]-KEYS[j-1][0])};const h=KEYS[i+1][0]-KEYS[i][0],s=T.MathUtils.clamp((t-KEYS[i][0])/h,0,1);const s2=s*s,s3=s2*s;return(i*(2*s3-3*s2+1)+(i+1)*(3*s2-2*s3)+m(i)*h*(s3-2*s2+s)+m(i+1)*h*(s3-s2))/n};
const ctl=new OrbitControls(cam,R.domElement);ctl.enableDamping=true;ctl.minDistance=90;ctl.maxDistance=900;ctl.maxPolarAngle=1.56;ctl.target.set(0,82,0);
const comp=new EffectComposer(R,new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4}));comp.addPass(new RenderPass(sc,cam));const ao=new GTAOPass(sc,cam,4,4);ao.updateGtaoMaterial({radius:13,distanceExponent:1.4,thickness:8,scale:1.25,samples:12});ao.updatePdMaterial({lumaPhi:10,depthPhi:2,normalPhi:3,radius:5,rings:2,samples:12});comp.addPass(ao);
const bok=new BokehPass(sc,cam,{focus:400,aperture:.00001,maxblur:.007});comp.addPass(bok);const bloom=new UnrealBloomPass(new T.Vector2(4,4),.16,.6,.92);comp.addPass(bloom);comp.addPass(new OutputPass());
let pr=Math.min(devicePixelRatio,1.75);function size(){const w=innerWidth,h=innerHeight;cam.aspect=w/h;R.setPixelRatio(pr);R.setSize(w,h);comp.setPixelRatio(pr);comp.setSize(w,h)}addEventListener('resize',size);
const X0=-470,smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
const qAt=t=>{const u=Math.min(t,2.5);return TAU*CR*(t<2.5?u*u/5:t-1.25)}; // crank eases in over 2.5 s
const portrait=()=>cam.aspect<1?1/Math.max(.5,cam.aspect):1;
function film(t){if(mode==='idle'&&cam.aspect>1)cam.setViewOffset(innerWidth,innerHeight,-innerWidth*.13,0,innerWidth,innerHeight);else if(cam.view)cam.clearViewOffset();q=qAt(t);place(q,{x:X0});const u=uAt(t),p=cP.getPoint(u),k=cT.getPoint(u),x=turtle.position.x,xs=X0+K.STRIDE*q*.5/TAU;near=smooth(37,43,t)*(1-smooth(57,62,t));p.sub(k).multiplyScalar(1+(portrait()-1)*.62).add(k);cam.position.copy(p).add(V(xs,0,0));cam.lookAt(k.x+xs,k.y,k.z);cam.fov=KEYS[0][3];
 const f=cam.position.distanceTo(V(k.x+xs,k.y,k.z));bok.uniforms.focus.value=f-(near>.5?4:30);bok.uniforms.aperture.value=1.7e-5*(1+1.1*near+.8*smooth(18,26,t)*(1-smooth(32,38,t)));$('#fade').style.opacity=Math.max(1-smooth(0,1.6,t),smooth(DUR-1.4,DUR-.1,t));lights(xs)}
function lights(x){key.position.set(x-190,440,330);key.target.position.set(x,50,0);rim.position.set(x+260,240,-420);rim.target.position.set(x,60,0);fill.position.set(x-30,52,170);fill.intensity=2200+near*2600}
function show(m){cam.clearViewOffset();mode=m;document.body.dataset.mode=m;stand.visible=m==='shop';ctl.enabled=m==='shop';if(m==='film'){explode=explodeT=0;$('#ex').value=0;shellOn=true;$('#sh').checked=true;t=0}else{near=0;show.e=0;explode=explodeT=0;$('#ex').value=0;q=q%(TAU*12);cam.fov=30;cam.position.set(300,165,330).multiplyScalar(portrait());ctl.target.set(4,78,0);$('#fade').style.opacity=0;bok.uniforms.aperture.value=0}cam.updateProjectionMatrix()}
// direct cranking in the workshop
const ray=new T.Raycaster(),pt=new T.Vector2();let grab=null;const hub=()=>{const v=V(0,K.YC,90+(explode*86)).applyMatrix4(turtle.matrixWorld).project(cam);return[(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]};
R.domElement.addEventListener('pointerdown',e=>{if(mode!=='shop')return;pt.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);ray.setFromCamera(pt,cam);const h=ray.intersectObjects(meshes.filter(m=>m.visible))[0];if(h&&/crank|knob/i.test(h.object.userData.name)&&h.object.userData.link==='crank'){const c=hub();grab=Math.atan2(e.clientY-c[1],e.clientX-c[0]);ctl.enabled=false;auto=false;$('#au').checked=false}},true);
addEventListener('pointermove',e=>{if(grab===null)return;const c=hub(),a=Math.atan2(e.clientY-c[1],e.clientX-c[0]);let d=a-grab;d-=TAU*Math.round(d/TAU);grab=a;const s=cam.position.z>0?1:-1;const o=q;q+=d*s;if(q>o)S.events(o,q,.5)});addEventListener('pointerup',()=>{grab=null;ctl.enabled=mode==='shop'});
$('#go').onclick=$('#re').onclick=()=>{S.start();show('film')};$('#ws').onclick=$('#ws2').onclick=()=>{S.start();show('shop')};$('#mu').onclick=()=>{muted=!muted;S.mute(muted);$('#mu').textContent=muted?'Sound off':'Sound on'};$('#ex').oninput=e=>explodeT=+e.target.value;$('#sh').onchange=e=>shellOn=e.target.checked;$('#au').onchange=e=>auto=e.target.checked;
const used=[...new Set(parts.map(p=>p.group))];$('#leg').innerHTML=used.map(g=>`<button data-g="${g}" title="Download STL files"><i style="background:${MATS[g][1]}"></i>${MATS[g][0]}<b>${parts.filter(p=>p.group===g).length}</b></button>`).join('');
const stl=ps=>{let n=0;for(const p of ps)n+=p.geo.index.count/3;const b=new DataView(new ArrayBuffer(84+50*n));b.setUint32(80,n,true);let o=84;for(const p of ps){const a=p.geo.attributes.position.array,x=p.geo.index.array;for(let i=0;i<x.length;i+=3){for(let k=0;k<3;k++){const j=x[i+k]*3;b.setFloat32(o+12+12*k,a[j],true);b.setFloat32(o+16+12*k,-a[j+2],true);b.setFloat32(o+20+12*k,a[j+1],true)}o+=50}}return new Blob([b.buffer])};
$('#leg').onclick=e=>{const b=e.target.closest('button');if(!b)return;parts.filter(p=>p.group===b.dataset.g).forEach((p,i)=>setTimeout(()=>{const a=document.createElement('a');a.href=URL.createObjectURL(stl([p]));a.download=`${p.group}__${p.name.replace(/[^\w]+/g,'-')}.stl`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)},i*180))};
let last=0,slow=0;function frame(now){requestAnimationFrame(frame);if(window.__hold)return;const dt=Math.min(.05,(now-last)/1000||0);if(now-last>40)slow++;else slow=Math.max(0,slow-.5);last=now;if(slow>45&&pr>.8){pr*=.82;slow=0;size()}
 if(mode==='shop'){explode+=(explodeT-explode)*Math.min(1,dt*5);if(Math.abs(explodeT-explode)<.001)explode=explodeT;{const d=explode-(show.e??0);show.e=explode;ctl.target.y+=d*44;cam.position.sub(ctl.target).multiplyScalar(1+d*.62).add(ctl.target)}const o=q;if(auto&&grab===null){q+=dt*TAU*.3;S.events(o,q,.45)}place(q);lights(0);ctl.update()}
 else{const o=qAt(t);t+=dt;if(t>=DUR)t=0;film(t);if(mode==='film')S.events(o,q,near)}
 comp.render(dt)}
window.__shot=(m,tt,o={})=>{window.__hold=true;if(m==='film'){mode='film';document.body.dataset.mode='film';stand.visible=false;explode=0;shellOn=true;cam.fov=27;film(tt)}else{show('shop');explode=explodeT=o.ex??0;shellOn=o.shell??true;q=tt;if(o.cam)cam.position.set(...o.cam);if(o.tgt)ctl.target.set(...o.tgt);place(q);lights(0);ctl.update()}cam.updateProjectionMatrix();comp.render(.016);comp.render(.016);return R.info.render.triangles};
size();document.body.dataset.mode='idle';film(0);cam.updateProjectionMatrix();requestAnimationFrame(frame);window.__ready=true;window.__q=()=>q;
