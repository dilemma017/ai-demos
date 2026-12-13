const outDir = require('path').join(__dirname, '..', 'out')
require('fs').mkdirSync(outDir, { recursive: true })
const tool = name => process.env[name.toUpperCase() + '_PATH'] || name
// Check the delivered file independently of the scene and renderer.
const {execFileSync}=require('child_process'),fs=require('fs'),p=require('path'),crypto=require('crypto')
const dir=outDir,fn=name=>p.join(dir,name)
const film=fn('Moonlit-Regatta.mp4')
const call=(name,args)=>execFileSync(tool(name),args,{windowsHide:true,maxBuffer:160*1024*1024})
const probe=JSON.parse(call('ffprobe',['-v','error','-show_streams','-show_format','-of','json',film]))
const v=probe.streams.find(x=>x.codec_type==='video'),a=probe.streams.find(x=>x.codec_type==='audio')
const report={width:v.width,height:v.height,frameRate:v.avg_frame_rate,codec:v.codec_name,pixels:v.pix_fmt,color:[v.color_space,v.color_transfer,v.color_primaries],frameCount:+v.nb_frames,duration:+v.duration,videoBitrate:+v.bit_rate,totalBitrate:+probe.format.bit_rate,bytes:+probe.format.size,audio:{codec:a.codec_name,rate:+a.sample_rate,channels:a.channels,duration:+a.duration,bitrate:+a.bit_rate},sha256:crypto.createHash('sha256').update(fs.readFileSync(film)).digest('hex')}
const opts=['-hide_banner','-v','error','-threads','2','-filter_threads','1']
function decode(args){return call('ffmpeg',[...opts,'-i',film,...args])}
const rms=require('child_process').spawnSync(tool('ffmpeg'),['-hide_banner','-threads','2','-i',film,'-vn','-af','ebur128=peak=true:framelog=verbose','-f','null','-'],{windowsHide:true})
const summary=rms.stderr.toString().split('Summary:').pop()
report.audio.LUFS=Number(summary.match(/I:\s+([-\d.]+) LUFS/)[1])
report.audio.dBTP=Number(summary.match(/Peak:\s+([-\d.]+) dBFS/)[1])
const wave=decode(['-vn','-ac','1','-ar','16000','-c:a','pcm_s16le','-f','wav','-'])
wave.writeUInt32LE(wave.length-8,4);let off=wave.indexOf('data')+4;wave.writeUInt32LE(wave.length-off-4,off);fs.writeFileSync(fn('listen.wav'),wave)
const size=320*180
const frames=decode(['-an','-vf','scale=320:180:flags=area,format=gray','-fps_mode','passthrough','-f','rawvideo','-'])
const hashes=new Set(),diff=[]
for(let f=0;f<frames.length/size;f++){
 let k=f*size,d=0
 hashes.add(crypto.createHash('sha256').update(frames.subarray(k,k+size)).digest('hex'))
 if(f){for(let j=0;j<size;j++)d+=Math.abs(frames[k+j]-frames[k+j-size]);diff.push(d/size)}
}
report.framesDecoded=frames.length/size
report.uniqueThumbnails=hashes.size
report.frameChange={min:Math.min(...diff),max:Math.max(...diff),atFrame:1+diff.indexOf(Math.max(...diff))}
const pts=JSON.parse(call('ffprobe',['-v','error','-select_streams','v','-show_packets','-show_entries','packet=pts','-of','json',film])).packets.map(z=>Number(z.pts)).sort((a,b)=>a-b)
const [num,den]=v.time_base.split('/').map(Number)
report.uniform60=pts.every((n,i)=>n*60*num===i*den)
fs.writeFileSync(fn('audit.json'),JSON.stringify(report,null,2))
console.log(report)
function sheet(name,list,w,cols,rows,pre=''){
 let filter='select='+list.map(i=>'eq(n\\,'+i+')').join('+')+','+pre+'scale='+w+':-2:flags=lanczos,tile='+cols+'x'+rows
 decode(['-an','-vf',filter,'-frames:v','1','-threads','2','-q:v','2','-y',fn(name+'.jpg')])
}
sheet('proof',[0,84,175,270,337,395,465,525,592,665,745,839],512,3,4)
sheet('motion',[498,504,510,516,522,528,534,540],408,4,2,'crop=1000:950:1500:700,')
call('ffmpeg',[...opts,'-ss','0.68','-i',film,'-an','-vf','crop=1200:700:1070:1080','-frames:v','1','-threads','2','-q:v','1','-y',fn('detail.jpg')])
if(v.width!==3840||v.height!==2160||v.codec_name!=='h264'||v.pix_fmt!=='yuv420p'||report.color.some(z=>z!=='bt709')||!report.uniform60||report.frameCount!==840||report.framesDecoded!==840||report.uniqueThumbnails!==840||Math.abs(report.audio.LUFS+30)>1||report.audio.dBTP>-2||Math.abs(report.audio.duration-14)>.025)throw Error('Review required')
