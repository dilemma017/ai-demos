'use strict';
// A single event mixer drives live play and exact-rate playback for local recording.
TJ.audio=function(A,offline=null){
 const {abs,sin,cos,min,max,exp,PI}=Math,{range,clear,yaw,hulls,clamp}=TJ,rand=TJ.random(941);
 const O=A.profile.opts,assets=new Map(),cars=new Map(),scene=[],loopNodes=new Set();
 let mix,ctx=offline,master,bus,clock=0,mode='entry',first=true,next=0,bird=3.1,chain=5.8,wind,duck=0,playing=false,previous=0;
 const time=()=>offline?clock:ctx?.currentTime||0;
 function load(k){
  if(assets.has(k))return assets.get(k);
  const bytes=TJ.recordings?.[k];if(!bytes||!ctx)return;
  const raw=atob(bytes),n=raw.length/2,buffer=ctx.createBuffer(1,n,24000),data=buffer.getChannelData(0);
  for(let i=0;i<n;i++)data[i]=((raw.charCodeAt(2*i+1)<<24>>16)+raw.charCodeAt(2*i))/32768;
  assets.set(k,buffer);return buffer
 }
 function glide(param,value,t,lag=.044){
  if(!Number.isFinite(value))return;
  param.setTargetAtTime(value,t,lag)
 }
 function route(k,gain,rate=1,pan=0,delay=0,low=15400,loop=false){
  if(!ctx||!mix)return;let b=load(k);if(!b)return;
  let t=time()+delay,v=ctx.createBufferSource(),g=ctx.createGain(),p=ctx.createStereoPanner();
  v.buffer=b;v.loop=loop;v.playbackRate.setValueAtTime(rate,t);g.gain.setValueAtTime(gain,t);p.pan.setValueAtTime(clamp(pan,-1,1),t);
  let link=v.connect(g).connect(p);
  if(low<14000){let f=ctx.createBiquadFilter();f.type='lowpass';f.Q.value=-.8;f.frequency.setValueAtTime(low,t);link=link.connect(f)}
  link.connect(bus);let obj={v,g:g.gain,p:p.pan,rate:v.playbackRate};
  v.start(t,loop?rand()*b.duration:0);if(loop)loopNodes.add(obj);
  return obj
 }
 function spatial(e,w,large=false){
  let a=w.player,d=range(e,a),p=sin(yaw(a,e)-A.angle)*.85;
  if(!Number.isFinite(d)||d<1.6)return [1,0,15800];
  let far=large?20:11,attenuation=1/(1+(d/far)**1.5);
  const blocked=!clear(w.map,a,e,1.56,e.id!=null?1.4:.24);
  return [attenuation*(blocked?.51:1),p,min(blocked?1470:16000,14500/(1+d/18)+410)]
 }
 function configure(){
  if(!ctx||!master)return;
  let t=time();
  glide(master.gain,O.mute?0:1,t,.012);
  glide(bus.gain,O.sfx*(mode==='pause'?.055:.44),t,.021);
  glide(mix.gain,['garage','results'].includes(mode)?O.music*.22:0,t)
 }
 function start(){
  if(!ctx){
   const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
   try{ctx=new C({latencyHint:'interactive'})}catch{return}
  }
  if(!offline&&ctx.state==='suspended')ctx.resume().catch(()=>{});
  if(master)return;
  master=ctx.createGain();bus=ctx.createGain();mix=ctx.createGain();master.gain.value=O.mute?0:1;bus.gain.value=O.sfx*.44;mix.gain.value=0;
  const limiter=ctx.createDynamicsCompressor();
  limiter.threshold.value=-12;limiter.knee.value=9;limiter.ratio.value=5;limiter.attack.value=.003;limiter.release.value=.15;
  bus.connect(master);mix.connect(master);master.connect(limiter).connect(ctx.destination);configure();
  if(TJ.recordings?.service&&!offline){
   let music=ctx.createBufferSource();music.buffer=load('service');music.loop=true;music.connect(mix);music.start()
  }
 }
 function stopLoop(k){
  if(!k)return;
  const t=time();glide(k.g,0,t,.025);k.v.stop(t+.14);loopNodes.delete(k)
 }
 function switchMode(to){
  if(!ctx)return;
  mode=to;configure();
  if(mode!=='play'){
   for(let node of loopNodes)stopLoop(node);
   cars.clear();wind=null;playing=false
  }
  if(mode==='garage'&&first){
   route('slide',.31,.69);route('gate',.24,.72,0,.115);route('metal',.12,.47,0,.16);first=false
  }
  if(mode==='results'){route('clang',.14,.91);route('catch',.18,.77,0,.26)}
 }
 function event(e,w){
  if(!ctx||!bus||mode==='pause')return;
  if(e.k==='hoist'){
    route('wind',.11,.86);route('shackles',.175,.85,0,.08);route('gate',.34,.66,0,.805);route('metal',.17,.54,0,.834);return
  }
  if(mode!=='play')return;
  let t=time(),k=e.k,heavy=['kill','shoot','rail','impact','wind'].includes(k),by=e.by??e.id;
  const own=by===0&&['rail','wind','shoot','ready','vent','ignite'].includes(k);
  let [g,p,f]=own?[1,0,16800]:spatial(e,w,heavy);
  const fx=(key,v,pitch=1,d=0,filter=f)=>route(key,g*v,pitch*(1+.056*(rand()-.5)),p,d,filter);
  if(k==='gold'){
    route('radio',.17,1.6);route('ping',.12,.88,0,.11);route('ping',.14,1.26,0,.24);
    route('turbo',.12,1.04,-.61,.14,1850);route('turbo',.097,.84,.67,1.26,1580);duck=t+1.5;return
  }
  if(g<.022)return;
  if(heavy&&g>.23||k==='damage'&&!e.id)duck=t+.46;
  if(k==='shoot'||k==='rail'){
    const rail=k==='rail',key=rail?'rail':'hammer';
    fx(key,own?.87:.65);fx('gate',.27,1.3,.059);fx('metal',.11,.73,.079);
    let shed=(abs(e.x+54)<12&&abs(e.z-9)<9)||(abs(e.x+28)<10&&abs(e.z+40)<8);
    route(key,g*(shed?.19:.084),.86,-p,shed?.065:.199,1720);
    if(!rail)fx('casing',.139,.79,.51);
    return
  }
  if(k==='kill'){fx('burst',.85,.88+.29*rand());fx('shackles',.18,.68,.26);fx('ram',.22,.84,.72)}
  else if(k==='impact'){fx('punch',.54,.9);fx('clang',.12,1.37)}
  else if(k==='damage'){
    if(e.by===0&&!['burn','flame'].includes(e.kind))route('catch',.2,e.rear?1.29:.84);
    if(!e.id&&e.kind!=='burn')route('crush',e.kind==='flame'?.04:.24,.92,p)
  }
  else if(k==='ram'||k==='crash'||k==='flip'){fx('ram',.46,.83);fx('metal',.19,.69)}
  else if(k==='break'){fx('wood',.47,.74);fx('snap',.2,.92);fx('shackles',.12,.72,.07)}
  else if(k==='crate'||k==='land'&&e.force>1.6){fx('crush',.36,.71);fx('shackles',.14,.76,.045);fx('punch',.24,.52)}
  else if(k==='drop'){fx('sail',.23,.7,.86)}
  else if(k==='collect'){fx('slide',.23,.92);if(!e.id)route('ping',.13,e.what==='gold'?1.68:1.04,0,.074)}
  else if(k==='vent'){fx('hiss',.24,.88);fx('catch',.115,.58)}
  else if(k==='ignite'){fx('catch',.19,.94);fx('punch',.12,1.25)}
  else if(k==='wind'){fx('slide',.24,.71);fx('metal',.13,1.25)}
  else if(k==='ready')fx('ping',.2,1.37);
  else if(k==='spawn'&&!e.id)route('slide',.16,.65)
 }
 function tick(a,dt){
  if(!ctx||!master||mode!=='play'||!TJ.recordings)return;
  const w=a.world,t=time();
  if(!wind)wind=route('gust',.013,.89,0,0,1470,true);
  if(t<next&&playing)return;
  next=t+1/34;playing=true;
  const delta=clamp(t-previous,.005,.08);previous=t;
  if(t>=bird){bird=t+12+rand()*19;route('bird',.023,.93,rand()*1.4-.7)}
  if(t>=chain){chain=t+8+rand()*11;route('clang',.027,.61,rand()*1.5-.75)}
  for(let b of w.tanks){
    let local=b===w.player,car=cars.get(b),[g,p,filter]=local?[1,0,16000]:spatial(b,w);
    if(!car){
     car={next:t+.1,reload:0,turn:b.tur,alarm:0,cycle:0,clatter:0};cars.set(b,car)
    }
    const rpm=abs(b.speed)*3.6/hulls[b.h].speed,moving=abs(b.throttle),load=clamp(.65*rpm+.35*moving+max(0,b.lean)*.5,0,1.3);
    const s=w.map.support(b.x,b.z,b.y),onSteel=s?.k==='bridge',wet=s?.k==='dock'||TJ.inWater?.(b.x,b.z),yard=b.x>30&&b.z>20;
    function loop(prop,k,amp,rate,cutoff=filter){
     let src=car[prop];
     if(!amp||g<.057){if(src){stopLoop(src);car[prop]=null}return}
     if(!src)src=car[prop]=route(k,0,rate,p,0,cutoff,true);
     glide(src.g,amp*g,t,.041);glide(src.rate,rate,t,.067);glide(src.p,p,t,.081)
    }
    let loud=b.fire&&b.w===1;
    const turnSpeed=abs(TJ.wrap(b.tur-car.turn))/delta;car.turn=b.tur;
    loop('engine','motor'+b.h,local?(.105+.165*load)*(t<duck?.42:1):.095+.072*load,.79+load*(.93-b.h*.115)+b.lean*.18);
    loop('slew','turbo',local&&turnSpeed>.15?.022:0,1.28+turnSpeed*.12,1560);
    loop('coil','coil',b.charge>.025?.045+min(1.2,b.charge)*.045:0,.51+min(1.2,b.charge)*.69);
    loop('flame','flame',loud?.43:0,.96+.03*sin(14*t));
    if(b.charge>3.1&&car.alarm<t){route('ping',.136*g,1.66,p);car.alarm=t+.245}
    if(car.reload>0&&b.reload===0&&b.life>.2){route('slide',.17*g,.98,p);route('catch',.18*g,.68,p,.046)}
    car.reload=b.reload;
    if(t>=car.next&&b.ground&&rpm>.055&&g>.1){
     car.next=t+(.044+rand()*.018)/(rpm+.22);
     let vol=(local?.095:.068)*g*(.45+.53*rpm);
     route(++car.cycle%3===0?'shackles':'slide',vol,.74+rand()*.5,p,0,4280);
     if(car.cycle%3===0)route(onSteel?'metal':wet?'water':yard?'grit':b.x<-38?'sail':'crush',vol*1.1,.85+rand()*.39,p,0,onSteel?4140:3260)
    }
  }
  for(const c of w.crates){
   if(!c.landed&&t>=(c.nextFlap||0)){
     const [g,p]=spatial(c,w,true);if(g>.17)route('sail',g*.16,.67+rand()*.24,p);
     c.nextFlap=t+1.15+rand()*.79
   }
  }
 }
 return {start,mode:switchMode,event,configure,tick,at:t=>{clock=t},get state(){return ctx?.state||'uninitialized'},get count(){return assets.size}}
};
