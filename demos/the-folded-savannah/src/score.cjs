// The Folded Savannah — resonant wood, brushed paper, wind and strings
const {sin,cos,PI,exp,min,max,sqrt,floor}=Math,sr=48000,N=sr*12,T=2*PI,L=new Float32Array(N),R=new Float32Array(N);
let seed=72;function noise(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1}
function add(time,dur,pan,level,fn){
 let at=Math.round(time*sr),len=Math.round(sr*dur),l=level*sqrt((1-pan)/2),r=level*sqrt((1+pan)/2);
 for(let i=0;i<len&&at+i<N;i++){let t=i/sr,v=fn(t,i/len)*min(1,(len-i)/582,i/32);if(i+at>=0){L[i+at]+=v*l;R[i+at]+=v*r}}
}
function key(at,m,vol,pan,len=1){
 let w=T*440*2**((m-69)/12);
 add(at,len*1.9,pan,vol,(t,q)=>{let a=w*t,b=t/len;return (1-exp(-570*t))*exp(-3.48*b)*(sin(a)+.32*sin(a*2.004)+.27*sin(a*3.99)*exp(-9*b)+.16*sin(a*6.19)*exp(-38*b))})
}
function pad(at,m,len,vol,pan){
 let w=T*440*2**((m-69)/12);
 add(at,len,pan,vol,(t,u)=>sin(PI*u)**1.4*(sin(w*t+.3*sin(16*t))+.37*sin(2.003*w*t)+.18*sin(2.991*w*t)))
}
function brush(at,len,v,pan,cut,crackle=false){
 let lo=0,deep=0,k=1;
 add(at,len,pan,v,(t,u)=>{
 let raw=noise();lo+=cut*(raw-lo);deep+=.022*(lo-deep);if(crackle)k=noise()>.985?2.7:k*.982;
 return (lo-deep)*(.76+k)*sin(u*PI)**1.35
 })
}
function drum(at,vol,pan,base=78){
 add(at,.31,pan,vol,(t,u)=>exp(-19*t)*(sin(T*(base*t+1.97*(1-exp(-42*t))))+.26*sin(T*base*2.24*t)*exp(-28*t)));
 brush(at-.009,.073,vol*.69,pan,.41,true)
}
for(let j=0;j<12;j++){brush(j-1.6,3.8,.062,noise()*.65,.049);brush(j-.75,2,.014,noise()*.52,.31)}
for(let [at,len,a,b] of [[-.7,3.1,38,57],[1.3,2.9,41,60],[3.1,2.8,43,62],[4.84,4.07,46,65],[6,2.9,48,67],[7.87,2.7,38,57],[9.67,2.48,38,62]]){
 pad(at,a,len,.087,-.24);pad(at+.08,a+7,len,.04,.05);pad(at+.15,b,len,.028,.44)
}
for(let [a,n,v] of [[.05,74,.053],[.34,69,.044],[.67,50,.12],[.82,57,.079],[1.27,62,.13],[1.72,65,.09],[2.02,69,.076],[2.17,53,.13],[2.62,60,.072],[2.92,65,.089],[3.07,67,.1],[3.82,55,.12],[4.12,62,.08],[4.27,65,.1],[4.57,69,.116],[4.88,72,.084],[5.18,74,.14],[5.82,77,.048],[6.54,81,.06],[6.87,79,.056],[7.38,72,.089],[7.88,69,.04],[8.15,50,.16],[8.45,57,.09],[8.89,62,.092],[9.05,65,.104],[9.35,69,.099],[9.8,67,.084],[10.1,60,.088],[10.56,62,.13],[10.58,69,.052],[10.74,74,.083],[10.9,81,.041]])key(a,n,v,.48*noise(),a>=5&&a<8||a>10?1.86:.93);
for(let f=-7;f<=6;f++)for(let v of [.169,.267,.639,.737]){
 let a=f<0?5.20+(f+v-.88)*.6:8.15+(f+v-.21)*.6;
 if(a<.91||a>5.2&&a<8.15||a>11.4)continue;
 drum(a,(v>.6?.105:.078)*(a>9.7?.54:1),v>.6?-.18:.16,v>.6?92:118);
 brush(a,.178,.057,-.15,.42,true)
}
brush(.10,.99,.19,.24,.25,true);drum(.69,.17,-.05,67);
for(let a of [1.71,2.66,3.7,4.74,5.08,7.66,9.78])brush(a-.21,.5,.105,-.35,.094);
drum(5.15,.21,-.14,61);brush(4.93,1.35,.137,-.21,.17);
for(let i=0;i<15;i++){let t=5.28+i*.182;brush(t,.24,.077,i/15-.76,.52,true);if(i%3===0)key(t+.07,[86,81,84,89,86][floor(i/3)],.026,-.4,.74)}
drum(8.15,.32,.2,55);brush(8.051,.34,.26,.29,.45,true);brush(8.14,.91,.112,-.17,.23,true);
for(let i=0;i<23;i++)brush(8.19+noise()*.23+.21,.053,.06,noise()*.57,.53,true);
for(let i=0;i<N;i++){if(i>13057){L[i]+=R[i-13057]*.147;R[i]+=L[i-10979]*.163}if(i>2963){L[i]+=L[i-2963]*.086;R[i]+=R[i-2401]*.105}}
const out=Buffer.alloc(44+N*4);
out.write('RIFF');out.writeUInt32LE(out.length-8,4);out.write('WAVEfmt ',8);out.writeUInt32LE(16,16);out.writeUInt16LE(1,20);out.writeUInt16LE(2,22);out.writeUInt32LE(sr,24);out.writeUInt32LE(sr*4,28);out.writeUInt16LE(4,32);out.writeUInt16LE(16,34);out.write('data',36);out.writeUInt32LE(N*4,40);
for(let i=0;i<N;i++){let a=32767*min(1,i/17546,(N-i)/28500);for(let j=0;j<2;j++)out.writeInt16LE(Math.round(a*Math.tanh((j?R:L)[i])),44+i*4+2*j)}
require('fs').writeFileSync(require('path').join(__dirname,'score.wav'),out)
