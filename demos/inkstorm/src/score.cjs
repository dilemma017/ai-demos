// All audio generated at 48 kHz, stereo. No samples.
const fs=require('fs'),path=require('path'),cp=require('child_process')
const R=48000,N=R*12, L=new Float64Array(N),D=new Float64Array(N)
const {exp,sin,cos,sqrt,PI,tanh}=Math, tau=2*PI
let sd=12
function noise(){sd=(Math.imul(sd,1664525)+1013904223)>>>0;return sd/2147483648-1}
function event(time,dur,pan,fn){
 let j=Math.round(time*R)
 for(let i=0;i<dur*R&&i+j<N;i++){
 let u=i/R/dur, p=typeof pan==='function'?pan(u):pan
 let f=fn(i/R,u)*Math.min(1,i/96,(1-u)*dur*R/450)
 L[j+i]+=f*sqrt(.5-.5*p);D[j+i]+=f*sqrt(.5+.5*p)
 }}
function breath(t,d,vol,pan,cut,peak=.35){
 let lo=0,mid=0
 event(t,d,pan,(x,u)=>{
 let amp=u<peak?sin(PI*.5*u/peak):cos(PI*.5*(u-peak)/(1-peak))
 let a=noise();lo+=.009*(a-lo);mid+=(cut*(1-.66*u))*(a-mid)
 return vol*(mid-lo)*amp**2
 })
}
function hit(t,hz,vol,pan){
 let lp=0
 event(t,1.9,pan,(x,u)=>{
 lp+=.15*(noise()-lp)
 let ph=tau*hz*(x+.021*(1-exp(-46*x)))
 return vol*(1-exp(-300*x))*(.8*sin(ph)*exp(-4.3*x)+.38*sin(ph*1.52)*exp(-6*x)+.32*sin(ph*2.15)*exp(-9*x)+.7*lp*exp(-16*x))
 })
}
function string(t,hz,vol,pan,metal=false){
 let lp=0
 event(t,4.2,pan,(x,u)=>{
 let p=tau*hz*(x+.00055*(1-exp(-39*x))+.00018*sin(x*22))
 lp+=.3*(noise()-lp)
 let a=0
 for(let k=1;k<=8;k++)a+=sin(p*k*(1+k*k*(metal?.0011:.00014)))*sin(k*1.12)/k*exp(-x*(metal?.95:1.55)*(.58+k*.36))
 return vol*(a+lp*.56*exp(-89*x))*(1-exp(-350*x))
 })
}
function flute(t,hz,len,v,pan){
 let n=0
 event(t,len,pan,(x,u)=>{
 n+=.2*(noise()-n)
 let p=tau*hz*(x+.00032*sin(x*29)+.003*exp(-19*x))
 return v*(sin(PI*u)**.73)*(.58*sin(p)+.21*sin(p*2)+.066*sin(p*3)+.21*n)
 })
}
function dragon(t,d,v,pan){
 let p=0,lp=0,m=0
 event(t,d,pan,(x,u)=>{
 let a=noise();lp+=.05*(a-lp);m+=.004*(a-m)
 let amp=sin(PI*u)**1.43
 p+=tau/R*(58+34*amp+6*sin(36*x)+68*m-13*u)
 let y=tanh(2.4*sin(p)+.85*sin(p*1.41)+.31*sin(p*3.1)+1.2*lp)
 return v*amp*(.48*y+(.5+.3*sin(p))*lp+.18*sin(p*2.01))
 })
}
for(let j of [-1,1]){
 breath(.22,11.02,.37,j,.026,.26)
 for(let k=0;k<6;k++)breath(.42+1.69*k+.27*j,2.1,.23,j*.8,.18,.38)
}
breath(0,.63,.4,u=>u*1.72-.86,.83,.36)
breath(.04,.69,.52,u=>u*1.6-.82,.13,.68)
for(let t of [.65,9.046]){
 let p=t<1?-.53:.42
 hit(t+.042,54,.54,p*.27);breath(t,1.91,.86,p,.14,.12);breath(t,1.31,.4,-p,.65,.14)
 for(let j=0;j<125;j++){
 let a=noise(),b=noise()
 breath(t+.23+.66*(1+a),.03+.09*(b+1),.072+.035*b,.91*noise(),.57)
 }
}
dragon(2.13,1.39,.46,u=>-.32+.62*u)
dragon(5.03,1.22,.21,.03)
dragon(7.98,1.01,.26,.24)
breath(3.21,.86,.92,u=>u*1.4-.7,.129,.65)
breath(4.12,1.35,.35,-.42,.19)
breath(6.34,1.54,.6,u=>u*1.12-.43,.12)
breath(8.37,1.16,.62,.44,.27,.68)
breath(10.84,.5,.5,.03,.43,.78)
hit(11.25,44,.59,0)
for(let a of [[.28,146.83,.21,-.3],[.6,220,.19,.4],[1.12,293.66,.25,-.2],[1.58,329.63,.18,.33],[1.72,440,.17,.23],[2.12,293.66,.23,-.33],[3.79,110,.37,-.3],[4.12,146.83,.21,.18],[4.56,220,.22,-.32],[4.98,261.63,.16,.28],[5.6,293.66,.22,.33],[6.25,220,.25,-.21],[6.64,293.66,.18,.37],[6.79,329.63,.18,.33],[6.92,440,.2,-.17],[7.58,587.33,.16,-.4],[8.46,440,.21,.28],[9.11,146.83,.28,-.26],[9.75,110,.18,.3],[10.61,220,.11,-.16],[11.28,880,.077,.14,true]])string(...a)
flute(1,293.66,1.66,.11,.08);flute(3.82,220,1.92,.1,-.28)
flute(5.35,261.63,1.64,.1,.2);flute(6.67,293.66,2.21,.12,-.2);flute(7.42,440,1.97,.092,.23)
for(let t of [3.8,4.58,5.34,6.12,6.5,6.88,7.65,8.43,8.8])hit(t,71,.29*sin(PI*t*.24)**2+.13,.08)
for(let i=0;i<N;i++){
 if(i>4127)L[i]+=.19*D[i-4127]
 if(i>5735)D[i]+=.2*L[i-5735]
 if(i>11357)L[i]+=.135*D[i-11357]
 if(i>15461)D[i]+=.12*L[i-15461]
 let env=Math.min(1,i/3500,(N-i)/11600)
 L[i]=env*tanh(L[i]);D[i]=env*tanh(D[i])
}
const out=path.join(__dirname,'..','out','score.wav')
fs.mkdirSync(path.dirname(out),{recursive:true})
function wav(gain){
 const d=Buffer.alloc(44+N*4)
 d.write('RIFF');d.writeUInt32LE(d.length-8,4);d.write('WAVEfmt ',8);d.writeUInt32LE(16,16);d.writeUInt16LE(1,20);d.writeUInt16LE(2,22);d.writeUInt32LE(R,24);d.writeUInt32LE(4*R,28);d.writeUInt16LE(4,32);d.writeUInt16LE(16,34);d.write('data',36);d.writeUInt32LE(N*4,40)
 for(let i=0;i<N;i++){d.writeInt16LE(Math.round(32767*gain*L[i]),44+4*i);d.writeInt16LE(Math.round(32767*gain*D[i]),46+4*i)}
 fs.writeFileSync(out,d)
}
function measure(){
 let {stderr}=cp.spawnSync((process.env.FFMPEG_PATH || 'ffmpeg'),['-hide_banner','-i',out,'-filter_threads','1','-af','ebur128=peak=true:framelog=verbose','-f','null','-'],{encoding:'utf8',windowsHide:true})
 console.log(stderr.slice(-370));return Number(stderr.match(/I:\s+(-?[\d.]+) LUFS/)[1])
}
wav(1);wav(10**((-30.1-measure())/20));measure()
