// Glass harmonics, bowed pads and air/snow foley. No samples.
const fs=require('fs'),path=require('path'),{sin,exp,PI,abs,min,max}=Math
const sr=48000,N=sr*12,T=2*PI,L=new Float64Array(N),R=new Float64Array(N)
let seed=202611
function noise(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1}
const gate=x=>max(0,min(1,x)),gauss=(x,w)=>exp(-((x/w)**2))
function place(i,a,p){L[i]+=a*(1-p);R[i]+=a*(1+p)}
function tone(t0,n,vol,decay,pan,pad=false){
 let f=440*2**((n-69)/12),a=T*f
 for(let i=Math.round(sr*t0);i<N;i++){
 let t=i/sr-t0,b=a*t
 let v=pad?(1-exp(-t*1.64))*exp(-t/decay)*(.56*sin(b)+.35*sin(1.0021*b)+.13*sin(2*b+.26*sin(t*4))+.09*sin(b*.501)):
 (1-exp(-t*76))*exp(-t/decay)*(.78*sin(b+.39*exp(-6*t)*sin(2.003*b))+.2*sin(b*2.002)+.11*sin(3.008*b)*exp(-t*3)+.052*sin(5.43*b)*exp(-t*6))
 place(i,v*vol,pan+.09*sin(t*2))}
}
for(let [s,notes,d] of [[0,[38,45,57,62],1.46],[1.51,[34,41,53,60,65],2.42],[4.36,[41,48,57,64,69],2.15],[6.94,[36,43,55,62,64],1.66],[9.84,[38,45,57,62,65],1.46]]){
 notes.forEach((n,j)=>tone(s+j*.038,n,.115/(1+.24*j),d,j%2?.28:-.24,true))}
for(let [s,n,v,d] of [[.13,62,.058,.86],[.71,69,.063,.87],[1.55,77,.105,1.35],[2.12,76,.058,.76],[2.72,72,.067,.9],[3.58,69,.072,1.38],[4.53,81,.068,1.31],[5.87,84,.062,1.47],[6.18,88,.03,.69],[6.61,81,.038,1.41],[7.38,79,.064,.85],[8.02,76,.052,.77],[8.44,72,.055,.68],[8.91,67,.05,.79],[9.85,62,.083,1.1],[10.16,69,.081,.74],[10.52,77,.067,.86],[11.07,76,.043,.66]])tone(s,n,v,d,noise()*.44)
for(let i=17000;i<N;i++){L[i]+=.235*R[i-17000]+.14*L[i-11922];R[i]+=.26*L[i-16192]+.16*R[i-10674]}
for(let c of [L,R]){
 let wind=0,sub=0,hiss=0,mid=0
 for(let i=0;i<N;i++){
 let t=i/sr,r=noise(),j=t-9.85
 wind+=.026*(r-wind);sub+=.005*(r-sub);hiss+=.44*(r-hiss);mid+=.095*(r-mid)
 let contact=gate((1.62-t)*14)+gate(j*20)*(.72+.28*gauss(j-.15,.32))
 let sweep=.28*gauss(t-1.6,.38)+.19*gauss(t-3.23,.66)+.22*gauss(t-8.57,.79)+.53*gauss(j-.12,.33)
 let sound=(wind-.65*sub)*(.09+sweep)+.34*sub*sweep
 sound+=(hiss-mid)*(.022+.012*sin(t*11)+.004*sin(218*t))*contact+(mid-wind)*(.11*contact+.29*gauss(j-.113,.134)+.087*gauss(t-1.46,.144))
 if(j>0)sound+=.268*(1-exp(-j*230))*exp(-j*10)*sin(T*(55*j+1.94*(1-exp(-30*j))))+.074*(hiss-mid)*exp(-j*7)
 if(t>1.55)sound+=.106*sin(387*(t-1.55))*exp(-(t-1.55)*11)
 c[i]=(c[i]+sound)*gate(t/.27)*gate((12-t)/.52)}
}
let buf=Buffer.alloc(44+N*4)
buf.write('RIFF');buf.writeUInt32LE(buf.length-8,4);buf.write('WAVEfmt ',8);buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(2,22);buf.writeUInt32LE(sr,24);buf.writeUInt32LE(sr*4,28);buf.writeUInt16LE(4,32);buf.writeUInt16LE(16,34);buf.write('data',36);buf.writeUInt32LE(N*4,40)
let gain=10**(Number(process.argv[2]||-8)/20)
for(let i=0;i<N;i++)for(let ch=0;ch<2;ch++)buf.writeInt16LE(Math.round(32767*gain*(ch?R:L)[i]),44+i*4+ch*2)
fs.writeFileSync(path.join(__dirname,'score.wav'),buf)
