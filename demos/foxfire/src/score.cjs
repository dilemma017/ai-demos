require('node:fs').mkdirSync(require('node:path').join(__dirname,'../out'),{recursive:true})
// Original stereo score. All oscillators, delays and foley originate here.
const {events,take,land,end}=require('./timing.js')
const {sin,cos,exp,PI,min,max,sqrt}=Math,T=2*PI,sr=48000,N=sr*14.5,L=new Float64Array(N),R=L.slice()
let seed=92813
const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1)
const hz=n=>440*2**((n-69)/12)
const clip=t=>min(1,max(0,t))
function add(at,dur,amp,pan,f){
 let first=Math.round(sr*at),l=amp*sqrt(.5-pan*.5),r=amp*sqrt(.5+pan*.5)
 for(let j=0;j<dur*sr&&first+j<N;j++){
 let t=j/sr,x=f(t)*min(1,t*900,(dur-t)*240);if(first+j<0)continue
 L[first+j]+=l*x;R[first+j]+=r*x
 }
}
function string(t,n,v,pan,decay=3){
 let w=hz(n)*T
 add(t,3,v,pan,x=>{
 let a=w*x+.14*sin(x*24)+.51*(1-exp(-36*x))
 return (1-exp(-490*x))*exp(-x*decay)*(sin(a)+.38*sin(a*2.002)*exp(-4*x)+.27*sin(a*3.018)*exp(-9*x)+.13*sin(a*4.06)*exp(-16*x)+.095*noise()*exp(-22*x))
 })
}
function flute(t,n,v,d,pan){
 let w=hz(n)*T
 add(t,d,v,pan,x=>{
 let a=w*x+.28*sin(x*31)*clip(x*4)+.97*exp(-16*x)
 return (sin(a)+.16*sin(a*2+.6)+.06*sin(a*3)+noise()*.054)*clip(x*6)*clip((d-x)*3)*(.79+.16*cos(x*12))
 })
}
function swell(t,n,v,d,pan){
 let w=hz(n)*T
 add(t,d,v,pan,x=>(sin(w*x)+.58*sin(w*1.003*x)+.24*sin(w*2.005*x))*sin(PI*x/d)**1.4)
}
function bell(t,n,v,p){
 let w=T*hz(n)
 add(t,2.4,v,p,x=>(sin(x*w)+.47*sin(x*w*2.007)*exp(-x*2)+.18*sin(x*w*3.92)*exp(-x*6))*(1-exp(-133*x))*exp(-x*3.8))
}
function drum(t,v){add(t,.81,v,0,x=>sin(T*66*x+7*(1-exp(-35*x)))*exp(-8*x))}
function rush(t,d,v,p,rate){
 let low=0,base=0
 add(t,d,v,p,x=>{
 low+=rate*(noise()-low);base+=rate*.11*(low-base)
 return (low-base)*sin(PI*x/d)**2
 })
}
for(let i=0;i<2;i++){
 rush(-2+i*1.4,11,.16,i?-.81:.76,.058)
 rush(3.43+i*.28,3.8,.081,i?-.8:.8,.39)
 rush(7+i*2,8,.084,i?.78:-.75,.081)
}
for(let {t,k,i} of events){
 let v=(k%2?.54:.9)*(1+noise()*.18),low=0
 add(t,.142,.27*v,(k<2?-.18:.2),x=>{
 low+=.35*(noise()-low)
 return (.51*sin(T*(128+17*k)*x+2.6*(1-exp(-123*x)))+.72*low)*exp(-x*38)+.24*noise()*exp(-x*123)
 })
 rush(t,.103,.155*v,-.23,.27)
 if(k===1||k===2)bell(t+.066,[88,90,93,95,97,100][(i+12+k)%6],.027,-.53)
}
for(let t of [1.32,2.87,7.52,8.65])rush(t-.24,.51,.28,-.35,.11)
rush(3.29,1.05,.26,.27,.11);rush(6.23,.69,.22,.11,.21)
for(let i=0;i<38;i++){
 let w=672+noise()*383
 add(3.86+noise()*.14+i*.061,.16,.017,noise()*.86,x=>sin(T*w*x*(1+x*1.6))*exp(-37*x))
}
for(let [at,notes,d] of [[-.67,[38,45,52,57],2.96],[1.41,[35,42,50,54],2.77],[3.25,[31,38,47,54,57],3.71],[5.87,[33,40,47,50],3.18],[8.34,[35,42,50,57],3.11],[10.23,[31,43,50,54],2.37],[11.52,[38,45,52,54,61],3.51]]){
 notes.forEach((n,i)=>swell(at+i*.079,n,.090/(1+i*.39),d,i%2?-.48:.53))
}
for(let i=0;i<16;i++){
 let n=[62,69,74,76,78,74,69,66,59,66,71,74,78,81,83,81][i]
 string(.067+i*.24,n,i%4?.088:.14,i%2?.33:-.36)
 if(i%4===0)drum(.067+i*.24,.14)
}
for(let [t,n,d] of [[.42,78,.63],[1,76,.43],[1.38,74,.86],[2.28,71,.52],[2.78,69,.74],[3.68,81,1.32],[4.92,83,.71],[5.56,78,.87],[9.27,69,.69],[9.85,74,1.14],[10.87,76,.49],[11.24,78,.82],[12.08,81,1.94]])flute(t,n,.058,d,.14)
for(let i=0;i<9;i++)string(6.552+i*.24,[57,64,69,71,74,76,78,76,69][i],.129,i%2?-.34:.3)
for(let t of [3.65,6.553,7.51,8.67,12.12])drum(t,.25)
for(let i=0;i<16;i++){
 let v=i/15,n=[59,66,69,71,74,78,81,83,85,86,88,90,93,95,97,100][i]
 string(9.15+v*2.76,n,.096-v*.047,v*1.35-.74,2.66)
}
for(let [t,n] of [[3.71,86],[4.13,90],[4.89,85],[5.1,81],[8.84,78],[11.98,81],[12.12,86],[12.2,90],[12.38,93]])bell(t,n,.064,noise()*.5)
for(let i=0;i<5;i++)string(12.12+i*.044,[50,57,62,69,78][i],.13,.14,1.75)
rush(10.47,2.41,.18,.35,.043)
let l=L.slice(),r=R.slice()
for(let j=0;j<29;j++){
 let delay=Math.floor(sr*(.063+j*.047+.013*noise())),a=.128*exp(-j/11)
 for(let i=delay;i<N;i++){L[i]+=a*(j%2?l:r)[i-delay];R[i]+=a*(j%2?r:l)[i-delay]}
}
let out=Buffer.alloc(44+4*N)
out.write('RIFF');out.writeUInt32LE(out.length-8,4);out.write('WAVEfmt ',8);out.writeUInt32LE(16,16);out.writeUInt16LE(1,20);out.writeUInt16LE(2,22);out.writeUInt32LE(sr,24);out.writeUInt32LE(sr*4,28);out.writeUInt16LE(4,32);out.writeUInt16LE(16,34);out.write('data',36);out.writeUInt32LE(4*N,40)
const gain=Number(process.argv[2]||.308)
for(let i=0;i<N;i++){
 let k=gain*clip(i/sr/.24)*clip((N-i)/sr/.94)
 out.writeInt16LE(Math.round(32767*k*L[i]),44+4*i);out.writeInt16LE(Math.round(32767*k*R[i]),46+4*i)
}
require('fs').writeFileSync(require('path').join(__dirname,'../out/score.wav'),out)
