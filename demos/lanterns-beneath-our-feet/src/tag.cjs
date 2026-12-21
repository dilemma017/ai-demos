// Set all three BT.709 VUI fields in the encoded H.264 stream without re-encoding.
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const tools={ffmpeg:process.env.FFMPEG_PATH || 'ffmpeg',ffprobe:process.env.FFPROBE_PATH || 'ffprobe'};
const movie=path.join(__dirname,'Lanterns-Beneath-Our-Feet.mp4'),out=path.join(__dirname,'verified-tmp.mp4');
function run(app,args){let r=spawnSync(tools[app],args);if(r.error)throw r.error;if(r.status!==0)throw Error(String(r.stderr));return r.stdout.toString()}
run('ffmpeg',['-v','error','-threads','1','-i',movie,'-map','0','-c','copy','-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-movflags','+faststart+write_colr','-y',out]);
let info=JSON.parse(run('ffprobe',['-v','error','-show_entries','stream=codec_name,nb_frames,duration,color_space,color_transfer,color_primaries','-of','json',out])).streams;
console.log(info);
let [v,a]=info;
if(v.nb_frames!=='960'||v.color_primaries!=='bt709'||v.color_transfer!=='bt709'||v.color_space!=='bt709'||+v.duration!==16||a.codec_name!=='aac'||+a.duration!==16)throw Error('Metadata validation failed');
fs.renameSync(out,movie);
