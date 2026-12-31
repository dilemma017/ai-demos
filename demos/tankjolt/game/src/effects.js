'use strict';
TJ.effects=function(M,scene,w,actors){
 const T=THREE,{PI,sin,cos,min,max,exp,abs}=Math,r=TJ.random(1991),{Pack,texture,clamp}=TJ;
 const root=new T.Group();scene.add(root);
 function cloud(g,N){
  for(let i=0;i<96;i++){
   let u=r()*PI*2,k=r()*.32,x=N*(.5+k*cos(u)),y=N*(.5+k*sin(u)),radius=N*(.4-k)*(.25+.75*r());
   let p=g.createRadialGradient(x,y,0,x,y,radius);p.addColorStop(0,'#ffffffcd');p.addColorStop(.52,'#f8f6e876');p.addColorStop(1,'#ffffff00');
   g.fillStyle=p;g.fillRect(0,0,N,N)
  }
 }
 const mist=texture(128,128,cloud,false),flare=texture(96,96,(g,n)=>{
   let grad=g.createRadialGradient(48,48,1,48,48,48);grad.addColorStop(0,'#ffffff');grad.addColorStop(.24,'#ffffaacd');grad.addColorStop(.46,'#ffb04f57');grad.addColorStop(1,'#ff992900');g.fillStyle=grad;g.fillRect(0,0,n,n)
 },false);
 // Billboard particles share two streaming meshes. Keep the same world positions,
 // texture rotation, depth test and lifetime as individual sprites.
 const layers=[mist,flare].map((map,k)=>{
   const capacity=192,geo=new T.BufferGeometry(),indices=[],uv=[];
   for(let i=0;i<capacity;i++){
    const n=i*4;indices.push(n,n+1,n+2,n,n+2,n+3);uv.push(0,0,1,0,1,1,0,1)
   }
   const pos=new T.BufferAttribute(new Float32Array(capacity*12),3).setUsage(T.DynamicDrawUsage);
   const colors=new T.BufferAttribute(new Float32Array(capacity*16),4).setUsage(T.DynamicDrawUsage);
   geo.setAttribute('position',pos);geo.setAttribute('color',colors);
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.setDrawRange(0,0);
   const material=new T.MeshBasicMaterial({map,vertexColors:true,transparent:true,depthWrite:false,blending:k?T.AdditiveBlending:T.NormalBlending});
   const mesh=new T.Mesh(geo,material);mesh.frustumCulled=false;mesh.renderOrder=k+2;root.add(mesh);
   return {mesh,pos,colors,list:[],material}
 });
 function streamParticles(camera){
   const b=camera.matrixWorld.elements;
   for(const {mesh,pos,colors,list} of layers){
    mesh.visible=!!list.length;
    if(!list.length)continue;
    if(mesh===layers[0].mesh)list.sort((a,b)=>a.depth-b.depth);
    let at=0;
    for(const p of list){
     const c=p.tint;
     let u=p.radius*p.cs,v=p.radius*p.sn,stretch=1;
     // A tracer follows the shell vector. Foreshorten it when viewed down the barrel.
     if(p.axis){
      const {dx,dy,dz}=p.axis;
      const ex=dx*b[0]+dy*b[1]+dz*b[2],ey=dx*b[4]+dy*b[5]+dz*b[6],n=Math.hypot(ex,ey);
      if(n>.001){
       u=p.radius*ex/n;v=p.radius*ey/n;
       stretch=1+n*(p.span-1)
      }
     }
     for(let i=0;i<4;i++){
       const sx=i===1||i===2?1:-1,sy=i>1?1:-1,dx=sx*u*stretch-sy*v,dy=sy*u+sx*v*stretch;
       pos.setXYZ(at,p.X+b[0]*dx+b[4]*dy,p.Y+b[1]*dx+b[5]*dy,p.Z+b[2]*dx+b[6]*dy);
       colors.setXYZW(at++,c.r,c.g,c.b,p.opacity)
     }
    }
    mesh.geometry.setDrawRange(0,list.length*6);pos.needsUpdate=colors.needsUpdate=true
   }
 }
 const pools=[[],[]],particles=[],frags=[],wrecks=[],trail=[],rays=[],drops=new Map(),balls=[];
 let index=0,stamp=-1,cap=150,lastTrack=0,lastDust=0;
 const flash=new T.PointLight(0xff9a34,0,14,1.35);root.add(flash);
 const flameLight=new T.PointLight(0xff872a,0,9,1.3);root.add(flameLight);
 const mat=new T.MeshStandardMaterial({color:0x49332b,roughness:.72}),hot=new T.MeshBasicMaterial({color:0xffdd75});
 const block=new T.BoxGeometry(),shell=new T.SphereGeometry(.137,7,5),caseGeo=new T.CylinderGeometry(.76,1,1,9);
 const fragments=[mat,hot].map(material=>{
   const batch=new T.InstancedMesh(block,material,110);
   batch.instanceMatrix.setUsage(T.DynamicDrawUsage);batch.count=0;batch.frustumCulled=false;
   root.add(batch);return batch
 });
 const fragmentPool=[];
 const tracks=new T.MeshBasicMaterial({map:texture(64,64,(g,n)=>{
   g.fillStyle='#fffb';for(let j=0;j<3;j++){g.fillRect(0,j*21,64,15);g.clearRect(16,j*21+4,32,8)}
 }),transparent:true,color:0x281e17,opacity:.34,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3});
 const tread=new T.InstancedMesh(new T.PlaneGeometry(1,1),tracks,230);
 tread.count=0;tread.frustumCulled=false;root.add(tread);const dummy=new T.Object3D();
 function puff(k,x,y,z,vx,vy,vz,size,end,life,color,alpha=.7,axis=null,span=1){
  if(particles.length>=cap)return;
  const o=pools[k].pop()||{tint:new T.Color()},angle=r()*6.28;
  o.axis=axis;o.span=span;o.tint.set(color);o.cs=cos(angle);o.sn=sin(angle);
  Object.assign(o,{k,x,y,z,vx,vy,vz,size,end,life,at:w.time,alpha});particles.push(o)
 }
 function debris(x,y,z,n,energy,fire=0){
  for(let i=0;i<n&&frags.length<110;i++){
   const h=i<n*fire,q=fragmentPool.pop()||new T.Object3D(),a=r()*6.28,k=energy*(.19+r());
   q.position.set(x,y,z);let d=h?.035:.055+r()*.181;
   q.scale.set(d,h?.31:d*.53,h?.042:d*1.72);q.rotation.set(r(),a,r());
   frags.push({q,batch:fragments[h?1:0],vx:k*sin(a),vy:k*.82,vz:k*cos(a),life:h?.13+r()*.42:.69+r()*.9,bounce:1})
  }
 }
 function illuminate(e,power){flash.position.set(e.x,e.y+.45,e.z);flash.intensity=power}
 function burst(e,scale){
   let {x,y,z}=e;
   illuminate(e,145*scale);
   for(let i=0;i<14*scale;i++){
    let a=r()*6.28,k=(r()*4+.54)*scale;
    puff(0,x,y+.17,z,k*cos(a),r()*3.4,k*sin(a),.38,r()*3.8*scale+.32,.53+r()*.82,i%3===0?0xffab46:0x796354,.73);
   }
   for(let i=0;i<7*scale;i++)puff(1,x,y+.4,z,(r()-.5)*8,3*r(),(r()-.5)*8,1.1*scale,5.1*scale,.16+.22*r(),0xffbd56,1);
   debris(x,y+.4,z,Math.round(28*scale),9.2*scale,.66)
 }
 function wreck(e){
  const actor=actors[e.id],t=w.tanks[e.id];
  let b=new Pack(M).plate(0,.1,0,[[0,t.r*1.49,t.length*.73,.32],[.55,t.r*2,t.length,.29],[1.13,t.r*1.54,t.length*.86,.31]],0x302822);
  for(let i of [-1,1])b.box(t.r*i*.84,.55,0,.49,.8,t.length,0x231e1a);
  b.cyl(0,1.14,0,.77,.1,0x150f0a);
  const carcass=b.bake(root),tur=actor.turret.clone(true);
  root.add(tur);tur.scale.setScalar(.97);
  carcass.position.set(e.x,e.y,e.z);carcass.rotation.y=-t.a;
  const dir=r()*6.28,k=2.2+4*r();
  wrecks.push({carcass,tur,e,vx:k*cos(dir),vz:k*sin(dir),vy:7+5*r(),a:t.tur,speed:r()*7+3});
  burst({...e,y:e.y+1.12},1.53);
  for(let i=0;i<9;i++)puff(0,e.x,e.y+1,e.z,r()*2,3+r()*4,2*r()-1,1,6+r()*3,1.3+1.4*r(),0x403632,.91)
 }
 function beam(e){
   const q=new T.Mesh(block,new T.MeshBasicMaterial({color:0xfff7ce,transparent:true,depthWrite:false}));
   q.position.set(e.x+e.len*e.dx/2,e.y+e.len*e.dy/2,e.z+e.len*e.dz/2);
   q.lookAt(e.x,e.y,e.z);q.scale.set(.16,.16,max(.001,e.len));root.add(q);rays.push({q,at:w.time});
   for(let i=2;i<min(73,e.len);i+=1.75)puff(0,e.x+i*e.dx,e.y+i*e.dy,e.z+i*e.dz,.52,.57,0,.16,.89,.45,0xf5ebd8,.39)
 }
 function handle(e){
   if(e.k==='kill')wreck(e);
   if(e.k==='damage'&&e.kind==='rail')illuminate(e,290);
   if(e.k==='impact')burst(e,.65);
   if(e.k==='shoot'||e.k==='rail'){
    const {x,y,z,dx,dy,dz}=e;
    illuminate(e,310);let a=actors[e.by].root.position;
    const rail=e.k==='rail',travel=TJ.ray(w.map,x,y,z,dx,dy,dz,2.4);
    puff(1,x,y,z,dx*3,dy*3,dz*3,rail?3.5:1.75,rail?4.2:2.24,.116,rail?0xfffaff:0xffdf8d,.93,rail?null:e,2.36);
    // Expanding gas exits in the actual firing direction, stopping at solid cover.
    for(let i=0;i<9&&travel>.13;i++){
      const d=(i+.45)*travel/9.5,turb=.14+.083*d,side=(r()-.5)*turb*2;
      const X=x+d*dx+dz*side,Y=y+d*dy+(r()-.5)*turb*2,Z=z+d*dz-dx*side;
      const size=(.38+.48*r())*(1+d*.17);
      puff(i%2,X,Y,Z,dx*2.7,.76+dy*2.7,dz*2.7,size,1.58,.054+r()*.053,rail?0xfbfcff:i>6?0xff9425:0xffed91,.93)
    }
    for(let i=0;i<11;i++){
     let k=r()*6;
     puff(0,x,y,z,dx*k+(r()-.5)*5,dy*k+r()*2,dz*k+(r()-.5)*5,.66+r()*.72,1.72,.056+r()*.102,e.k==='rail'?0xfffada:i%2?0xff8824:0xffcf56,1);
     puff(0,x,y,z,dx*k+(r()-.5)*5,r()*3,dz*k+(r()-.5)*5,.52,2.7,.48+r()*.34,0xc0ad98,.47)
    }
    for(let i=0;i<7;i++)puff(0,a.x,a.y+.15,a.z,(r()-.5)*9,.34,(r()-.5)*9,.76,2.8,.72,0xb59c7d,.51);
    if(e.k==='shoot'){
     const q=new T.Mesh(caseGeo,new T.MeshStandardMaterial({color:0xd9a447,metalness:.65}));q.scale.set(.087,.44,.087);q.rotation.z=.87;q.position.copy(a);q.position.y+=2;root.add(q);
     frags.push({q,vx:-dz*4,vy:2.7,vz:dx*4,life:1.55,bounce:1,own:true})
    }
   }
   if(e.k==='beam')beam(e);
   if(e.k==='ram'||e.k==='crash'||e.k==='break')debris(e.x,e.y+.7,e.z,12,4,.28);
   if(e.k==='land'||e.k==='crate'){
    for(let i=0;i<11;i++)puff(0,e.x,e.y+.14,e.z,(r()-.5)*9,1.2*r(),(r()-.5)*9,.53,2.22,.54,0xb49c80,.48)
   }
 }
 function supply(c){
  let gold=c.kind==='gold',color={gold:0xe9ae37,repair:0x64815b,damage:0xbd4830,armor:0x466787,speed:0xd6833f}[c.kind];
  const b=new Pack(M),v=new Pack(M),u=gold?1.38:1;
  b.box(0,.77,0,1.76,1.55,1.76,color);
  for(let j of [-1,1]){
   b.box(j*.59,.78,0,.144,1.62,1.81,0x242526).box(0,.78,j*.59,1.83,1.63,.133,0x242526);
   b.box(0,.78+j*.713,0,1.85,.137,1.85,0x575041)
  }
  const box=b.bake(root);box.scale.setScalar(u);
  for(let i=0;i<4;i++){const a=i*PI/2;TJ.decal(M,box,{gold:'250',armor:'2 A',damage:'2 X',speed:'>>',repair:'+'}[c.kind],.91*sin(a),.78,.91*cos(a),1.02,.74,a,'','#ffffff')}
  for(let i=0;i<12;i++){
   let a=i*PI/6;
   v.rod([.52*sin(a),1.5,.52*cos(a)],[3.32*sin(a),6.77,3.32*cos(a)],.021,0x524c42)
  }
  for(let i=0;i<16;i++){
   let a=i*PI/8;
   for(let j=0;j<6;j++){
    const P=u=>[3.45*sin(a)*sin(u),6.57+1.972*cos(u),3.45*cos(a)*sin(u)];
    v.rod(P(j*.246),P((j+1)*.246),.026,gold?0xbfa877:0x88765e)
   }
  }
  const canopy=v.bake(box,false);
  const geo=new T.SphereGeometry(3.43,24,10,0,PI*2,0,1.49);
  const mat=new T.MeshStandardMaterial({color:gold?0xfff3d9:0xbead8c,side:T.DoubleSide});
  const sail=new T.Mesh(geo,mat);sail.position.y=6.57;sail.scale.y=.57;canopy.add(sail);
  return {box,canopy,mat}
 }
 // A low-flying twin prop passes over the special supply drop.
 let plane;
 function transport(){
   let b=new Pack(M),grey=0x5b665c;
   b.cyl(0,0,0,1.29,12,grey,'steel','z',13,.62);
   b.cyl(0,.27,-6,.92,1.87,0x535f57,'steel','z',12,.84);
   b.box(0,.56,-4.7,1.77,.76,1.1,0x283439,'glass');
   for(let k of [-1,1]){
    b.box(k*5,.26,-.77,10.8,.39,3.54,grey,'steel',0,-k*.087);
    b.box(k*2,.81,5.55,4,.27,1.46,grey);
    b.box(k*10.24,.26,.1,.49,.43,3.04,0xdd8e37);
    b.cyl(k*4,.09,-1.34,.73,3.9,0x474f48,'steel','z',10);
    b.cyl(k*4,.09,-3.38,.29,.45,0x202728,'alloy','z')
   }
   b.box(0,1.61,5.48,.21,2.77,1.58,grey,'steel',.42);
   let body=b.bake(root),props=[];
   for(let k of [-1,1]){
    let prop=new Pack(M).box(0,0,0,.186,.08,4.35,0x282e2d,'steel',1.57).bake(body,false);prop.position.set(k*4,.09,-3.51);props.push(prop)
   }
   body.rotation.y=-PI*.5;return {body,props}
 }
 function ripple(x,z){
  return Math.sin(x*.72+z*.5)+Math.cos(z*1.35-x*.45)+Math.cos(x*3.1+z*.47)>1.86
 }
 let tick=-1;
 function update(sec,q,camera){
  if(tick===w.tick)return;tick=w.tick;
  const delta=w.time-w.goldTime;
  if(delta>=-3&&delta<3.6){
    if(!plane)plane=transport();
    plane.body.position.set(delta*45,32,-1.7);
    for(let rotor of plane.props)rotor.rotation.z=w.time*36
  }else if(plane)plane.body.visible=false;
  cap=q==='Mobile'?66:q==='High'?119:185;
  flash.intensity*=exp(-sec*22);flameLight.intensity=0;
  let now=w.time;
  if(w.events.length!==index||w.events.at(-1)!==stamp){
   let last=w.events.lastIndexOf(stamp);
   for(let j=last+1;j<w.events.length;j++)if(w.events[j].at>=now-.28)handle(w.events[j]);
   index=w.events.length;stamp=w.events.at(-1)
  }
  for(let i=0;i<balls.length;i++)balls[i].visible=false;
  w.shells.forEach((s,i)=>{
    if(!balls[i]){balls[i]=new T.Mesh(shell,hot);root.add(balls[i])}
    balls[i].visible=true;balls[i].position.copy(s);
    puff(1,s.x-s.dx*.63,s.y-s.dy*.63,s.z-s.dz*.63,0,0,0,.31,.065,.065,0xffbb61,.89,s,12)
  });
  for(let t of w.tanks){
   const H=TJ.hulls[t.h],s=sin(t.a),c=cos(t.a),hurt=t.hp/H.hp;
   if(t.ground&&abs(t.speed)>2.7&&now-lastTrack>.065){
    const floor=w.map.support(t.x,t.z,t.y);
    for(let i of [-1,1]){
     const x=t.x+c*i*t.r*.81-s*1.6,z=t.z+s*i*t.r*.81+c*1.6;
     if(!floor?.sx&&!floor?.sz){
       dummy.position.set(x,t.y+.028,z);dummy.rotation.set(-PI/2,-t.a,0,'YXZ');dummy.scale.set(.62,1.3,1);dummy.updateMatrix();
       const j=trail[0]||0;tread.setMatrixAt(j,dummy.matrix);trail[0]=(j+1)%230;tread.count=min(230,tread.count+1);tread.instanceMatrix.needsUpdate=true
     }
     if(abs(t.speed)>6){
       if(floor?.k==='dock'||ripple(x,z)){
        puff(0,x,t.y+.14,z,-s*1.82,.95+r(),c*1.77,.28,1.4,.51,0xd7d5c8,.35);
        if(q==='Ultra'&&r()>.6)for(let k=0;k<4;k++)
         puff(0,x,t.y+.24,z,r()*3-1.5,1.4+r()*2,r()*3-1.5,.049,.103,.25,0xffefd2,.83)
       }else puff(0,x,t.y+.18,z,-s*1.4,.74+r(),c*1.42,.3,1.5,.51,0xbfab8c,.24)
     }
    }
   }
   if(now-lastDust>.108){
    if(abs(t.speed)>1||r()>.72)puff(0,t.x-s*t.length*.52-c*.62,t.y+.87,t.z+c*t.length*.52-s*.62,-s,.95,c,.18,.84,.59,0x443b34,.28);
    if(hurt<.5||t.burn>0){
     puff(0,t.x,t.y+2,t.z,.9,2.4,.53,.73,3.8,1.64,0x36312c,.67);
     if(hurt<.25&&r()>.68)debris(t.x,t.y+1.15,t.z,4,2.4,1);
     if(hurt<.25||t.burn>0)puff(1,t.x,t.y+1.93,t.z,.31,2,0,1.71,.66,.54,0xff7224,.97)
    }
   }
   if(t.charge>.05){
    const v=TJ.muzzle(t);puff(1,v.x,v.y,v.z,0,0,0,min(1.67,t.charge),.44,.093,0xdbefff,.89)
   }
   if(t.fire&&t.w===1){
    const v=TJ.muzzle(t),L=t.flameLen-TJ.guns[1].length;
    if(L>.04){
     flameLight.position.copy(v);flameLight.intensity=77;
     for(let i=0;i<6;i++){
      const d=r()*L,size=.45+d*.117,j=(r()-.5)*size*.62;
      puff(i%2,v.x+d*v.dx+j*v.dz,v.y+d*v.dy+(r()-.21)*size*.44,v.z+d*v.dz-j*v.dx,
       v.dx*2.5,r()*2.9,v.dz*2.5,size,size*1.46,.159,i%3?0xff8225:0xffdf79,.74)
     }
    }
   }
  }
  if(now-lastTrack>.065)lastTrack=now;if(now-lastDust>.108)lastDust=now;
  for(let [c,model] of drops)if(!w.crates.includes(c)){TJ.dispose(model.box);model.mat.dispose();drops.delete(c)}
  for(let c of w.crates){
   if(!drops.has(c))drops.set(c,supply(c));
   let {box,canopy}=drops.get(c);box.position.set(c.x,c.y,c.z);box.rotation.z=c.landed?0:.052*sin(now*2);
   canopy.visible=!c.landed
  }
  for(const layer of layers)layer.list.length=0;
  const axis=camera.matrixWorld.elements;
  for(let i=particles.length-1;i>=0;i--){
   let p=particles[i],a=now-p.at,t=a/p.life;
   if(t>=1){pools[p.k].push(p);particles.splice(i,1);continue}
   p.X=p.x+p.vx*a;p.Y=p.y+p.vy*a;p.Z=p.z+p.vz*a;
   p.radius=.5*(p.size+(p.end-p.size)*t);p.opacity=p.alpha*(1-t*t);
   p.depth=axis[8]*p.X+axis[9]*p.Y+axis[10]*p.Z;layers[p.k].list.push(p)
  }
  streamParticles(camera);
  for(const bucket of fragments)bucket.count=0;
  for(let i=frags.length-1;i>=0;i--){
   const f=frags[i],p=f.q.position;f.life-=sec;f.vy-=17*sec;
   p.x+=sec*f.vx;p.y+=sec*f.vy;p.z+=sec*f.vz;f.q.rotation.x+=sec*8;
   if(f.life<=0){
    if(f.own){f.q.removeFromParent();f.q.material.dispose()}
    else fragmentPool.push(f.q);
    frags.splice(i,1);continue
   }
   if(p.y<w.map.level(p.x,p.z,p.y+.32)){f.vy=abs(f.vy)*.36;p.y=w.map.level(p.x,p.z,p.y+.32)+.03}
   if(f.batch){f.q.updateMatrix();f.batch.setMatrixAt(f.batch.count++,f.q.matrix)}
  }
  for(const bucket of fragments){bucket.visible=!!bucket.count;if(bucket.count)bucket.instanceMatrix.needsUpdate=true}
  for(let i=rays.length-1;i>=0;i--){
   let b=rays[i],f=1-(now-b.at)/.235;
   if(f<0){b.q.removeFromParent();b.q.material.dispose();rays.splice(i,1)}
   else b.q.material.opacity=f
  }
  for(let i=wrecks.length-1;i>=0;i--){
   let f=wrecks[i],e=f.e,d=now-e.at;
   const t=min(d,.97),X=e.x+f.vx*t,Z=e.z+f.vz*t;
   f.tur.position.set(X,max(w.map.level(X,Z,e.y)+.41,e.y+1.2+d*f.vy-10*d*d),Z);
   f.tur.rotation.set(t*f.speed,-f.a+t*1.36,t*2);
   if(d>6){f.tur.position.y-=(d-6)*1.61;f.carcass.position.y=e.y-(d-6)}
   if(d>8){TJ.dispose(f.carcass);f.tur.removeFromParent();wrecks.splice(i,1)}
   else if(d<5&&r()<sec*6)puff(0,e.x,e.y+1,e.z,1.31,1.73,.42,.71,3.2,1.6,0x433d33,.71)
  }
 }
 function dispose(){
  for(let f of wrecks)f.tur.removeFromParent();
  for(let [c,v] of drops)v.mat.dispose();
  for(let layer of layers)layer.material.dispose();
  for(let m of [mat,hot,tracks,tracks.map,flare,mist,caseGeo])m.dispose();
  for(let f of frags)if(f.own)f.q.material.dispose();
  for(let f of rays)f.q.material.dispose();TJ.dispose(root)
 }
 return {root,update,dispose}
};
