const cp=require('child_process'),path=require('path'),fs=require('fs');
const at=n=>path.resolve(__dirname,n);
const movie=at('Redline-Mirage.mp4'),tmp=at('Redline-Mirage-4K60.mp4');
function tags(file){
const info=JSON.parse(cp.execFileSync('ffprobe',['-v','error','-show_streams','-of','json',file],{windowsHide:true}));
const [v,a]=info.streams;
if(v.nb_frames!=='840'||v.avg_frame_rate!=='60/1'||+a.duration!==14)throw Error('timing');
console.log(v.color_space,v.color_primaries,v.color_transfer);
return [v.color_space,v.color_primaries,v.color_transfer].every(x=>x==='bt709')
}
tags(movie);{
cp.execFileSync('ffmpeg',['-n','-loglevel','error','-i',movie,'-map','0','-c','copy','-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1','-movflags','+faststart+write_colr','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-threads','2',tmp],{windowsHide:true,stdio:'inherit'});
if(!tags(tmp))throw Error('colour metadata');

}
