const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto')
const P=s=>path.join(__dirname,s),movie=P('Ravine-Express-4K60.mp4')
function run(exe,args,input){let res=cp.spawnSync(exe,args,{input,windowsHide:true,maxBuffer:160*1024*1024})
if(res.error)throw res.error;if(res.status!==0)throw Error(res.stderr.toString().slice(-1800))
return res}
let m=JSON.parse(run('ffprobe',['-v','error','-show_streams','-show_format','-of','json',movie]).stdout.toString())
let v=m.streams.find(x=>x.codec_type==='video'),a=m.streams.find(x=>x.codec_type==='audio')
console.log(v.codec_name,v.width,v.height,v.avg_frame_rate,v.nb_frames,v.pix_fmt,v.bit_rate,v.color_space,v.color_transfer,v.color_primaries,a.codec_name,a.sample_rate,a.channels,m.format.duration,m.format.size)
if(v.width!==3840||v.height!==2160||v.nb_frames!=='840'||v.avg_frame_rate!=='60/1'||v.pix_fmt!=='yuv420p'||[v.color_space,v.color_transfer,v.color_primaries].some(c=>c!=='bt709')||v.codec_name!=='h264'||a.channels!==2)throw Error('stream mismatch')
const prefix=['-hide_banner','-y','-threads','3','-filter_threads','2']
let audio=run('ffmpeg',[...prefix,'-i',movie,'-vn','-af','ebur128=peak=true','-f','null','-']).stderr.toString().split('Summary:').pop().split('[out#')[0]
console.log(audio)
run('ffmpeg',[...prefix,'-i',movie,'-vn','-af','volume=11dB','-ar','16000','-ac','1',P('listen.wav')])
let pics=[0,68,124,167,168,242,300,340,370,392,405,410,421,432,439,443,454,470,510,559,599,624,677,708,751,778,800,819,831,839]
let r=run('ffmpeg',[...prefix,'-loglevel','error','-xerror','-i',movie,'-an','-vf','scale=320:180:flags=area,format=rgb24','-threads','2','-f','rawvideo','pipe:1'])
let n=320*180*3,b=r.stdout,diffs=[],checks=new Set(),frames=[]
if(b.length!==n*840)throw Error('unexpected frame count '+b.length/n)
for(let i=0;i<840;i++){
let f=b.subarray(n*i,n*(i+1));checks.add(crypto.createHash('sha256').update(f).digest('hex'))
if(pics.includes(i))frames.push(f)
if(!i)continue
let sum=0;for(let j=0;j<n;j+=3)sum+=Math.abs(b[n*i+j]-b[n*(i-1)+j])
diffs.push([i,sum*3/n])
}
let sorted=diffs.slice().sort((a,b)=>a[1]-b[1])
console.log('distinct',checks.size,'lowest change',sorted[0],'highest',sorted.slice(-4))
run('ffmpeg',[...prefix,'-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','320x180','-i','pipe:0','-vf','tile=5x6','-frames:v','1','-q:v','2','-threads','2',P('story.jpg')],Buffer.concat(frames))
for(let f of [58,365,485,637,836])run('ffmpeg',[...prefix,'-loglevel','error','-ss',String(f/60),'-i',movie,'-vf','scale=1280:720','-frames:v','1','-threads','2','-q:v','2',P('check'+f+'.jpg')])
let report={video:v,audio:a,container:m.format,loudness:audio,uniqueThumbnails:checks.size,contactSheetFrameNumbers:pics,changeRange:[sorted[0],sorted.at(-1)],sha256:crypto.createHash('sha256').update(fs.readFileSync(movie)).digest('hex')}
fs.writeFileSync(P('verification.json'),JSON.stringify(report,null,2))
console.log(report.sha256)
