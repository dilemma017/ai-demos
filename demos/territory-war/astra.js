function strategy(state, memory) {
  const {squads, points, mines, me, time, timeLeft, enemies, crate} = state;
  const orders = [];
  const dist = (a,b) => {
    const dx=a.x-b.x, dy=a.y-b.y;
    return Math.sqrt(dx*dx+dy*dy);
  };
  const clamp = (v,lo,hi) => Math.max(lo,Math.min(hi,v));
  const byY = (a,b) => a.y-b.y;
  const home = points.filter(p=>p.x<47).sort(byY);
  const middle = points.find(p=>Math.abs(p.x-48)<1);
  const pits = mines.filter(p=>p.x<48).sort(byY);
  const posts = [home[0],middle,home[1]];
  const march = (type,s,p,count) => {
    const order = {type,x:p.x,y:p.y,stance:"march",spread:0};
    if (s) order.squad=s.id;
    if (count) order.count=count;
    orders.push(order);
  };

  // Keep the opening narrow. A big paint lead pays the enemy in both
  // firepower and supply, while mines pay even with a small footprint.
  if (!memory.units) {
    memory.units = {};
    memory.contacts = {};
    const starters = squads.slice().sort(byY);
    const free = starters.slice();
    for(const pit of pits) {
      free.sort((a,b)=>dist(a,pit)-dist(b,pit));
      const s = free.shift();
      if(s && s.count>=60) march("split",s,pit,50);
    }
    starters.forEach((s,i)=>{
      const lane = Math.floor(i/2);
      memory.units[s.id]={job:lane};
      march("move",s,posts[lane]);
    });
    return orders;
  }

  const info = memory.units;
  const push = timeLeft<=36;
  const stage = clamp((time-96)/15,0,1);
  const active = [];
  const plans = new Map();
  const plan = (s,p,spread=0) => plans.set(s.id,{x:p.x,y:p.y,spread});
  const workers = new Set();
  for (const s of squads) {
    if (!info[s.id]) {
      const pit = pits.find(p=>Math.hypot(p.x-s.tx,p.y-s.ty)<0.8);
      info[s.id] = pit && (time<2 || memory.reopen===pit.id) ? {pit:pit.id} : {};
    }
    const u = info[s.id];
    const pit = pits.find(p=>p.id===u.pit);
    if(pit && pit.stock>0 && !push && s.count>=15) {
      plan(s,pit);
      workers.add(pit.id);
    }
    else active.push(s);
  }
  memory.reopen=null;

  // Retain a short, decaying contact when a formation enters fog or trees.
  for (const e of enemies) {
    const prev = memory.contacts[e.id];
    const n = prev ? Math.max(e.count,prev.n*Math.pow(.75,time-prev.t)) : e.count;
    memory.contacts[e.id]={x:e.x,y:e.y,n,t:time};
  }
  const threats=[];
  for (const key in memory.contacts) {
    const e = memory.contacts[key];
    if (time-e.t>5) delete memory.contacts[key];
    else threats.push({x:e.x,y:e.y,count:e.n*(1-(time-e.t)/5)});
  }
  function strength(group,p,r) {
    let n=0;
    for (const s of group) {
      const d=dist(s,p);
      if(d<r) n+=s.count*Math.min(1,2-2*d/r);
    }
    return n;
  }
  const front = active.slice();
  let slots = 24-squads.length;
  // Small remnants should not lock up the squad budget for fresh waves.
  for (const s of active) {
    if(s.count>=28 || front.length<=3 || (push && s.count>=12 && slots>0)) continue;
    let near, best=slots<2 ? 28 : 7;
    for(const a of front) if(a.count>=28 && dist(s,a)<best) {
      near=a; best=dist(s,a);
    }
    if(near) {
      orders.push({type:"merge",squad:s.id,into:near.id});
      front.splice(front.indexOf(s),1);
    }
  }

  // Only buy into marching columns: troops added to a distant squad in
  // hold would spend most of the match walking to the front.
  const buy = Math.min(60,Math.floor(me.supply),2500-me.units);
  let batch=front.find(s=>s.id===memory.batch && s.count<145 && s.x<19);
  if(!batch && memory.newWave) {
    batch=front.find(s=>s.x<12 && s.count<=60 && !s.engaged);
    memory.batch=batch?.id;
  }
  memory.newWave=false;
  if(buy>0 && timeLeft>3) {
    if(batch) orders.push({type:"reinforce",squad:batch.id,count:buy});
    else if(slots && buy>=(front.length?45:10)) {
      const p = posts.slice().sort((a,b)=>strength(front,a,18)-strength(front,b,18))[0];
      march("reinforce",null,p,buy);
      memory.newWave=true;
      slots--;
    } else if(!slots && front.length) {
      const s=front.slice().sort((a,b)=>(a.x-b.x)*6+a.count-b.count+300*(a.engaged-b.engaged))[0];
      orders.push({type:"reinforce",squad:s.id,count:buy});
    }
  }

  // Split a mobile reserve off each pair before contact.
  if(time===1) {
    for(const lane of [0,1,2]) {
      const s=front.filter(a=>info[a.id].job===lane).sort((a,b)=>b.count-a.count)[0];
      if(s && s.count>=180 && slots>0) {
        march("split",s,posts[lane],Math.floor(s.count/2));
        slots--;
      }
    }
  }
  if(time>12 && time<83 && me.units<2160 && slots>1 && state.tick%20===0) {
    for(const pit of pits) {
      if(workers.has(pit.id) || pit.stock<90 || strength(threats,pit,10)>15) continue;
      let source, best=22;
      for(const s of front) if(s.count>=115 && !s.engaged && dist(s,pit)<best) {
        source=s; best=dist(s,pit);
      }
      if(source) {
        march("split",source,pit,48);
        memory.reopen=pit.id;
        slots--;
        break;
      }
    }
  }
  if(time>=107 && time<125 && slots>2 && front.length<18) {
    const s=front.reduce((a,b)=>!b.engaged && (!a || b.count>a.count)?b:a,null);
    if(s && s.count>=136) {
      march("split",s,{x:52,y:clamp(s.y+(s.y<22.5?-6:6),2,43)},Math.floor(s.count/2));
      slots--;
    }
  }

  // Allocate the nearest available force to a drop as soon as it is announced.
  if(crate && timeLeft>18) {
    const pressure=strength(threats,crate,12);
    let need=Math.min(550,205+1.35*pressure);
    const cost=s=>dist(s,crate)+s.engaged*12-(time-info[s.id].drop<1?4:0);
    for(const s of front.slice().sort((a,b)=>cost(a)-cost(b))) {
      if(need<=0 || front.length<=3) break;
      if(dist(s,crate)>22 || (s.engaged>.25 && dist(s,crate)>6)) continue;
      info[s.id].drop=time;
      plan(s,crate);
      front.splice(front.indexOf(s),1);
      need-=s.near || s.count;
    }
  }

  if(!push) {
    // Choose a nearby covered firing position on our side of the contact.
    // Cache by tile: the terrain never changes during the match.
    const cover=memory.cover || (memory.cover={});
    function shelter(x,y) {
      const key=(x|0)+96*(y|0);
      if(cover[key]) return cover[key];
      let best=-Infinity, target={x,y};
      for(let j=Math.max(1,(y|0)-2);j<=Math.min(43,(y|0)+2);j++) {
        for(let i=Math.max(11,(x|0)-2);i<=(x|0)+1;i++) {
          const tile=state.map.terrain[j][i];
          if(tile!=="." && tile!=="f") continue;
          let trees=0;
          for(let r=j-1;r<=j+1;r++) for(let c=i-1;c<=i+1;c++)
            if(state.map.terrain[r][c]==="f") trees++;
          const score=trees*.48+(tile==="f"?1:0)-Math.abs(y-j-.5)-Math.abs(x-i-.5);
          if(score>best) { best=score; target={x:i+.5,y:j+.5}; }
        }
      }
      return cover[key]=target;
    }
    const jobs=posts.map((p,i)=>{
      const center=i===1;
      const owned=p.owner==="me";
      const heat=strength(threats,p,16);
      const weight=(center?415:315)+Math.min(780,1.6*heat)+(owned?0:155);
      let pos=p;
      if(owned) {
        const line=center ? 46.5 : p.x+3.5+stage*(43-p.x-3.5);
        pos=shelter(line,p.y);
      } else if(center && p.owner==="enemy" && heat>350 && me.units<1400) {
        pos=shelter(40,p.y);
      }
      return {...pos,weight,id:i,assigned:0};
    });
    // Detach a finite response to each penetration. Adjacent contacts
    // share one rally point rather than scattering the defending force.
    for(const e of threats) {
      if(e.x>44 || e.count<16 || jobs.length>=9 || jobs.some(j=>dist(j,e)<6)) continue;
      const pos=shelter(Math.max(12,e.x-1.5),e.y);
      jobs.push({...pos,weight:Math.min(580,95+strength(threats,e,9)*1.35),id:10+(e.y|0),assigned:0});
    }
    if(time>=29 && front.length>=10) {
      for(const y of [3.5,16.5,28.5,41.5]) {
        const wing=y<5 || y>40;
        if(!wing && stage===0) continue;
        const pos=shelter(35+stage*7,y);
        const weight=wing ? 78+stage*77 : 155*stage;
        if(!jobs.some(j=>dist(j,pos)<4)) jobs.push({...pos,weight,id:60+y,assigned:0});
      }
    }
    const total=front.reduce((n,s)=>n+s.count,0);
    const scale=total/jobs.reduce((n,j)=>n+j.weight,0);
    // Resolve units under fire first, then let reserves fill the deficits.
    front.sort((a,b)=>b.engaged-a.engaged || b.x-a.x);
    for(const s of front) {
      let best=-Infinity,job;
      for (const j of jobs) {
        const need=j.weight*scale-j.assigned;
        const score=need*.055-dist(s,j)*(1+3*s.engaged)+(info[s.id].job===j.id?6:0);
        if(score>best) { best=score; job=j; }
      }
      job.assigned+=s.count;
      info[s.id].job=job.id;
      plan(s,job);
    }
  } else {
    // Advance on a broad front. Rebuild the edge from actual ground,
    // not from squad centres, so a narrow raid cannot hide a hole.
    const lanes=[];
    for(let y=2;y<45;y+=5) {
      let edge=11;
      for(let x=11;x<85;x++) {
        let ours=0,open=0;
        for(let row=y-2;row<=y+2;row++) {
          const c=state.territory[row][x];
          if(c!=="#") open++;
          if(c==="m") ours++;
        }
        if(ours && ours>=open*.6) edge=x;
      }
      // Aim through the next open gap, not at the far side of a wall.
      let gap=y, best=-Infinity;
      for(let row=y-2;row<=y+2;row++) {
        let score=-Math.abs(row-y)*.65;
        for(let x=edge+1;x<=Math.min(edge+10,84);x++) {
          const tile=state.map.terrain[row][x];
          if(tile==="#" || tile==="~") score-=1;
          if(tile==="f") score-=.25;
        }
        if(score>best) { best=score; gap=row; }
      }
      const lane={x:Math.min(83,edge+10),y:gap+.5,edge,n:0,id:y};
      lane.pressure=strength(threats,{x:edge+2,y:lane.y},10);
      lanes.push(lane);
    }

    // A breakthrough near our HQ can sever several lanes. Use arriving
    // reserves to seal it instead of turning the leading troops around.
    let screens=Math.floor(front.length/5);
    for(const e of threats.sort((a,b)=>b.count-a.count)) {
      if(!screens || e.x>=43 || e.count<32 || timeLeft<4) continue;
      let best=15, guard;
      for(const s of front) {
        const cost=dist(s,e)+Math.max(0,s.x-e.x)*1.4+s.engaged*10;
        if(cost<best) { best=cost; guard=s; }
      }
      if(!guard) continue;
      plan(guard,e);
      front.splice(front.indexOf(guard),1);
      screens--;
    }
    const quota=Math.max(60,front.reduce((n,s)=>n+s.count,0)/lanes.length);
    for(const s of front.sort((a,b)=>b.x-a.x)) {
      const u=info[s.id];
      let best=-Infinity,goal;
      for(const l of lanes) {
        const dy=Math.abs(l.y-s.y);
        const covered=l.n/quota;
        const danger=Math.min(1.5,l.pressure/quota);
        const bypass=covered>.5 ? danger*7 : 0;
        const score=-dy-.045*dy*dy-covered*13+(l.id===u.lane?5:0)
          -Math.max(0,l.edge-s.x)*.4-Math.max(0,s.x-l.x)*1.4-bypass;
        if(score>best) { best=score; goal=l; }
      }
      u.lane=goal.id;
      goal.n+=Math.max(s.near,s.count*.5);
      const x=clamp(Math.max(s.x+5,goal.x),12,83);
      const width=goal.pressure>65 && timeLeft>8 ? 1 : timeLeft<13?5.5:3;
      plan(s,{x,y:goal.y},width);
    }
  }

  for(const s of squads) {
    const p=plans.get(s.id);
    if(!p) continue;
    const u=info[s.id];
    let nearest=Infinity;
    for(const e of enemies) {
      const d=dist(s,e);
      if(e.count>=8 || d<3.5) nearest=Math.min(nearest,d);
    }
    if(nearest<6 || s.engaged>.018) u.contact=time;
    const fighting=time-u.contact<1;
    const guarding=dist(s,p)<1.7 && !push && s.near>=.8*s.count;
    let stance=fighting || guarding ? "hold" : "march";
    // Maintain armour in real firefights. A few stragglers must not
    // pin an otherwise free column while the clock runs down.
    if(push && (timeLeft<=1 || (s.engaged<.065 && timeLeft<12) ||
        (s.engaged<.025 && nearest>4.5 && timeLeft<20))) stance="march";
    if(stance==="hold") p.spread=0;
    if(s.stance!==stance || s.spread!==p.spread || Math.hypot(s.tx-p.x,s.ty-p.y)>.45)
      orders.push({type:"move",squad:s.id,x:p.x,y:p.y,stance,spread:p.spread});
  }
  return orders;
}
