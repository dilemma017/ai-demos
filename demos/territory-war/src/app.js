/* ===== ENTRY SANDBOX ===== */
const LIMIT_MS=25,STRIKES=5,HARD_MS=250,WATCHDOG_MS=1500,MAX_SOURCE=200000;
const BOOT=`onmessage=function(e){
  const port=e.ports[0],send=MessagePort.prototype.postMessage.bind(port),now=performance.now.bind(performance),d=e.data;onmessage=null;
  let s=d.seed>>>0;const rnd=function(){s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  Math.random=rnd;Object.freeze(Math);
  for(const n of ['fetch','XMLHttpRequest','WebSocket','WebSocketStream','WebTransport','EventSource','importScripts','indexedDB','caches','Worker','SharedWorker','BroadcastChannel','MessageChannel','postMessage','close','setTimeout','setInterval','requestAnimationFrame','performance','Date','crypto','navigator','OffscreenCanvas','Atomics','SharedArrayBuffer','WebAssembly','WeakRef','FinalizationRegistry','addEventListener','onmessage','Notification','console'])try{Object.defineProperty(self,n,{value:n==='console'?{log(){},warn(){},error(){},info(){}}:undefined,writable:false,configurable:false})}catch(_){}
  const freeze=function(o){if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.freeze(o);for(const k in o)freeze(o[k])}return o},why=function(x){try{return x&&x.message?x.name+': '+x.message:String(x)}catch(_){return 'unknown error'}};
  const isArr=Array.isArray,map=freeze(d.map),memory={};let fn;
  try{fn=new Function(d.src+'\\n;return typeof strategy==="function"?strategy:null')()}catch(x){return send({fail:'does not load. '+why(x)})}
  if(!fn)return send({fail:'does not define a function named strategy'});
  port.onmessage=function(e){const st=e.data;st.map=map;freeze(st);let r,t=now();try{r=fn(st,memory)}catch(x){return send({fail:'threw an error at '+st.time.toFixed(1)+' s. '+why(x)})}t=now()-t;
    if(r&&typeof r.then==='function')return send({fail:'strategy() returned a Promise, it must be synchronous'});
    try{send({ms:t,orders:isArr(r)?r.slice(0,65):r})}catch(x){send({fail:'returned data that cannot be copied. '+why(x)})}};
  send({ready:true});
}`;
const bootUrl=URL.createObjectURL(new Blob([BOOT],{type:'text/javascript'}));
class Runner{
  constructor(entry,seed,map){this.strikes=0;this.worst=0;this.w=new Worker(bootUrl);const ch=new MessageChannel();this.port=ch.port1;this.wait=null;
    this.port.onmessage=e=>{const f=this.wait;this.wait=null;if(f)f(e.data)};this.w.onerror=e=>{const f=this.wait;this.wait=null;if(f)f({fail:'crashed. '+(e.message||'')})};
    this.boot=this.expect(WATCHDOG_MS*2,'did not finish loading (endless loop at the top level?)');this.w.postMessage({src:entry.src,seed,map},[ch.port2])}
  expect(ms,text){return new Promise(done=>{const id=setTimeout(()=>setTimeout(()=>{if(this.wait===f){this.wait=null;done({fail:text})}},60),ms),f=v=>{clearTimeout(id);done(v)};this.wait=f})}
  async ask(state){const p=this.expect(WATCHDOG_MS,`did not answer within ${WATCHDOG_MS} ms at ${state.time.toFixed(1)} s (endless loop?)`);this.port.postMessage(state);const r=await p;if(r.fail)return r;
    this.worst=Math.max(this.worst,r.ms);if(r.ms>HARD_MS)return{fail:`used ${r.ms.toFixed(0)} ms in one decision at ${state.time.toFixed(1)} s, the absolute limit is ${HARD_MS} ms`};
    if(r.ms>LIMIT_MS&&++this.strikes>=STRIKES)return{fail:`went over the ${LIMIT_MS} ms limit ${STRIKES} times (last: ${r.ms.toFixed(0)} ms at ${state.time.toFixed(1)} s)`};
    const bad=validateOrders(r.orders);return bad?{fail:`sent an invalid order at ${state.time.toFixed(1)} s. ${bad}`}:r}
  kill(){this.w.terminate();this.port.close()}
}
const ticket={id:0};
/* Runs one match to the end. Wall-clock time can only cause a rejection, it never changes a finished result. */
async function simulate(seed,left,rec,onTick,limit=TICKS){
  const my=ticket.id,sim=new Sim(seed),side=[left,1-left],run=side.map((e,k)=>new Runner(entries[e],seed,sim.staticMap(k)));
  try{
    const boot=await Promise.all(run.map(r=>r.boot));for(let k=0;k<2;k++)if(boot[k].fail)return{reject:{entry:side[k],reason:boot[k].fail}};
    if(rec)record(rec,sim);
    for(;;){
      if(sim.tick%THINK===0){const a=await Promise.all(run.map((r,k)=>r.ask(sim.observe(k))));if(my!==ticket.id)return{cancelled:true};
        for(let k=0;k<2;k++)if(a[k].fail)return{reject:{entry:side[k],reason:a[k].fail}};sim.apply(0,a[0].orders);sim.apply(1,a[1].orders)}
      const go=sim.step();if(rec)record(rec,sim);if(onTick)onTick(sim);if(!go||sim.tick>=limit)break;
    }
    const r=sim.result();return{seed,left,...r,winner:r.winner<0?-1:side[r.winner],pct:left?[r.pct[1],r.pct[0]]:r.pct,worst:left?[run[1].worst,run[0].worst]:run.map(r=>r.worst)};
  }finally{run.forEach(r=>r.kill())}
}
const newRec=(seed,left)=>({seed,left,map:null,n:0,frames:[],ctl:[],vis:[],shots:[],deaths:[],fire:[],ev:[],stats:[]});
function record(rec,sim){
  if(!rec.map)rec.map=sim.map;const f=new Uint16Array(TOTAL*2).fill(65535),fire=new Uint8Array(TOTAL/8);
  for(let i=0;i<TOTAL;i++)if(sim.alive[i]){f[i*2]=sim.X[i]*600;f[i*2+1]=sim.Y[i]*600;if(sim.eng[i]===sim.tick-1)fire[i>>3]|=1<<(i&7)}
  const c=new Int8Array(N);for(let i=0;i<N;i++)c[i]=sim.ctl[i]*127;
  let kx=0,ky=0;const d=sim.deaths;for(let i=0;i<d.length;i+=3){kx+=d[i];ky+=d[i+1]}const kn=d.length/3;
  rec.frames.push(f);rec.ctl.push(c);rec.vis.push(rec.n&&sim.tick%THINK?rec.vis[rec.n-1]:sim.vis.slice());rec.shots.push(new Float32Array(sim.shots));rec.deaths.push(new Float32Array(d));rec.fire.push(fire);rec.ev.push(sim.events);
  rec.stats.push({tick:sim.tick,a:sim.tick?sim.t[0].cells/sim.map.open*100:sim.ctl.reduce((s,v)=>s+(v>.15),0)/sim.map.open*100,b:sim.tick?sim.t[1].cells/sim.map.open*100:sim.ctl.reduce((s,v)=>s+(v<-.15),0)/sim.map.open*100,units:sim.t.map(t=>t.units),rally:sim.t.map(t=>t.rally),own:sim.pts.map(p=>p.owner),prog:sim.pts.map(p=>p.prog),mines:sim.mines.map(m=>m.stock),crate:sim.crate&&[sim.crate.y,Math.max(0,sim.crate.at-sim.tick)],k:kn,kx,ky,sh:sim.shots.length/5});
  rec.n++;
}

