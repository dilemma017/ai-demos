// Lossless H.264 VUI tagging for builds that keep only the matrix on encode.
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');

const movie='The-Great-Escape.mp4',tmp='scratch/tagged.mp4';
function run(name,args){return execFileSync(name,args,{cwd:__dirname,encoding:'utf8'})}
function probe(name){return JSON.parse(run('ffprobe',['-v','error','-show_streams','-of','json',name])).streams}
function tags(v){return ['color_space','color_transfer','color_primaries'].every(key=>v[key]==='bt709')}
let [v,a]=probe(movie);
if(!tags(v)){
 run('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',movie,'-map','0','-c','copy','-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-movflags','+faststart+write_colr',tmp]);
 let [video,audio]=probe(tmp);
 if(!tags(video)||video.nb_frames!==v.nb_frames||video.duration!==v.duration||audio.nb_frames!==a.nb_frames||audio.duration!==a.duration)throw Error('metadata or stream count mismatch');
 fs.renameSync(path.join(__dirname,tmp),path.join(__dirname,movie))
}
console.log('BT.709 verified')
