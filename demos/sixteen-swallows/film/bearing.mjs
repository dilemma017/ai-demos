import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
const file=n=>fileURLToPath(new URL(n,import.meta.url));
const sr=48000,seconds=22,n=sr*seconds,tau=Math.PI*2;
const out=Buffer.alloc(44+4*n);
out.write('RIFF',0);out.writeUInt32LE(36+4*n,4);out.write('WAVEfmt ',8);out.writeUInt32LE(16,16);out.writeUInt16LE(1,20);out.writeUInt16LE(2,22);out.writeUInt32LE(sr,24);out.writeUInt32LE(sr*4,28);out.writeUInt16LE(4,32);out.writeUInt16LE(16,34);out.write('data',36);out.writeUInt32LE(n*4,40);
const fast=1.25, slow=.96875/7.95, period=22;
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
function motor(time){
 const legs=[[0,2.55,fast,fast],[2.55,4.1,fast,slow],[4.1,9.2,slow,slow],[9.2,13.35,slow,0],[13.35,15,0,0],[15,18,0,fast],[18,period,fast,fast]];
 let turns=0,speed=fast;
 for(const [a,b,v,w] of legs){const h=clamp((time-a)/(b-a));turns+=(b-a)*(v*h+(w-v)*(h**3-.5*h**4));if(time>=a&&time<=b)speed=v+(w-v)*ease(h);}
 return {turns,speed};
}
'use strict';
// Remove exactly three opening rotations, rejoining the former angular phase and speed.
const oldMotor=motor;
const easeStart=.28;
const easeEnd=2*(2.55+(4.1-2.55)/2-3/(fast-slow))-easeStart;
motor=function(t){
 if(t>=4.1){const original=oldMotor(t);return {turns:original.turns-3,speed:original.speed};}
 if(t<=easeStart)return {turns:t*fast,speed:fast};
 const length=easeEnd-easeStart;
 const h=clamp((t-easeStart)/length);
 const turns=fast*easeStart+length*(fast*h+(slow-fast)*(h**3-.5*h**4));
 return {turns:turns+Math.max(0,t-easeEnd)*slow,speed:fast+(slow-fast)*ease(h)};
};
let seed=678354;const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/2147483648-1;};
// The filtered noise tables repeat on an exact sample boundary.
const noise=new Float64Array(sr*2),air=new Float64Array(sr*2);let lo=0,hi=0;
for(let i=-sr;i<noise.length;i++){const rnd=random();lo+=.032*(rnd-lo);hi+=.16*(rnd-hi);if(i>=0){noise[i]=lo;air[i]=hi-lo;}}
for(let i=0;i<800;i++){const b=i/800;noise[i]=noise[noise.length-1]*(1-b)+noise[i]*b;air[i]=air[air.length-1]*(1-b)+air[i]*b;}
const events=[[.76,1492,.018],[8.5,1180,.013],[10.5,1140,.013],[13.31,1868,.047],[13.33,2680,.012],[15.27,871,.018]];
for(let i=0;i<n;i++){const t=i/sr,{turns,speed}=motor(t),a=tau*turns,u=speed/fast;
 const room=.0055*Math.sin(tau*57*t)+.0023*Math.sin(tau*114*t+.52);
 const bed=.014*(.22+.78*u)*Math.sin(tau*92*t+.56*Math.sin(3*a))+.009*(.3+.7*u)*Math.sin(tau*137*t+.25*Math.cos(2*a));
 const pulse=(1+Math.cos(a+.20*Math.sin(a)))*.5;
 const driveFriction=.088*(.24+.76*u)*(.4+.6*pulse);
 const rub=clamp((t-14.9)/.3)*clamp((18.65-t)/.8)*(.032+.027*Math.sin(a)**2);
 let tick=0;for(const [start,f,amp] of events){const d=t-start;if(d>=0&&d<.8)tick+=amp*(1-Math.exp(-d*1700))*Math.exp(-d*19)*(Math.sin(tau*f*d)+.32*Math.sin(tau*f*2.37*d));}
 for(let ch=0;ch<2;ch++){const j=(i+ch*317)%noise.length;const nearHood=.66+.34*clamp((t-.8)/2.8)*clamp((21.1-t)/2.4);
 const s=nearHood*(room+bed+driveFriction*noise[j]+rub*air[j]+tick*(ch?.78:1));
 out.writeInt16LE(Math.round(32767*Math.max(-1,Math.min(1,s))),44+4*i+2*ch);}
}
fs.writeFileSync(file('bearing.wav'),out);

