const outDir = require('path').join(__dirname, '..', 'out')
require('fs').mkdirSync(outDir, { recursive: true })
const tool = name => process.env[name.toUpperCase() + '_PATH'] || name
// Tide in D • physical envelopes, sympathetic strings and filtered noise
const F=48000,N=14*F,T=2*Math.PI,{sin,cos,exp,pow,min,max,sqrt}=Math
const out=[new Float64Array(N),new Float64Array(N)]
let seed=923
function noise(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1}
function add(at,len,amp,pan,fn){
 let start=Math.round(F*at),end=min(N,start+Math.floor(len*F)),a=amp*sqrt(.5-pan*.5),b=amp*sqrt(.5+pan*.5)
 for(let i=start;i<end;i++){let t=(i-start)/F,x=fn(t)*min(1,(end-i)/1200);out[0][i]+=x*a;out[1][i]+=x*b}
}
const hz=n=>440*2**((n-69)/12)
function chime(at,n,a,p,bell=false){
 let w=T*hz(n)
 add(at,bell?4.8:2.55,a,p,t=>{
 let q=w*(t+.000064*(1-exp(-t*135)))
 return (1-exp(-t*370))*(sin(q)+.42*sin(q*2.002)*exp(-t*2)+.32*sin(q*(bell?2.708:3.006))*exp(-t*3)+.19*sin(q*4.012)*exp(-t*6)+.14*sin(q*5.015)*exp(-t*10)+.14*noise()*exp(-t*180))*exp(-t*(bell?.87:2.43))
 })
}
function bow(at,n,a,p,len){
 let w=T*hz(n)
 add(at,len,a,p,t=>(.71*sin(w*t+.12*sin(26*t))+.24*sin(w*2.001*t+.3*sin(t*24))+.09*sin(w*3*t))*min(1,t*2.1)*min(1,(len-t)*1.46)*(.86+.14*cos(t*5)))
}
function drum(at,a){
 add(at,1.6,a,.03,t=>min(1,t*280)*exp(-t*4.6)*(sin(375*t+13*(1-exp(-26*t)))+.35*sin(636*t)+.12*noise()*exp(-t*60)))
}
for(let c=0;c<2;c++){
 let r=0,mid=0,low=0,air=0
 for(let i=0;i<N;i++){
 let t=i/F,white=noise()
 r+=.012*(white-r);mid+=.13*(white-mid);low+=.0023*(white-low);air+=.36*(white-air)
 let wave=(.62+.38*sin(4.08*t+.4*c-.6)),surf=.38+.66*wave+.8*exp(-((t-5.22)**2))+.36*sin(t*.4)**2
 out[c][i]+=(r*.76+low*.98+(mid-r)*.139+(air-mid)*.023*wave)*surf
 }
}
for(let j=0;j<68;j++){
 let t=.13+2.35*(noise()+1),f=590+noise()*270
 add(t,.13,.021,noise(),u=>sin(T*f*(u+u*u*5))*exp(-u*38)*min(1,u*950))
}
for(let j=0;j<5;j++){
 let at=[.25,1.73,3.38,4.92,6.52][j],a=0,b=0
 add(at,.94,.18-j*.016,j%2?-.52:.46,t=>{let n=noise();a+=.27*(n-a);b+=.05*(n-b);return (a-b)*min(1,t*16)*exp(-t*3.6)})
 add(at,.53,.032,-.34,t=>sin(1140*t+26*sin(t*13))*sin(t*5.92)**2*exp(-t*4))
}
for(let [at,notes] of [[0,[38,45,57]],[2.65,[34,41,53]],[5.41,[36,43,55]],[8.1,[31,43,50]],[10.81,[38,45,62]]]){
 notes.forEach((n,j)=>bow(at+j*.055,n,[.163,.09,.058][j],(j-1)*.34,3.72))
 drum(at+.045,.24)
}
const melody=[62,69,74,76,77,76,69,65, 62,65,69,72,77,81,77,74, 67,72,74,79,81,84,86,88, 89,86,81,79,74,77,79,81, 74,81,86,88,89,93,86]
melody.forEach((n,j)=>{
 let at=.14+j*.338
 if(![5,11,18,26,34].includes(j))chime(at,n,j%4==0?.14:.064+.019*sin(j),.55*cos(j*2.3))
 if(j%4==2)drum(at,.084)
})
for(let [at,n] of [[.28,86],[2.83,81],[5.54,84],[6.93,86],[8.23,89],[10.95,81],[12.34,86]])chime(at,n,.092,.17,true)
for(let j=0;j<13;j++)chime(11.9+j*.109,[74,81,86,88,89,93,98][j%7],.047,.72*sin(j*4),true)
for(let j=0;j<2;j++)for(let i=20114;i<N;i++)out[j][i]+=.197*out[j][i-16114]+.118*out[1-j][i-20114]
let peak=0
for(let c of out)for(let i=0;i<N;i++){
 c[i]*=min(1,i/8800,(N-i)/30000)
 peak=max(peak,Math.abs(c[i]))
}
const fs=require('fs'),p=require('path'),run=require('child_process').spawnSync
let data=Buffer.alloc(N*4+44)
data.write('RIFF');data.writeUInt32LE(N*4+36,4);data.write('WAVEfmt ',8);data.writeUInt32LE(16,16);data.writeUInt16LE(1,20);data.writeUInt16LE(2,22);data.writeUInt32LE(F,24);data.writeUInt32LE(4*F,28);data.writeUInt16LE(4,32);data.writeUInt16LE(16,34);data.write('data',36);data.writeUInt32LE(4*N,40)
function pack(gain){for(let i=0;i<N;i++)for(let c=0;c<2;c++)data.writeInt16LE(Math.round(out[c][i]*gain*32767),44+i*4+c*2)}
pack(.64/peak)
const result=run(tool('ffmpeg'),['-hide_banner','-threads','2','-i','pipe:0','-af','ebur128=peak=true:framelog=verbose','-f','null','-'],{input:data,windowsHide:true})
const summary=result.stderr.toString().split('Summary:').pop();console.log(summary)
let v=Number(summary.match(/I:\s+([-\d.]+) LUFS/)[1])
let gain=.64/peak*10**((-30-v)/20)
pack(gain)
console.log('Final peak amplitude',peak*gain);fs.writeFileSync(p.join(outDir,'score.wav'),data)