/* ===== SHOWTIME DIRECTOR ===== */
const TEASER=2,CUT=25,OUTRO=6;
function direct(rec){
  const n=rec.n,S=rec.stats,raw=new Float32Array(n),lead=t=>S[clamp(t,0,n-1)].a-S[clamp(t,0,n-1)].b;let km=1;
  const ks=new Float32Array(n);for(let t=0;t<n;t++){let s=0;for(let q=-15;q<=15;q++)s+=S[clamp(t+q,0,n-1)].k;ks[t]=s;km=Math.max(km,s)}
  for(let t=0;t<n;t++)raw[t]=Math.min(1,Math.abs(lead(t+30)-lead(t-30))/14)*.8+ks[t]/km*.5;
  for(let t=0;t<n;t++)for(const e of rec.ev[t]){const v={lead:1.2,capture:.3,loot:.3,final:.35}[e.type]||0;if(v)for(let q=-35;q<=35;q++)if(raw[t+q]!==undefined)raw[t+q]+=v*(1-Math.abs(q)/36)}
  let best=0,peak=200;for(let t=150;t<n-45;t++){const v=raw[t]*(1+.45*t/n);if(v>best){best=v;peak=t}}
  const cum=new Float64Array(n);for(let t=1;t<n;t++)cum[t]=cum[t-1]+.42+raw[t]+(t>n-70?1.1:0);
  /* camera: drift toward the fighting when it is hot */
  const cam=[];let cx=48,cy=22.5,z=1,hx=48,hy=22.5;for(let t=0;t<n;t++){let k=0,x=0,y=0;for(let q=0;q<25;q++){const s=S[Math.min(n-1,t+q)];k+=s.k;x+=s.kx;y+=s.ky}if(k>12){hx+=(x/k-hx)*.06;hy+=(y/k-hy)*.06}
    const want=t>n-110||t<70?1:1+clamp(raw[t]-.55,0,.55)*.75;z+=(want-z)*.03;cx+=(hx-cx)*.05;cy+=(hy-cy)*.05;cam.push(frameCam(cx,cy,z))}
  let k=0,x=0,y=0;for(let t=peak-20;t<peak+20;t++){k+=S[t].k;x+=S[t].kx;y+=S[t].ky}const ev=rec.ev.slice(peak-25,peak+25).flat().find(e=>e.type==='capture');
  return{peak,cum,cam,spot:k>5?[x/k,y/k]:ev?[ev.x,ev.y]:[48,22.5]};
}
const frameCam=(x,y,z)=>[clamp(x,48/z,96-48/z),clamp(y,22.5/z,45-22.5/z),z];
function showAt(sh,w){
  const{rec,d}=sh;if(w<TEASER){const t=d.peak-30+w*30;return{part:'teaser',t,speed:30,cam:frameCam(d.spot[0],d.spot[1],1.75+w*.12)}}
  const u=clamp((w-TEASER)/CUT,0,1),at=u*d.cum[rec.n-1];let lo=0,hi=rec.n-1;while(hi-lo>1){const m=lo+hi>>1;if(d.cum[m]<=at)lo=m;else hi=m}
  const t=lo+(at-d.cum[lo])/(d.cum[hi]-d.cum[lo]),c=d.cam[lo],e=d.cam[hi],f=t-lo;
  return{part:w<TEASER+CUT?'match':'end',t,speed:w<TEASER+CUT?d.cum[rec.n-1]/CUT/(d.cum[hi]-d.cum[lo]):10,cam:c.map((v,i)=>v+(e[i]-v)*f),since:w-TEASER-CUT};
}

