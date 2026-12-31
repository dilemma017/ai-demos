'use strict';
Object.assign(TJ,(()=>{
const {range,yaw,clear,wrap,clamp,random,hulls,dt}=TJ,{abs,sin,cos,hypot,min,max,atan2,PI}=Math;
const identities=[
 ['Rusty',0,1,'rush',5],['Ghost',1,2,'overwatch',4],['Diesel',2,0,'ram',1],
 ['Ratchet',0,0,'hunter',3],['Smoke',1,1,'cover',6],['Brick',2,2,'hold',3],
 ['Latch',0,2,'hunter',1],['Kiln',2,1,'ram',5],['Rook',1,0,'cover',2],
 ['Grit',0,0,'rush',6],['Beacon',1,2,'overwatch',1],['Spur',1,0,'hold',4]];
function roster(p,seed){
 let rng=random(Math.imul(seed+4178,741103597)),id=[0,1,2],start=p.stats.rounds*3%9;
 for(let j=0;j<3;j++)id.push(3+(start+j)%9);
 let grades=[[0,0,1,1,1,1],[0,0,1,1,1,2],[0,1,1,1,2,2],[1,1,1,1,2,2],[1,1,1,2,2,2]][p.skill+2];
 return id.map(n=>{
  const [name,h,w,style,paint]=identities[n],skill=grades.splice(Math.floor(rng()*grades.length),1)[0];
  return {name,h,w:p.stats.rounds&&rng()<.135?(w+1)%3:w,style,paint,skill,trim:n%5,
   reaction:[.5,.3,.18][skill]+rng()*[.3,.2,.17][skill]}
 })
}
// Grid links with a second layer under the bridge. Only static geometry determines traversability.
function navigation(map){
 const nodes=[],grid=new Map(),cell=3;
 function probe(x,z,low=false){
  let y=-10;
  for(let b of map.pads){
   if(x<b.x1||x>b.x2||z<b.z1||z>b.z2||low&&b.k==='bridge')continue;
   y=max(y,b.y2+(x-b.x)*b.sx+(z-b.z)*b.sz)
  }
  if(y<-4.1)return null;
  let gap=8;
  for(let b of map.solids){
    if(b.fragile||b.y2<=y+.1||b.y1>y+2.6)continue;
    const dx=max(0,abs(b.x-x)-b.w/2),dz=max(0,abs(b.z-z)-b.d/2);
    if(dx<2&&dz<2&&dx*dx+dz*dz<3.92)return null;
    gap=min(gap,max(dx,dz))
  }
  let n={i:nodes.length,x,z,y,edges:[],gap};nodes.push(n);return n
 }
 for(let x=-69;x<=69;x+=cell)for(let z=-51;z<=51;z+=cell){
  let ns=[probe(x,z)];if(abs(x)<15&&abs(z)<=6)ns.push(probe(x,z,true));
  grid.set(x*1000+z,ns.filter(Boolean))
 }
 for(let n of nodes)for(let dx of [-cell,0,cell])for(let dz of [-cell,0,cell]){
   if(!dx&&!dz)continue;
   for(let b of grid.get((n.x+dx)*1000+n.z+dz)||[]){
    if(abs(b.y-n.y)>1.5||!clear(map,n,b,.78,.78))continue;
    n.edges.push(b)
   }
 }
 function nearest(x,z,y){
  let best=Infinity,chosen;
  for(let n of nodes){
   let d=(n.x-x)**2+(n.z-z)**2+15*(n.y-y)**2;
   if(d<best){best=d;chosen=n}
  }
  return chosen
 }
 let stamp=0;
 function route(a,b){
  const first=nearest(a.x,a.z,a.y),end=nearest(b.x,b.z,b.floor??b.y);
  if(!first||!end)return [];
  const q=[first];stamp++;let best=first;
  first.g=0;first.f=0;first.prev=null;first.seen=stamp;
  while(q.length){
   let idx=0;for(let i=1;i<q.length;i++)if(q[i].f<q[idx].f)idx=i;
   const n=q[idx];q[idx]=q[q.length-1];q.pop();n.closed=stamp;
   if(n===end){best=n;break}
   if(range(n,end)<range(best,end)&&abs(n.y-end.y)<1.9)best=n;
   for(let e of n.edges){
    if(e.closed===stamp)continue;
    let cost=n.g+range(n,e)+max(0,3.8-e.gap)*.8;
    if(e.seen===stamp&&cost>=e.g)continue;
    if(e.seen!==stamp)q.push(e);
    e.g=cost;e.prev=n;e.f=cost+range(e,end);e.seen=stamp;
   }
  }
  let path=[];for(let n=best;n;n=n.prev)path.push(n);
  return path.reverse()
 }
 return {nodes,nearest,route}
}
function memory(w,t,m){
 const r=w.rand,time=w.time;
 let opponent=null,best=-Infinity;
 for(let b of w.tanks){
  if(t===b||b.dead)continue;
  const d=range(t,b),ang=abs(wrap(yaw(t,b)-t.tur));
  if(d>93||d>11&&ang>1.92&&abs(wrap(yaw(t,b)-t.a))>1.51||!clear(w.map,t,b,hulls[t.h].h+.55,1.22))continue;
  const weak=1-b.hp/hulls[b.h].hp,rear=cos(yaw(b,t)-b.a)<-.68;
  let s=45-d*.66+weak*(t.style==='hunter'?44:14)+(b.fire||b.charge>.25?8:0)+(b.reload>.7||rear?6:0);
  if(t.w===1)s+=(d<16?31:0)+weak*24-d*.66;
  s+=m.last?.id===b.id?15:0;s+=2.8*(w.profile.rivalry[t.name+'|'+b.name]||0);
  if(b.guard>.16)s-=40;
  if(s>best){
   best=s;opponent={x:b.x,z:b.z,y:b.y,vx:b.vx,vz:b.vz,id:b.id,life:b.lifeId,a:b.a,charge:b.charge,w:b.w,guard:b.guard,reload:b.reload,at:time}
  }
 }
 if(opponent){
   if(m.last?.id!==opponent.id||m.last.life!==opponent.life||time-m.last.at>1.1)m.react=time+t.reaction;
   m.last=opponent
 }
 m.visible=!!opponent;
 for(let i=w.sounds.length-1;i>=0;i--){
  const s=w.sounds[i];if(s.id===t.id||range(s,t)>43||s.at<(m.heard?.at??-1))continue;
  m.heard={x:s.x+r()*10-5,z:s.z+r()*10-5,y:s.y,at:s.at};break
 }
 if(!opponent&&(!m.heard||time-m.heard.at>1)){
   const loud=w.tanks.find(b=>b!==t&&abs(b.speed)>4&&range(t,b)<20);
   if(loud)m.heard={x:loud.x+r()*8-4,y:loud.y,z:loud.z+r()*8-4,at:time}
 }
 if(m.last&&time-m.last.at>2.9)m.last=null;
 m.err=(r()-.5)*[.105,.060,.023][t.skill];m.lead=[.48,.78,.96][t.skill]+(r()-.5)*.24;
}
function plan(w,t,m){
 const time=w.time,last=m.last,nav=w.navigation,r=w.rand;
 const life=t.hp/hulls[t.h].hp,retreat=life<(t.style==='rush'?.17:t.style==='cover'?.48:.29);
 let dest,why,score=-Infinity;
 for(let c of w.crates){
  const d=range(t,c),gold=c.kind==='gold';
  if(!gold&&d>50)continue;
  let s=gold?160:c.kind==='repair'?retreat?135:life<.7?56:0:45;
  s-=d*(gold?.27:.84);if(s>score){score=s;dest=c}
 }
 if(dest&&score>(m.visible?(t.w===1&&range(t,last)<16?50:28):8)){
  why=dest.kind;
  if(why==='gold'&&t.w===2&&range(t,dest)>16&&range(t,dest)<42&&m.visible&&!m.held&&dest.at>time){m.held=true;dest={x:t.x,y:t.y,z:t.z}}
 }else{
  dest=null;
  if(last&&m.visible&&!(t.w===1&&range(t,last)<15.8&&!t.reload)&&(retreat||t.reload>.84&&t.w!==1&&t.style!=='rush'||last.charge>.62&&t.style!=='ram')){
   let best=Infinity;
   for(let n of nav.nodes){
    const d=range(n,t);if(d>14||d<4||abs(n.y-t.y)>1.8)continue;
    let s=d-.15*range(last,n);if(s<best&&!clear(w.map,n,last)&&clear(w.map,t,n)){best=s;dest=n}
   }
   if(dest)why='cover'
  }
  if(!dest&&last){
   const d=range(t,last);
   if(!m.visible){
    let look=Math.min(1,time-last.at);
    dest={x:last.x+look*last.vx,y:last.y,z:last.z+look*last.vz};why='search'
   }else if(last.w===1&&t.w!==1&&d<16||t.w===2&&d<12){
    const v=yaw(last,t);dest={x:t.x+sin(v)*11,z:t.z-cos(v)*11,y:t.y};why='kite'
   }else if(t.style==='ram'&&d<18||t.w===1&&(d>9||t.h===2&&d>4.5)){
    dest=last;why=t.w===1?'close':'charge'
   }else if(t.w===2&&d>22||t.style==='hold'&&d>15){
    dest=t;why='aim'
   }else{
    const a=last.a+PI+m.side*.91,k=t.w===1?7:13;
    dest={x:last.x+sin(a)*k,z:last.z-cos(a)*k,y:last.y};why='flank'
   }
  }
  if(!dest&&m.heard&&time-m.heard.at<3.1){dest=m.heard;why='heard'}
  if(!dest){
   if(!m.patrol||range(t,m.patrol)<5||time>m.until){
    const marks=t.style==='hold'||t.style==='overwatch'?[[2,0],[26,-20],[-48,38],[-20,1],[37,3]]:w.map.drops;
    let [x,z]=marks[Math.floor(r()*marks.length)];m.patrol={x,z,y:w.map.level(x,z)};m.until=time+10
   }
   dest=m.patrol;why='patrol'
  }
 }
 m.why=why;m.dest={x:dest.x,z:dest.z,y:dest.floor??dest.y};
 m.path=dest===t?[]:nav.route(t,m.dest);m.nextPlan=time+.6+r()*.45;
}
function bot(w,t){
 const time=w.time;
 if(!w.navigation)w.navigation=navigation(w.map);
 const m=t.ai??={sample:time+t.reaction,routing:0,nextPlan:0,side:(t.id%2?1:-1),x:t.x,z:t.z,lastCheck:time,until:0,
  err:0,lead:.65,aim:t.tur,control:{gas:.75,steer:0,aim:t.tur},update:0};
 if(t.flip)return {rescue:t.flip>=3+t.reaction};
 if(m.update>time)return m.control;
 m.update=time+.044;
 if(m.sample<=time){memory(w,t,m);m.sample=time+t.reaction*.7}
 if(time>=m.nextPlan)plan(w,t,m);
 const u={aim:m.aim,gas:0,steer:0,elev:0,fire:false};
 const last=m.last,seen=m.visible&&last,dtSeen=last?time-last.at:0;
 const d=last?range(t,last):1e3;
 if(last){
   let lead=min(dtSeen,.5)+(t.w===0?max(0,d-3.7)/72:0);
   let pos={x:last.x+last.vx*lead*m.lead,z:last.z+last.vz*lead*m.lead};
   u.aim=yaw(t,pos)+m.err;u.elev=atan2(last.y+1.16-t.y-hulls[t.h].h-.55,max(2,range(t,pos)));
   let good=abs(wrap(t.tur-u.aim))<(t.w===1?.26:atan2(1.13,d)+.04)&&abs(u.elev-t.elev)<(t.w===1?.22:.08);
   const shoot=seen&&good&&time>=m.react&&last.guard<=dtSeen+.05;
   if(t.w===2)u.fire=t.charge>0?!(shoot&&t.charge>=1.2&&t.charge>1.2+t.reaction*.28):seen&&time>=m.react&&abs(wrap(t.tur-u.aim))<1.3;
   else u.fire=!!shoot&&(t.w!==1||d<16.75)
 }else if(m.heard&&time-m.heard.at<2.8)u.aim=yaw(t,m.heard);
 else u.aim=t.a+.67*sin(time*.95+t.id);
 const path=m.path;
 while(path.length&&range(t,path[0])<2.68)path.shift();
 let n=path[0]||m.dest;
 if(path.length>1&&range(t,n)<4.1&&clear(w.map,t,path[1],1,1))n=path[1];
 if(m.why==='close'&&m.visible&&d<19&&last&&abs(last.y-t.y)<1.9){
   n={x:last.x+last.vx*.45,z:last.z+last.vz*.45}
 }
 if(m.why!=='aim'&&range(t,n)>.85){
  let diff=wrap(yaw(t,n)-t.a),inv=abs(diff)>2.04&&(range(t,m.dest)<13||m.why==='kite'||m.why==='cover');
  if(inv)diff=wrap(diff+PI);
  u.steer=clamp(diff*1.85,-1,1);
  u.gas=(inv?-1:1)*clamp(1.24-abs(diff)*.79,0,1);
  if(path.length<2&&range(t,m.dest)<4)u.gas*=.5
 }
 if(time-m.lastCheck>1.48){
   if(range(t,m)<1.36&&m.why!=='aim'&&range(t,m.dest)>3){
     m.side*=-1;m.unstick=time+1.24;m.nextPlan=time+1.25;m.patrol=null;
     const center=wrap(yaw(t,{x:0,z:0})-t.a);
     m.back=abs(t.x)>62||abs(t.z)>46?(abs(center)>PI*.5?-1:1):(m.back||u.gas>=0?-1:1);
     m.evade=abs(center)>.6?Math.sign(center):m.side;
   }
   m.x=t.x;m.z=t.z;m.lastCheck=time
 }
 if(time<m.unstick){u.gas=m.back;u.steer=time<m.unstick-.8?0:m.evade}
 m.aim=u.aim;return m.control=u
}
return {bot,navigation,roster}
})());
