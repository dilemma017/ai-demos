'use strict';
const canvas=document.querySelector('canvas'),filmMode=location.search.includes('capture');
const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:filmMode,powerPreference:'high-performance'});
renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace;
const camera=new T.PerspectiveCamera(36,16/9,.025,100);
const sky=document.createElement('canvas');sky.width=512;sky.height=256;
const skyCtx=sky.getContext('2d');const wash=skyCtx.createLinearGradient(0,0,0,256);
wash.addColorStop(0,'#e1cfad');wash.addColorStop(.38,'#748e92');wash.addColorStop(.53,'#344442');wash.addColorStop(.76,'#544032');wash.addColorStop(1,'#293133');skyCtx.fillStyle=wash;skyCtx.fillRect(0,0,512,256);
for(const [x,y,w,h,color] of [[35,45,94,37,'#fff0cf'],[155,62,18,70,'#fcedcf'],[270,45,115,22,'#d7e9ef'],[413,78,59,48,'#fae2ad']]){skyCtx.fillStyle=color;skyCtx.fillRect(x,y,w,h);}
const skyMap=new T.CanvasTexture(sky);skyMap.colorSpace=T.SRGBColorSpace;skyMap.mapping=T.EquirectangularReflectionMapping;
const pmrem=new T.PMREMGenerator(renderer);scene.environment=pmrem.fromEquirectangular(skyMap).texture;pmrem.dispose();
function light(p,color,power){const l=new T.DirectionalLight(color,power);l.position.copy(p);l.layers.enable(2);scene.add(l);}
light(V(-3,6,3),0xffe6bc,2.2);light(V(3,3,-4),0xffcc88,2.6);light(V(-5,1,-1),0xb6d5e0,.85);
const hemi=new T.HemisphereLight(0xffe7c7,0x646e6f,.87);hemi.layers.enable(2);scene.add(hemi);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const key=scene.children.find(o=>o.isDirectionalLight);
key.position.set(-5.4,8.5,4.2);key.castShadow=true;key.shadow.mapSize.set(2048,2048);
Object.assign(key.shadow.camera,{left:-7.1,right:7.1,top:7.1,bottom:-7.1,near:.2,far:24});
key.shadow.camera.updateProjectionMatrix();key.shadow.bias=-.00022;key.shadow.normalBias=.009;
ring.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
const ground=mesh(scene,new T.PlaneGeometry(800,800),new T.ShaderMaterial({vertexShader:'varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}',fragmentShader:`varying vec3 wp;void main(){float r=length(wp.xz*vec2(.93,1.));float shadow=smoothstep(2.5,5.6,r);float pool=exp(-.009*dot(wp.xz-vec2(-3.,-4.),wp.xz-vec2(-3.,-4.)));vec3 c=mix(vec3(.052,.073,.075),vec3(.255,.304,.295),pool)*(.44+.56*shadow);float g=fract(sin(dot(floor(wp.xz*105.),vec2(12.9898,78.233)))*43758.545);gl_FragColor=vec4(c+.008*(g-.5),1.);}`}),0,-.528,0);ground.rotation.x=-Math.PI/2;
scene.background=new T.Color(0x0d1313);
const hood=new T.Group();hood.position.set(-.42,1.65,6.33);scene.add(hood);
function panel(parent,w,h,d,r,mat,z){const shape=new T.Shape();shape.moveTo(-w/2+r,-h/2);shape.lineTo(w/2-r,-h/2);shape.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);shape.lineTo(w/2,h/2-r);shape.quadraticCurveTo(w/2,h/2,w/2-r,h/2);shape.lineTo(-w/2+r,h/2);shape.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);shape.lineTo(-w/2,-h/2+r);shape.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);return mesh(parent,new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.014,bevelThickness:.014}),mat,0,0,z);}
link(scene,V(-.42,-.50,6.32),V(-.42,1.45,6.32),.13,.089,aged,30);
const shoe=lathe(scene,[[0,-.52],[.35,-.52],[.37,-.48],[.30,-.42],[.17,-.37],[.12,-.29],[0,-.29]],gunmetal,40);shoe.position.set(-.42,0,6.32);
panel(hood,1.48,.93,.35,.12,gunmetal,-.21);
panel(hood,1.505,.95,.043,.115,aged,.14);panel(hood,1.44,.89,.075,.09,dark,.182);
panel(hood,1.34,.77,.027,.055,polished,.254);panel(hood,1.30,.73,.027,.044,dark,.282);
for(const x of [-.682,.682])for(const y of [-.39,.39]){oval(hood,polished,V(x,y,.228),V(.027,.027,.013));mesh(hood,new T.BoxGeometry(.032,.004,.005),aged,x,y,.241);}
const screenMat=new T.MeshBasicMaterial({toneMapped:false});
const screen=mesh(hood,new T.PlaneGeometry(1.25,.703125),screenMat,0,0,.334);
const plaque=lettering('S I X T E E N   S W A L L O W S',720,80,'#3b372d','#f0d7a1','36px Georgia');
mesh(hood,new T.PlaneGeometry(.76,.083),new T.MeshStandardMaterial({map:plaque}),0,-.419,.234);
screen.layers.enable(3);
// Cast feet tie the optical pickup and the crank gearbox to the stationary base.
link(scene,V(-.42,-.435,3.37),V(-.42,-.435,6.32),.125,.105,gunmetal,20);
link(scene,V(-.42,-.413,3.55),V(-.42,-.413,6.12),.036,.028,aged,16);
for(let i=0;i<5;i++) panel(hood,1.10-i*.055,.65-i*.030,.028,.06,i%2?aged:dark,-.24-i*.052);
link(scene,V(3.75,-.44,4.25),V(3.75,.33,4.25),.135,.108,gunmetal,24);
const foot=oval(scene,gunmetal,V(3.75,-.478,4.25),V(.29,.052,.23));
const centerSeal=lettering('S   /   XVI',512,212,'#493b2c','#ead4a6','76px Georgia');
const seal=mesh(ring,new T.PlaneGeometry(.69,.31),new T.MeshStandardMaterial({map:centerSeal,roughness:.5}),0,.63,1.42);seal.rotation.x=-Math.PI/2;
for(const r of [.88,1.01,3.71]) {const rule=mesh(ring,new T.RingGeometry(r-.012,r,160),aged,0,.625,0);rule.rotation.x=-Math.PI/2;}
const contact=document.createElement('canvas');contact.width=contact.height=96;const cctx=contact.getContext('2d'),shade=cctx.createRadialGradient(48,48,0,48,48,48);shade.addColorStop(0,'rgba(22,12,5,.31)');shade.addColorStop(.4,'rgba(22,12,5,.16)');shade.addColorStop(1,'rgba(22,12,5,0)');cctx.fillStyle=shade;cctx.fillRect(0,0,96,96);
const shadowMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(contact),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
for(const bird of birds){const sm=mesh(bird.parent,new T.PlaneGeometry(.78,.45),shadowMat,.07,.63,0);sm.rotation.x=-Math.PI/2;}
// A stored exposure is a photograph of the physical mounted mesh in its aligned ring state.
const apertureCamera=new T.OrthographicCamera(-2.52,2.52,1.4175,-1.4175,.1,20);apertureCamera.layers.set(2);
apertureCamera.position.set(2.44,4.24,5.75);apertureCamera.lookAt(-.07,altitude+.03,radius);
// Frame the union of the sixteen frozen poses once, preserving the stable head.
apertureCamera.updateMatrixWorld(true);
const coverage=new T.Box3(),probe=V();
for(let i=0;i<16;i++){ring.rotation.y=i*TAU/16;ring.updateMatrixWorld(true);
 birds[i].traverse(obj=>{if(!obj.isMesh)return;const attr=obj.geometry.attributes.position;
 for(let j=0;j<attr.count;j+=1)coverage.expandByPoint(probe.fromBufferAttribute(attr,j).applyMatrix4(obj.matrixWorld).project(apertureCamera));});}
