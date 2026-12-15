// 48 kHz stereo. All resonators, oscillators and envelopes generated here.
const fs=require('fs'),path=require('path'),S=48000,N=14*S,T=2*Math.PI,{sin,cos,exp,min,max,tanh,PI}=Math;
const l=new Float32Array(N),r=new Float32Array(N);let seed=73;
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1),freq=k=>440*2**((k-69)/12);
function emit(tm,len,amp,pan,fn){
 let start=Math.round(tm*S),end=min(N,start+Math.floor(len*S));
 for(let i=start;i<end;i++){let u=(i-start)/S,v=amp*fn(u,u/len)*min(1,(end-i)/160,(i-start)/36);l[i]+=v*(1-pan);r[i]+=v*(1+pan)}
}
function note(tm,k,d,g,p,kind){
 let w=T*freq(k);
 emit(tm,d,g,p,(u,x)=>{
 let a=u*w,env=exp(-x*4.8)*min(1,u*215);
 if(kind===1)return env*(sin(a)+.38*sin(2.004*a)+.24*sin(3*a)*exp(-17*u)+.1*rnd()*exp(-60*u));
 if(kind===2)return env*(sin(a+.6*sin(2*a)*exp(-u*30))+.27*sin(a*3.996)*exp(-u*10)+.11*sin(6.11*a)*exp(-u*15));
 return env*(sin(a)+.25*sin(a*2.005)+.12*sin(a*3.01)+.22*sin(a*.997))
 })
}
const chords=[[38,53,57,60,64],[43,53,58,62,65],[36,52,55,59,62],[45,55,58,61,64],[38,53,57,60,64],[41,55,57,60,64],[43,53,58,62,65],[45,55,58,61,64],[38,53,57,60,64]];
const beat=.4;
for(let i=0;i<35;i++){
 let tm=.04+i*beat,ch=chords[i>>2],f=i%4,amp=i===16||i===17?.32:1;
 note(tm,ch[0]+[0,7,12,7][f],.48,.105*amp,-.05,1);
 if(f!==3)emit(tm,.23,.103*amp,0,u=>sin(T*(49*u+2.25*(1-exp(-u*35))))*exp(-20*u));
 if(f%2===1){
 let a=0,b=0;emit(tm,.2,.052*amp,.15,u=>{a+=.61*(rnd()-a);b+=.1*(a-b);return ((a-b)*1.8+.47*sin(1120*u))*exp(-20*u)});
 for(let j=1;j<=4;j++)note(tm+.01*j,ch[j],.24,.033*amp,-.26,0)
 }
 for(let q of [0,.62]){let last=0;emit(tm+q*beat,.11,q?.016:.009,.33,u=>{let v=rnd(),h=v-last;last=v;return h*exp(-u*48)})}
}
for(let [n,k] of [[.5,69],[1,72],[1.6,76],[2.5,74],[4,70],[4.62,69],[5,67],[6.62,62],[7,65],[8,67],[8.6,71],[9,74],[11,79],[11.62,76],[12,73],[14,69],[15.6,76],[16,81],[18.6,69],[19,72],[20,77],[21.5,76],[22,72],[23,69],[24.6,70],[25,74],[26,77],[27.6,76],[28,73],[29,69],[29.6,67],[30,64],[31,61],[32,62],[32.6,69],[33,74],[33.6,76],[34,81]]){note(.04+n*beat,k,.54,.055,.18,2);note(.22+n*beat,k,.39,.012,-.32,2)}

// Small engine with exhaust modulation, brake squeal and layered paper fibres.
let phase=0,low=0;
const puff=(u,c,w)=>exp(-(((u-c)/w)**2));
emit(0,14,.034,-.06,u=>{
 let hz=71+15*sin(3*u)-34*puff(u,1.67,.43)+19*puff(u,3.8,.7)-32*puff(u,8.88,.45)+9*sin(u*6);
 phase+=hz*T/S;low+=.15*(rnd()-low);
 return (.77-.54*puff(u,6.83,.56))*(tanh(1.7*sin(phase)+.63*sin(phase*2)+.55*sin(phase*5)+.1*sin(phase*8))+.46*low)
});
emit(1.04,.81,.032,.06,(u,x)=>sin(x*PI)**1.4*(sin(T*(740*u-225*u*u)+2*sin(u*76))+.32*sin(4660*u)+.36*rnd()));
function wind(at,d,amp,pan){
 let a=0,b=0;emit(at,d,amp,pan,(u,x)=>{a+=(.04+.22*x)*(rnd()-a);b+=.014*(a-b);return 1.8*(a-b)*sin(PI*x)**2})
}
for(let [i,at] of [1.43333,4.075,6.14667,8.607].entries()){
 wind(at-.33,.62,.067,-.14);wind(at+.02,.68,.052,.17);
 emit(at,.47,.144,0,u=>sin(T*(43*u+3.1*(1-exp(-34*u))))*exp(-13*u));
 let a=0,b=0;emit(at,.4,.121,.11,(u,x)=>{
 a+=.72*(rnd()-a);b+=.21*(a-b);return (a-b*.66)*(.66+.26*sin(298*u+sin(93*u)*5))*exp(-5*x)
 });
 for(let q=0;q<32;q++){let v=rnd(),h=0;emit(at+.014*q,.038,.046*(1-q/40),v*.67,(u,x)=>{h+=.88*(rnd()-h);return h*exp(-6*x)})}
}
wind(5.96,1.28,.074,-.25);wind(6.94,1.04,.062,.27);
emit(7.5,.37,.11,0,u=>sin(T*(63*u+2*(1-exp(-36*u))))*exp(-16*u));
for(let j=0;j<20;j++)note(9.08+j*.069,[62,65,69,72,76,77,81,84][j%8]+12,.175,.017,rnd()*.7,2);
wind(11.9,.65,.051,.23);wind(12.54,.6,.046,-.25);
const wav=Buffer.alloc(44+N*4);
wav.write('RIFF');wav.writeUInt32LE(36+4*N,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(2,22);wav.writeUInt32LE(S,24);wav.writeUInt32LE(S*4,28);wav.writeUInt16LE(4,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(4*N,40);
for(let i=0;i<N;i++){let g=28000*min(1,i/8000,(N-i)/13000);wav.writeInt16LE(g*tanh(l[i]),44+4*i);wav.writeInt16LE(g*tanh(r[i]),46+4*i)}
fs.writeFileSync(path.join(__dirname,'score.wav'),wav)
