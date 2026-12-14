const fs=require('fs'),path=require('path'),crypto=require('crypto'),{spawnSync}=require('child_process')
const out=path.join(__dirname,'../out'); fs.mkdirSync(out,{recursive:true});
const executable=name=>process.env[name.toUpperCase()+'_PATH']||name
const file='Cathedral-of-Tides-4K60.mp4',dest=f=>path.join(out,f)
function run(name,args){
 const r=spawnSync(executable(name),args,{cwd:out,maxBuffer:40*1024*1024})
 if(r.error||r.status)throw Error(r.error||r.stderr.toString())
 return r
}
const probe=JSON.parse(run('ffprobe',['-v','error','-show_streams','-show_format','-of','json',file]).stdout)
const ff=(...args)=>run('ffmpeg',['-hide_banner','-nostats','-loglevel','error','-y','-threads','2','-i',file,'-filter_threads','2',...args])
const loud=ff('-loglevel','info','-vn','-af','ebur128=peak=true:framelog=verbose','-f','null','-').stderr.toString().split('Summary:').pop()
const sound=ff('-vn','-ar','48000','-ac','2','-f','f32le','-').stdout
let levels=[],power=0,pk=0
for(let i=0;i<14*48000*2;i++){
 let v=sound.readFloatLE(i*4)
 power+=v*v;pk=Math.max(pk,Math.abs(v))
 if((i+1)%24000===0){levels.push(+(10*Math.log10(power/24000)).toFixed(2));power=0}
}
const bytes=ff('-an','-vf','scale=192:108:flags=area,format=gray','-fps_mode','passthrough','-pix_fmt','gray','-f','rawvideo','-').stdout
const S=192*108,N=bytes.length/S,hashes=new Set(),mads=[]
for(let i=0;i<N;i++){
 let b=bytes.subarray(i*S,i*S+S);hashes.add(crypto.createHash('sha256').update(b).digest('hex'))
 if(i){let sum=0;for(let j=0;j<S;j++)sum+=Math.abs(bytes[i*S+j]-bytes[(i-1)*S+j]);mads.push(sum/S)}
}
const pts=JSON.parse(run('ffprobe',['-v','error','-select_streams','v','-show_packets','-show_entries','packet=pts_time','-of','json',file]).stdout).packets.map(p=>+p.pts_time).sort((a,b)=>a-b)
let motion={frames:N,distinct:hashes.size,min:Math.min(...mads),max:Math.max(...mads),peakFrame:mads.indexOf(Math.max(...mads))+1,ptsCount:pts.length,maxTimingError:Math.max(...pts.map((t,i)=>Math.abs(t-i/60)))}
const sha256=crypto.createHash('sha256').update(fs.readFileSync(dest(file))).digest('hex')
const v=probe.streams[0],a=probe.streams[1]
let report={sha256,probe,loud,motion,quarterSecondRmsDB:levels,samplePeakDB:20*Math.log10(pk)}
fs.writeFileSync(dest('verification.json'),JSON.stringify(report,null,2))
console.log(v.codec_name,v.width,v.height,v.avg_frame_rate,v.pix_fmt,v.color_space,v.color_transfer,v.color_primaries,v.duration,v.bit_rate,a.codec_name,a.sample_rate,probe.format.size,sha256,motion,loud,levels.slice(0,5),levels.slice(-5))
if(N!==840||hashes.size!==840||pts.length!==840||motion.maxTimingError>1e-6||v.codec_name!=='h264'||v.width!==3840||v.height!==2160||v.avg_frame_rate!=='60/1'||v.color_range!=='tv'||v.pix_fmt!=='yuv420p'||[v.color_space,v.color_transfer,v.color_primaries].some(c=>c!=='bt709')||a.codec_name!=='aac')throw Error('delivery check')
ff('-an','-vf',"select='eq(n,0)+eq(n,98)+eq(n,175)+eq(n,215)+eq(n,245)+eq(n,277)+eq(n,345)+eq(n,405)+eq(n,480)+eq(n,560)+eq(n,685)+eq(n,839)',scale=640:360:flags=lanczos,tile=3x4",'-frames:v','1','-q:v','2','-threads','2','contact.jpg')
ff('-an','-vf',"select='between(n,498,531)*not(mod(n-498,3))',scale=416:234,tile=3x4",'-frames:v','1','-q:v','2','-threads','2','movement.jpg')
ff('-vn','-ar','24000','-ac','1','-b:a','56k','-threads','2','listen.mp3')