/* ===== SOUND: everything synthesized, soft-limited below full scale ===== */
class Sound{
  constructor(ctx){this.c=ctx;const m=this.master=ctx.createGain(),cp=ctx.createDynamicsCompressor(),sh=ctx.createWaveShaper(),out=this.out=ctx.createGain();cp.threshold.value=-20;cp.ratio.value=5;cp.attack.value=.004;cp.release.value=.2;
    const cv=new Float32Array(2049);for(let i=0;i<2049;i++)cv[i]=Math.tanh((i/1024-1)*1.3)*.8;sh.curve=cv;m.gain.value=2.6;m.connect(cp).connect(sh).connect(out).connect(ctx.destination);
    const nb=this.noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),d=nb.getChannelData(0),r=mulberry(5);for(let i=0;i<d.length;i++)d[i]=r()*2-1;this.r=mulberry(9);
    const s=ctx.createBufferSource(),bp=ctx.createBiquadFilter();s.buffer=nb;s.loop=true;bp.type='bandpass';bp.frequency.value=520;bp.Q.value=.6;this.roar=ctx.createGain();this.roar.gain.value=0;s.connect(bp).connect(this.roar).connect(m);s.start();this.step=0;this.next=0;this.pop=0}
  tone(t,f,len,vol,type='triangle',to){const o=this.c.createOscillator(),g=this.c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+len);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.0005,t+len);o.connect(g).connect(this.master);o.start(t);o.stop(t+len+.02)}
  hiss(t,f,len,vol,q=1,to){const s=this.c.createBufferSource(),b=this.c.createBiquadFilter(),g=this.c.createGain();s.buffer=this.noise;b.type='bandpass';b.Q.value=q;b.frequency.setValueAtTime(f,t);if(to)b.frequency.exponentialRampToValueAtTime(to,t+len);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0005,t+len);s.connect(b).connect(g).connect(this.master);s.start(t,this.r()*1.5,len+.02)}
  frame(t,heat,shots,music=true){
    this.roar.gain.setTargetAtTime(Math.min(.2,shots*.0008),t,.12);
    if(shots>4&&t>this.pop){this.pop=t+.035+this.r()*Math.max(.03,.3-shots*.0015);this.hiss(t,900+this.r()*2600,.05,.09,1.5)}
    if(!music){this.next=0;return}const sp=60/116/4;if(this.next<t){this.next=t+.02;}
    while(this.next<t+.12){const n=this.next,i=this.step++%64,b=i%16,root=[55,55,43.65,49][i>>4];
      if(b%8===0||(heat>.45&&b===6)||(heat>.8&&b===14)){this.tone(n,b?105:120,.3,.5,'sine',42);this.hiss(n,190,.09,.16)}
      if(heat>.3&&b%8===4)this.hiss(n,1500,.13,.17,.8);if(b%2===0&&heat>.15)this.hiss(n,7200,.03,.05+.03*heat,2);
      if(b%4===0||(heat>.5&&b%4===3))this.tone(n,root,.24,.24,'triangle');const ar=[1,1.5,2,2.4,3,2.4,2,1.5][i>>1&7];if(b%2===0&&heat>.35)this.tone(n,root*4*ar,.2,.05+.04*heat,'triangle');
      if(b===0)for(const h of[2,3,4.8])this.tone(n,root*h,sp*15,.045,'sine');this.next+=sp}
  }
  event(t,e){const up=e.k===0?1:.75;if(e.type==='capture'){this.tone(t,523*up,.25,.17);this.tone(t+.09,784*up,.5,.17)}else if(e.type==='lost')this.tone(t,240,.3,.12,'triangle',150);
    else if(e.type==='lead'){this.hiss(t,300,.45,.25,1,3000);for(const f of[261.6,392,523.3])this.tone(t+.1,f*up,.9,.11)}else if(e.type==='crate'){this.tone(t,880,.12,.1);this.tone(t+.14,1175,.25,.1)}else if(e.type==='loot')for(let i=0;i<4;i++)this.tone(t+i*.06,784*Math.pow(1.19,i),.2,.11);
    else if(e.type==='final')for(const f of[110,164.8,220])this.tone(t,f,1.3,.15,'sawtooth')}
  hit(t){this.tone(t,95,.8,.6,'sine',34);this.hiss(t,420,.7,.4,.5,90)}
  win(t){[[0,392],[.13,523.3],[.26,659.3],[.42,784],[.42,523.3],[.42,1046.5]].forEach(([d,f])=>this.tone(t+d,f,d>.4?2.2:.35,.15));this.hit(t+.42)}
}
let snd=null;function audio(){if(!snd){snd=new Sound(new AudioContext());volume()}snd.c.resume();return snd}
function volume(){if(snd)snd.out.gain.setTargetAtTime(ui.mute?0:Math.min(1.22,($('vol').value/60)**1.5),snd.c.currentTime,.03)}

