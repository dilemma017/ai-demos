// Original stereo score. D suspended, resolving to D major 9.
const path=require('node:path'),fs=require('node:fs'),{spawnSync}=require('node:child_process');
const ff='ffmpeg';
const {sin,cos,exp,PI,min,max,sqrt,log}=Math,T=2*PI,sr=48000,N=13*sr;
const mix=new Float32Array(N*2),file=n=>path.join(__dirname,n);
let seed=402;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function voice(t,d,pan,f){
 const l=sqrt((1-pan)*.5),r=sqrt((1+pan)*.5);
 for(let i=0,n=Math.round(t*sr);i<d*sr&&n<N;i++,n++){
 const u=i/sr,v=f(u,u/d)*min(1,u*190,(d-u)*64);
 if(n>=0){mix[n*2]+=l*v;mix[n*2+1]+=r*v}
 }
}
function note(t,hz,p,pan,d){
 voice(t,d,pan,(u,a)=>{
 let b=T*hz*u+.016*sin(21*u);
 return p*(1-exp(-34*u))*exp(-4.65*a)*(sin(b+.31*exp(-5*u)*sin(2*b))+.39*sin(2.003*b+.31)+.17*exp(-2*u)*sin(3.017*b)+.14*exp(-2*u)*sin(4.99*b))
 })
}
function swell(t,d,hz,p,pan){
 voice(t,d,pan,(u,a)=>{
 const b=T*hz*u+.11*sin(1.7*u+pan);
 return p*sin(PI*a)**1.8*(.75*sin(b)+.26*sin(b*2.001+.43*sin(u*2))+.14*sin(3*b))
 })
}
for(let [t,h,p,d] of [[-2.8,73.416,.27,8.5],[1.5,55,.21,7],[4.3,49,.24,7.1],[7.35,73.416,.32,6.12],[-2.2,220,.065,7],[.35,293.665,.046,7],[3.1,164.81,.076,7.2],[5.3,246.94,.04,5.2],[7.63,185,.064,5.5],[8.58,330,.04,4.52]]){
 swell(t,d,h,p,-.43);swell(t+.048,d,h*1.003,p,.46)
}
for(let [t,h,p,a] of [[.18,587.33,.115,-.26],[1.24,880,.051,.35],[2.12,440,.124,.24],[3.06,659.26,.069,-.46],[4.13,293.67,.132,-.13],[4.7,587.33,.076,.42],[5.42,493.88,.085,-.58],[6.26,739.99,.052,.23],[6.87,392,.091,.33],[7.53,220,.096,-.25],[8.01,329.63,.081,.29],[8.49,440,.062,-.49],[9.46,293.665,.165,0],[9.83,440,.1,-.38],[10.113,587.33,.084,.34],[10.396,739.99,.053,-.59],[10.679,880,.05,.54],[10.962,1174.66,.038,-.32],[11.245,1318.51,.023,.34],[11.528,1479.98,.017,-.61],[11.811,1760,.012,.51]])note(t,h,p,a,h>900?1.84:3.64);
for(let start of [.07,1.98,3.94,5.89,7.8,9.45,11.44]){
 voice(start,1.21,0,(u,a)=>.154*(1-exp(-10*u))*exp(-4*a)*sin(T*(54*u+3.1*(1-exp(-7*u)))));
 for(let side of [-.68,.68]){
 let lp=0,bp=0;
 voice(start-.29,1.82,side,(u,a)=>{
 let v=rand()-.5;lp+=.088*(v-lp);bp+=.015*(lp-bp);
 return .145*(lp-bp)*sin(PI*a)**3
 })
 }
}
for(let n=0;n<116;n++){
 let t=rand()*8.9,h=260+rand()**2*1700,d=.07+.26*rand(),p=.006+.027*rand();
 voice(t,d,rand()*1.7-.85,(u,a)=>p*sin(T*h*u*(1+.19*a))*exp(-5*a)*(1-exp(-54*u)))
}
for(let i=0;i<N;i++){
 let g=min(1,i/12420)**1.5*min(1,(N-i)/61200)**1.8;
 mix[2*i]*=g;mix[2*i+1]*=g
}
function run(args){
 let r=spawnSync(ff,['-hide_banner','-y','-f','f32le','-ar','48000','-ac','2','-i','pipe:0',...args],{input:Buffer.from(mix.buffer)});
 if(r.status)throw Error(r.stderr.toString());return r.stderr.toString()
}
let stats=run(['-af','ebur128=peak=true','-f','null','-']).split('Summary:').pop();
let gain=-30-parseFloat(stats.match(/I:\s*([-.0-9]+)/)[1]);
console.log(stats,'gain',gain);
run(['-af','volume='+gain+'dB','-c:a','pcm_s24le',file('tide.wav')]);
