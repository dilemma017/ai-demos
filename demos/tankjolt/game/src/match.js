'use strict';
Object.assign(TJ,(()=>{
const {dt,clamp,step,range,yaw,wrap,hulls,guns,ray,hitTank,kick,muzzle,move,collide,clear,challenge}=TJ;
const {sin,cos,hypot,atan2,abs,min,max,PI}=Math;
const select=(a,r)=>a[Math.floor(r()*a.length)];
function spawn(w,a,first){
 let score=-Infinity,pos;
 for(let [x,z,f] of w.map.spawns){
  const spot={x,z,y:w.map.level(x,z),a:f};
  let nearest=1e4,visible=0;
  for(let b of w.tanks){
   if(b===a||b.dead)continue;
   const d=range(spot,b);nearest=min(d,nearest);
   if(d<70&&clear(w.map,spot,b))visible++;
  }
  if(first&&a.id===0){pos=spot;break}
  let s=min(nearest,58)-visible*14+w.rand()*6-(nearest<14?75:0);
  if(s>score){pos=spot;score=s}
 }
 const old=a.deaths,id=a.id,keep={kills:a.kills,assists:a.assists,dist:a.dist};
 Object.assign(a,TJ.tank(id,pos.x,pos.z,pos.a,a.h,a.w),keep,{y:pos.y,deaths:old,guard:first?0:2,lifeId:old,
  ai:null,contact:false,shotCount:0,combo:0,burstKills:0,prev:null,knock:null,
  lastLand:Infinity,jump:0,rammed:null,ramAt:-Infinity,discharged:false,attacked:null,feedback:-1});
 if(!first)w.fx('spawn',a)
}
function goal(w,k,n=1){
 const q=challenge(w.profile,k,n);if(q)w.fx('quest',w.tanks[0],{label:q})
}
function feat(w,a,i){
 if(a.id!==0||a.h*3+a.w!==i)return;
 let m=w.profile.medals[i];if(!m.feat){m.feat=true;w.fx('feat',a,{label:TJ.feats[i]})}
}
function damage(w,t,a,n,kind,info={}){
 if(t.dead||t.guard>0||t===a||n<=0)return;
 const rear=kind!=='ram'&&kind!=='burn'&&cos((info.from??yaw(t,a))-t.a)<-.68;
 let dmg=n*(rear?1.25:1)*(a.boost.damage>w.time?2:1)*(t.boost.armor>w.time?.5:1);
 t.hp=max(0,t.hp-dmg);t.hitBy[a.id]=w.time;t.attacked={x:a.x,y:a.y,z:a.z,time:w.time};
 if(kind==='ram'&&!a.id)w.profile.stats.ram=max(w.profile.stats.ram,Math.round(dmg));
 if(kind!=='burn'&&kind!=='flame'||w.time-(t.feedback??-1)>.14){
  t.feedback=w.time;w.fx('damage',t,{by:a.id,dir:info.from??yaw(t,a),rear,dmg,kind})
 }
 if(t.hp>0)return;
 t.dead=true;t.deaths++;a.kills++;a.streak++;a.lastKill=w.time;
 a.frags[t.name]=(a.frags[t.name]||0)+1;
 const prof=w.profile,key=t.name+'|'+a.name;
 prof.rivalry[key]=min(4,(prof.rivalry[key]||0)+1);
 for(let id in t.hitBy)if(+id!==a.id&&w.time-t.hitBy[id]<8){
  w.tanks[id].assists++;if(+id===0){prof.xp+=40;goal(w,'assist');w.fx('assist',t)}
 }
 if(!a.id){
  const s=prof.stats;
  prof.medals[a.h*3+a.w].kills++;prof.xp+=100+(a.streak===3?100:a.streak===5?250:0);
  s.streak=max(s.streak,a.streak);s.longest=max(s.longest,Math.round(info.distance??range(a,t)));
  goal(w,'kill');goal(w,t.name);
  if(rear||kind==='burn'&&t.burnRear){goal(w,'rear');if(++a.rears>=3)feat(w,a,1)}
  if(info.air)feat(w,a,0);
  if(a.lastLand<2&&a.jump>2)feat(w,a,2);
  if(a.streak>=5)feat(w,a,3);
  if((kind==='flame'||kind==='burn')&&t.flameBurst===a.burst&&++a.burstKills>=2)feat(w,a,4);
  if((kind==='flame'||kind==='burn')&&a.rammed===t.id&&w.time-a.ramAt<3)feat(w,a,7);
 }
 w.fx('kill',t,{by:a.id,kind,streak:a.streak,victim:t.id})
}
function impact(w,t,a,angle,power){
 if(t.guard||t.dead)return;
 const on=t.y>-.6&&abs(t.x)<15&&abs(t.z)<6.6;
 kick(t,angle,power,on?38:14);
 if(on)t.knock={by:a.id,at:w.time}
}
function splash(w,q,t,b){
 const a=w.tanks[q.by];
 if(b?.fragile&&!b.gone){b.gone=true;w.fx('break',b)}
 if(t){impact(w,t,a,q.angle,174);w.damage(t,a,340,'shell',{air:q.air,from:q.angle+PI,distance:q.d})}
 for(let u of w.tanks){
  if(u===a||u===t||u.dead)continue;
  const d=hypot(q.x-u.x,q.z-u.z,q.y-u.y-1);if(d>4.65||!clear(w.map,q,u,.1,1.3))continue;
  impact(w,u,a,yaw(q,u),80*(1-d/5));w.damage(u,a,120*(1-d/5),'splash',{air:q.air,from:yaw(u,q)})
 }
 w.fx('impact',q,{by:a.id,target:t?.id})
}
function shell(w,q,s){
 const b={},lim=ray(w.map,q.x,q.y,q.z,q.dx,q.dy,q.dz,s,b);
 let victim=null,dist=lim;
 for(let t of w.tanks){
  if(t.dead||t.id===q.by)continue;
  const d=hitTank(t,q.x,q.y,q.z,q.dx,q.dy,q.dz,dist);
  if(d<dist){dist=d;victim=t}
 }
 q.x+=q.dx*dist;q.y+=q.dy*dist;q.z+=q.dz*dist;q.d+=dist;
 if(dist<s){splash(w,q,victim,b.b);return false}
 return q.d<176
}
function shoot(w,a){
 const gun=guns[a.w],q=muzzle(a),b={};
 const start=ray(w.map,a.x,q.base,a.z,q.dx,q.dy,q.dz,gun.length,b);
 a.guard=0;a.reload=gun.reload;a.kick=1;a.charge=0;a.shotCount++;
 const blocked=start<gun.length;
 if(blocked){q.x=a.x+q.dx*start;q.y=q.base+q.dy*start;q.z=a.z+q.dz*start}
 kick(a,a.tur+PI,a.w===2?98:57,-q.dy*25);
 w.fx(a.w===0?'shoot':'rail',a,{...q,by:a.id});
 if(a.w===0){
  const s={...q,d:start,by:a.id,angle:a.tur,air:!a.ground};
  if(blocked)splash(w,s,null,b.b);else w.shells.push(s);
 }else{
  let d=blocked?0:ray(w.map,q.x,q.y,q.z,q.dx,q.dy,q.dz,170,b);
  let kills=0,hits=0;
  for(let t of w.tanks){
   if(t.dead||a===t)continue;
   const k=hitTank(t,q.x,q.y,q.z,q.dx,q.dy,q.dz,d);if(k>=d||t.guard>0)continue;
   hits++;impact(w,t,a,a.tur,212);w.damage(t,a,680,'rail',{from:a.tur+PI,distance:k+start});
   if(t.dead)kills++;
   w.fx('impact',t,{y:t.y+1.25,by:a.id,target:t.id})
  }
  if(b.b?.fragile){b.b.gone=true;w.fx('break',b.b)}
  a.combo=hits?a.combo+1:0;if(a.combo>=5)feat(w,a,5);
  if(kills>=2){feat(w,a,8);w.fx('double',a)}
  w.fx('beam',q,{len:d,by:a.id});
 }
}
function weapon(w,a,u){
 const down=u.fire&&!a.flip&&!a.dead,prev=a.fire;
 a.fire=false;
 if(a.w===0){
  if(down&&!a.reload){shoot(w,a);a.fire=true}
 }else if(a.w===1){
  if(down&&!a.reload){
   if(!prev){a.burst=(a.burst||0)+1;a.burstKills=0;w.fx('ignite',a)}
   a.fire=true;a.guard=0;a.heat+=dt;
   const q=muzzle(a);a.flameLen=ray(w.map,a.x,q.base,a.z,q.dx,q.dy,q.dz,16);
   for(let t of w.tanks){
    if(t===a||t.dead||t.guard>0)continue;
    const dx=t.x-a.x,dz=t.z-a.z,dy=t.y+1-q.base,L=hypot(dx,dz,dy);
    if(L>16||L<.1)continue;
    const align=(dx*q.dx+dy*q.dy+dz*q.dz)/L;
    if(align<cos(.215+Math.asin(min(.75,t.r/L)))||!clear(w.map,a,t,q.base-a.y,1))continue;
    t.burn=1;t.burnBy=a.id;t.flameBurst=a.burst;t.burnRear=cos(yaw(t,a)-t.a)<-.68;t.hot=w.tick;
    w.damage(t,a,300*dt,'flame');
   }
   if(a.heat>=3-1e-6){a.heat=3;a.reload=2;w.fx('vent',a)}
  }else a.heat=max(0,a.heat-dt*1.5)
 }else if(!a.reload){
  if(down&&!a.discharged){
   if(!a.charge)w.fx('wind',a);a.charge+=dt;
   if(a.charge>=1.2-1e-6&&a.charge<1.2+dt-1e-6)w.fx('ready',a);
   if(a.charge>=4.2-1e-6){shoot(w,a);a.discharged=true}
  }else if(!down){
   a.discharged=false;if(a.charge>=1.2-1e-6&&!a.flip)shoot(w,a);a.charge=0
  }
 }
}
function drops(w){
 const now=w.time;
 if(now>=w.next||!w.goldSent&&now>=w.goldTime){
  const gold=!w.goldSent&&now>=w.goldTime;
  const kind=gold?'gold':select(['repair','damage','armor','speed'],w.rand);
  if(gold)w.goldSent=true;else w.next=now+12+w.rand()*3;
  const slots=gold?[6,7,10]:kind==='repair'?[0,1,2,3,4,5]:[6,7,8,9,10,11,12,13];
  let slot=select(slots.filter(i=>!w.crates.some(c=>c.slot===i)),w.rand);
  if(slot===undefined)slot=select(slots,w.rand);
  const [x,z]=w.map.drops[slot],floor=w.map.level(x,z);
  const c={slot,x,z,kind,at:now+6,floor,y:floor+30};
  w.crates.push(c);w.fx(gold?'gold':'drop',c)
 }
 for(let c of w.crates){
  c.y=c.floor+max(0,(c.at-now)*5);
  if(now<c.at||c.gone)continue;
  if(!c.landed){
   c.landed=true;w.fx('crate',c);
   const live=w.crates.filter(b=>b.landed&&!b.gone&&b.kind!=='gold');if(live.length>3)live[0].gone=true;
  }
  let who=null,best=Infinity;
  for(let a of w.tanks){
   const d=range(a,c);
   if(!a.dead&&abs(a.y-c.y)<2.1&&d<a.r+1.25&&d<best){best=d;who=a}
  }
  if(!who)continue;
  const a=who,k=c.kind;c.gone=true;
  if(k==='gold'){a.gold++;if(a.id===0){w.profile.stats.gold++;w.profile.credits+=250;w.profile.xp+=150}}
  else if(k==='repair'){const hp=hulls[a.h].hp;a.hp=min(hp,a.hp+.5*hp)}
  else a.boost[k]=now+12;
  if(!a.id)goal(w,'crate');w.fx('collect',a,{what:k})
 }
 if(w.crates.some(q=>q.gone))w.crates=w.crates.filter(q=>!q.gone)
}
function match(profile,seed=1,roster=[],map=TJ.yard()){
 const w={profile,seed,map,rand:TJ.random(seed),time:0,tick:0,tanks:[],active:0,crates:[],next:5,goldTime:94+(seed%49),
  shells:[],rams:{},events:[],startXP:profile.xp,oldBest:profile.stats.kills,sounds:[],
  fx(k,b,extra){
   let e={k,x:b.x,y:b.y??b.y1,z:b.z,at:w.time,id:b.id,...extra};
   if(k==='break')e.object=b;
   if(k==='land'&&b.id===0&&b.jump>2){goal(w,'jump');profile.stats.jump=max(profile.stats.jump,Math.round(b.jump*10)/10)}
   if(['shoot','rail','wind','ignite','ram'].includes(k))w.sounds.push({x:b.x,z:b.z,y:b.y,id:b.id,k,at:w.time});
   w.events.push(e);w.observe?.(e)
  },
  damage(t,a,n,k,i){damage(w,t,a,n,k,i)}
 };
 for(let setup of [{name:'YOU',...profile.equip},...roster]){
  const t={...setup,id:w.tanks.length,kills:0,deaths:0,assists:0,frags:{},lastKill:Infinity,gold:0,rears:0,dist:0};
  spawn(w,t,true);w.tanks.push(t)
 }
 w.player=w.tanks[0];return w
}
function advance(w,input,brain=TJ.bot){
 if(w.results)return;
 w.tick++;w.time=w.tick*dt;
 if(input.gas||input.steer||input.fire||input.rotate)w.active+=dt;
 const p=w.player,dist=p.dist;
 for(let t of w.tanks){
  t.prev??={};const prev=t.prev;
  prev.x=t.x;prev.y=t.y;prev.z=t.z;prev.a=t.a;prev.tur=t.tur;
  const u=t===p?input:brain(w,t);
  if(u.classic){
   u.elev=0;
   let d=110;
   for(let b of w.tanks){
    if(t===b||b.dead)continue;
    const r=range(t,b);if(r>=d||abs(wrap(yaw(t,b)-t.tur))>atan2(b.r,r)||!clear(w.map,t,b))continue;
    d=r;u.elev=atan2(b.y+1.18-t.y-hulls[t.h].h-.55,d);
   }
  }
  move(w,t,u);t.control=u;
  if(t.knock){if(w.time-t.knock.at>2)t.knock=null;else if(t.y<-.9&&abs(t.z)>6){feat(w,w.tanks[t.knock.by],6);t.knock=null}}
 }
 if(p.dist>dist)goal(w,'drive',p.dist-dist);
 if(p.life>=60&&p.life<60+dt)goal(w,'survive');
 for(let i=0;i<w.tanks.length;i++)for(let j=i+1;j<w.tanks.length;j++)collide(w,w.tanks[i],w.tanks[j]);
 for(let t of w.tanks){TJ.constrain(w.map,t);if(!t.dead)weapon(w,t,t.control)}
 for(let j=w.shells.length-1;j>=0;j--)if(!shell(w,w.shells[j],72*dt))w.shells.splice(j,1);
 for(let t of w.tanks)if(!t.dead&&t.burn>0&&t.hot!==w.tick){
  t.burn=max(0,t.burn-dt);w.damage(t,w.tanks[t.burnBy],60*dt,'burn')
 }
 for(let t of w.tanks)if(t.dead)spawn(w,t,false);
 drops(w);
 while(w.sounds.length&&w.time-w.sounds[0].at>1.3)w.sounds.shift();
 if(w.events.length>320)w.events.splice(0,w.events.length-260);
 if(w.tick>=240*120)TJ.finish(w)
}
return {match,advance,weapon,damage,spawn,goal,drops,feat,shoot}
})());