/* ===== STATE + LOOP ===== */
const sample=$('sample').textContent.trim(),entries=[0,1].map(i=>({src:sample,file:'built-in sample (weak)',ok:true}));
const ui={mode:'menu',mute:false,fog:0,speed:2,paused:false},series={rows:[],done:false,score:[0,0]},single={rows:[]};
let view=null,showUi=true;
const names=()=>[0,1].map(i=>$('name'+i).value.trim()||'Entry '+'AB'[i]);
const seedNow=()=>{const v=Math.floor(Number($('seed').value));return Number.isFinite(v)?Math.abs(v)%2147483647:1};
const points=rows=>rows.reduce((s,r)=>{if(r.winner<0){s[0]+=.5;s[1]+=.5}else s[r.winner]++;return s},[0,0]);
const heatOf=(rec,t)=>{let k=0;for(let q=Math.max(0,Math.floor(t)-12);q<=t;q++)k+=rec.stats[q].k;return clamp(.2+k/110+(t>TICKS-FINAL?.35:0),0,1)};
function sing(rec,from,to,speed,ctxT){const i=clamp(Math.floor(to),0,rec.n-1);snd.frame(ctxT,heatOf(rec,i),rec.stats[i].sh);for(let q=Math.floor(from)+1;q<=i;q++)for(const e of rec.ev[q])snd.event(ctxT,e)}
function setMode(m){ui.mode=m;ui.paused=false;$('panel').classList.toggle('off',!['menu','busy'].includes(m)||(m==='busy'&&view&&view.live));$('ready').classList.toggle('off',m!=='ready');$('end').classList.toggle('off',true);$('tease').classList.toggle('off',true);$('card').classList.toggle('off',true);$('keys').classList.toggle('off',m!=='watch');document.body.style.cursor=['show'].includes(m)?'none':''}
function draw(rec,t,cam,speed,o={}){drawWorld(rec,t,cam,speed,o.fog||0,o.flash||0,o.wall??t/TPS);drawHud(rec,t,cam,{names:names(),speed,...o})}
function endCard(rec,res,since){
  const nm=names(),w=res.winner,all=series.done?series.rows:single.rows,sc=points(all);$('end').classList.toggle('off',since<.5);$('end').style.setProperty('--c',w<0?'#6b7288':COL[w]);
  $('endWho').textContent=w<0?'Draw':nm[w];$('endVerb').textContent=w<0?'':'wins the war';$('endPct').textContent=`${res.pct[0].toFixed(1)}% to ${res.pct[1].toFixed(1)}%`;
  $('endLab').textContent=series.done?'Score after 10 matches':`Score after ${all.length} match${all.length===1?'':'es'}`;for(const i of[0,1]){$('endN'+i).textContent=nm[i];$('endS'+i).textContent=sc[i]}$('endAgg').classList.toggle('off',since<1.6);
}
function renderShow(w){const s=view,p=showAt(s,w),fl=w>TEASER-.12&&w<TEASER+.25?1-Math.abs(w-TEASER)/.25:0;draw(s.rec,p.t,p.cam,p.speed,{flash:clamp(fl,0,1)*.85,wall:w});
  $('tease').classList.toggle('off',p.part!=='teaser');$('card').classList.toggle('off',!(w>TEASER+.1&&w<TEASER+1.7));if(p.part==='end')endCard(s.rec,s.res,p.since);else $('end').classList.add('off');return p}
