// Original stereo synthesis, 48 kHz. No samples.
const {sin,cos,exp,min,max,pow,PI,tanh}=Math,fs=require('fs'),path=require('path');
const sr=48000,n=sr*14,tau=2*PI,L=new Float64Array(n),R=new Float64Array(n);
let seed=27;function noise(){return (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2147483648-1}
const S=(a,b,t)=>{let x=min(1,max(0,(t-a)/(b-a)));return x*x*(3-2*x)};
function layer(at,dur,pan,voice){
 let a=Math.floor(sr*at),b=min(n,a+Math.floor(dur*sr)),l=Math.sqrt((1-pan)/2),r=Math.sqrt((1+pan)/2);
 for(let i=max(0,a);i<b;i++){let t=(i-a)/sr,s=voice(t,i/sr);L[i]+=s*l;R[i]+=s*r}
}
const hz=m=>440*pow(2,(m-69)/12);
function harp(t,m,g,p=0,ring=false){
 let w=tau*hz(m);
 layer(t,5.5,p,x=>g*S(0,.016,x)*S(5.5,4.4,x)*(
 sin(w*x+.1*sin(6*x))*exp(-x*1.52)+.45*sin(w*x*2.003)*exp(-x*2.7)+
 .17*sin(w*x*(ring?2.708:3.006))*exp(-x*3.4)+.09*sin(w*x*(ring?4.16:4.012))*exp(-x*7)+.09*noise()*exp(-x*89)))
}
function pad(at,d,m,g){
 for(let side of [-1,1]){
 let phase=noise()*PI,w=hz(m)*tau*(1+side*.0021);
 layer(at,d,.74*side,x=>{let a=w*x+phase+.25*sin(4.87*x+phase);
 return g*S(0,d*.37,x)*S(d,d*.51,x)*(.82+.18*cos(x*3+phase))*(sin(a)+.28*sin(a*2.001)+.15*sin(3*a)+.08*sin(4*a)+.064*sin(5*a))})}
}
for(let [at,d,ch] of [[-.85,5.9,[38,45,54,61,64,69]],[2.43,4.46,[35,42,50,57,61,66]],[5.3,4.84,[31,43,50,59,62,69]],[8.16,4.08,[33,45,52,59,64,69]],[10.63,4.2,[38,45,54,57,64,66,73]]])
 ch.forEach((m,i)=>pad(at+.055*i,d,m,.12/(1+.24*i)));
for(let [t,m,g,p] of [[.12,62,.224,-.3],[.58,69,.15,.4],[1.04,76,.116,-.2],[1.94,78,.171,.2],[2.82,73,.144,-.3],[3.29,69,.1,.2],[4.18,66,.147,-.32],[5.42,59,.144,-.2],[5.85,66,.12,.17],[6.26,74,.12,.34],[6.96,81,.16,-.22],[7.42,78,.084,.3],[8.82,57,.22,-.13],[9.24,64,.126,.22],[9.68,71,.153,-.3],[10.16,76,.115,.28],[10.85,81,.12,0],[11.68,50,.29,.12],[11.78,62,.174,-.42],[11.91,69,.164,.34],[12.14,76,.15,-.2],[12.6,78,.125,.23],[13.07,74,.09,0]])harp(t,m,g,p,t===6.96||t===.12);
function call(at,dur,f,g,p){
 let ph=0;
 layer(at,dur,p,t=>{let u=t/dur;ph+=tau*f/sr*(.78+.48*S(0,.6,u)-.4*S(.56,1,u)+.011*sin(21*t));
 return g*pow(sin(u*PI),1.6)*(sin(ph)+.44*sin(ph*2+.24*sin(t*7))+.13*sin(ph*3)+.038*sin(ph*5))})
}
call(.31,3.8,94,.22,-.28);call(1.11,2.7,189,.075,.29);call(4.48,3.47,131,.136,.37);call(7.21,1.9,231,.059,-.19);call(8.56,3.71,79,.24,.14);
function air(t,d,g,p,lo,hi){
 let a=0,b=0,c=0;
 layer(t,d,p,x=>{let w=noise();a+=(w-a)*lo;b+=(w-b)*hi;c+=(b-a-c)*hi;
 return g*c*pow(sin(PI*x/d),1.57)})
}
for(let p of [-.85,.85]){
 air(-4,22,.24,p,.003,.035);air(-.8,4.6,.37,p,.004,.079);air(2.85,3.66,.25,p,.001,.038);
 air(5.17,2.18,.16,p,.012,.123);air(8.51,3.52,.47,p,.002,.048);
 air(10.73,2.68,.64,p,.001,.055);air(11.42,2.28,.154,p,.048,.253);
 for(let t of [.29,1.07,1.9,3.6,5.87,7.44,8.17])for(let i=0;i<5;i++)air(t+i*.069+noise()*.023,.086,.117,p,.07,.29);
}
layer(11.39,1.97,0,t=>.41*S(0,.27,t)*exp(-1.87*t)*sin(tau*(42*t+17*(1-exp(-4.3*t)))));
for(let i=0;i<29;i++)harp(11.79+i*.045+noise()*.06,[86,88,93,97,102][i%5],.014,noise(),true);
// Cross-coupled early reflections and a diffuse decay
for(let [a,b,g] of [[.079,.088,.29],[.123,.133,.28],[.237,.245,.21],[.352,.364,.16]]){
 let p=Math.floor(a*sr),q=Math.floor(b*sr),l=0,r=0;
 for(let i=q;i<n;i++){l+=(L[i-p]-l)*.34;r+=(R[i-q]-r)*.34;R[i]+=l*g;L[i]-=r*g}
}
let out=Buffer.alloc(44+4*n);
out.write('RIFF');out.writeUInt32LE(out.length-8,4);out.write('WAVEfmt ',8);
[16,65537+65536,sr,sr*4,4+16*65536].forEach((v,i)=>out.writeUInt32LE(v,16+i*4));
out.write('data',36);out.writeUInt32LE(n*4,40);
for(let i=0;i<n;i++){let t=i/sr,g=S(0,.24,t)*S(14,13.07,t)*Number(process.argv[2]||.16);
 out.writeInt16LE(Math.round(32767*g*tanh(L[i])),44+i*4);out.writeInt16LE(Math.round(32767*g*tanh(R[i])),46+i*4)}
fs.writeFileSync(path.join(__dirname,'score.wav'),out)

