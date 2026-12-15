const fs=require('fs'),path=require('path'),{execFileSync:exec}=require('child_process')
const outputDir=path.join(__dirname,'..','out')
fs.mkdirSync(outputDir,{recursive:true})
const ffmpeg=process.env.FFMPEG_PATH || 'ffmpeg', ffprobe=process.env.FFPROBE_PATH || 'ffprobe'
const file=path.join(outputDir,'The Glass Orchard.mp4'),temp=path.join(outputDir,'tagging.tmp.mp4')
exec(ffmpeg,['-hide_banner','-v','error','-n','-i',file,'-map','0','-c','copy','-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1','-color_primaries:v','bt709','-color_trc:v','bt709','-colorspace:v','bt709','-movflags','+faststart+write_colr',temp])
const report=JSON.parse(exec(ffprobe,['-v','error','-show_streams','-of','json',temp]))
const [v,a]=report.streams
console.log(v.color_space,v.color_transfer,v.color_primaries,v.nb_frames,a.nb_frames)
if(v.color_space!=='bt709'||v.color_primaries!=='bt709'||v.color_transfer!=='bt709'||v.nb_frames!=='720'||a.nb_frames!=='564')throw Error('metadata')
fs.renameSync(temp,file)
