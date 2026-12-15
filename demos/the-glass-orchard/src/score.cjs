// Glass Orchard • 48 kHz stereo score. D major / B minor, damped glass and bowed tones.
const fs=require('fs'),path=require('path')
const outputDir=path.join(__dirname,'..','out')
fs.mkdirSync(outputDir,{recursive:true})
const R=48000,N=R*12,tau=Math.PI*2,{sin,cos,exp,min,max,sqrt}=Math
let seed=7123
function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const L=new Float64Array(N),J=new Float64Array(N)
function put(i,x,p){L[i]+=x*sqrt(1-p);J[i]+=x*sqrt(p)}
function note(at,n,vol,decay,p,legato=false){
 let f=440*2**((n-69)/12),w=f*tau,start=Math.round(at*R),ph=rnd()*tau
 for(let i=start;i<min(N,start+decay*5*R);i++){
 let t=(i-start)/R,env=vol*exp(-t/decay)*(1-exp(-t/(legato?.32:.006)))
 let a=w*t+.011*sin(21*t+ph)
 let voice=legato?sin(a)+.52*sin(a*1.003+ph)+.23*sin(a*2.002)+.085*sin(a*3):
 sin(a)+.36*sin(2.004*a)*exp(-t*3)+.133*sin(3.98*a)*exp(-t*8)+.06*sin(6.72*a)*exp(-t*15)
 put(i,env*voice,p)
 }}
for(let [at,notes] of [[0,[47,54,62,69]],[2.52,[43,50,59,66]],[3.92,[40,52,59,66,74]],[6.06,[38,50,57,66,73]],[8.2,[43,50,59,62,69]],[10.23,[38,50,57,66,76]]]){
 notes.forEach((n,j)=>note(at+.043*j,n,.106/(1+j*.41),1.63,.32+rnd()*.36,true))
}
for(let [at,n,vol] of [[.14,78,.087],[.62,81,.068],[1.37,76,.061],[1.66,74,.052],[2.58,86,.132],[2.61,93,.044],[3.22,83,.06],[3.94,74,.136],[4.09,81,.055],[4.27,86,.058],[4.63,90,.06],[5.01,88,.045],[5.42,83,.05],[6.1,78,.125],[6.74,76,.072],[7.2,74,.087],[7.88,69,.063],[8.22,71,.091],[8.94,78,.061],[9.35,81,.061],[10.24,74,.11],[10.35,81,.036],[10.78,86,.056]]){
 note(at,n,vol,.8,.25+rnd()*.5)
}
for(let i=0;i<57;i++){
 let at=i<22?3.8+i*.104:6.62+(i-22)*.119
 note(at,[86,88,90,93,95,98][Math.floor(rnd()*6)],.009+.011*rnd(),.18,.1+.8*rnd())
}
function ease(t){let x=min(1,max(0,(t-6)/5.98));return x*x*(3-2*x)}
let smooth=0,low=0
for(let i=0;i<N;i++){
 let t=i/R,phase=tau*(3.28*t+.116*sin(3.1*t)+.07*sin(6*t)+.69*ease(t))+.18
 let noise=2*rnd()-1;smooth+=.156*(noise-smooth);low+=.021*(smooth-low)
 let gauss=(center,w)=>exp(-(((t-center)/w)**2))
 let wind=.098*gauss(3.84,.39)+.078*gauss(6.01,.36)+.047*gauss(9.52,.62)
 let wing=(.5+.5*cos(2*phase-2.94))**2*(.68*gauss(1.37,1.67)+.37*gauss(8.7,2.1))
 let x=wind*(smooth+low*1.9)+wing*(.064*smooth+.01*sin(tau*92*t))
 put(i,x,.5+.28*sin(.7*t))
 let d=t-2.57
 if(d>0)put(i,.086*sin(tau*(810*d+1400*d*d))*exp(-d*20)*(1-exp(-d*650)),.63)
 for(let k of [3.95,6.1])if(t>=k)put(i,.102*sin(tau*(53*(t-k)+1.4*(1-exp(-18*(t-k)))))*exp(-4*(t-k)),.5)
}
for(let [a,b,g] of [[.053,.071,.18],[.149,.172,.158],[.286,.331,.108],[.486,.522,.08]]){
 for(let i=Math.ceil(R*max(a,b));i<N;i++){L[i]+=g*J[i-Math.round(a*R)];J[i]+=g*L[i-Math.round(b*R)]}
}
const h=Buffer.alloc(44+4*N)
h.write('RIFF');h.writeUInt32LE(h.length-8,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(2,22);h.writeUInt32LE(R,24);h.writeUInt32LE(R*4,28);h.writeUInt16LE(4,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(N*4,40)
for(let i=0;i<N;i++){
 let g=32767*.7*min(1,i/(.12*R))*min(1,(N-i)/(.74*R))**1.5
 h.writeInt16LE(Math.round(L[i]*g),44+i*4);h.writeInt16LE(Math.round(J[i]*g),46+i*4)
}
fs.writeFileSync(path.join(outputDir,'score.wav'),h)
