// Beyond the Blue Hour | 48 kHz stereo. All oscillators, resonances and spaces generated here.
const {sin,cos,PI,exp,sqrt,min,max,floor,pow}=Math, rate=48000, N=14*rate, tau=2*PI;
const {spawnSync}=require('child_process'),fs=require('fs'),path=require('path');
const ff=process.env.FFMPEG_PATH || 'ffmpeg';
const channels=[new Float32Array(N),new Float32Array(N)];
let seed=5481;const rng=()=>2*((seed=(1664525*seed+1013904223)>>>0)/4294967296)-1;
const sat=x=>min(1,max(0,x)),fade=x=>.5-.5*cos(PI*sat(x));
function play(start,duration,pan,level,fn){
 const l=level*sqrt((1-pan)*.5),r=level*sqrt((1+pan)*.5);
 for(let i=max(0,Math.round(start*rate));i<min(N,Math.round((start+duration)*rate));i++){
  let t=i/rate-start, s=fn(t,t/duration,i/rate);
  channels[0][i]+=s*l;channels[1][i]+=s*r
 }
}
function filtered(lo,hi){
 let a=0,b=0,c=0;const k=1-exp(-tau*hi/rate),m=1-exp(-tau*lo/rate);
 return ()=>{a+=(rng()-a)*k;b+=(a-b)*k;c+=(b-c)*m;return (b-c)/sqrt(k)}
}
function wind(start,len,level,lo,hi){
 for(let side of [-.84,.84]){
  let air=filtered(lo,hi), hiss=filtered(hi*1.1,hi*5.7);
  play(start,len,side,level,(t,u)=>Math.abs(sin(PI*u))**1.43*(.82+.19*sin(3.2*t+side)+.068*sin(t*7.9))*(air()+.135*hiss()))
 }
}
wind(-3,16,.146,46,230);wind(1.7,4.2,.092,460,1550);wind(5.1,6.6,.105,144,560);wind(8,5.6,.083,670,2390);
function impact(start,f,level,pan){
 let click=filtered(750,4900),dust=filtered(115,790);
 play(start,1.3,pan,level,(t,u)=>fade(t/.003)*(sin(tau*f*(t+.004*(1-exp(-t*79))))*exp(-t*9)+.44*dust()*exp(-22*t)+.18*click()*exp(-t*73)+.165*sin(tau*f*3.17*t)*exp(-t*5.6)+.087*sin(tau*f*6.28*t)*exp(-t*7.6)))
}
impact(.31,75,.39,-.54);impact(.38,81,.26,.56);impact(1.92,119,.143,.37);impact(7.43,91,.115,-.27);impact(10.24,57,.22,-.57);impact(10.35,76,.14,.48);
for(let s of [-1,1]){
 let phase=0,rough=filtered(68,427),gear=filtered(620,1710);
 play(0,10.48,s*.63,.185,(t,u)=>{
  let rpm=.21+.79*sin(PI*u+.06);phase+=tau*(41+18*rpm+s*.23)/rate;
  return (.36+.64*rpm)*fade((1-u)*7)*(.48*sin(phase)+.146*sin(phase*2.08)+.058*sin(phase*7.8)+rough()*.49+gear()*.088)*(.78+.18*sin(phase*.079))
 })
}
function note(start,dur,f,gain,pan,attack=.42){
 for(let j=-1;j<2;j++){
  const pitch=f*(1+j*.0024),ph=j*1.3;
  play(start,dur,pan+j*.21,gain*.46,(t,u)=>{
   let a=tau*pitch*t+ph+.049*sin(t*6.4+j)+.016*sin(t*17);
   return fade(t/attack)*fade((1-u)*2.12)*(.86+.14*cos(t*2.12+pan))*(sin(a)+.21*sin(2*a+.25)+.089*sin(3*a+1.91)+.041*sin(4*a+ph))
  })
 }
}
function chime(start,f,g,pan){
 const hit=filtered(440,2350);
 play(start,4.8,pan,g,(t,u)=>fade(t/.026)*fade((1-u)*2)*(exp(-t*.87)*sin(tau*f*t)+.36*exp(-t*1.44)*sin(tau*f*2.005*t)+.125*exp(-t*2.45)*sin(tau*f*3.91*t)+.22*exp(-t*33)*hit()))
}
note(-1,6.85,73.416,.22,0,1.6);note(-.6,6.1,110,.123,-.25,1.91);note(.46,6.4,164.81,.071,.42,2.1);
note(2.45,5.87,220,.093,-.47,1.27);note(3.12,6.15,146.83,.136,.38,1.45);chime(2.86,440,.117,-.49);chime(4.54,659.26,.062,.28);
note(4.21,6.26,65.406,.24,0,.96);note(4.74,5.75,196,.078,.11,1.65);note(5.56,5.7,329.63,.081,-.42,1.2);
chime(6.11,587.33,.102,.41);chime(7.24,493.88,.065,.09);
note(7.2,5.96,110,.127,-.23,1.73);note(7.77,6.58,293.66,.102,.36,1.5);
note(8.43,6.44,49,.33,0,.79);note(8.49,6.45,98,.17,0,.98);note(8.63,6.42,146.83,.129,-.33,1.3);note(8.9,5.87,246.94,.125,.25,1.07);
chime(8.63,392,.135,.38);chime(9.55,587.33,.091,-.36);chime(10.54,739.99,.068,.37);chime(11.22,880,.051,-.2);
note(10.42,4,392,.057,-.22,.96);
for(let i=0;i<26;i++)chime(6.62+i*.168+rng()*.07,[1174.66,1318.51,1568,1760,1975.5][i%5],.005+.004*rng(),rng()*.8);
for(let c=0;c<2;c++){
 const out=channels[c],wet=new Float32Array(N);
 for(let d of [1979,2357,2789,3209,3631,4001,4391,4903]){
  let delay=d+c*137,low=0;
  let buf=new Float32Array(delay);
  for(let i=0;i<N;i++){const j=i%delay;low+=.47*(buf[j]-low);buf[j]=out[i]+low*.766;wet[i]+=low*.066}
 }
 for(let d of [641,373,209]){
  const history=new Float32Array(d);for(let i=0;i<N;i++){const j=i%d,x=wet[i];wet[i]=history[j]-.56*x;history[j]=x+.56*wet[i]}
 }
 for(let i=0;i<N;i++)out[i]+=wet[i]*.79
}
let audio=new Float32Array(2*N);
for(let i=0;i<N;i++)for(let c=0;c<2;c++)audio[i*2+c]=channels[c][i]*fade(i/(rate*.64))*fade((N-i)/(rate*1.09));
let peak=0;for(let i=0;i<audio.length;i++){if(!Number.isFinite(audio[i]))throw Error('Nonfinite at '+i);peak=max(peak,Math.abs(audio[i]))}
console.log('raw peak',peak,20*Math.log10(peak));
function encode(extra){
 const r=spawnSync(ff,['-hide_banner','-y','-threads','2','-filter_threads','2','-f','f32le','-ar','48000','-ac','2','-i','pipe:0',...extra],{input:Buffer.from(audio.buffer)});
 if(r.error)throw r.error;
 if(r.status!==0)throw Error(r.stderr.toString());return r.stderr.toString()
}
const result=encode(['-af','ebur128=peak=true','-f','null','-']).split('Summary:').pop();
const loud=Number(result.match(/I:\s+(-?[\d.]+)/)[1]),gain=-30-loud;
console.log(result,'gain',gain);if(!(peak*10**(gain/20)<.68))throw Error('Excess audio peak');
encode(['-af','volume='+gain+'dB','-c:a','pcm_s24le',path.join(__dirname,'score.wav')]);
