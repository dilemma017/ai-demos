// Original stereo synthesis, 48 kHz. No external samples.
const fs=require("fs"),path=require("path");
const sr=48000, len=12*sr, out=new Float64Array(2*len);
let seed=38482;
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),noise=()=>rnd()*2-1;
const {sin,exp,PI,sqrt,min,max}=Math, tau=2*PI;
const smooth=(a,b,t)=>{let f=min(1,max(0,(t-a)/(b-a)));return f*f*(3-2*f)};
const put=(i,l,r)=>{if(i>=0&&i<len){out[i*2]+=l;out[i*2+1]+=r}};
function oscillator(at,hz,dur,gain,pan,attack,decay,glass=false){
 for(let i=0;i<sr*dur;i++){
 let t=i/sr,ph=tau*t*hz+.083*sin(4*t),env=smooth(0,attack,t)*smooth(dur,dur*.69,t)*exp(-t*decay);
 let v=gain*env*(sin(ph)+.28*sin(ph*2.002)+.13*sin(ph*(glass?2.708:3.006))+.22*sin(ph*.997));
 let j=i+Math.round(at*sr);
 put(j,v*sqrt(1-pan),v*sqrt(pan));
 for(let d=1;d<=4;d++)put(j+Math.round((.23*d+.01*sin(d))*sr),v*.27**d*pan,v*.31**d*(1-pan));
 }}
for(let ch=0;ch<2;ch++){
 let slow=0,wash=0,wind=0,hiss=0,rain=0;
 for(let i=0;i<len;i++){
 let t=i/sr,b=noise();slow+=.011*(b-slow);wash+=.047*(b-wash);wind+=.003*(b-wind);
 hiss+=.28*(b-hiss);rain+=.6*(b-rain);
 let swell=.62+.25*sin(3.92*t+.7*ch)+.12*sin(7*t+ch);
 let rise=smooth(0,4.4,t),calm=smooth(4.4,8.2,t);
 let v=((slow-wind)*1.3+(wash-slow)*.38+(hiss-wash)*(.037+.06*swell)+(rain-hiss)*.025)*(.39+.61*rise)* (1-.84*calm)*(.72+.3*swell);
 v+=sin(tau*(37*t+1.6*t*t))*smooth(1,4.3,t)*smooth(5.5,4.36,t)*.034;
 for(let p of [1.12,4.13,7.15])v+=.13*(wash-slow)*exp(-(((t-p-.12*ch)*4)**2))*(1-calm);
 for(let p of [6.82,7.32,7.92,8.33,8.93,9.7])v+=(wash-.37*hiss)*.28*exp(-(((t-p-.08*ch)*11)**2));
 out[2*i+ch]+=v;
 }}
for(let [at,f,d,g,p] of [[-.36,73.416,6.6,.044,.46],[0,110,5.6,.032,.6],[.51,220,4.5,.018,.29],[1.84,293.66,4,.015,.7],[2.65,349.23,3.8,.009,.42],[4.61,146.83,6.8,.034,.44],[5.01,220,5.7,.019,.7],[5.44,369.99,5,.021,.3],[6.5,98,5.4,.026,.55],[7.12,246.94,4.6,.019,.23],[8,146.83,4,.03,.69],[8.7,293.66,3.28,.018,.4],[9.1,369.99,2.88,.014,.58]])oscillator(at,f,d,g,p,.78,.14);
for(let [at,hz,g] of [[.98,440,.017],[3.91,587.33,.015],[4.59,880,.023],[4.91,1174.66,.018],[5.65,739.99,.018],[6.42,987.77,.013],[7.24,587.33,.023],[8.14,493.88,.018],[9.3,440,.018],[9.86,587.33,.017],[10.42,880,.012]])oscillator(at,hz,3.2,g,.25+.54*rnd(),.018,1.53,true);
for(let k=0;k<69;k++)oscillator(4.61+rnd()*3,[880,1174.66,1479.98,1760,2217.46][k%5]*(1+noise()*.004),.71,.0025+.004*rnd(),rnd(),.06,5.8,true);
for(let k=0;k<5;k++){
 let at=[5.62,6.13,7.52,8.98,10.36][k],pan=.16+.72*rnd(),rate=810+340*rnd(),ph=0;
 for(let i=0;i<sr*.51;i++){
 let t=i/sr;ph+=tau/sr*rate*(.8+.32*sin(8*t)+.018*sin(53*t));let v=(sin(ph)+.27*sin(2*ph))*.009*smooth(0,.086,t)*smooth(.46,.19,t);
 put(i+Math.round(at*sr),v*(1-pan),v*pan);}}
const pcm=Buffer.alloc(len*4);
for(let i=0;i<len*2;i++){let t=i/(2*sr);pcm.writeInt16LE(Math.round(32600*Math.tanh(out[i]*.48*smooth(0,.44,t)*smooth(12,11.06,t))),2*i);}
fs.writeFileSync(path.join(__dirname,'score.pcm'),pcm);
