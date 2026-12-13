// Decode delivery, inspect frame timing and reduced frame fingerprints. Source is never overwritten.
const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto')
const file=n=>path.join(__dirname,'..','out',n)
const ff={ffmpeg:process.env.FFMPEG_PATH||'ffmpeg',ffprobe:process.env.FFPROBE_PATH||'ffprobe'}
const movie=file('Inkstorm.mp4')
function run(exe,args){
 const r=cp.spawnSync(ff[exe],args,{windowsHide:true,maxBuffer:64000000})
 if(r.status!==0)throw Error(String(r.stderr))
 return r
}
function decode(...args){return run('ffmpeg',['-hide_banner','-y','-threads','2','-filter_threads','2','-i',movie,...args])}
const data=JSON.parse(run('ffprobe',['-v','error','-show_streams','-show_format','-of','json',movie]).stdout)
const v=data.streams.find(s=>s.codec_type==='video')
const a=data.streams.find(s=>s.codec_type==='audio')
const stamps=JSON.parse(run('ffprobe',['-v','error','-select_streams','v','-show_entries','packet=pts_time','-of','json',movie]).stdout).packets.map(p=>Number(p.pts_time)).sort((a,b)=>a-b)
let maxErr=Math.max(...stamps.map((t,i)=>Math.abs(i/60-t)))
let sound=String(decode('-vn','-af','ebur128=peak=true:framelog=verbose','-f','null','-').stderr).split('Summary:').pop()
decode('-vn','-ac','1','-ar','16000',file('listen.wav'))
let audio=fs.readFileSync(file('listen.wav'))
let pcm=audio.subarray(audio.indexOf('data')+8)
// Compare mono downmix after identical resampling. A/V timing is checked against the
// synthesized source at the beginning, halfway and near the end, covering +/- 250 ms.
let ref=run('ffmpeg',['-v','error','-i',file('score.wav'),'-ac','1','-ar','16000','-f','s16le','-']).stdout
let sync=[.65,5.6,9.08,11.24].map(t=>{
 let offset=Math.round(t*16000),best=-Infinity,lag
 for(let d=-4000;d<=4000;d++){
 let a=0,b=0,c=0
 for(let j=offset-1600;j<offset+3200;j+=8){
 let x=ref.readInt16LE(2*j),y=pcm.readInt16LE(2*(j+d))
 a+=x*x;b+=x*y;c+=y*y
 }
 let rho=b/Math.sqrt(a*c)
 if(rho>best){best=rho;lag=d}
 }
 return {t,lagMs:lag/16,correlation:+best.toFixed(5)}
})
let levels=[]
for(let j=0;j<120;j++){
 let p=0;for(let i=0;i<1600;i++)p+=(pcm.readInt16LE(3200*j+2*i)/32768)**2
 levels.push(+(10*Math.log10(p/1600)).toFixed(1))
}
let selected=[13,53,92,165,227,228,297,355,408,461,505,544,562,616,671,695]
const filters=[
 '[0:v]split=4[gray][sheet][action][crop]',
 '[gray]scale=256:144:flags=area,format=gray[scan]',
 "[sheet]select='"+selected.map(i=>'eq(n,'+i+')').join('+')+"',scale=480:270:flags=lanczos,tile=4x4[s]",
 "[action]select='between(n,537,570)*not(mod(n-537,3))',scale=384:216:flags=lanczos,tile=4x3[m]",
 "[crop]select='eq(n,376)',crop=1520:880:1740:440[d]"
].join(';')
const jpg=(id,name)=>['-map','['+id+']','-threads','1','-frames:v','1','-update','1','-q:v','2',file(name+'.jpg')]
let frames=decode('-v','error','-filter_complex_threads','1','-filter_complex',filters,
 '-map','[scan]','-threads','1','-fps_mode','passthrough','-f','rawvideo','pipe:1',
 ...jpg('s','filmstrip'),...jpg('m','motion'),...jpg('d','detail')).stdout
let diffs=[],ids=new Set(),size=256*144
for(let k=0;k<frames.length;k+=size){
 let x=frames.subarray(k,k+size);ids.add(crypto.createHash('sha256').update(x).digest('hex'))
 if(k===0)continue
 let d=0;for(let j=0;j<size;j++)d+=Math.abs(x[j]-frames[k-size+j])
 diffs.push(+(d/size).toFixed(3))
}
const out={name:path.basename(movie),duration:data.format.duration,bytes:+data.format.size,bps:+data.format.bit_rate,video:[v.codec_name,v.width,v.height,v.pix_fmt,v.color_space,v.color_primaries,v.color_transfer,v.avg_frame_rate,v.nb_frames,v.bit_rate],audio:[a.codec_name,a.sample_rate,a.channels,a.bit_rate],sha256:crypto.createHash('sha256').update(fs.readFileSync(movie)).digest('hex'),sync,maxErr,ptsCount:stamps.length,decoded:frames.length/size,distinctAt256:ids.size,deltaMin:Math.min(...diffs),deltaMax:Math.max(...diffs),maxAt:(diffs.indexOf(Math.max(...diffs))+1)/60,sound,selected,levels,diffs}
fs.writeFileSync(file('verification.json'),JSON.stringify(out,null,2))
console.log({...out,diffs:undefined,levels:undefined})
if(v.width!==3840||v.height!==2160||v.avg_frame_rate!=='60/1'||v.pix_fmt!=='yuv420p'||[v.color_space,v.color_primaries,v.color_transfer].some(x=>x!=='bt709')||v.codec_name!=='h264'||ids.size!==720||maxErr>1e-6||stamps.length!==720)throw Error('Delivery check failed')
