// An original miniature in D minor. 48 kHz, stereo. No samples.
const fs=require("fs"),path=require("path"),cp=require("child_process")
const sr=48000, count=12*sr, tau=2*Math.PI, {sin,cos,exp,pow}=Math
let seed=1701
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1}
const channels=[new Float64Array(count),new Float64Array(count)]
function voice(start,seconds,pan,func){
 const l=Math.sqrt(.5-.5*pan),r=Math.sqrt(.5+.5*pan)
 for(let i=0,k=Math.round(sr*start);i<seconds*sr&&k<count;i++,k++){
  let v=func(i/sr,i);if(k>=0){channels[0][k]+=v*l;channels[1][k]+=v*r}
 }
}
function hz(n){return 440*pow(2,(n-69)/12)}
function bell(t,n,vel,pan=rand()*.55){
 let f=hz(n)*tau
 voice(t,4.7,pan,s=>{
  let p=s*f,env=(1-exp(-s*211))*exp(-s*(1.46+.012*(n-55)))
  return vel*env*(sin(p)+.37*sin(2.001*p+.12)*exp(-s*2)+.18*sin(3.008*p)*exp(-s*4)+.092*sin(p*5.037)*exp(-s*7)+.21*sin(p*1.0031)+rand()*.07*exp(-s*116))
 })
}
function bow(t,n,duration,vol,pan){
 for(let q=-1;q<=1;q++){
 let f=tau*hz(n)*(1+.0021*q),a=rand()*3,phase=rand()
 voice(t+q*.018,duration,pan+.115*q,(s,i)=>{
  let env=Math.pow(Math.max(0,sin(Math.PI*Math.pow(s/duration,.81))),1.2)
  phase+=f/sr*(1+.0026*sin(s*32+a)*env+.00075*sin(s*14+q))
  return env*vol*(sin(phase)+.44*sin(phase*2+.32)+.23*sin(phase*3+a)+.093*sin(phase*4)+.057*sin(phase*6)+rand()*.015)/3
 })
 }
}
function rush(t,d,v,pan,tone){
 let slow=0,fast=0
 voice(t,d,pan,s=>{
  let noise=rand(),f=s/d
  slow+=.018*(noise-slow);fast+=(.04+tone*f)*(noise-fast)
  return (fast-slow)*v*Math.pow(sin(Math.PI*f),2)
 })
}
function foot(t,gain){
 voice(t,.74,0,s=>gain*(1-exp(-410*s))*(sin(tau*(70*s-.74*exp(-48*s)))*exp(-s*14)+.3*sin(897*s)*exp(-s*24)+.23*rand()*exp(-s*86)))
}
for(let [time,chord,dur,vol] of [
 [-.25,[38,45,53,64],2.42,.22],[1.28,[34,41,53,62],2.15,.26],[2.67,[33,45,52,61],1.48,.29],
 [3.39,[31,43,50,58,65],3.71,.36],[5.69,[33,45,52,64],2.32,.29],[6.36,[38,50,57,65],2.69,.23],
 [7.82,[34,46,53,62,69],2.68,.37],[9.32,[38,45,53,64,69,74],2.59,.31]]){
 chord.forEach((n,j)=>bow(time+j*.043,n,dur,vol*(1-j*.085),-.57+j*.219))
}
for(let [t,n,v] of [[.06,74,.47],[.46,69,.27],[.86,65,.21],[1.26,76,.38],[1.66,74,.34],[2.06,69,.25],[2.46,67,.3],[2.86,64,.28],[3.26,61,.19],[3.58,50,.48],[3.59,74,.55],[4.36,77,.36],[4.94,81,.51],[5.74,79,.3],[6.14,76,.25],[6.56,62,.39],[6.59,74,.3],[7.38,69,.25],[7.78,72,.25],[8.18,74,.36],[8.57,77,.34],[8.97,81,.36],[9.37,84,.34],[9.77,86,.49],[9.79,62,.28],[10.54,81,.21],[11.03,74,.15]])bell(t,n,v)
;[50,57,62,65,69,74,77,81,86,89].forEach((n,i)=>bell(8.95+.081*i,n,.145,-.6+i*.13))
for(let t of [.18,1.22,2.4,3.15,5.92,7.36,8.52,9.12]){
 rush(t,.77,.17,-.53,.2);rush(t+.18,.79,.153,.52,.16)
}
rush(3.46,2.86,.51,-.1,.07);rush(6.39,1.33,.23,.31,.16)
foot(3.55,.47);foot(6.56,.74)
for(let channel=0;channel<2;channel++){
 let a=channels[channel],dry=a.slice()
 for(let delay of [.032,.052,.079,.131,.163,.203,.237,.281]){
  let len=Math.round((delay+.004*rand())*sr),bus=new Float64Array(len),lp=0
  for(let i=0;i<count;i++){
   let k=i%len;lp+=.39*(bus[k]-lp);a[i]+=.103*lp;bus[k]=dry[i]+lp*.58
  }
 }
 for(let i=0;i<count;i++)a[i]*=Math.min(1,i/3600)*Math.min(1,(count-i)/34560)**2
}
const bin="ffmpeg.exe"
let buf=Buffer.alloc(count*8)
for(let i=0;i<count;i++)for(let j=0;j<2;j++)buf.writeFloatLE(channels[j][i],8*i+4*j)
let result=cp.spawnSync(bin,["-hide_banner","-f","f32le","-ar","48000","-ac","2","-i","pipe:0","-af","ebur128=peak=true","-f","null","-"],{input:buf})
if(result.status!==0)throw new Error(result.stderr.toString())
let measured=Number(result.stderr.toString().split("Summary:").pop().match(/I:\s+(-?\d+\.?\d*)/)[1])
let db=-30-measured
console.log({measured,db})
let encode=cp.spawnSync(bin,["-y","-v","error","-f","f32le","-ar","48000","-ac","2","-i","pipe:0","-af","volume="+db+"dB","-c:a","pcm_s24le",path.join(__dirname,"..","out","music.wav")],{input:buf})
if(encode.status!==0)throw new Error(encode.stderr.toString())
