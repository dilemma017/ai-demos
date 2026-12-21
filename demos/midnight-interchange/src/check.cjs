// Check the finished film in this directory.
const fs=require('fs'),{execFileSync}=require('child_process'),path=require('path'),crypto=require('crypto')
const at=x=>path.join(__dirname,x)
const ff=process.env.FFMPEG_PATH || 'ffmpeg', probePath=process.env.FFPROBE_PATH || 'ffprobe'
const file=at('Midnight-Interchange.mp4'), options={windowsHide:true,maxBuffer:64000000}
function run(args){return execFileSync(ff,['-hide_banner','-loglevel','error','-xerror','-threads','2','-filter_threads','2','-i',file,...args],options)}
const probe=JSON.parse(execFileSync(probePath,['-v','error','-show_format','-show_streams','-of','json',file],options))
const v=probe.streams[0],a=probe.streams[1]
const times=JSON.parse(execFileSync(probePath,['-v','error','-select_streams','v','-show_entries','packet=pts_time','-of','json',file],options)).packets.map(z=>+z.pts_time).sort((a,b)=>a-b)
const cadence=Math.max(...times.map((t,i)=>Math.abs(t-i/60)))
const pix=run(['-vf','scale=256:144:flags=area','-an','-f','rawvideo','-pix_fmt','gray','-'])
const size=256*144, len=pix.length/size
let change=[],lum=[],unique=new Set()
for(let i=0;i<len;i++){
 let diff=0,y=0
 for(let j=i*size;j<(i+1)*size;j++){
 y+=pix[j];if(i)diff+=Math.abs(pix[j]-pix[j-size])
 }
 unique.add(crypto.createHash('sha256').update(pix.subarray(i*size,(i+1)*size)).digest('hex'))
 if(i)change.push([diff/size,i]);lum.push(y/size)
}
change.sort((a,b)=>a[0]-b[0])
const stats={sha256:crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),bytes:probe.format.size,duration:probe.format.duration,codec:v.codec_name,width:v.width,height:v.height,fps:v.avg_frame_rate,pix_fmt:v.pix_fmt,color_space:v.color_space,color_transfer:v.color_transfer,color_primaries:v.color_primaries,bitrate:v.bit_rate,audio:a.codec_name,hz:a.sample_rate,channels:a.channels,audioRate:a.bit_rate,audioLength:a.duration,frames:len,timestamps:times.length,maxErrorSec:cadence,uniquePreviews:unique.size,luma:[Math.min(...lum),Math.max(...lum)],leastChange:change[0],largestChanges:change.slice(-5)}
console.log(stats)
const loud=require('child_process').spawnSync(ff,['-hide_banner','-nostats','-threads','2','-i',file,'-vn','-af','ebur128=peak=true:framelog=verbose','-f','null','-'],options)
if(loud.status)throw Error('audio analysis')
const report=loud.stderr.toString().split('Summary:').at(-1)
console.log(report);fs.writeFileSync(at('audio.txt'),report)
fs.writeFileSync(at('check.json'),JSON.stringify(stats,null,2))
run(['-an','-vf','select=not(mod(n\\,30)),scale=384:216:flags=lanczos,tile=5x6','-frames:v','1','-q:v','2','-threads','2','-y',at('sequence.jpg')])
run(['-an','-vf','select=eq(n\\,49)+eq(n\\,305)+eq(n\\,417)+eq(n\\,516)+eq(n\\,777)+eq(n\\,897),scale=1280:720:flags=lanczos','-fps_mode','passthrough','-q:v','2','-threads','2','-y',at('inspect%d.jpg')])
run(['-vn','-ac','1','-ar','24000','-c:a','libmp3lame','-b:a','64k','-y',at('listen.mp3')])
if(len!==900||unique.size!==900||times.length!==900||cadence>1e-6||v.width!==3840||v.height!==2160||v.avg_frame_rate!=='60/1'||v.codec_name!=='h264'||v.pix_fmt!=='yuv420p'||[v.color_space,v.color_transfer,v.color_primaries].some(c=>c!=='bt709')||a.codec_name!=='aac')throw Error('Check measurements')
