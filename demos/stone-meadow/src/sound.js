// ---------- sound: recorded clips, placed in the meadow ----------
class Sound{
 constructor(){this.on=true;this.buf={};this.n=0;this.r=rng(41);this.ready=false}
 start(){if(this.ac){if(this.ac.state==='suspended')this.ac.resume();return}const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;const ac=this.ac=new AC();const m=this.m=ac.createGain();m.gain.value=.8;const c=ac.createDynamicsCompressor();c.threshold.value=-14;c.ratio.value=5;m.connect(c);c.connect(ac.destination);
  // open air: three late, dark reflections from the trees
  this.wet=ac.createGain();this.wet.gain.value=.16;for(const[d,g]of[[.071,.5],[.133,.36],[.211,.25]]){const e=ac.createDelay(.5),k=ac.createGain(),f=ac.createBiquadFilter();e.delayTime.value=d;k.gain.value=g;f.type='lowpass';f.frequency.value=1500;this.wet.connect(e);e.connect(f);f.connect(k);k.connect(m)}
  this.bg=ac.createGain();this.bg.gain.value=0;this.bg.connect(m);for(const k in AUDIO)ac.decodeAudioData(bin(AUDIO[k])).then(b=>{this.buf[k]=b;if(k==='bed'){const s=ac.createBufferSource();s.buffer=b;s.loop=true;s.loopStart=.05;s.loopEnd=b.duration-.08;s.connect(this.bg);s.start()}}).catch(()=>{})}
 toggle(){this.on=!this.on;if(this.m)this.m.gain.value=this.on?.8:0}
 play(k,g,vol,o={}){const ac=this.ac,b=this.buf[k];if(!b||!this.on||ac.state!=='running')return;const s=ac.createBufferSource();s.buffer=b;s.playbackRate.value=(o.rate||1)*(1+(this.r()-.5)*.18);let v=vol*(.88+.24*this.r()),pan=0,lp=16000;if(o.x!==undefined){const dx=o.x-g.camX,dz=o.z-g.camZ,d=Math.hypot(dx,dz);v/=1+d*.28;lp=clamp(15000/(1+d*.55),900,16000);const a=angd(Math.atan2(dx,-dz),g.camYaw);pan=Math.sin(a)*clamp(d/1.5)*.8}
  const G=ac.createGain();G.gain.value=v;const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;s.connect(f);f.connect(G);let e=G;if(ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=pan;G.connect(p);e=p}e.connect(this.m);e.connect(this.wet);s.start(ac.currentTime+(o.at||0));return{s,G}}
 pick(k,n){let i;do i=1+(this.r()*n|0);while(i===this['_'+k]);this['_'+k]=i;return k+i}
 update(g,ev,from){if(!this.ac||this.ac.state!=='running')return;for(let i=from;i<ev.length;i++){const e=ev[i];switch(e.type){
   case'lift':this.play('lift',g,.16);break;case'back':this.play('lift',g,.10,{rate:.9});break;
   case'step':this.play(this.pick(e.surf,4),g,e.surf==='stone'?(e.soft?.26:.34):.30,{x:e.x,z:e.z});break;
   case'touch':this.play('touch',g,.30);break;case'sink':this.play(this.pick('set',4),g,.42,{x:e.x,z:e.z,rate:.85});break;
   case'turn':this.play(this.pick('grind',4),g,.62,{x:e.x,z:e.z});break;case'settle':this.play(this.pick('set',4),g,.75,{x:e.x,z:e.z});break;
   case'flag':this.play('flag',g,.42,{x:e.x,z:e.z,at:.2});break;case'unflag':this.play('lift',g,.2);break;
   case'click':this.play('click',g,.34);break;case'launch':this.play('launch',g,1.05);this.play('air',g,.42,{at:.15});this.play('air',g,.30,{at:2.0,rate:.9});break;
   case'mud':this.play('mud',g,.85);break;case'hoof':this.play('hoof',g,.32,{x:e.x,z:e.z});break;case'gate':this.play('gate',g,.55);break}}
  const quiet=g.state==='click'?0:g.state==='lift'||g.state==='press'||g.state==='wait'?.25:1;const v=this.bg.gain;v.value=lerp(v.value,.20*quiet,g.state==='click'?.5:.05)}
}