const center=coverage.getCenter(V()),extent=coverage.getSize(V());
apertureCamera.translateX(center.x*apertureCamera.right);apertureCamera.translateY(center.y*apertureCamera.top);
apertureCamera.zoom=Math.min(1.69/extent.x,1.66/extent.y);apertureCamera.updateProjectionMatrix();apertureCamera.updateMatrixWorld(true);
const field=document.createElement('canvas');field.width=640;field.height=360;
const fctx=field.getContext('2d'),grad=fctx.createRadialGradient(310,158,5,280,170,380);grad.addColorStop(0,'#243b40');grad.addColorStop(.65,'#122529');grad.addColorStop(1,'#0c191d');fctx.fillStyle=grad;fctx.fillRect(0,0,640,360);
const backdrop=new T.CanvasTexture(field);backdrop.colorSpace=T.SRGBColorSpace;
const exposures=[],anchors=[];
const sampleWidth=filmMode?1920:Math.min(1280,Math.max(640,Math.round(innerWidth*Math.min(devicePixelRatio,2))));
function expose(){
 const bg=scene.background;scene.background=backdrop;renderer.shadowMap.enabled=false;
 for(let i=0;i<16;i++){ring.rotation.y=i*TAU/16;ring.updateMatrixWorld(true);birds[i].traverse(obj=>obj.layers.enable(2));
 const rt=new T.WebGLRenderTarget(sampleWidth,Math.round(sampleWidth*9/16),{type:T.UnsignedByteType,samples:filmMode?2:0});rt.texture.colorSpace=T.SRGBColorSpace;
 renderer.setRenderTarget(rt);renderer.render(scene,apertureCamera);exposures.push(rt);
 anchors.push(birds[i].getWorldPosition(V()).toArray());birds[i].traverse(obj=>obj.layers.disable(2));}
 renderer.setRenderTarget(null);scene.background=bg;ring.rotation.y=0;renderer.shadowMap.enabled=true;
}
expose();
let currentTurns=0,mode='wide',manualSpeed=slow,active=false,lastAngle=0,gestureClock=null,lastTime=0;
const gesture=[];
function pose(turns){projectMasks(turns);currentTurns=turns;ring.rotation.y=turns*TAU;crankArm.rotation.z=turns*TAU;
 const slot=((Math.floor(turns*16+1e-8)%16)+16)%16;screenMat.map=exposures[slot].texture;screenMat.needsUpdate=!screenMat.userData.ready;screenMat.userData.ready=true;return slot;}
