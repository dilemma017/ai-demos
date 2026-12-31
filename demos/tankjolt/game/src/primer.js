'use strict';
// Draw the first live frames while the GPU and materials are still starting.
// All solids, breakable objects, turret positions and moving tanks use the live match.
TJ.firstPass=function(w,canvas){
 const T=THREE,{Pack,hulls,guns,paints,wrap}=TJ,scene=new T.Scene();
 scene.background=new T.Color(0xf1dfbc);
 const steel=new T.MeshBasicMaterial({vertexColors:true});
 const M={steel},b=new Pack(M),props=[];
 const key={cargo:0x864231,brick:0x7d463a,roof:0x495159,wood:0x996c49,fence:0x986135,crane:0xe3893c,drum:0xa44a25,block:0xafa79c,rail:0xbac0bb};
 for(const p of w.map.pads){
  const x=p.x,y=p.y2,z=p.z,rx=-Math.atan(p.sz),rz=Math.atan(p.sx);
  b.box(x,y-.07,z,p.w*Math.hypot(1,p.sx),.14,p.d*Math.hypot(1,p.sz),p.k==='bridge'?0x696b68:p.k==='dock'?0x847b6f:0x9b958c,'steel',rx,0,rz);
  if(p.k==='pit')for(const s of [-1,1]){
   b.box(x,-.34,z+s*p.d/2,p.w+.07,.56,.072,0x776b5b);
   b.box(x+s*p.w/2,-.34,z,.072,.56,p.d+.07,0x776b5b)
  }
  if(p.k==='jump'||p.k==='tilt'){
   for(let j=-1;j<2;j++)for(const k of [-1,1])b.box(x+k*.815,y+1.13*j*p.sz+.051,z+j*1.13,1.94,.04,.32,0xffcb63,'steel',rx,-k*.48);
   for(const k of [-1,1])b.box(x+k*(p.w/2-.28),y+.02,z,.21,.03,p.d*Math.hypot(1,p.sz),0xf29a39,'steel',rx)
  }
 }
 for(const s of w.map.solids){
  const {x,z,y1,y2,k}=s,d=s.fragile?new Pack(M):b;
  if(k==='fence'){
   d.box(x,y1+.83,z,s.w,.34,s.d,0xa77b53);
   for(let n of [-1,1])d.box(x+n*.92,y1+.53,z,.12,1.06,.14,0x714931)
  }else d.box(x,(y2+y1)/2,z,s.w,y2-y1,s.d,key[k]||0x818584);
  if(s.fragile)props.push([s,d.bake(scene,false)])
 }
 for(const [x,z,height] of [[-54,-71,26],[50,-31,23],[38,81,35],[-92,30,31],[97,5,27]]){
  for(const k of [-1,1])b.box(x+5*k,height*.4,z,1.5,height*.8,1.5,0xa55b24);
  b.box(x,height*.76,z,18,1.5,10,0xc96b33).box(x,height*.88,z,3,height*.27,3,0x875338);
  b.box(x+8,height,z,44,1.5,1.8,0xd99051);
  b.rod([x-9,height,z],[x,height*1.29,z],.21,0x7f4b24);
  b.rod([x+22,height,z],[x,height*1.29,z],.21,0x7f4b24)
 }
 b.bake(scene,false);
 const models=w.tanks.map(t=>{
   const H=hulls[t.h],W=H.w,L=H.l,Y=H.h,gun=guns[t.w],c=paints[t.paint||0][2]||H.c;
   const body=new Pack(M),turret=new Pack(M),root=new T.Group();
   scene.add(root);
   body.plate(0,0,0,[[.25,W-.82,L-.68,.22],[Y-.2,W-.07,L-.12,.31],[Y,W-.24,L-.5,.28]],c);
   for(let i=0;i<9;i++)body.box(0,Y+.04,L*.22+.09*i,W-.82,.054,.04,0x343936);
   for(let k of [-1,1]){
    body.box(k*(W*.5-.34),Y*.39,0,.63,Y*.75,L-.1,0x272728).box(k*(W*.5-.33),Y*.88,0,.67,.14,L,c);
    for(let i=0;i<5;i++)body.cyl(k*(W*.5-.3),.4,(i-2)*(L-.87)*.25,.36,.66,0x474741,'steel','x',8)
   }
   const hull=body.bake(root,false);
   turret.plate(0,0,0,[[0,W*.6,L*.49,.16],[.73,W*.65,L*.47,.28],[.98,W*.53,L*.39,.27]],c);
   turret.cyl(-.28,1.02,0,.33,.15,0x383836);
   const top=turret.bake(root,false);
   const gunner=new Pack(M).cyl(0,0,-gun.length/2,.143,gun.length,0x373a38,'steel','z',10)
    .cyl(0,0,-1.15,.24,1.84,c,'steel','z',10).bake(top,false);
   return {root,pose(t,u){
    const old=t.prev||t;
    root.position.set(TJ.lerp(old.x,t.x,u),TJ.lerp(old.y,t.y,u)+t.bob,TJ.lerp(old.z,t.z,u));
    hull.rotation.set(t.lean,-old.a-wrap(t.a-old.a)*u,t.roll,'YXZ');
    top.position.y=Y;top.rotation.y=-old.tur-wrap(t.tur-old.tur)*u;
    gunner.position.set(0,.55,t.kick*.41);gunner.rotation.x=t.elev
   }}
 });
 const shellGeo=new T.BoxGeometry(.16,.16,.28);
 shellGeo.setAttribute('color',new T.Float32BufferAttribute(Array.from({length:72},(_,i)=>[1,.74,.28][i%3]),3));
 const shells=[];
 return {...TJ.paintStart(scene,canvas),scene,models,update(u){
   for(const [p,v] of props)v.visible=!p.gone;
   for(let i=0;i<models.length;i++)models[i].pose(w.tanks[i],u);
   while(shells.length<w.shells.length){let s=new T.Mesh(shellGeo,steel);shells.push(s);scene.add(s)}
   for(let i=0;i<shells.length;i++){const f=w.shells[i];shells[i].visible=!!f;if(f)shells[i].position.set(f.x,f.y,f.z)}
 },dispose(){TJ.dispose(scene);steel.dispose();shellGeo.dispose()}}
};
