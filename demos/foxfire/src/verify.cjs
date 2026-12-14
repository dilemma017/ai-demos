require('node:fs').mkdirSync(require('node:path').join(__dirname,'../out'),{recursive:true})
// Decode the actual delivery file. No timing repair, frame interpolation or normalization.
const {spawn,spawnSync}=require('node:child_process'),fs=require('fs'),path=require('path'),crypto=require('crypto')
const {events,take,land,end}=require('./timing.js')
const toolPath=name=>process.env[name.toUpperCase()+'_PATH']||name
const file=f=>path.join(__dirname,'../out',f)
const movie=file('Foxfire.mp4')
function call(args,tool='ffmpeg',input=null){
 let r=spawnSync(toolPath(tool),args,{input,maxBuffer:16000000,windowsHide:true})
 if(r.status)throw Error(r.stderr.toString())
 return r
}
let info=JSON.parse(call(['-v','error','-show_streams','-show_format','-of','json',movie],'ffprobe').stdout)
fs.writeFileSync(file('probe.json'),JSON.stringify(info,null,2))
let [v,a]=info.streams
console.log('Streams',v.width,v.height,v.codec_name,v.pix_fmt,v.avg_frame_rate,v.nb_frames,v.bit_rate,v.color_space,a.codec_name,a.sample_rate,a.channels,info.format.duration)
const input=['-nostdin','-hide_banner','-threads','2','-i',movie]
let level=call(input.concat(['-vn','-af','loudnorm=I=-30:TP=-3:LRA=9:print_format=json','-f','null','-'])).stderr.toString()
let loudness=JSON.parse(level.slice(level.lastIndexOf('{'),level.lastIndexOf('}')+1))
console.log(loudness)
let original=fs.readFileSync(file('score.wav')).subarray(44)
let sound=call(input.concat(['-vn','-ar','48000','-ac','2','-f','s16le','-'])).stdout
function corr(t,d){
 let xy=0,xx=0,yy=0
 for(let j=Math.round(48000*t)*4;j<Math.min(original.length,sound.length,(t+d)*192000);j+=2){
 let x=original.readInt16LE(j),y=sound.readInt16LE(j)
 xx+=x*x;xy+=x*y;yy+=y*y
 }
 return xy/Math.sqrt(xx*yy)
}
let sync=[...events.filter(e=>e.t>=0&&e.t<end-.1).map(e=>[e.t,'paw '+e.k]),[take,'jump'],[land,'bank'],[end,'wipe'],[12.14,'eye']].map(([t,id])=>({id,t,corr:corr(t,.1)}))
console.log('sync',sync.length,Math.min(...sync.map(e=>e.corr)))
call(input.concat(['-vn','-ar','24000','-ac','1','-y',file('listen.wav')]))
let shots=[
 [1,4,7,10,13,16,19,22,25,28,31,34],
 [210,216,222,230,259,306,354,380,388,393,397,404],
 [500,511,519,529,552,604,644,673,694,728,765,869]
]
let keep=new Map(),W=480,H=270,B=W*H*3
function sheet(seq,n){
 let b=Buffer.alloc(B*seq.length)
 for(let i=0;i<seq.length;i++){
 let image=keep.get(seq[i]);if(!image)throw Error('Missing '+seq[i])
 for(let y=0;y<H;y++)image.copy(b,((Math.floor(i/3)*H+y)*3+i%3)*W*3,y*W*3,(y+1)*W*3)
 }
 call(['-loglevel','error','-f','rawvideo','-s','1440x1080','-pix_fmt','rgb24','-i','-','-frames:v','1','-q:v','2','-threads','2','-y',file('motion'+n+'.jpg')],'ffmpeg',b)
}
async function inspect(){
 let p=spawn(toolPath('ffmpeg'),input.concat(['-loglevel','error','-an','-filter_threads','2','-vf','scale=480:270:in_color_matrix=bt709:flags=area','-fps_mode','passthrough','-pix_fmt','rgb24','-f','rawvideo','pipe:1']),{stdio:['ignore','pipe','inherit'],windowsHide:true})
 const exit=new Promise(resolve=>p.on('close',resolve))
 let block=Buffer.alloc(B),offset=0,count=0,prev=null,deltas=[],hashes=new Set()
 for await(let b of p.stdout){
 for(let i=0;i<b.length;){
 let n=Math.min(B-offset,b.length-i);b.copy(block,offset,i,i+n);offset+=n;i+=n
 if(offset!==B)continue
 if(prev){
 let diff=0
 for(let j=0;j<B;j+=4)diff+=Math.abs(prev[j]-block[j])
 deltas.push(diff*4/B)
 }
 hashes.add(crypto.createHash('sha256').update(block).digest('hex'))
 if(shots.some(row=>row.includes(count)))keep.set(count,block)
 count++
 prev=block;block=Buffer.allocUnsafe(B);offset=0
 }
 }
 if(await exit)throw Error('decode failure')
 shots.forEach(sheet)
 const summary={frames:count,unique480:hashes.size,minMeanDelta:Math.min(...deltas),maxMeanDelta:Math.max(...deltas),audioSamples:sound.length/4,audioCorr:corr(0,14.5),loudness,shots,sync,sha256:crypto.createHash('sha256').update(fs.readFileSync(movie)).digest('hex')}
 fs.writeFileSync(file('verification.json'),JSON.stringify(summary,null,2))
 console.log('verified',count,hashes.size,summary.minMeanDelta,summary.audioCorr,summary.sha256)
 if(v.width!==3840||v.height!==2160||v.avg_frame_rate!=='60/1'||v.codec_name!=='h264'||v.pix_fmt!=='yuv420p'||v.color_space!=='bt709'||v.color_primaries!=='bt709'||v.color_transfer!=='bt709'||v.color_range!=='tv'||count!==870||hashes.size!==870||Math.abs(+loudness.input_i+30)>1||summary.audioCorr<.95)throw Error('Delivery gate')
}
inspect().catch(e=>{console.error(e);process.exitCode=1})
