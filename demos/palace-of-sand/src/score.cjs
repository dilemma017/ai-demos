// Original stereo miniature in D. Deterministic grains, plucked strings, resonators and breath.
const {sin,cos,exp,PI:pi}=Math, fs=require('fs'), path=require('path');
const sr=48000,N=14*sr,tau=pi*2,L=new Float32Array(N),R=new Float32Array(N);
let seed=101;
function rnd(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
function event(start,len,pan,fn){
 let a=Math.round(start*sr),l=cos((1+pan)*pi/4),r=sin((1+pan)*pi/4);
 for(let i=0;i<Math.min(N-a,len*sr);i++){let s=fn(i/sr,i);if(i+a>=0){L[i+a]+=l*s;R[i+a]+=r*s}}
}
function string(t,n,v,pan,ring=false){
 let f=440*2**((n-69)/12),p=0;
 event(t,3.8,pan,x=>{
 p+=tau*f/sr*(1+.009*exp(-x*58)+.0018*sin(27*x));
 let b=sin(p)+.41*sin(p*2.002)*exp(-x*2)+.18*sin(p*(ring?2.708:3.006))*exp(-x*1.1)+.14*sin(p*4.004)*exp(-x*7);
 return b*v*(1-exp(-x*133))*exp(-x*(ring?1.87:2.99))
 })
}
for(let [n,v] of [[38,.085],[45,.062],[50,.053],[57,.024],[62,.018]]){
 for(let side of [-1,1])event(-.7,15,.55*side,x=>v*(1-exp(-x*.98))*(.63+.32*sin(x*1.7+n))*
 sin(tau*440*2**((n-69)/12)*x*(1+.0016*side)+.18*sin(x*9))*exp(-Math.max(0,x-12)))}
for(let [i,[t,n,v]] of [
 [.08,74,.082],[.4,81,.047],[1.13,77,.041],[1.76,50,.15],[1.79,57,.09],[2.12,62,.13],[2.56,63,.093],[2.82,66,.122],[3.32,69,.15],[3.85,74,.092],[4.28,69,.081],[4.52,67,.071],[4.83,66,.095],[5.16,46,.091],[5.18,53,.081],[5.38,62,.105],[5.94,67,.092],[6.3,69,.103],[6.53,72,.067],[6.81,74,.08],[7.27,50,.153],[7.294,57,.132],[7.321,66,.102],[7.385,81,.079],[8.04,79,.036],[8.62,74,.052],[9.24,45,.095],[9.49,57,.089],[9.94,63,.092],[10.36,66,.116],[10.55,67,.086],[10.98,69,.092],[11.28,74,.095],[11.67,75,.045],[11.83,74,.068],[12.15,69,.059],[12.55,50,.118],[12.57,57,.072],[12.6,62,.091],[12.69,74,.052]
].entries())string(t,n,v,.28*sin(i*2.7),n>=74);
for(let t of [1.73,3.33,5.17,7.27,9.1,10.97,12.55])
 event(t,1.3,0,x=>.13*sin(tau*(63*x+1.12*(1-exp(-x*46))))*exp(-x*6.2)*(1-exp(-x*75)));
for(let i=0;i<442;i++){
 let t=rnd()*13.7,f=[1174.66,1396.91,1760,2349.32,2637.02,3520][i%6]*(.997+rnd()*.006);
 let v=.0016+rnd()**6*.022*(t<1.6||t>9||Math.abs(t-6.5)<.97?1:.4);
 event(t,.37,rnd()*1.8-.9,x=>v*sin(f*tau*x)*(1-exp(-350*x))*exp(-19*x))
}
for(let side of [-1,1]){
 let low=0,mid=0,sub=0,hi=0;let bell=(t,a,w)=>exp(-(((t-a)/w)**2));
 event(0,14,side*.77,t=>{
 let q=rnd()*2-1;
 low+=.032*(q-low);sub+=.008*(low-sub);mid+=.16*(q-mid);hi+=.62*(q-hi);
 let a=bell(t,.67,.47)+.56*bell(t,2,.56)+.61*bell(t,4.87,1.24)+.49*bell(t,6.45,.56);
 let b=bell(t,8.35+side*.26,.48)+1.4*bell(t,9.72+side*.28,.86)+1.65*bell(t,12.21-side*.35,.57);
 return (low-sub)*(.061+.149*a+.158*b)+sub*(.19+.65*b+.35*a)+(mid-low)*(.013*a+.041*b)+.01*(hi-mid)*(a+b)*(1+sin(36*t))
 })
}
for(let [dt,vol] of [[.087,.14],[.129,.15],[.237,.19],[.367,.123],[.493,.09]]){
 let d=Math.round(dt*sr);for(let i=d;i<N;i++){L[i]+=R[i-d]*vol;R[i]+=L[i-d+9]*vol}
}
const bytes=Buffer.alloc(44+N*4);bytes.write('RIFF');bytes.writeUInt32LE(36+N*4,4);bytes.write('WAVEfmt ',8);bytes.writeUInt32LE(16,16);bytes.writeUInt16LE(1,20);bytes.writeUInt16LE(2,22);bytes.writeUInt32LE(sr,24);bytes.writeUInt32LE(sr*4,28);bytes.writeUInt16LE(4,32);bytes.writeUInt16LE(16,34);bytes.write('data',36);bytes.writeUInt32LE(4*N,40);
const gain=Number(process.argv[2]||.377);
for(let i=0;i<N;i++){let g=gain*32767*Math.min(1,i/8800,(N-i)/28500);
 bytes.writeInt16LE(Math.round(L[i]*g),44+i*4);bytes.writeInt16LE(Math.round(R[i]*g),46+i*4)}
fs.writeFileSync(path.join(__dirname,'score.wav'),bytes);
