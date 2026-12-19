// 48 kHz stereo. A two-bank growl, spray, bowed synths and glass harmonics.
const fs=require('fs'),path=require('path'),cp=require('child_process');
const ff='ffmpeg';
const hz=48000,duration=14,N=duration*hz,out=new Float32Array(2*N);
let seed=9182;const noise=()=>((seed=(1664525*seed+1013904223)>>>0)/2147483648-1);
const TAU=Math.PI*2,{sin,cos,exp,tanh}=Math;
const sat=x=>Math.min(1,Math.max(0,x)),s=(t,a,b)=>{let x=sat((t-a)/(b-a));return x*x*(3-2*x)};
const g=(t,c,r)=>exp(-(((t-c)/r)**2));
let phi=0,rum=0,air=0,fizz=[0,0],spray=[0,0],bass=0,last=[0,0],motor=new Float32Array(N);
const notes=[[.1,110,3.8],[.4,164.81,3.7],[1.65,220,3.25],[2.28,329.63,2.4],[2.92,392,1.9],[3.58,440,1.55],[4.92,523.25,2.5],[5.28,659.26,2.36],[5.84,987.77,1.67],[6.62,146.83,4.45],[7.28,220,3.8],[7.9,329.63,3.2],[8.52,392,3.1],[9.2,440,3.45],[9.82,587.33,3.45],[10.78,880,2.5],[10.78,110,3.2],[11.68,164.81,2.3],[12.25,220,1.65]];
for(let i=0;i<N;i++){
 let t=i/hz;
 const slow=s(t,4.41,5.08)-s(t,6.42,7.18),drift=s(t,1.46,2.24)-s(t,10.36,11.44),away=s(t,6.79,9.78)-s(t,11.46,12.25);
 let rpm=3580+2080*s(t,0,.92)-1850*s(t,.93,1.12)+2270*s(t,1.32,2.54)+drift*(240*sin(7*t)+330*sin(3.4*t))-1790*s(t,3.32,3.6)+1130*s(t,3.6,4.56)-1830*s(t,9.59,10.92)+3070*s(t,11.06,13.85);
 rum=.984*rum+.016*noise();air=.89*air+.11*noise();
 phi+=TAU/hz*rpm/60*(1-.59*slow)*(1+.017*rum+.003*sin(t*47));
 let p=phi+.035*sin(phi*.5)+.08*rum;
 let pulse=sin(p*2)+.55*sin(p*4+.55)+.35*sin(p*1.5+.7)+.32*sin(p*3+.4)+.23*sin(p*8+1.3)+.12*sin(12*p+.5);
 let core=tanh(pulse*(1.3+rum*1.3)+.43*sin(p)+air*.47)*.65+rum*.46+.23*sin(p);
 let gain=(.19+.078*g(t,.66,.54)+.095*drift+.08*s(t,11.8,13.78))*(1-.68*slow)*(1-.9*away)*(1-.6*g(t,1.02,.08)-.42*g(t,3.49,.102));
 motor[i]=gain*core;
 let rush=.075+.102*drift+.31*g(t,.56,.248)+.19*g(t,2.32,.42)+.14*g(t,4.82,.33)+.22*g(t,6.65,.33)+.22*g(t,11.68,.22)+.19*g(t,13.68,.33);
 bass+=TAU/hz*(55-18*slow+12*g(t,10.81,.12));
 let boom=sin(bass)*(.045+.078*g(t,1.67,.24)+.091*g(t,6.65,.24)+.173*g(t,10.88,.42));
 for(let k=0;k<2;k++){
 let side=k*2-1;
 let white=noise();fizz[k]+=.49*(white-fizz[k]);spray[k]+=.081*(white-spray[k]);
 let jet=(fizz[k]-.64*spray[k])*rush*(.82-.47*slow-.73*away)*(.81+.19*sin(21*t+k));
 let breath=spray[k]*(.19+.29*g(t,10.55,.655)+.2*slow);
 let mus=0;
 for(let [a,f,d] of notes){
 let u=t-a;if(u<0||u>d)continue;
 let x=TAU*f*u*(1+side*.0015);
 let env=(1-exp(-u*(f>400?55:7)))*(1-s(u,.57*d,d))*exp(-u*.47);
 mus+=env*(sin(x+.18*sin(2*x))+.31*sin(x*2.002)+.21*cos(.5*x))*(f>400?.036:.053);
 }
 let dry=motor[i]*(1+side*.24*cos(t*2.13))+(i>830?motor[i-704-91*k]*.23:0)+jet+breath+mus*(1+.76*away+.56*slow)+boom;
 let rev=0;for(let delay of [4721+983*k,9371-408*k,15883+991*k])if(i>delay)rev+=out[(i-delay)*2+1-k]*.123;
 out[i*2+k]=tanh(dry+rev)*(.14+.86*s(t,0,.36))*(1-s(t,13.76,14));
 }
}
const data=Buffer.from(out.buffer),input=['-v','info','-f','f32le','-ar','48000','-ac','2','-i','pipe:0','-threads','2'];
function run(opts){
 let r=cp.spawnSync(ff,input.concat(opts),{input:data,windowsHide:true,maxBuffer:16000000});if(r.status)throw Error(r.stderr.toString());return r.stderr.toString()
}
const report=run(['-af','ebur128=peak=true','-f','null','-']).split('Summary:').pop();
const db=-30-parseFloat(report.match(/I:\s*([-\d.]+)/)[1]);
console.log(report,'applied',db);
run(['-af','volume='+db+'dB','-c:a','pcm_s24le','-y',path.join(__dirname,'score.wav')]);