function draw(t,turns=motor(t).turns){framing(t);pose(turns);moveHand(t,turns);renderer.setRenderTarget(null);renderer.render(scene,camera);}
function size(w,h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
function displayPoint(world){const q=world.clone().project(camera),rect=canvas.getBoundingClientRect();return {x:(q.x+1)*rect.width/2+rect.left,y:(1-q.y)*rect.height/2+rect.top};}
function knobPoint(turns){const a=turns*TAU;return displayPoint(V(crank.position.x+crankRadius*Math.cos(a),crank.position.y+crankRadius*Math.sin(a),crank.position.z+.56));}
function angleAt(e){const rect=canvas.getBoundingClientRect();const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2),camera);const p=ray.ray.intersectPlane(new T.Plane(V(0,0,1),-(crank.position.z+.56)),V());return Math.atan2(p.y-crank.position.y,p.x-crank.position.x);}
const now=()=>gestureClock??performance.now()/1000;
canvas.addEventListener('pointerdown',e=>{const p=knobPoint(currentTurns);if(Math.hypot(e.clientX-p.x,e.clientY-p.y)>Math.max(32,canvas.clientWidth*.025))return;
 active=true;mode='wide';lastAngle=angleAt(e);lastTime=now();canvas.setPointerCapture(e.pointerId);gesture.push({type:'down',t:lastTime,x:e.clientX,y:e.clientY,turns:currentTurns,device:e.pointerType});});
canvas.addEventListener('pointermove',e=>{if(!active)return;const a=angleAt(e),d=Math.atan2(Math.sin(a-lastAngle),Math.cos(a-lastAngle))/TAU;
 const stamp=now();if(stamp>lastTime)manualSpeed=d/(stamp-lastTime);pose(currentTurns+d);lastAngle=a;lastTime=stamp;
 gesture.push({type:'move',t:stamp,x:e.clientX,y:e.clientY,turns:currentTurns,device:e.pointerType});});
function release(e){if(!active)return;active=false;gesture.push({type:'up',t:now(),x:e.clientX,y:e.clientY,turns:currentTurns,device:e.pointerType});}
canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);
let playStart=0;document.querySelector('#view').onclick=()=>{mode=mode==='aperture'?'wide':'aperture';document.querySelector('#view').textContent=mode==='aperture'?'View sculpture':'Look through hood';};
document.querySelector('#film').onclick=()=>{mode='film';playStart=performance.now()/1000;};
let stamp=performance.now()/1000;
function live(){const t=performance.now()/1000,dt=Math.min(.05,t-stamp);stamp=t;if(mode==='film')draw((t-playStart)%period);else{hand.visible=false;if(!active)pose(currentTurns+dt*manualSpeed);framing(mode==='aperture'?0:15);renderer.render(scene,camera);}requestAnimationFrame(live);}
if(filmMode){document.querySelector('nav').hidden=true;document.querySelector('nav').style.display='none';size(1920,1080);draw(0);}
else {function fit(){const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio,2);size(Math.round(rect.width*dpr),Math.round(rect.height*dpr));}fit();window.addEventListener('resize',fit);requestAnimationFrame(live);}
window.work={draw,pose,size,motor,framing,knobPoint,gesture,clock:t=>gestureClock=t,state:()=>({turns:currentTurns,speed:manualSpeed,active}),tips,anchors,
 diagnostic(frame){size(960,540);const t=frame/60,slot=pose(motor(t).turns);framing(15);renderer.render(scene,camera);return slot;},
 aperture(frame){size(960,540);draw(frame/60);},canvas};