let last=0;
function loop(now){
  const dt=Math.min(.1,(now-last)/1000);last=now;const v=view;
  if(v&&v.rec.n>2){
    if(ui.mode==='watch'){if(!ui.paused){const old=v.t;v.t=Math.min(v.rec.n-1.01,v.t+dt*TPS*ui.speed);if(snd)sing(v.rec,old,v.t,ui.speed*TPS,snd.c.currentTime);if(v.res&&v.t>=v.rec.n-1.05){v.since=(v.since||0)+dt;if(!v.sung){v.sung=1;snd&&snd.win(snd.c.currentTime)}}}else if(snd)snd.frame(snd.c.currentTime,0,0,false);
      draw(v.rec,v.t,[48,22.5,1],ui.speed*TPS,{fog:ui.fog,note:ui.paused?'Paused':ui.fog?`Fog: ${names()[ui.fog===1?v.rec.left:1-v.rec.left]}`:`${v.rec.map.style} · ${ui.speed}×`});if(v.since)endCard(v.rec,v.res,v.since)}
    else if(ui.mode==='show'){const w=(now-v.t0)/1000,p=renderShow(w);if(snd){const t=snd.c.currentTime;if(p.part==='teaser'){if(!v.b0){v.b0=1;snd.hit(t)}snd.frame(t,.9,v.rec.stats[Math.floor(p.t)].sh)}else{if(!v.b1){v.b1=1;snd.hit(t);v.pt=0}if(p.part==='match'){sing(v.rec,v.pt,p.t,p.speed,t);v.pt=p.t}else{snd.frame(t,0,0,false);if(!v.b2&&p.since>.5){v.b2=1;snd.win(t)}}}}}
    else if(v.live)draw(v.rec,v.rec.n-1.01,[48,22.5,1],120,{score:points(series.rows),note:v.note});
    else if(ui.mode!=='ready'||!v.still){draw(v.rec,v.rec.n>400?400:v.rec.n-1.01,[48,22.5,1],10,{});v.still=1}
  }
  if(ui.mode!=='watch'&&ui.mode!=='show'&&snd)snd.frame(snd.c.currentTime,0,0,false);
  requestAnimationFrame(loop);
}
const say=(s,bad)=>{$('msg').textContent=s;$('msg').className=bad?'bad':''};
function rejected(r){const nm=names()[r.entry];entries[r.entry].ok=false;entries[r.entry].why=r.reason;refresh();say(`${nm} is rejected: ${r.reason}`,true);setMode('menu')}
function refresh(){for(const i of[0,1]){const e=entries[i];$('file'+i).textContent=e.file;$('st'+i).textContent=e.ok===null?'Checking…':e.ok?(e.info||'Ready'):`Rejected: ${e.why}`;$('st'+i).className='st '+(e.ok===false?'bad':'ok')}
  const ready=entries.every(e=>e.ok);for(const b of['bWatch','bSeries','bShow'])$(b).disabled=!ready||ui.mode==='busy';const sc=points(series.rows),nm=names();
  $('rows').innerHTML='';series.rows.forEach((r,i)=>{const d=document.createElement('button');d.className='row';d.style.setProperty('--c',r.winner<0?'#6b7288':COL[r.winner]);d.innerHTML=`<b>${i+1}</b><span>${r.pct[0].toFixed(0)}–${r.pct[1].toFixed(0)}%</span><small>seed ${r.seed}</small>`;d.title=`${r.winner<0?'Draw':nm[r.winner]+' wins'}. Click to prepare Showtime for this match.`;d.onclick=()=>{$('seed').value=r.seed;$('left').value=r.left;prepare()};$('rows').append(d)});
  $('agg').classList.toggle('off',!series.rows.length);for(const i of[0,1]){$('aggN'+i).textContent=nm[i];$('aggS'+i).textContent=sc[i];const a=series.rows.reduce((s,r)=>s+r.pct[i],0)/(series.rows.length||1);$('aggP'+i).textContent=`${a.toFixed(1)}% average`}}
