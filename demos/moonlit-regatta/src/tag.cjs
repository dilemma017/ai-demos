const outDir = require('path').join(__dirname, '..', 'out')
require('fs').mkdirSync(outDir, { recursive: true })
const tool = name => process.env[name.toUpperCase() + '_PATH'] || name
// Set the Rec.709 VUI explicitly. No change to coded pictures or sound.
const fs=require('fs'),p=require('path'),cp=require('child_process')

const file=p.join(outDir,'Moonlit-Regatta.mp4'),temp=p.join(outDir,'Moonlit-Regatta.checked.mp4')
const call=(name,args)=>cp.execFileSync(tool(name),args,{windowsHide:true})
const probe=f=>JSON.parse(call('ffprobe',['-v','error','-show_streams','-of','json',f])).streams
const original=probe(file)
if(original[0].width!==3840||original[0].nb_frames!=='840'||original[0].color_space!=='bt709'||original[1].codec_name!=='aac')throw Error('Unexpected original')
call('ffmpeg',['-hide_banner','-v','error','-n','-i',file,'-map','0','-c','copy','-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0','-movflags','+faststart',temp])
const streams=probe(temp),v=streams[0]
if(streams.length!==2||streams.some((z,i)=>z.nb_frames!==original[i].nb_frames||z.duration!==original[i].duration)||[v.color_primaries,v.color_transfer,v.color_space].some(z=>z!=='bt709'))throw Error('Unexpected output')
console.log(v.color_space,v.color_primaries,v.color_transfer,v.nb_frames,streams[1].duration)
fs.renameSync(temp,file)
