// ---------- sound: every era has its own arrangement of one melody and its own effects ----------
const MG=[1.0,.86,.80,.80,1.0,.95,1.15]; // evens out the arrangements
class Sound{constructor(ctx){this.off=!!ctx;this.vol=1;this.bufs=null;this.R=rng(31);this.eng=1;if(ctx)this.ctx=ctx}
  wake(){if(this.off)return;if(this.ctx){if(this.ctx.state=='suspended')this.ctx.resume();return}const AC=window.AudioContext||window.webkitAudioContext;if(!AC||window.__REC)return;this.ctx=new AC({latencyHint:'interactive'});this.load().then(()=>{if(App.g)this.start(App.g)})}
  async load(){const b={};await Promise.all(Object.entries(ASSETS.snd).map(async([k,u])=>{const a=await(await fetch(u)).arrayBuffer();b[k]=await this.ctx.decodeAudioData(a)}));this.bufs=b}
  now(){return this.off?this.T:this.ctx.currentTime}
  start(g){const c=this.ctx,t=this.now();this.master=c.createGain();this.master.gain.value=this.vol*.62;const cp=c.createDynamicsCompressor();cp.threshold.value=-13;cp.ratio.value=3.2;cp.attack.value=.004;cp.release.value=.16;this.master.connect(cp);cp.connect(c.destination);
    this.duck=c.createGain();this.duck.connect(this.master);this.fx=c.createGain();this.fx.connect(this.master);this.mg=[];
    const loop=(n,pre,len,dst,off=0)=>{const s=c.createBufferSource();s.buffer=this.bufs[n];s.loop=true;s.loopStart=pre;s.loopEnd=pre+len;s.connect(dst);s.start(t,pre+off%len);return s};this.loop=loop;
    for(let e=0;e<7;e++){const v=c.createGain();v.gain.value=e==g.era?MG[e]*.60:0;v.connect(this.duck);this.mg.push(v);loop('m'+e,.3,32,v,this.off?0:0)}
    this.bed=c.createGain();this.bed.connect(this.duck);this.lp=c.createBiquadFilter();this.lp.type='lowpass';this.lp.frequency.value=9000;this.lp.connect(this.bed);const mk=n=>{const v=c.createGain();v.gain.value=0;v.connect(this.lp);const s=loop(n,.1,n=='road'?4:3,v);return{v,s}};this.L={road:mk('road'),eng:mk('eng'),y:mk('y_en'),z:mk('z_en')};this.ok=1;this.setEra(g.era,0)}
  setEra(e,dl){const t=this.now()+dl;this.era=e;const K=[[.30,.30,0,0,9500],[.20,.34,0,0,6500],[.24,.36,0,0,2600],[0,0,.30,0,5200],[0,0,0,.20,7000],[0,0,0,.12,3000],[0,0,0,0,3000]][e];['road','eng','y','z'].forEach((n,i)=>this.L[n].v.gain.setTargetAtTime(K[i],t,.05));this.lp.frequency.setTargetAtTime(K[4],t,.05)}
  play(n,g=1,r=1,p=0,dl=0){if(!this.ok)return;const c=this.ctx,s=c.createBufferSource(),v=c.createGain(),q=c.createStereoPanner?c.createStereoPanner():null;s.buffer=this.bufs[n];s.playbackRate.value=r;v.gain.value=g;s.connect(v);if(q){q.pan.value=clamp(p,-1,1);v.connect(q);q.connect(this.fx)}else v.connect(this.fx);s.start(this.now()+dl)}
  update(g,dt){if(!this.ok)return;this.u=(this.u||0)+dt;if(this.u<1/40)return;this.u=0;const t=this.now(),k=g.p.v/VMAX,steer=Math.abs(g.p.vx)/14;for(const n of['eng','y','z'])this.L[n].s.playbackRate.setTargetAtTime(.50+.62*k+.05*g.boost,t,.05);this.L.road.s.playbackRate.setTargetAtTime(.6+.5*k+.12*steer,t,.06);this.bed.gain.setTargetAtTime((g.freeze>0?.02:.35+.65*k)*(g.over?0:1),t,g.freeze>0?.008:.07)}
  event(e,g){if(!this.ok)return;const R=this.R,v=(a=.1)=>1+(R()*2-1)*a,t=this.now(),old=g.era>3,mid=g.era==3;
    if(e.type=='pass'){const n=old?'z_ps':mid?'y_ps':'ps'+(R()*3|0),a=clamp(1-Math.abs(e.x)/9,.12,1);if(g.era<6)this.play(n,a*(e.rel>70?.62:.42)*v(.15),(e.rel>70?1.15:.85)*v(),clamp(e.x/4,-.9,.9))}
    if(e.type=='miss'&&g.era<4)this.play('nm',.42*v(.08),v(.03),e.x*.3);
    if(e.type=='tick')this.play(old||mid?'z_tk':'tk',old?.16:.22*v(.2),old?1:v(.05));
    if(e.type=='crash'){const f=g.era-1;this.play(f>3?'z_cr':f==3?'y_cr':'cr'+(R()*3|0),(f>3?.55:.95)*v(.06),v(.07),e.x*.25);this.duck.gain.cancelScheduledValues(t);this.duck.gain.setTargetAtTime(.03,t,.008);this.duck.gain.setTargetAtTime(1,t+.20,.05)}
    if(e.type=='era'){const dl=e.up?.05:.15,q=e.up?.16:.02;this.mg.forEach((m,i)=>{m.gain.cancelScheduledValues(t);m.gain.setTargetAtTime(i==e.to?MG[i]*.60:0,t+dl,i==e.to?q:e.up?.18:.02)});this.setEra(e.to,dl);const a=e.up?e.to:e.from;this.play((a>3?'z_':a==3?'y_':'')+(e.up?'up':'dn'),(a>3?.34:e.up?.50:.62)*v(.05),v(.03),0,e.up?0:.13)}
    if(e.type=='over'){const c=this.duck.gain;c.cancelScheduledValues(t);c.setTargetAtTime(.0,t+.1,.25);this.play('z_dn',.4,.6)}}
  restart(){if(!this.ok)return;const t=this.now();this.duck.gain.cancelScheduledValues(t);this.duck.gain.setTargetAtTime(1,t,.03);this.mg.forEach((m,i)=>{m.gain.cancelScheduledValues(t);m.gain.setTargetAtTime(i==0?MG[0]*.6:0,t,.03)});this.setEra(0,0)}
  mute(){this.vol=this.vol?0:1;if(this.master)this.master.gain.setTargetAtTime(this.vol*.62,this.now(),.02)}}
