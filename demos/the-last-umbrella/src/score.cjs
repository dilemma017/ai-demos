const fs=require('fs');const path = require('node:path');
const out = path.resolve(__dirname, '../out');
fs.mkdirSync(out, { recursive: true });
process.chdir(out);
const events=fs.readFileSync('contacts.csv','utf8').trim().split(/\r?\n/).slice(1).map(r=>r.split(',').map(Number)).sort((a,b)=>a[2]-b[2]);
const sr=48000, D=14, N=D*sr, tw=2*Math.PI;
let seed=6041;function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const L=new Float64Array(N),R=new Float64Array(N),sin=Math.sin,exp=Math.exp,pow=Math.pow;
const freq=k=>440*pow(2,(k-69)/12);
function add(t,d,pan,amp,fn){
 let a=Math.sqrt(.5-.5*pan)*amp,b=Math.sqrt(.5+.5*pan)*amp,m=Math.round(t*sr);
 for(let k=0;k<d*sr&&m+k<N;k++){
  const x=fn(k/sr,k);if(m+k>=0){L[m+k]+=x*a;R[m+k]+=x*b}
 }
}
// Wet street bed. Independent noise and splashes at four distances.
for(let s of [-1,1]){
 let a=0,b=0,c=0,d=0;
 add(0,D,s,.067,(t,k)=>{
  let w=rnd()*2-1;
  a+=.54*(w-a);b+=.13*(w-b);c+=.024*(w-c);d+=.004*(w-d);
  return ((a-b)*.47+(b-c)*1.12+(c-d)*1.85+1.1*d)*(.92+.07*sin(2*t+s)+.05*sin(.84*t)-.24/(1+exp(-2*(t-5.8))))
 })
}
for(let j=0;j<11580;j++){
 let t=D*rnd(),p=2*rnd()-1, f=540+pow(rnd(),2)*7700,dec=.002+.026*pow(rnd(),3),v=.006+.036*pow(rnd(),4),lp=0;
 add(t,dec*6,p,v*(t<5?1:.73),(u,k)=>{
  lp+=.46*(rnd()*2-1-lp);return exp(-u/dec)*(.26*sin(tw*f*u*(1+u*5.7))+lp)*(1-exp(-u*3900))
 })
}
for(let k=0;k<24;k++){
 let t=.13+.427*k+.027*rnd(),p=sin(.94*k)*.32,l=0;
 add(t,.22,p,.074*exp(-k*.069),u=>{
  l+=.11*(rnd()*2-1-l);return (sin(tw*(113-141*u)*u)*.47+2.7*l)*exp(-25*u)*(1-exp(-510*u))
 })
}
function struck(t,note,amp,pan,life){
 let f=freq(note),q=tw*f;
 add(t,life*5,pan,amp,u=>{
  let env=(1-exp(-u*360))*exp(-u/life);
  return env*(sin(q*u)+.32*sin(q*2.008*u)*exp(-4*u)+.17*sin(q*3.017*u)*exp(-7*u)+.116*sin(q*5.36*u)*exp(-21*u))
 })
}
let notes=[74,81,86,88,90,93,95];let last=-1,phrase=0;
for(let [receiver,src,frame,hue,pan] of events){
 let t=frame/60+.046;
 if(t-last<.057)continue;
 last=t;
 let amp=phrase==0?.127:phrase<5?.07:.021+rnd()*.01;
 struck(t,notes[(phrase<3?[0,1,3][phrase]:Math.floor(rnd()*7))],amp,Math.tanh(pan/6),.388+rnd()*.27);phrase++;
}
for(let [t,notes] of [[.04,[38,57,64]],[3.32,[35,54,62,69]],[5.87,[31,50,59,66]],[8.49,[26,45,54,64,69]],[10.78,[33,52,59,62]],[12.68,[38,54,57,64]]]){
 for(let k=0;k<notes.length;k++){
  let f=freq(notes[k]);
  add(t+k*.091,4.52,.38*sin(7*k+t),k===0?.092:.037,u=>{
   let phase=tw*f*u+.072*sin(27*u);
   return (1-exp(-u*2.87))*exp(-u*.46)*Math.min(1,4.52-u)*(sin(phase)+.47*sin(2*phase+.3)+.29*sin(phase*1.005)+.12*sin(3*phase))
  })
 }
}
for(let [t,n] of [[.34,69],[2.43,66],[3.43,62],[4.13,69],[4.81,74],[5.89,71],[6.58,69],[7.54,64],[7.98,66],[8.37,69],[8.71,78],[9.78,76],[10.9,74],[11.68,69],[12.47,71],[13.17,74]])struck(t,n,.076,.26*sin(2.79*t),.86);
for(let apex of [8.74,10.06,11.02,12.58,13.61]){
 let lp=0,lo=0;
 add(apex-.91,1.8,sin(apex)*.6,.231,(u,k)=>{
  lp+=.055*(rnd()*2-1-lp);lo+=.008*(lp-lo);
  return exp(-Math.pow((u-.9)/.345,2))*(lp+.71*lo+.19*sin(tw*(72-15*u)*u));
 })
}
// Cross-fed reflections.
for(let i=0;i<N;i++){
 if(i>6263)L[i]+=.201*R[i-6263];if(i>9301)R[i]+=.182*L[i-9301];
 if(i>13447)L[i]+=.139*L[i-13447];if(i>15937)R[i]+=.159*R[i-15937];
}
let buf=Buffer.alloc(N*8);
for(let i=0;i<N;i++){
 const e=Math.min(1,.17+i/(.43*sr))*Math.min(1,(N-i)/(.666*sr));
 buf.writeFloatLE(L[i]*e,i*8);buf.writeFloatLE(R[i]*e,i*8+4)
}
fs.writeFileSync('score.f32',buf);
