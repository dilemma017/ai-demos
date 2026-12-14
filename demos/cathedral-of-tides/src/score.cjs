// Cathedral of Tides · original miniature for glass, submerged pipes and tide
const fs=require('fs'),path=require('path')
const R=48000,N=14*R,tau=2*Math.PI,{sin,cos,exp,min,max,sqrt}=Math
let seed=20261212;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const L=new Float64Array(N),D=new Float64Array(N),hz=n=>440*2**((n-69)/12)
function play(at,len,pan,amp,fn){
 let start=Math.round(R*at),l=amp*sqrt((1-pan)*.5),r=amp*sqrt((1+pan)*.5)
 for(let i=max(0,start);i<min(start+R*len,N);i++){
 let t=(i-start)/R,v=fn(t,t/len)
 L[i]+=v*l;D[i]+=v*r
 }}
function choir(at,len,notes,vol){
 notes.forEach((note,i)=>{
 for(let j of [-1,1]){
 let f=hz(note)*(1+j*(.0007+.0018*rnd())),p=tau*rnd(),ph=rnd()*tau
 play(at+.27*rnd(),len,j*(.16+.63*rnd()),vol*(i===0?1.35:1)/sqrt(notes.length),(t,u)=>{
 let a=tau*t*f+.21*sin(2.31*t+ph)+p
 let env=sin(Math.PI*u)**1.39*(.89+.11*sin(4*t+p))
 return env*(sin(a)+.246*sin(a*2+ph)+.112*sin(a*3+p)+.051*sin(4*a+ph))
 })}})}
choir(-1.45,6.18,[38,50,57,64,65,69],.52)
choir(1.95,6.64,[34,46,53,57,62,65],.58)
choir(5.24,6.28,[41,48,53,60,67,69],.63)
choir(8.67,6.57,[38,50,57,64,66,69],.49)
function bell(at,n,pan,vol,decay=1.6){
 let f=hz(n)
 for(let [ratio,gain,d] of [[1,1,1],[2.003,.24,.64],[2.995,.102,.41],[4.177,.059,.26],[6.71,.016,.15]]){
 play(at,decay*5,pan,gain*vol,t=>sin(tau*f*ratio*t+.066*sin(t*4.4))*(1-exp(-t*48))*exp(-t/(decay*d)))}
}
for(let [at,n,pan,v] of [[.23,76,-.38,.22],[1.17,69,.36,.19],[2.64,74,-.34,.29],[3.32,65,.14,.22],[4.8,69,.46,.184],[5.41,72,-.34,.23],[5.82,77,.43,.28],[6.53,79,-.26,.21],[7.57,81,.08,.28],[9.83,76,-.39,.18],[10.49,74,.41,.25],[11.81,69,-.32,.132],[12.33,78,.18,.13]])bell(at,n,pan,v)
function current(at,len,low,high,vol,pan){
 let a=0,b=0,c=0;play(at,len,pan,vol,(t,u)=>{
 let x=rnd()-.5;a+=(x-a)*high;b+=(a-b)*low;c+=(a-b-c)*high
 return c*9*sin(Math.PI*u)**2
 })}
for(let s of [-1,1]){
 current(-4,22,.002,.025,.59,s*.85)
 current(1.33+s*.16,3.43,.017,.127,.256,.76*s)
 current(4.21+s*.33,5.74,.002,.016,.92,.72*s)
 current(8.14+s*.34,5.17,.012,.066,.31,.87*s)}
for(let i=0;i<118;i++){
 let at=(i<53?1:8.7)+rnd()**.88*3.28,f=220+rnd()**1.5*1420
 play(at,.29,rnd()*1.8-.9,.011+.063*rnd(),t=>sin(tau*f*t*(1+.81*t))*(1-exp(-t*850))*exp(-27*t))}
play(4.66,5.82,0,.49,(t,u)=>sin(tau*(70*t-1.42*t*t)+.96*sin(2.2*t))*sin(u*Math.PI)**2)
play(1.9,3.58,-.12,.28,(t,u)=>sin(tau*(94*t-3.1*t*t))*sin(Math.PI*u)**2)
// Diffuse stereo reflections with damped, staggered recirculation
for(let [out,other] of [[L,D],[D,L]]){
 const wet=new Float64Array(N)
 for(let j=0;j<9;j++){
 let n=Math.round((.079+j*.0123+.01*rnd())*R),buf=new Float64Array(n),lp=0
 for(let i=0;i<N;i++){let k=i%n,v=buf[k];lp+=.23*(v-lp);buf[k]=.65*lp+.65*out[i]+.35*other[i];wet[i]+=v/9}
 }
 for(let i=0;i<N;i++)out[i]+=.89*wet[i]
}
let wav=Buffer.alloc(44+4*N)
wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(2,22);wav.writeUInt32LE(R,24);wav.writeUInt32LE(R*4,28);wav.writeUInt16LE(4,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(4*N,40)
let gain=.065*10**(Number(process.argv[2]||0)/20)
for(let i=0;i<N;i++){
 let a=gain*min(1,i/(.84*R),(N-1-i)/(1.31*R))
 wav.writeInt16LE(Math.round(32767*Math.tanh(a*L[i])),44+i*4)
 wav.writeInt16LE(Math.round(32767*Math.tanh(a*D[i])),46+i*4)
}
const out=path.join(__dirname,'../out'); fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'score.wav'),wav)
