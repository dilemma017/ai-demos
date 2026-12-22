// every sound is triggered by the mechanism: tooth ticks, footfalls, sails, tram bell and a music box pinned to the crank
let C,out,rev,nb;
export const soundOn=()=>!!C&&C.state==='running';
export function start(){if(C){C.resume();return}C=new AudioContext();const comp=C.createDynamicsCompressor();comp.threshold.value=-16;comp.ratio.value=3;out=C.createGain();out.gain.value=.9;out.connect(comp).connect(C.destination);
 nb=C.createBuffer(1,C.sampleRate*2,C.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const ir=C.createBuffer(2,C.sampleRate*2.2,C.sampleRate);for(let c=0;c<2;c++){const a=ir.getChannelData(c);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*Math.pow(1-i/a.length,3.2)*(i<200?i/200:1)}
 rev=C.createConvolver();rev.buffer=ir;const rg=C.createGain();rg.gain.value=.34;rev.connect(rg).connect(out);
 const n=C.createBufferSource();n.buffer=nb;n.loop=true;const f=C.createBiquadFilter();f.type='lowpass';f.frequency.value=320;const g=C.createGain();g.gain.value=.012;n.connect(f).connect(g).connect(out);n.start()}
export const mute=m=>{if(C)out.gain.setTargetAtTime(m?0:.9,C.currentTime,.05)};
const wood=(freq,q,vol,dur,wet=.4)=>{const t=C.currentTime,n=C.createBufferSource();n.buffer=nb;const f=C.createBiquadFilter();f.type='bandpass';f.frequency.value=freq;f.Q.value=q;const g=C.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(1e-4,t+dur);n.connect(f).connect(g);g.connect(out);const w=C.createGain();w.gain.value=wet;g.connect(w).connect(rev);n.start(t,Math.random()*1.8,dur+.02)};
const ping=(fr,vol,dur,parts,wet=.8)=>{const t=C.currentTime;for(const[k,a,dd]of parts){const o=C.createOscillator(),g=C.createGain();o.frequency.value=fr*k;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol*a,t+.004);g.gain.exponentialRampToValueAtTime(1e-4,t+dur*dd);o.connect(g);g.connect(out);const w=C.createGain();w.gain.value=wet;g.connect(w).connect(rev);o.start(t);o.stop(t+dur*dd+.05)}};
const N=s=>440*2**((s-69)/12);
// 48 steps, 6 per crank turn; -1 is a rest
const TUNE=[72,-1,76,79,-1,76, 81,-1,79,76,-1,-1, 74,-1,77,81,-1,77, 79,-1,76,72,-1,-1, 69,-1,72,76,-1,72, 77,-1,76,74,-1,72, 71,-1,74,79,-1,83, 84,-1,79,76,-1,-1],BASS=[48,55,50,55,45,53,55,48];
export function events(a,b,near){if(!soundOn()||b<=a||b-a>1.5)return;const TAU=Math.PI*2,x=(n,o=0)=>Math.floor((b/TAU)*n+o)-Math.floor((a/TAU)*n+o);
 if(x(15))wood(1500+Math.random()*500,5,.05+.16*near,.045,.25);
 if(x(12,.4))wood(2700+Math.random()*400,7,.012+.07*near,.03,.2);
 if(x(1,.76)){wood(190,2.4,.55,.11);wood(720,3,.16,.05)}
 if(x(4*12/16*10/16))wood(420,1.1,.05,.32,.7);
 if(x(1/6,.25)){ping(2093,.05,1.5,[[1,1,1],[2.76,.4,.6],[5.4,.16,.3]]);setTimeout(()=>ping(2093,.035,1.3,[[1,1,1],[2.76,.4,.6]]),190)}
 if(x(6)){const i=((Math.floor(b/TAU*6)%48)+48)%48,n=TUNE[i];if(n>0)ping(N(n),.075*(1-.45*near),1.7,[[1,1,1],[2,.22,.5],[3.98,.12,.28],[6.2,.05,.12]]);if(i%6===0)ping(N(BASS[i/6]+12),.06*(1-.45*near),2.2,[[1,1,1],[2,.3,.6]])}}
