const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process')
process.chdir(__dirname)
const rate=48000,frames=360,len=rate*frames/30
const ff=process.env.FFMPEG||'ffmpeg'
const sounds=process.env.FORTUNE_SOUNDS||path.join(__dirname,'../sounds')
const sfx=path.join(sounds,'SFX-Mixkit-CC0')
const lib=fs.readdirSync(sfx,{recursive:true})
const sources={},events=[]
const track=[new Float32Array(len), new Float32Array(len)]
function read(n){
 if(sources[n])return sources[n]
 const p=n=='escapement'?path.join(sfx,'risers/mixkit__tick-tock-clock-close-up-1059.flac'):n=='glock'?path.join(sounds,'VSCO-2-CE/Percussion/Glock/glock_medium_G5.wav'):path.join(sfx,lib.find(x=>x.endsWith('cc0_'+n+'.flac')))
 const a=execFileSync(ff,['-loglevel','error','-i',p,'-ac','1','-ar','48000','-filter:a','highpass=f=105,lowpass=f=7800','-f','f32le','-'],{maxBuffer:16777216})
 const v=new Float32Array(a.buffer,a.byteOffset,a.length/4)
 let pk=0,ip=0
 for (let i=0;i<v.length;i++) if(Math.abs(v[i])>pk) {pk=Math.abs(v[i]);ip=i}
 const start=Math.max(0,v.findIndex(x=>Math.abs(x)>pk*.06)-90)
 console.log(n,[v.length,start,ip].map(x=>(x/rate).toFixed(3)),pk.toFixed(3))
 return sources[n]={p,v,pk,start,ip}
}
function play(name,t,vol,pitch=1,dur=.4,pan=0,rel=0,offset=null){
 const {v,pk,start,p}=read(name)
 const j=offset===null?start:Math.floor(offset*rate)
 const l=Math.min(Math.floor(dur*rate),Math.floor((v.length-1-j)/pitch))
 const where=Math.round(t*rate)
 let peak=0
 for(let i=0;i<l;i++)peak=Math.max(peak,Math.abs(v[Math.floor(j+i*pitch)]))
 events.push({t,name,p,vol,pitch,pan,duration:l/rate,offset:j/rate})
 for(let i=0;i<l && where+i<len;i++){
   let x=j+i*pitch,k=Math.floor(x)
   let gain=vol/peak*Math.min(1,i/75,(l-i)/(l*.32))*Math.exp(-rel*i/l)
   let m=gain*(v[k]+(v[k+1]-v[k])*(x-k))
   for(let c=0;c<2;c++)track[c][where+i]+=m*Math.sqrt(.5+(c-.5)*pan)
 }
}
// Press, release and flutter are tied to the same animation ticks.
for(let i=0;i<24;i++){
 let t=.045+i/2
 play('escapement',t,.128*(i%2?.85:1),i%2?.56:.71,.193,-.38,.67)
 play('tick-soft',t+.153,.029,.53,.105,-.18,.4)
}
play('impact-wood-light',.148,.044,.63,.24,.14)
play('ambience-room-tone-30s',0,.015,1,3.0,.07,0,.38)
play('paper-handle-1',.36,.054,.74,.72,.26,.23)
play('paper-handle-2',.97,.037,.77,.39,-.07)
play('impact-wood-light',1.437,.143,.78,.26,.17)
play('glock',1.5,.158,.935,1.48,-.10,.36)
// Contact and lift. A softer second pass follows the wrist moving toward the viewer.
play('paper-handle-1',1.46,.096,.93,.53,.21,.37)
play('paper-handle-2',2.76,.062,.76,.32,.4,.46)
play('tick-soft',4.38,.048,.61,.16,.48,.12)
play('page-turn',4.48,.078,1.03,.42,.31,.52,.19)
play('impact-wood-light',4.99,.052,.83,.21,.21)
play('tick-soft',6.055,.052,.75,.19,.52,.23)
play('paper-handle-2',7.61,.062,.88,.37,.38,.42)
play('page-turn',8.55,.069,.94,.46,.24,.5,.21)
play('paper-handle-1',9.24,.083,.9,.51,.22,.11)
play('impact-wood-light',9.625,.078,.61,.16,.14)
play('tick-soft',10.22,.029,.78,.145,.49,.39)
for(let i=0;i<105;i++){
 let t=1.5+.1*i
 play('tick-soft',t,.039*(i%3?.92:1.12),.9+.08*Math.sin(2*i),.071,-.42)
 // Four different strokes from the same real shuffle; overlap their tails.
 play('paper-shuffle',t,.117+.026*Math.cos(i*1.41),1.48+.185*Math.cos(i),.173,.14*Math.sin(i),.31,[.102,.575,1.02,1.47][i%4])
 play('page-turn',t+.013,.056,.74+.1*Math.sin(i),.132,-.13,1.1,.267)
}
// New, low level bed. Leave the start and the accepted bell undisturbed.
play('ambience-room-tone-30s',3.0,.014,1,9.0,.07,0,3.3)
const out=new Float32Array(2*len)

const ref=3.780000000000001
const maxBuffer=16777216
function create(tailGain){
   for(let i=0;i<len;i++){
     let u=Math.min(1,Math.max(0,(i/rate-3)*3))
     const db=ref+(tailGain-ref)*u*u*(3-2*u)
     const a=10**(db/20)*Math.min(1,(len-i)/420)
     for(let c=0;c<2;c++)out[2*i+c]=track[c][i]*a
   }
   const m=require('node:child_process').spawnSync(ff,['-nostats','-hide_banner','-f','f32le','-ar','48000','-ac','2','-i','-','-af','loudnorm=I=-30:TP=-8:LRA=7:print_format=json','-f','null','-'],{input:Buffer.from(out.buffer),maxBuffer}).stderr.toString()
   return JSON.parse(m.slice(m.lastIndexOf('{'),m.lastIndexOf('}')+1))
}
let gain=ref,measure=create(gain)
for(let i=0;i<5 && Math.abs(30+Number(measure.input_i))>.045;i++){
  gain+=(-30-Number(measure.input_i))*1.22
  measure=create(gain)
}
if(Number(measure.input_tp)>=-7.5 || Math.abs(30+Number(measure.input_i))>.5)throw Error('Mix needs adjustment')
if(events.filter(e=>e.name==='glock').length!==1||events.filter(e=>e.name==='paper-shuffle').length!==105)throw Error('Cue count')
execFileSync(ff,['-loglevel','error','-y','-f','f32le','-ar','48000','-ac','2','-i','-','-c:a','pcm_s24le','-ar','48000','fortune-sfx.wav'],{input:Buffer.from(out.buffer),maxBuffer})
fs.writeFileSync('film-cues.json',JSON.stringify({ref,gain,measure,events},null,1))
console.log('Audio pass',ref,gain,measure)