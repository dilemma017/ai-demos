import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const dir=path.dirname(fileURLToPath(import.meta.url));

const rate=48000, seconds=22, count=rate*seconds, beat=seconds/32, tau=2*Math.PI;

const channels=()=>[new Float32Array(count),new Float32Array(count)];
const score=channels(),fx=channels();
const freq=midi=>440*2**((midi-69)/12);
function play(bus,start,duration,pan,voice){
 const offset=Math.round(start*rate);
 const left=Math.cos((pan+1)*Math.PI/4),right=Math.sin((pan+1)*Math.PI/4);
 for(let i=0;i<Math.round(duration*rate);i++){
  const value=voice(i/rate), index=(offset+i+count)%count;
  bus[0][index]+=value*left;
  bus[1][index]+=value*right;
 }
}
function piano(at,note,level,pan=0){
 const f=freq(note),length=2.65;
 play(score,at*beat,length,pan,t=>{
  const a=tau*f*t, attack=1-Math.exp(-t*185);
  const tail=Math.min(1,(length-t)/.11);
  return level*attack*tail*(Math.exp(-2.9*t)*(.67*Math.sin(a)+.21*Math.sin(a*1.0017))+
   .27*Math.exp(-5.1*t)*Math.sin(2.003*a)+.17*Math.exp(-7.3*t)*Math.sin(3.008*a)+.09*Math.exp(-12*t)*Math.sin(4.016*a));
 });
}
function bow(at,note,beats,level,pan){
 const f=freq(note), length=beat*beats;
 play(score,at*beat,length,pan,t=>{
  const envelope=Math.min(1,t/.40)**1.4*Math.min(1,(length-t)/.72)**1.3;
  const phase=tau*f*t+.076*Math.sin(t*29);
  return level*envelope*(.76*Math.sin(phase)+.17*Math.sin(2*phase)+.07*Math.sin(3*phase));
 });
}
// Eight measures. The short high answer at the wall grows from the opening figure.
const chords=[[50,57,65,69],[46,53,62,69],[45,53,60,65],[48,55,64,67],
 [43,53,58,65],[46,53,62,69],[50,57,65,69],[45,52,62,64]];
const leads=[
 [[.5,69],[1.5,72],[2,74],[3.25,69]],
 [[.5,65],[1.5,69],[2.5,72]],
 [[0,69],[.75,72],[1.5,77],[3,76]],
 [[.5,72],[1.5,67],[2.75,64]],
 [[0,65],[1,69],[2.25,70]],
 [[0,77],[1.75,74],[3.5,69]],
 [[0,69],[.75,72],[1.5,74],[2.75,77],[3.5,76]],
 [[0,74],[1.5,69],[2.5,64],[3.5,61]]
];
const dynamics=[.56,.76,.88,.86,.75,.80,1,.70];
for(let bar=0;bar<8;bar++){
 const start=bar*4, c=chords[bar], dyn=dynamics[bar];
 piano(start,c[0],.49*dyn,-.20);
 if(bar!==5){
  piano(start+1,c[1],.21*dyn,-.28);
  piano(start+2.5,c[2],.24*dyn,.24);
 }
 bow(start-.15,c[1],4.35,.105*dyn,-.43);
 bow(start+.07,c[2],4.04,.082*dyn,.44);
 for(const [j,[off,note]] of leads[bar].entries())piano(start+off,note,dyn*(j===0?.73:.63),.12);
}
// A few early room reflections, wrapped into bar one to keep the loop continuous.
const reflections=[[.049,.14],[.087,.10],[.143,.064],[.213,.045],[.321,.025]];
function room(bus){
 const dry=bus.map(ch=>ch.slice());
 for(const [delay,gain] of reflections){
  const skip=Math.round(delay*rate);
  for(let i=0;i<count;i++)for(let ch=0;ch<2;ch++)bus[ch][(i+skip)%count]+=dry[1-ch][i]*gain;
 }
}
room(score);
let seed=36512;
function noise(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1;}
function air(at,length,level,pan){
 let low=0,body=0;
 play(fx,at,length,pan,t=>{
  const white=noise();low+=.17*(white-low);body+=.037*(white-body);
  return level*(low-body)*Math.sin(Math.PI*t/length)**2;
 });
}
function ring(at,hz,level,pan){
 const length=1.42;
 play(fx,at,length,pan,t=>level*(1-Math.exp(-420*t))*Math.min(1,(length-t)/.09)*
  (Math.exp(-3.9*t)*Math.sin(tau*hz*t)+.25*Math.exp(-7*t)*Math.sin(tau*hz*2.71*t)+.13*Math.exp(-11*t)*Math.sin(tau*hz*4.12*t)));
}
function wood(at,level,pan){
 play(fx,at,.16,pan,t=>level*(1-Math.exp(-1450*t))*(Math.exp(-42*t)*Math.sin(tau*385*t)+.42*Math.exp(-59*t)*Math.sin(tau*684*t)+.16*Math.exp(-96*t)*noise()));
}
air(.26,.55,.72,-.35);
ring(13.34,1046.50,.49,.18);
wood(15.16,.85,.39);wood(15.24,.24,.31);
air(19.72,.69,.65,.26);
room(fx);
function wav(name,bus){
 const data=Buffer.alloc(44+count*4);
 data.write('RIFF',0);data.writeUInt32LE(data.length-8,4);data.write('WAVEfmt ',8);
 data.writeUInt32LE(16,16);data.writeUInt16LE(1,20);data.writeUInt16LE(2,22);
 data.writeUInt32LE(rate,24);data.writeUInt32LE(rate*4,28);data.writeUInt16LE(4,32);data.writeUInt16LE(16,34);
 data.write('data',36);data.writeUInt32LE(count*4,40);
 for(let i=0;i<count;i++)for(let ch=0;ch<2;ch++)data.writeInt16LE(Math.round(32767*Math.max(-1,Math.min(1,bus[ch][i]*.55))),44+4*i+2*ch);
 fs.writeFileSync(path.join(dir,name),data);
}
wav('score.wav',score);wav('foley.wav',fx);
function run(tool,args){
 const r=spawnSync(process.env.FFMPEG_BIN || tool,args,{cwd:dir,windowsHide:true,maxBuffer:40*1024*1024});
 if(r.status!==0)throw Error(r.stderr.toString().slice(-1800));return r;
}
const ff=(args)=>run('ffmpeg',['-hide_banner','-nostats','-y',...args]);
function levels(file,time=[]){
 const log=ff([...time,'-i',file,'-vn','-af','ebur128=peak=true','-f','null','-']).stderr.toString();
 return {lufs:Number([...log.matchAll(/I:\s*([-\d.]+) LUFS/g)].at(-1)[1]),dbtp:Number([...log.matchAll(/Peak:\s*([-\d.]+) dBFS/g)].at(-1)[1])};
}
const music=levels('score.wav'),effects=levels('foley.wav'),bearing=levels('bearing.wav');
const stems=['score.wav','bearing.wav','foley.wav'].flatMap(x=>['-i',x]);
const graph='[0:a]volume='+(-30-music.lufs)+'dB[m];[1:a]volume='+(-36.5-bearing.lufs)+'dB[b];[2:a]volume='+(-19-effects.dbtp)+'dB[f];[m][b][f]amix=inputs=3:normalize=0';
ff([...stems,'-filter_complex',graph,'-c:a','pcm_f32le','music-mix.wav']);
const measured=levels('music-mix.wav');
ff(['-i','music-mix.wav','-af','volume='+(-30-measured.lufs)+'dB','-c:a','aac','-b:a','192k','rebuilt-soundtrack.m4a']);