// Modal glass, harp, bowed bass and breath. 48 kHz stereo, deterministic.
const fs=require('fs'),path=require('path');
const SR=48000,N=SR*14,TAU=Math.PI*2;
let a=new Float32Array(N*2),seed=73981;
function white(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1}
function synth(at,dur,pan,amp,fn){
 let start=Math.round(at*SR),end=Math.min(N,start+Math.floor(dur*SR)),l=amp*Math.sqrt(.5-.48*pan),r=amp*Math.sqrt(.5+.48*pan);
 for(let i=start;i<end;i++){let t=(i-start)/SR,x=fn(t,i-start)*Math.min(1,(end-i)/1600);a[i*2]+=x*l;a[i*2+1]+=x*r}
}
function tone(at,midi,amp,pan=0,d=1,soft=false){
 let f=440*2**((midi-69)/12);
 let parts=soft?[1,1.004,2,2.994,4.016]:[1,2.01,2.998,4.15,5.38,7.78];
 parts.forEach((v,j)=>{
   let ph=TAU*f*v/SR,dec=Math.exp(-(1+j*.37)/(d*SR)),atk=1/((soft?.38:.009)*SR),env=1;
   synth(at,d*5,pan+(j%2?.09:-.09),amp*[1,.48,.21,.115,.057,.024][j],(t,i)=>{
     env*=dec;return env*Math.min(1,i*atk)*Math.sin(i*ph+(soft?.145*Math.sin(t*16+j):0))
   })
 })
}
function air(at,d,amp,pan,low,high){
 let last=0,b=0;
 synth(at,d,pan,amp,t=>{
   let z=t/d,f=low+(high-low)*z,l=white();last+=(l-last)*f;b+=(last-b)*f*.56;
   return (last-b)*Math.sin(Math.PI*z)**2
 })
}
[[0,38,45,57,64],[2.25,34,41,53,60],[4.62,41,48,57,64],[6.68,36,43,50,62],[8.49,31,43,58,65],[10.61,33,45,55,64],[12.04,38,45,57,65]].forEach(([t,...notes])=>{
 notes.forEach((n,j)=>tone(t+.047*j,n,.16/(1+.53*j),j%2?.36:-.34,1.48,true))
})
for(let [at,n,v,p] of [[.06,69,.15,-.32],[.59,81,.13,.07],[1.14,76,.078,.3],[1.49,69,.069,.15],[1.81,65,.06,0],[2.51,62,.15,-.17],[3.14,69,.11,.29],[3.69,72,.136,-.3],[4.1,76,.13,.21],[4.61,81,.1,0],[5.87,86,.086,.58],[6.37,81,.06,.36],[7.24,74,.065,.09],[8.06,57,.19,.04],[8.49,65,.16,-.51],[9.24,70,.11,.29],[9.71,74,.09,.13],[10.18,77,.105,-.26],[10.92,76,.12,.19],[11.68,69,.12,-.22],[12.39,74,.17,0],[13.07,86,.055,.04]])tone(at,n,v,p,1.07);
for(let i=0;i<25;i++){
 let n=[69,72,74,76,81,84,86,88,93][i%9];
 tone(2.61+i*.080,n,.023,(i/12-1)*.84,.31);
 tone(11.53+i*.069,n,.017,(1-i/12)*.77,.41)
}
for(let p of [-.68,.68]){
 air(1.75+p*.17,2.76,.31,p,.003,.138);air(2.55,1.71,.105,p,.39,.79);
 air(5.2,3.54,.38,p,.012,.09);air(7.23,1.96,.28,p,.17,.002);
 air(9.85,3.34,.21,p,.003,.155)
}
for(let j of [7023,11291,14219,19351,25489]){
 let v=0,u=0;
 for(let i=j;i<N;i++){
   let k=2*i,e=k-j*2;
   v+=.43*(a[e+1]-v);u+=.43*(a[e]-u);
   a[k]+=.147*v;a[k+1]+=.147*u;
 }
}
let raw=Buffer.alloc(N*4)
let peak=0;for(let x of a)peak=Math.max(peak,Math.abs(x));
for(let i=0;i<N*2;i++)raw.writeInt16LE(Math.round(a[i]/peak*27500*Math.min(1,i/SR/.18,(2*N-i)/SR/1.49)),i*2);
fs.writeFileSync(path.join(__dirname,'score.s16'),raw)
