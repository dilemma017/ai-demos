// The same event list that advances the cam drives every excitation, to the sample.
import {createRequire} from 'node:module';
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {arrange} from './parts.mjs';
import {sound} from './instruments.mjs';
import {SPF,SR,clamp,smooth} from './score.mjs';
const {get,ffmpeg}=createRequire(import.meta.url)('./paths.cjs');
const [id,tag]=process.argv.slice(2);
if(!/^[a-zA-Z0-9_-]+$/.test(tag)) throw Error('Name');
const isTest=id==='test',s=arrange(isTest?12:Number(id),isTest),size=s.frames*SPF;
const lastDay=!isTest&&s.day===12;
const union=[],windowLength=12*SPF*2,reference=[],pre=6*SPF*2;
const root=isTest?'proof':'checks',dest=get(root,tag+'.wav');
const out=new Float32Array(size*2);
const tau=2*Math.PI,hz=m=>440*Math.pow(2,(m-69)/12);
let seed=39015;
function noise(){return ((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2147483648)-1}
function pan(value){return [Math.sqrt(.5-.5*value),Math.sqrt(.5+.5*value)]}
function partial(frame,frequency,gain,time,position,attack=.0026,phase=0){
  const [l,r]=pan(position),start=Math.round(frame*SPF);
  const a=tau*frequency/SR,fall=Math.exp(-1/(time*SR)),rise=Math.exp(-1/(attack*SR));
  let amp=gain,env=1;
  for(let i=0,end=Math.min(size-start,Math.ceil(time*SR*7));i<end;i++){
    const v=Math.sin(i*a+phase)*amp*(1-env),index=2*(start+i);
    out[index]+=v*l;out[index+1]+=v*r;env*=rise;amp*=fall;
  }
}
function tick(frame,level,x,ratio=1){
  const [l,r]=pan(x);
  let sample=0;
  for(let i=0;i<2400;i++){
    const k=2*(Math.round(frame*SPF)+i);
    if(k<0||k>=out.length)continue;
    sample=.68*sample+.32*noise();
    const v=sample*level*Math.exp(-i/282);
    out[k]+=v*l;out[k+1]+=v*r;
  }
  partial(frame,817*ratio,level*.29,.016,x,.00068);
  partial(frame,386*ratio,level*.2,.024,x,.0009);
}
function bell(e,level,x){
  const f=hz(e.m),sustain=e.f===s.last?1.52:e.d<30?.84:1;
  const modes=[[1,.84,.474],[1.0027,.176,.51],[2.001,.29,.19],[2.754,.181,.235],[3.992,.177,.265],[5.41,.082,.182],[6.807,.064,.08],[8.013,.018,.036]];
  for(const [h,a,t] of modes) partial(e.f,h*f,a*level,sustain*t,x,.0018+.0012/h,.047*h);
  partial(e.f+.16,f*.5,.204*level,.34*sustain,x,.007);
  partial(e.f+.074,2.008*f,.108*level,.451*sustain,x+.13,.004);
  partial(e.f+.126,3.015*f,.065*level,.374*sustain,x-.13,.002);
  partial(e.f+.159,1.4997*f,.058*level,.442*sustain,x-.15,.012);
  tick(e.f,.29*level,x,f/527);
}
function string(frame,midi,level,x,side=0,length=1){
  const f=hz(midi);
  for(let h=1;h<=11;h++){
    const a=level*Math.pow(h,-1.34)*Math.cos((side?.24:.42)*h-.41);
    const t=length*(side?.5:.394)*Math.pow(h,-.48);
    partial(frame,f*h*(1+.000079*h*h),a,t,x,.00137,.24*h);
    if(h<=3)partial(frame+.143,f*h*.9972,a*.265,t,x,.003);
  }
  partial(frame,f*.5,level*(side?.134:.237),.24,x,.003);
  if(side){
    partial(frame,2.009*f,.31*level,.266,x,.00088);
    partial(frame,3.006*f,.17*level,.128,x,.00117);
    partial(frame,.998*f,.09*level,.43,x,.003);
  }else{
    partial(frame,f*.501,.248*level,.295,x,.0043);
    partial(frame,f*1.996,.172*level,.228,x,.001);
  }
  tick(frame,.482*level,x,side?1.86:1.55);
}
function tine(f,m,a,x,d=1){
  for(const [r,b,t] of [[1,1,.41],[2.002,.295,.22],[3,.086,.112],[4.2,.044,.074]])partial(f,hz(m)*r,a*b,d*t,x,.005);
}
const record=[];
for(const [i,e] of s.notes.entries()){
  const player=e.player??i%2;
  const x=e.voice===2?(player?.32:-.32):e.voice===1?(s.day===1?.02:-.18):isTest?0:.46*(2*player/(e.voice-1)-1);
  const level=e.accent*(.64+.36*smooth(0,125,e.f))*(1+.031*Math.cos(i*4.29));
  // Isolate actual additions to the stereo bus before cabinet and gain.
  // Keep the 200 ms starting at each collective downbeat.
  const k0=e.f*SPF*2;
  const before=s.tutti?.includes(e.f)?out.slice(k0-pre,k0+windowLength):null;
  tick(e.f-6,.061*level,x,.73);if(!lastDay||e.f!==s.last)tick(e.f+5,.048*level,x,.56);
  if(e.voice===1)bell(e,level*.82,x);
  else if(e.voice===2)string(e.f,e.m,level*.889,x,player);
  else if(!isTest)sound(e,level,x,{hz,partial,tick,out,noise,pan});
  else tine(e.f,e.m,level*.81,x,e.voice===5?1.92:1);
  if(before){
    const strand=Float32Array.from(before,(v,j)=>out[k0-pre+j]-v);
    reference.push(strand);
    let energy=0,peak=0,first=null;
    for(let k=0;k<windowLength;k++){
      const d=out[k0+k]-before[pre+k];
      if(first===null&&Math.abs(d)>1e-6)first=Math.floor(k/2);
      energy+=d*d;peak=Math.max(peak,Math.abs(d));
    }
    union.push({f:e.f,voice:e.voice,player,firstSample:first,peak,rms:Math.sqrt(energy/windowLength)});
  }
  record.push({f:e.f,midi:e.m,sample:e.f*SPF,voice:e.voice,side:e.voice===2?player:null,...e.player!==undefined&&{player,support:!!e.support}});
}
// Open voicings in the sounding board, with a soft offbeat answer.
for(const [i,a] of s.marks.entries()){
  const [bass,third,fifth]=a.triad,level=.52+.48*smooth(0,138,a.f);
  const final=a.f===s.last;
  if(lastDay&&a.f===s.tutti[0])continue;
  tine(a.f,bass,level*.454,-.1,final?1.72:1.13);
  tine(a.f+1.5,fifth,level*.195,.24,1.08);
  if(a.beats>1){
    const t=a.f+s.beat*(final?.24:.999);
    tine(t,third,level*.202,-.24,1.21);
    tine(t+2.25,final?64:fifth+12,level*(final?.168:.087),.22,1.07);
  }
  if(a.beats>=3)tine(a.f+s.beat*2,fifth,.16,.12);
  if(final){
    tine(a.f+20,67,.126,.26,1.18);tine(a.f+30,72,.084,-.16,1.35);
    tine(a.f+40,79,.049,.245,1.21);
  }
}
for(let f=12,i=0;f<(lastDay?s.tutti[1]+42:s.last+90);f+=s.beat/2,i++)tick(f+3,i%2?.031:.042,i%2?.55:-.55,.62+.048*(i%2));
if(s.day===11&&!isTest){
  tick(s.last+145,.31,.06,2.7);partial(s.last+145,1541,.092,.079,.06,.00093);
}
if(!lastDay)for(let f=s.last+94;f<s.frames-32;f+=23)tick(f,.069,.47,.71);
// Four short, damped, decorrelated resonances of a small wooden cabinet.
function cabinet(out){
const size=out.length/2;
for(const [delay,gain,feedback] of [[811,.092,.48],[1423,.079,.52],[2111,.058,.61],[3001,.041,.59]]){
  const mem=new Float32Array(delay*2);
  let lowL=0,lowR=0;
  for(let i=0;i<size;i++){
    const p=(i%delay)*2;
    lowL=.43*lowL+.57*mem[p];lowR=.43*lowR+.57*mem[p+1];
    mem[p]=out[2*i]+feedback*lowR;mem[p+1]=out[2*i+1]+feedback*lowL;
    out[2*i]+=gain*lowR;out[2*i+1]+=gain*lowL;
  }
}
}
cabinet(out);
for(let i=0;i<size;i++){
  const scale=.18*smooth(0,900,i)*(1-smooth(size-28800,size-1,i));
  out[i*2]*=scale;out[i*2+1]*=scale;
}
function ff(args,input){
  const r=spawnSync(ffmpeg,['-hide_banner','-nostdin','-f','f32le','-ar',String(SR),'-ac','2','-i','pipe:0',...args],{windowsHide:true,input,maxBuffer:16000000});
  if(r.status!==0)throw Error(String(r.stderr));return String(r.stderr);
}
const bytes=Buffer.from(out.buffer),reading=ff(['-af','loudnorm=I=-30.3:TP=-7:LRA=11:print_format=json','-f','null','-'],bytes);
const analysis=JSON.parse(reading.slice(reading.lastIndexOf('{'),reading.lastIndexOf('}')+1));
const gain=Math.min(-30.3-Number(analysis.input_i),-7-Number(analysis.input_tp));
ff(['-n','-af','volume='+gain+'dB','-c:a','pcm_s24le',dest],bytes);
const hash=v=>createHash('sha256').update(v).digest('hex');
// Keep the isolated, post-cabinet contribution of each of the 24 attacks.
 // These buffers are diagnostic only. They are never added back to the mix.
let referenceSHA;
if(lastDay){
  const blocks=reference.map(v=>{
    cabinet(v);
    const a=v.slice(pre),scale=.18*10**(gain/20);
    for(let i=0;i<a.length;i++)a[i]*=scale;
    return Buffer.from(a.buffer);
  });
  const raw=Buffer.concat(blocks);
  referenceSHA=hash(raw);
  fs.writeFileSync(get(root,tag+'-tutti.f32'),raw,{flag:'wx'});
}
const result={...lastDay&&{tuttiDry200ms:union,referenceSHA},pcmSHA:hash(fs.readFileSync(dest)),scoreSHA:hash(JSON.stringify(s)),samples:size,sr:SR,frames:s.frames,gain,initial:analysis.input_i,events:record};
fs.writeFileSync(get(root,tag+'-music.json'),JSON.stringify(result,null,2),{flag:'wx'});
console.log(tag,size,record.length,gain,result.pcmSHA);
