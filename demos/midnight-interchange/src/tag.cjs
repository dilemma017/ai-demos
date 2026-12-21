const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process')
const ff=process.env.FFMPEG_PATH || 'ffmpeg', probePath=process.env.FFPROBE_PATH || 'ffprobe'
const file=path.join(__dirname,'Midnight-Interchange.mp4'),tmp=path.join(__dirname,'color-check.mp4')
const options={windowsHide:true}
function inspect(p){return JSON.parse(execFileSync(probePath,['-v','error','-select_streams','v','-show_streams','-of','json',p],options)).streams[0]}
const ok=v=>v.color_space==='bt709'&&v.color_transfer==='bt709'&&v.color_primaries==='bt709'&&v.color_range==='tv'
const a=inspect(file)
if(ok(a))process.exit(0)
if(a.color_space!=='bt709'||a.color_range!=='tv'||a.codec_name!=='h264')throw Error('check source')
execFileSync(ff,['-v','error','-n','-i',file,'-map','0','-c','copy','-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0','-movflags','+faststart+write_colr','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',tmp],options)
const b=inspect(tmp)
console.log(b.color_range,b.color_space,b.color_transfer,b.color_primaries,b.nb_frames,b.duration)
if(!ok(b)||b.nb_frames!==a.nb_frames||b.duration!==a.duration)throw Error('invalid metadata')
fs.renameSync(tmp,file)
