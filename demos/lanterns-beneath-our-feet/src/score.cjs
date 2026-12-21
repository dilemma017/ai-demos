// The Glass River — original 48 kHz stereo score and effects, rendered in memory
const rate=48000, len=rate*16, left=new Float32Array(len),right=new Float32Array(len);
const {sin,cos,exp,PI,pow,min,max}=Math;
let seed=418;
function random(){seed=(1664525*seed+1013904223)>>>0;return seed/2147483648-1}
function event(time,dur,pan,level,fn){
 let a=Math.round(time*rate),end=min(len,a+Math.round(dur*rate)),l=level*Math.sqrt(.5-.48*pan),r=level*Math.sqrt(.5+.48*pan);
 for(let i=a;i<end;i++){let t=(i-a)/rate,f=fn(t,t/dur)*min(1,(end-i)/270);left[i]+=f*l;right[i]+=f*r}
}
const hz=m=>440*2**((m-69)/12);
function string(sec,n,level=.14,p=0,tail=2.35){
 let f=hz(n)*2*PI;
 event(sec,tail,p,level,(t,q)=>{let a=t*f+.8*exp(-48*t);
 return (sin(a)*.69+sin(a*1.003)*.31+sin(a*2.002)*.45*exp(-5*t)+sin(3.008*a)*.28*exp(-7*t)+sin(4.09*a)*.1*exp(-14*t)+random()*.08*exp(-66*t))*exp(-4*q)*(1-exp(-600*t))})
}
function bell(sec,n,l,p){
 let f=hz(n)*2*PI;
 event(sec,2.4,p,l,(t,q)=>{let a=f*t;return (sin(a)+.32*sin(a*2.71)*exp(-4*t)+.18*sin(a*4.12)*exp(-8*t)+.42*sin(a*1.006))*exp(-2.8*t)*(1-exp(-160*t))})
}
function wind(sec,dur,l,p,sharp=.05){
 let lo=0,hi=0;
 event(sec,dur,p,l,(t,q)=>{let a=random();lo+=(a-lo)*sharp;hi+=(a-hi)*sharp*.18;return (lo-hi)*sin(PI*q)**2})
}
function flute(sec,dur,n,p,level,slide=0){
 let f=2*PI*hz(n),b=0;
 event(sec,dur,p,level,(t,q)=>{let v=f*(t-.006*exp(-t*24)*slide)+.31*sin(32*t)*min(1,3*t);b+=(random()-b)*.26;return (sin(v)+.15*sin(2*v)+b*.15)*min(1,t*9)*min(1,(1-q)*4)*(.77+.15*sin(t*9))})
}
function drum(s,l,p=0){
 let a=0;
 event(s,.79,p,l,(t,q)=>{a+=(random()-a)*.22;let w=2*PI*(73*t-1.42*exp(-25*t));return (sin(w)+.31*sin(w*1.515)+.25*a*exp(-19*t))*exp(-6*t)*(1-exp(-370*t))})
}
function water(s,p,f,l,d=.15){
 let a=0;
 event(s,d,p,l,(t,q)=>{let w=2*PI*f*t*(1+.69*q);a+=(random()-a)*.42;return (.8*sin(w)+a*.75)*sin(PI*q)**.62*exp(-3*q)})
}
for(let j of [-1,1]){for(let i=0;i<6;i++)wind(i*2.86,4.2,.043,j,.034)}
for(let i=0;i<45;i++)water(.08+random()*.08+i*.346,random(),445+395*random(),.005,.08);
for(let [s,n] of [[0,50],[1.68,45],[3.3,47],[5.2,43],[6.8,50],[8.4,52],[10,47],[11.6,43],[13.2,45],[14.61,50]]){
 for(let j=0;j<3;j++){let f=hz(n+[0,7,12][j])*2*PI;event(s,2.56,j*.44-.44,.035,(t,q)=>(sin(f*t+.3*sin(t*3))+sin(f*t*1.004)*.54+.12*sin(2*f*t))*sin(PI*q)**1.5)}
 string(s,n,.115,-.26,2.63)
}
for(let [s,n] of [[.06,74],[.45,81],[.65,83],[1.18,78],[1.59,76],[2.22,62],[2.96,69],[3.4,71],[3.9,74],[4.32,76],[4.7,81],[5.15,78],[5.8,83],[6.38,88],[6.8,86],[7.38,81],[7.6,83],[8,78],[8.41,76],[8.6,78],[9.04,81],[9.49,86],[9.8,81],[10,83],[10.42,78],[10.8,74],[11,76],[11.2,78],[11.4,81],[11.6,83],[12.2,81],[12.4,78],[12.8,76],[13.22,74],[13.6,69],[14,71],[14.6,74],[15.18,81]])string(s,n,.085+random()*.019,random()*.63,2.1);
for(let [s,d,n] of [[.11,.76,69],[.84,1.12,66],[3.65,1.31,59],[4.93,1.24,64],[6.07,.6,66],[6.8,.78,69],[7.54,.48,71],[8,1.25,74],[9.36,.71,76],[10,.81,78],[10.73,.54,76],[11.21,1.02,74],[12.21,.46,71],[12.6,1,69],[13.56,.99,66],[14.52,1.34,62]])flute(s,d,n,.21,.066,.38);
for(let i=0;i<14;i++){drum(6.8+i*.4,i%2?.058:.14,-.12);if(i%4==2)drum(7.09+i*.4,.043,.48)}
bell(.58,93,.054,-.25);wind(.17,.8,.084,-.32,.2);
wind(1.33,1.15,.105,.27,.11);drum(2.23,.14);wind(2.16,.33,.31,.16,.51);wind(2.16,.85,.25,.13,.16);
for(let i=0;i<54;i++)water(2.21+i*.012,random()*.42,420+random()*352,.062*(1-i/61),.077+random()*.04);
for(let i=0;i<9;i++)water(2.93+i*.19,random()*.5,210+i*63,.044,.23);
wind(3.15,3,.24,-.54,.018);wind(3.65,2.9,.26,.7,.025);
for(let [s,n] of [[3.48,74],[4.2,81],[5.35,86],[6.08,90],[6.83,93]])bell(s,n,.041,.14);
wind(6.62,2.87,.22,.79,.023);wind(8.83,2.96,.29,-.65,.026);
for(let i=0;i<10;i++)bell(9.46+i*.123,[86,90,93,95,98][i%5],.066/(1+i*.36),random()*.59);
for(let s of [11.15,11.78]){wind(s,.34,.105,.25,.66);for(let i=0;i<25;i++)water(s+.019*i,random(),880+random()*600,.021,.045)}
bell(14.55,86,.044,.12);bell(15.19,93,.034,-.22);
event(14.82,.43,-.21,.04,(t,q)=>{let f=2*PI*(475*t+27*sin(PI*q-1.1));return (sin(f)+.38*sin(2*f))*sin(PI*q)**2});
for(let d of [1589,2473,4253,6661,10453,14213]){
 for(let i=d;i<len;i++){let l=left[i-d],r=right[i-d];left[i]+=.155*r;right[i]+=.149*l}
}
let out=Buffer.alloc(len*8);
for(let i=0;i<len;i++){let v=min(1,i/3600,(len-i)/23200);out.writeFloatLE(left[i]*v,i*8);out.writeFloatLE(right[i]*v,i*8+4)}
module.exports=out;
