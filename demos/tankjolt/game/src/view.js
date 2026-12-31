'use strict';
TJ.view=function(canvas,A){
 const T=THREE,{PI,sin,cos,min,max,exp,abs,atan2,hypot}=Math;
 let r,initialCanvas;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,16/9,.09,320);
 let M,sun,preview;
 function startGPU(){
  try{
   r=new T.WebGLRenderer({canvas,antialias:A.profile.opts.quality!=='Mobile',alpha:false,powerPreference:'high-performance'});
   r.shadowMap.enabled=false;r.shadowMap.type=T.PCFShadowMap;r.outputColorSpace=T.SRGBColorSpace;
   return true
  }catch{
   A.lost=true;
   document.getElementById('stage').innerHTML='<h2>WebGL 2 is required. Enable hardware acceleration and reopen TankJolt.</h2>';
   return false
  }
 }
 const tmp=new T.Vector3(),lightDir=new T.Vector3(-61,65,-73);

 let detail=false,queued=false;
 let site,garage,models=[],shades=[],sample,prior,champion,fx,ground,back=10.6,lift=5,camAngle=0,camPitch=0,qualityLevel='Ultra',camY,world;
 let fullDetail=[];
 // Let the live input, scene and HUD keep advancing between expensive setup steps.
 // Direct garage access can finish the same pending steps without doing any twice.
 const prep=[
  ['gpu',startGPU],
  ['materials',()=>{M=TJ.resources(qualityLevel)}],
  ['sky',()=>{
    sun=TJ.sky(scene,M);
    fullDetail=[M.steel,M.wet,M.stone,M.brick].map(k=>[k,k.bumpMap,k.envMapIntensity]);
    quality(qualityLevel)
  }],
  ['dock',()=>{site=TJ.port(M,world.map,scene)}],
  ['vehicles',()=>{
    const initial=[back,lift,camY];
    reset(world,true);[back,lift,camY]=initial
  }]
 ];
 const timing=A.startup={};
 function stage(){
  const [label,build]=prep.shift(),t=performance.now();
  build();timing[label]=Math.round(performance.now()-t)
 }
 function ready(){
  if(detail||A.lost)return;
  detail=true;initialCanvas=preview?.elem;
  preview?.dispose();preview=null;
  A.detailAt=performance.now()
 }
 function finishLoading(){
  if(detail||A.lost)return;
  while(prep.length&&!A.lost)stage();
  ready()
 }
 function allowInput(fn){
  if(window.requestIdleCallback)requestIdleCallback(fn,{timeout:45});
  else setTimeout(fn,4)
 }
 function stream(){
  if(detail||A.lost)return;
  if(prep.length){stage();allowInput(stream);return}
  if(!r.compileAsync){ready();return}
  const began=performance.now();
  const complete=()=>{
    timing.shaders=Math.round(performance.now()-began);
    if(!detail)allowInput(ready)
  };
  r.compileAsync(scene,camera).then(complete,complete)
 }

 function quality(q){
  qualityLevel=q;if(!fullDetail.length)return;const mobile=q==='Mobile';
  let n=q==='Ultra'?2048:1024;
  r.shadowMap.enabled=!mobile;
  for(let [m,bump,intensity] of fullDetail){m.bumpMap=mobile?null:bump;m.envMapIntensity=intensity*(mobile?.51:q==='High'?.82:1);m.needsUpdate=true}
  M.shaft.visible=!mobile;
  if(sun.shadow.mapSize.x!==n){sun.shadow.mapSize.set(n,n);sun.shadow.map?.dispose();sun.shadow.map=null}
  r.shadowMap.needsUpdate=true
 }
 quality(A.profile.opts.quality);
 function reset(w,staging=false){
  if(!detail&&!staging){
    world=w;preview?.elem?.remove();preview?.dispose();preview=TJ.firstPass(w,canvas);camY=undefined;back=10.6;lift=5;return
  }
  if(!site){site=TJ.port(M,w.map,scene);garage=null}
  else{let boxes=w.map.solids.filter(b=>b.fragile);site.items.forEach((v,i)=>v[0]=boxes[i])}
  for(let m of models)TJ.dispose(m.root);
  for(let s of shades)TJ.dispose(s);
  world=w;back=10.6;camY=undefined;camAngle=w.player.a;
  models=w.tanks.map((a,i)=>{const m=TJ.vehicle(M,a,i===0);scene.add(m.root);return m});
  shades=w.tanks.map(t=>TJ.shade(M,scene,0,0,0,t.r*3.58,t.length*1.54));
  if(fx)fx.dispose();fx=TJ.effects?.(M,scene,w,models)
 }
 function assemble(pick,key){
  finishLoading();if(!r)return;
  if(!garage)garage=TJ.bay(M,scene);
  if(prior)TJ.dispose(prior.root);prior=sample;
  if(prior)prior.root.visible=false;
  sample=TJ.vehicle(M,pick);garage.root.add(sample.root)
 }
 function setCam(fov,x,y,z,lookX,lookY,lookZ){
  camera.fov=fov;camera.position.set(x,y,z);camera.lookAt(lookX,lookY,lookZ);camera.updateProjectionMatrix();camera.updateMatrixWorld()
 }
 function showroom(a,winner){
  const g=winner?{rotation:-.76+sin(a.now*.31)*.058,dist:innerWidth<860?14.6:11.5,swap:0}:a.garage,swap=g.swap,u=1-swap,hull=g.kind==='h',incoming=u>=.5||!prior,model=incoming?sample:prior;
  if(!model)return;
  sample.root.visible=incoming;if(prior)prior.root.visible=!incoming;
  let amount=Math.pow(Math.sin(u*PI),2),height=hull?0:amount*2.35;
  model.root.position.x=0;
  model.root.rotation.y=PI;
  const trolley=(incoming?-1:1)*Math.pow(Math.max(0,(amount-.77)/.23),2)*(hull?0:3.85);
  model.turret.position.x=-trolley;
  model.body.position.y=!hull&&u>.82?-.083*sin((u-.82)*PI/.18):0;
  model.turret.position.y=model.Y+height;
  if(hull){model.root.position.set(-sin(PI-.005)*amount*6,0,(incoming?-1:1)*amount*7.7);model.tracks(amount*6,amount*6)}else model.root.position.z=0;
  const hook=height+model.Y+1.53+(hull?1.8:1.55*(1-Math.min(1,amount*5)));
  garage.lift.position.set(trolley,hook,0);garage.cords.position.set(trolley,hook,0);garage.cords.scale.y=5.8-hook;
  const sx=sin(g.rotation),cz=cos(g.rotation);
  for(const [chain,x,z] of garage.chains)chain.visible=x*sx+z*cz<1.1;
  const ideal=g.dist*max(1,1.58/camera.aspect)*(model.Y>1.45?1.06:1)*(a.touch?1.12:1);
  const d=min(ideal,9.3/abs(cz),13.6/abs(sx)),fov=360/PI*Math.atan(Math.tan(21*PI/180)*ideal/d);
  setCam(fov,d*sx,d*.345+.88,d*cz,0,(a.touch&&!winner?.54:1.44)+height*.42,0);
  if(winner){
   // Center the winning loadout in the space left by the standings panel.
   const panel=innerWidth<860?415:535;
   const shift=min(.32, .03+panel*.5/innerWidth);
   camera.setViewOffset(innerWidth,innerHeight,shift*innerWidth,0,innerWidth,innerHeight)
  }
 }
 function action(a,player,t,sec){
  let g=player,px=t.root.position.x,pz=t.root.position.z,py=g.y;
  const base=g.y+TJ.hulls[g.h].h+.55;
  const ang=a.angle;
  const s=sin(ang),c=cos(ang),z=a.zoom;
  const full=z?6:10.6+abs(g.speed)*.072+(g.h-1)*.52;
  const high=z?1.88:3.03;
  if(camY==null||abs(camY-base)>2.7)camY=base;
  camY+= (base-camY)*(1-exp(-sec*17));
  let p=a.pitch;
  const rise=high-sin(p)*full*.7,len=full*cos(p*.65);
  const lookBase=max(camY,py+1.14);
  let frac=TJ.ray(world.map,px,lookBase,pz,-s*len,rise,c*len,1);
  // Sweep both sides of the camera path at the rear corners of the hull.
  // A center ray alone can miss an entire container beside the lens.
  const extent=.5*g.length*abs(cos(ang-g.a))+g.r*abs(sin(ang-g.a));
  const guard=max(.95,min(1.62,g.r*.86+.27));
  for(let lateral of [-guard,0,guard]){
    const x=px+c*lateral,z0=pz+s*lateral,h=py+1;
    const dx=-s*len,dz=c*len;
    for(const wall of world.map.solids){
     if(wall.gone||wall.y2<h||wall.y1>lookBase||wall.fragile)continue;
     const d=TJ.slab(x,h,z0,dx,0,dz,wall,1);
     if(d>=1||d*len<1.05)continue;
     const endY=lookBase+rise;
     if(wall.y2>endY-.17){
       frac=min(frac,d);
     }else{
       const edge=min(extent,d*len);
       const over=edge+(d*len-edge)*(endY-py+.14)/(wall.y2-py+.29);
       if(over<len-.14)frac=min(frac,over/len)
     }
    }
  }
  if(frac<1)frac=max(.07,frac-.036);
  let want=frac*len,up=frac*rise;
  if(frac<.86){
    const ceiling=TJ.ray(world.map,px,lookBase,pz,0,4.7,0,1);
    let bump=min(max(0,ceiling*4.7-.39),max(0,rise)+max(0,.82-frac)*1.95);
    if(bump>up)up=bump;
    const less=TJ.ray(world.map,px,lookBase,pz,-s*want,up,c*want,1);
    if(less<1){up*=max(.05,less-.05);want*=max(.05,less-.05)}
  }
  back=min(want,back+(want-back)*(1-exp(-sec*10)));lift=min(up,lift+(up-lift)*(1-exp(-sec*16)));
  const kick=g.kick,sh=kick*kick*.08;
  const ax=px-s*back,ay=lookBase+lift+sh,az=pz+c*back;
  const far=z?38:20;
  const near=z?0:max(0,min(1,(10.15-back)*.28)),fov=z?38:55+near*12;
  let target=base+far*Math.tan(p)-.65+sh*1.7;
  if(near>0&&p<.12){
   const tilt=min(.61,atan2(ay-py,max(.4,back-extent))-(fov*PI/360)*.81);
   target=min(target,ay-(far+back)*Math.tan(tilt))
  }
  if(!z&&back<.82*len){
   // A high wall can leave the boom very short. Keep the turret in the viewport.
   const tilt=atan2(ay-py-1,max(.25,back))-Math.atan(.46*Math.tan(fov*PI/360));
   target=min(target,ay-(far+back)*Math.tan(tilt))
  }
  setCam(fov,ax,ay,az,px+s*far,target,pz-c*far);
  camAngle=ang;camPitch=p;
  const q=TJ.muzzle(g);
  let d=TJ.ray(world.map,q.x,q.y,q.z,q.dx,q.dy,q.dz,32);
  for(let b of world.tanks)if(b!==g)d=TJ.hitTank(b,q.x,q.y,q.z,q.dx,q.dy,q.dz,d);
  A.aimPoint=project(q.x+d*q.dx,q.y+d*q.dy,q.z+d*q.dz)
 }
 function project(x,y,z){
  tmp.set(x,y,z).project(camera);
  return {x:(.5+tmp.x*.5)*innerWidth,y:(.5-tmp.y*.5)*innerHeight,seen:tmp.z<1&&tmp.z>0&&abs(tmp.x)<1.02&&abs(tmp.y)<1.02}
 }
 function draw(a,u,sec){
  const w=a.world,winner=a.mode==='results'?w.results.list[0]:null,gar=a.mode==='garage'||!!winner,q=qualityLevel;
  if(camera.view?.enabled)camera.clearViewOffset();
  if(winner&&champion!==winner){champion=winner;assemble(winner)}
  if(!winner)champion=null;
  const factor=q==='Mobile'?min(1.2,1120/innerWidth):min(devicePixelRatio,1920/innerWidth,1080/innerHeight);
  const width=Math.round(innerWidth*factor),height=Math.round(innerHeight*factor);
  if(r&&(canvas.width!==width||canvas.height!==height))r.setSize(width,height,false);
  camera.aspect=innerWidth/innerHeight;
  if(preview){
    preview.update(u);
    action(a,w.player,preview.models[0],sec);
    preview.render(camera);
    if(!queued){
     queued=true;
     setTimeout(()=>allowInput(stream),72)
    }
    return
  }
  if(garage)garage.root.visible=gar;site.root.visible=!gar;
  if(fx)fx.root.visible=!gar;
  for(let i=0;i<models.length;i++){
   const m=models[i],t=w.tanks[i],shadow=shades[i];
   m.root.visible=shadow.visible=!gar;if(gar)continue;
   m.pose(t,u,w.time);
   const b=w.map.support(t.x,t.z,t.y);
   shadow.position.set(m.root.position.x,w.map.level(t.x,t.z,t.y)+.042,m.root.position.z);
   shadow.rotation.set(-PI/2-Math.atan(b?.sz||0),0,Math.atan(b?.sx||0),'ZXY');
   shadow.scale.setScalar(t.ground?1:.73)
  }
  if(gar)showroom(a,winner);
  else{
   for(let [b,m] of site.items)m.visible=!b.gone;
   const player=w.player;
   action(a,player,models[player.id],sec);
   fx?.update(sec,q,camera)
  }
  const pos=gar?{x:0,z:0}:w.player;
  sun.target.position.set(Math.round(pos.x/6)*6,0,Math.round(pos.z/6)*6);
  sun.position.copy(sun.target.position).add(lightDir);
  r.render(scene,camera);
  if(initialCanvas){initialCanvas.remove();initialCanvas=null;A.detailFrame=performance.now()}
 }
 return {draw,reset,quality,assemble,finishLoading,get r(){return r},scene,camera,project,get actors(){return preview?.models||models}}
};
