const fs=require('fs'),p=require('path'),{spawnSync}=require('child_process');

const movie='Palace-of-Sand.mp4';
const exists=f=>fs.existsSync(p.join(__dirname,f));
function start(cmd,args,report=false){
 let r=spawnSync(cmd,args,{cwd:__dirname,stdio:report?'pipe':'inherit',encoding:'utf8'});if(r.status!==0)throw Error(cmd+' failed: '+(r.stderr||r.status));return r.stdout
}
function ff(args){start('ffmpeg',['-hide_banner','-loglevel','error','-n','-threads','2',...args])}
function frames(f){
 const out=JSON.parse(start('ffprobe',['-v','error','-select_streams','v','-show_entries','stream=nb_frames,avg_frame_rate,width,height','-of','json',f],true)).streams[0];
 if(out.avg_frame_rate!=='60/1'||out.width!==3840||out.height!==2160)throw Error(f);
 return +out.nb_frames
}
if(exists(movie))throw Error('Preserve the previous final before a new export');
if(exists('initial-488.mp4')&&!exists('part-0.mp4'))ff(['-i','initial-488.mp4','-map','0:v','-c:v','copy','part-0.mp4']);
let n=0,files=[];
while(n<840){
 let f='part-'+n+'.mp4';
 if(!exists(f))start(process.execPath,['run.cjs','part',String(n),String(Math.min(176,840-n))]);
 let got=frames(f);if(!(got>0&&n+got<=840))throw Error('Invalid segment: '+f);
 files.push("file '"+f+"'\nduration "+(got/60).toFixed(9));n+=got
}
fs.writeFileSync(p.join(__dirname,'segments.txt'),files.join('\n')+'\n');
ff(['-f','concat','-safe','1','-i','segments.txt','-i','score.wav','-map','0:v','-map','1:a','-c:v','copy','-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-c:a','aac','-b:a','256k','-movflags','+faststart',movie]);
if(frames(movie)!==840)throw Error('Check frame count');
console.log('Complete 840 frames');