function resetScores(){series.rows=[];series.done=false;single.rows=[]}
function addSingle(r){if(!single.rows.some(q=>q.seed===r.seed&&q.left===r.left))single.rows.push(r)}
async function loadEntry(i,src,file){
  ticket.id++;resetScores();view&&(view.live=false);const e=entries[i]={src,file,ok:null};$('st'+i).textContent='Checking…';refresh();
  const fail=why=>{e.ok=false;e.why=why;say(`${names()[i]} is rejected: ${why}`,true);refresh()};
  if(src.length>MAX_SOURCE)return fail(`file is ${src.length} characters, the limit is ${MAX_SOURCE}`);if(/^\s*(import|export)\b/m.test(src))return fail('uses import/export, entries must be one plain script');
  const sim=new Sim(1),run=new Runner(e,1,sim.staticMap(0));let r=await run.boot;
  for(let q=0;q<100&&!r.fail;q++){if(q%THINK===0){r=await run.ask(sim.observe(0));if(!r.fail)sim.apply(0,r.orders)}sim.step()}
  run.kill();if(entries[i]!==e)return;if(r.fail)return fail(r.fail);e.ok=true;e.info=`Ready, slowest test decision ${run.worst.toFixed(1)} ms`;say('');refresh();
}
async function watch(){audio();const id=++ticket.id,left=+$('left').value,rec=newRec(seedNow(),left);view={rec,t:0};setMode('watch');const r=await simulate(rec.seed,left,rec);if(id!==ticket.id)return;if(r.reject)return rejected(r.reject);addSingle(r);view.res=r}
async function runSeries(){
  audio();const id=++ticket.id,base=seedNow();resetScores();setMode('busy');
  for(let m=0;m<10;m++){const seed=(base+(m>>1))%2147483647,left=m%2,rec=newRec(seed,left);view={rec,live:true,note:`Match ${m+1} of 10`};setMode('busy');
    const r=await simulate(seed,left,rec);if(id!==ticket.id)return;if(r.reject){view.live=false;return rejected(r.reject)}series.rows.push(r);refresh()}
  series.done=true;view.live=false;setMode('menu');const s=points(series.rows),nm=names();say(s[0]===s[1]?`The series is tied ${s[0]}–${s[1]}`:`${nm[s[0]>s[1]?0:1]} wins the series ${Math.max(...s)}–${Math.min(...s)}`);refresh();
}
async function prepare(){
  audio();const id=++ticket.id,left=+$('left').value,seed=seedNow(),rec=newRec(seed,left);setMode('busy');refresh();say('Preparing Showtime…');
  const r=await simulate(seed,left,rec,s=>{if(s.tick%50===0)$('msg').textContent=`Preparing Showtime ${Math.round(s.tick/TICKS*100)}%`});if(id!==ticket.id)return;if(r.reject)return rejected(r.reject);
  const old=series.rows.find(q=>q.seed===seed&&q.left===left);if(old&&old.hash!==r.hash){setMode('menu');refresh();return say(`Replay mismatch for seed ${seed}: an entry is not deterministic`,true)}
  addSingle(r);view={rec,res:r,d:direct(rec),show:true};const nm=names();$('cardA').textContent=nm[left];$('cardB').textContent=nm[1-left];$('cardA').style.background=COL[left];$('cardB').style.background=COL[1-left];$('readyT').textContent=`${nm[left]} vs ${nm[1-left]}`;say('');setMode('ready');
}
function play(){audio();Object.assign(view,{t0:performance.now(),b0:0,b1:0,b2:0,pt:0});setMode('show')}
function toMenu(){ticket.id++;if(view)view.live=view.still=false;setMode('menu');say('');refresh()}
addEventListener('keydown',e=>{const typing=/INPUT|SELECT/.test(e.target.tagName)&&e.target.type!=='range'&&e.target.type!=='file';if(e.key==='Escape')return toMenu();if(typing||e.ctrlKey||e.metaKey)return;
  if(e.code==='Space'){e.preventDefault();if(e.repeat)return;if(ui.mode==='ready'||(ui.mode==='show'))play();else if(ui.mode==='watch')ui.paused=!ui.paused;else if(ui.mode==='menu'&&entries.every(q=>q.ok))prepare()}
  else if(ui.mode==='watch'&&'1248'.includes(e.key))ui.speed=+e.key;else if(e.key==='f'&&ui.mode==='watch')ui.fog=(ui.fog+1)%3;else if(e.key==='m'){ui.mute=!ui.mute;volume()}});
