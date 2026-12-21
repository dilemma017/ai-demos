// Mechanical lullaby / original stereo synthesis
const fs=require('fs'),path=require('path')
const S=48000,N=S*15,L=new Float64Array(N),R=new Float64Array(N)
const {PI,sin,cos,min,max,exp,abs,tanh,pow}=Math,tau=PI*2
let seed=7327;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1)
const hz=n=>440*2**((n-69)/12)
function voice(when,len,pan,amp,fn){
 let start=Math.round(when*S)
 for(let i=0;i<len*S&&start+i<N;i++){
 let t=i/S,y=fn(t,i)*amp*min(1,(len-t)*10)
 L[start+i]+=y*(1-pan);R[start+i]+=y*(1+pan)
 }
}
function glass(when,n,vol,pan){
 let a=hz(n)*tau
 voice(when,3.8,pan,vol,t=>min(1,t*120)*exp(-t*1.72)*(sin(a*t+1.15*exp(-t*8)*sin(2.003*a*t))+.17*sin(a*3.007*t)*exp(-t*4)+.065*sin(a*5.04*t)*exp(-t*8)))
}
function pad(at,len,notes,gain){
 notes.forEach((n,j)=>{
 for(let side of [-1,1]){
 let a=(hz(n)+side*.36)*tau
 voice(at+.016*j,len+1.34,.42*side,gain*(j?.064:.115),t=>
 min(1,t*2.7)*exp(-max(0,t-len+.26)*2.12)*(sin(a*t+.18*sin(2*t))+.22*sin(2.003*a*t)+.087*sin(3*a*t)))
 }
 })
}
pad(0,2.5,[38,57,60,64,65],.78)
pad(2.5,2.5,[34,53,57,60,65],.79)
pad(5,2.5,[31,50,53,58,62],.84)
pad(7.5,1.25,[36,55,60,62,65],.83)
pad(8.75,2.5,[41,53,57,60,64,67],.96)
pad(11.25,1.25,[36,55,58,62,67],.8)
pad(12.5,1.7,[38,50,57,60,64,65,69],.93)
let seq=[69,72,76,77,81,76,69,67,65,69,72,76,77,72,69,64,62,65,69,70,74,77,81,86,84,79,77,74,72,76,81,84,88,84,81,79,76,74,72,67,69,72,76,81,86]
seq.forEach((n,i)=>glass(.086+i*.3125,n,(i%4?.066:.118)*(i<5?.45:1),.29*sin(i*1.6)))
// Twin brass tram bell
for(let start of [.43,.709,8.769]){
 for(let [f,g,dec] of [[877,.114,2.65],[882,.048,2.6],[1749,.053,3],[2364,.027,5],[3524,.024,7],[4465,.01,9]]){
 voice(start,2.4,.13,start>8?g*.55:g,t=>min(1,t*460)*exp(-t*dec)*sin(tau*f*t))
 }
}
// Paired axles + expansion joints
for(let j=0;j<20;j++)for(let d of [0,.086,.311,.397]){
 let at=.14+j*.544+d,a=125+rand()*12
 voice(at,.19,rand()*.23,.092*(d===0?1:.66)*min(1,(11-at)*.54),t=>min(1,t*1500)*(exp(-34*t)*(sin(tau*(a+63*exp(-t*63))*t)+.34*sin(tau*345*t))+.28*rand()*exp(-60*t)))
}
for(let side of [-1,1]){
 let low=0,high=0,wind=0,motor=0
 voice(0,15,side*.8,1,(t,i)=>{
 let r=rand(),drop=1/(1+exp((t-9.76)*2.2))
 low+=.032*(r-low);high+=.42*(r-high);wind+=.008*(r-wind)
 let climb=exp(-((t-6.64)**2)*.49)
 motor+=tau*(109.6+climb*68+3*sin(t*.9))/S
 return drop*(.043*high+.18*low+.48*wind+.047*sin(motor)+.026*sin(2.03*motor)+climb*.028*sin(motor*4.01))
 +(.053*low+.39*wind)*(exp(-((t-5.22)**2)*5)+exp(-((t-8.52)**2)*3)+exp(-((t-12.31)**2)*1.3))
 })
}
for(let i=0;i<270;i++){
 let n=rand()*920+2950
 voice((rand()+1)*4.6,.062,rand()*.72,.012,t=>sin(tau*(n+t*3900)*t)*exp(-t*108))
}
for(let j=0;j<3;j++){
 let delay=[7841,11287,16963][j]
 for(let i=delay;i<N;i++){L[i]+=R[i-delay]*.128;R[i]+=L[i-delay]*.128}
}
const b=Buffer.alloc(44+N*4)
b.write('RIFF');b.writeUInt32LE(36+4*N,4);b.write('WAVEfmt ',8)
;[16,0,1,2,S,0,4*S&65535,4*S>>16,4,16].forEach((v,i)=>b.writeUInt16LE(v,16+2*i))
b.write('data',36);b.writeUInt32LE(4*N,40)
const gain=+process.argv[2]||.135
for(let i=0;i<N;i++){
 let fade=min(1,i/S*4,(N-i)/S*1.29)
 b.writeInt16LE(32767*tanh(L[i]*gain*fade),44+i*4);b.writeInt16LE(32767*tanh(R[i]*gain*fade),46+i*4)
}
fs.writeFileSync(path.join(__dirname,'score.wav'),b)
