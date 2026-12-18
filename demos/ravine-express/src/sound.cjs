// Original stereo score & effects. All oscillators, delays and noise are in-process.
const fs=require('fs'),path=require('path'),cp=require('child_process'),S=48000,N=S*14,tau=Math.PI*2
const {sin,cos,exp,tanh,pow,max,min}=Math
let seed=438
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1)
const bell=(t,a,w)=>exp(-((t-a)**2)/w**2),sat=x=>min(1,max(x,0)),sm=(a,b,t)=>{let x=sat((t-a)/(b-a));return x*x*(3-2*x)}
let L=new Float32Array(N),R=new Float32Array(N),phase=0
function mix(i,v,p){L[i]+=v*(1-p);R[i]+=v*(1+p)}
function note(at,n,dur,level,pan,mode){
let hz=440*pow(2,(n-69)/12),p=rand()*3
for(let j=0;j<dur*S;j++){
let i=j+Math.round(at*S);if(i>=N)break
let u=j/S,s=u/dur,a=tau*hz*u,w
if(mode=='bow'){
let x=a+.12*sin(31*u+p);w=(sin(x)+.36*sin(2*x)+.135*sin(3*x)+.31*sin(x*1.004+p)+.08*sin(x*4.01))*sm(0,.27,s)*sm(1,.62,s)*(.9+.1*sin(6*u+p))}
else if(mode=='flute')w=(sin(a+.094*sin(31*u))+.18*sin(2*a)+.063*sin(3*a)+.015*rand())*sm(0,.09,s)*sm(1,.61,s)
else w=(sin(a)+.47*sin(a*2.002)*exp(-6*u)+.2*sin(3.008*a)*exp(-12*u)+.078*sin(5.072*a)*exp(-15*u))*sm(0,.008,u)*exp(-4*s)*sm(1,.7,s)
mix(i,w*level,pan)
}}
const chords=[[38,45,53,57,64],[34,41,50,53,60],[31,38,46,53,57],[33,40,52,55,61],[38,45,54,57,64],[36,43,52,55,62],[31,38,47,50,57],[38,45,54,61,64]]
chords.forEach((ch,k)=>{
let t=[0,1.8,3.6,5.4,7.15,8.95,10.75,12.15][k]
ch.forEach((n,j)=>note(t+j*.018,n,k==7?1.84:2.24,(k<4?.069:.097)*(j<2?1:.64),(j-2)*.24,'bow'))
for(let j=0;j<(k===7?4:8);j++){let n=ch[[1,2,3,4,2,3,1,3][j]]
note(t+.225*j,n+12,.87,(j%4?.039:.078)*(k===3?.59:1),j%2?.28:-.3,'pluck')}
})
for(let [at,n,d] of [[.28,69,.36],[.74,72,.25],[.965,74,.86],[2.08,69,.35],[2.54,65,.66],[3.86,67,.4],[4.32,69,.26],[4.55,72,.69],[5.57,69,.55],[6.02,64,.55],[7.32,74,.65],[7.995,76,.27],[8.225,78,.78],[9.12,79,.62],[9.8,76,.85],[10.92,74,.37],[11.37,71,.34],[11.72,69,.45],[12.25,74,1.65]]){
note(at,n,d,.092,-.14,'flute');note(at+.015,n+12,d+.77,.047,.39,'pluck')}
for(let i=0;i<N;i++){
if(i>13001){L[i]+=R[i-13001]*.23;R[i]+=L[i-11009]*.22}
if(i>3431){L[i]+=R[i-3431]*.135;R[i]+=L[i-3071]*.133}
}
let lp=[0,0],lo=[0,0],hi=[0,0],sub=[0,0]
for(let i=0;i<N;i++){
let t=i/S,cut=sm(2.75,2.85,t),out=sm(6.7,7.62,t),wake=bell(t,6.8,.29),splash=bell(t,7.14,.167),rise=bell(t,8.46,1.1),f=34-3.85*sm(.56,2.7,t)+4*bell(t,4,.86)-2.4*wake+6*rise+sin(8*t)*.35+.133*sin(t*47)
phase+=tau*f/S
let b=phase+.068*sin(phase*.5)
let engine=(.64*sin(b)+.61*sin(b*2)+.32*sin(b*3)+.29*sin(b*4.5)+.17*sin(b*6)+.113*sin(b*9))*(.79+.2*sin(b*2+.38)+rand()*.035)
mix(i,engine*(.159-.061*cut-.043*out+.026*rise)*(1-.67*wake),-.14*cos(1.7*t))
for(let k=0;k<2;k++){
let noise=rand()
lp[k]+=.092*(noise-lp[k]);lo[k]+=.018*(noise-lo[k]);hi[k]+=.44*(noise-hi[k]);sub[k]+=.005*(noise-sub[k])
let water=.045+.18*bell(t,1.6,.41)+.29*bell(t,3.35,.26)+.27*bell(t,4.92,.28)+.19*bell(t,5.76,.24)+.34*wake+.54*splash
let wind=.116+.19*bell(t,2.78,.17)+.14*bell(t,4,.77)+.12*bell(t,8.14,.5)+.19*bell(t,13.43,.25)
let a=(lo[k]-sub[k])*(wind*2.7+water*.95)+lp[k]*water+(hi[k]-lp[k])*(water*.17+.27*splash)+sub[k]*(.72+3*wake)
;(k?R:L)[i]+=a
}
mix(i,sin(tau*46*t)*.125*wake+.084*sin(tau*73.42*t)*bell(t,7.34,.4),0)
let gain=sm(0,.34,t)*sm(14,13.26,t)
L[i]=tanh(L[i]*gain);R[i]=tanh(R[i]*gain)
}
let data=Buffer.alloc(N*8)
for(let i=0;i<N;i++){data.writeFloatLE(L[i],8*i);data.writeFloatLE(R[i],8*i+4)}
const ff='ffmpeg'
function run(args){let r=cp.spawnSync(ff,['-loglevel','info','-hide_banner','-y','-threads','2','-f','f32le','-ar','48000','-ac','2','-i','pipe:0',...args],{input:data,windowsHide:true});if(r.error)throw r.error;if(r.status!==0)throw Error(r.stderr.toString());return r.stderr.toString()}
let measured=run(['-af','ebur128=peak=true','-f','null','-']).split('Summary:').pop()
console.log(measured)
let correction=-30.25-Number(measured.match(/I:\s*([-.0-9]+)/)[1]);console.log('gain',correction)
run(['-af','volume='+correction+'dB','-c:a','pcm_s24le',path.join(__dirname,'score.wav')])