for(const i of[0,1]){$('pick'+i).onchange=async e=>{const f=e.target.files[0];if(f){const n=$('name'+i);if(n.value===(n.dataset.auto||'Sample '+'AB'[i]))n.value=n.dataset.auto=f.name.replace(/.(m?js|txt)$/i,'').slice(0,24);loadEntry(i,await f.text(),f.name);e.target.value=''}};$('name'+i).oninput=refresh}
$('bWatch').onclick=watch;$('bSeries').onclick=runSeries;$('bShow').onclick=prepare;$('dice').onclick=()=>$('seed').value=1+Math.floor(Math.random()*99999);$('vol').oninput=volume;
document.addEventListener('click',e=>{if(e.target.tagName==='BUTTON')e.target.blur()});
const fit=()=>{const s=Math.min(innerWidth/1920,innerHeight/1080);$('stage').style.transform=`translate(${(innerWidth-1920*s)/2}px,${(innerHeight-1080*s)/2}px) scale(${s})`};addEventListener('resize',fit);fit();
/* offline audio audit: renders a whole Showtime soundtrack and measures it */
async function auditAudio(){const len=TEASER+CUT+OUTRO,c=new OfflineAudioContext(1,48000*len,48000),keep=snd;snd=new Sound(c);let pt=0,b=[0,0,0];for(let w=0;w<len;w+=1/60){const p=showAt(view,w);if(p.part==='teaser'){if(!b[0]++)snd.hit(w);snd.frame(w,.9,view.rec.stats[Math.floor(p.t)].sh)}else if(p.part==='match'){if(!b[1]++)snd.hit(w);sing(view.rec,pt,p.t,p.speed,w);pt=p.t}else{snd.frame(w,0,0,false);if(p.since>.5&&!b[2]++)snd.win(w)}}
  snd=keep;const d=(await c.startRendering()).getChannelData(0);let pk=0,s=0;for(const v of d){pk=Math.max(pk,Math.abs(v));s+=v*v}return{peakDb:20*Math.log10(pk),rmsDb:10*Math.log10(s/d.length)}}
{const rec=newRec(3,0),s=new Sim(3);for(let i=0;i<4;i++){record(rec,s);s.step()}view={rec}}
refresh();setMode('menu');requestAnimationFrame(loop);
window.TW={Sim,entries,series,single,ui,get view(){return view},loadEntry,simulate,auditAudio,play,renderShow,freeze:w=>{view.t0=performance.now()-w*1000},names};
