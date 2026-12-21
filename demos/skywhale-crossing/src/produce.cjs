// Checkpointed production. Restart only a missing range. Every segment is closed at both ends.
const fs=require('fs'),path=require('path'),cp=require('child_process');
const file=s=>path.join(__dirname,s);
const movie=file('Skywhale-Crossing.mp4');
function run(exe,args){
 const r=cp.spawnSync(exe,args,{stdio:'inherit',windowsHide:true});if(r.status!==0)throw Error(exe+' '+r.status)
}
function frames(f){
 if(!fs.existsSync(f))return 0;
 const r=cp.spawnSync(process.env.FFPROBE_PATH || 'ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=nb_frames','-of','csv=p=0',f],{windowsHide:true});
 return Number(String(r.stdout).trim())||0
}
if(fs.existsSync(movie))throw Error('Output already exists');
const entries=[];
function section(start,count){
 const name='video-'+start+'.mp4',video=file(name);
 if(!start&&frames(file('source-510.mp4'))===510&&count===510&&!fs.existsSync(video))
 run(process.env.FFMPEG_PATH || 'ffmpeg',['-v','error','-n','-i',file('source-510.mp4'),'-map','0:v:0','-c:v','copy',video]);
 if(process.argv.includes('--mux-only')&&frames(video)!==count)throw Error('Missing segment '+name);
 for(let attempt=0;attempt<2&&frames(video)!==count;attempt++){
 if(fs.existsSync(video))fs.renameSync(video,file('partial-'+start+'-'+Date.now()+'.mp4'));
 const r=cp.spawnSync(process.execPath,[file('render.cjs'),'final',String(start),String(count),name],{stdio:'inherit',windowsHide:true});
 if(r.status)console.warn('Segment returned '+r.status);
 }
 if(frames(video)!==count)throw Error('Incomplete '+start);
 entries.push("file '"+name+"'\nduration "+(count/60).toFixed(6));console.log('Verified range',start,start+count-1)
}
if(frames(file('source-510.mp4'))===510)section(0,510);
else for(let i=0;i<510;i+=102)section(i,102);
for(let i=510;i<840;i+=110)section(i,110);
fs.writeFileSync(file('segments.txt'),entries.join('\n')+'\n');
run(process.env.FFMPEG_PATH || 'ffmpeg',['-loglevel','warning','-n','-f','concat','-safe','1','-i',file('segments.txt'),'-i',file('score.wav'),'-map','0:v','-map','1:a','-c:v','copy','-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-c:a','aac','-b:a','256k','-threads','2','-movflags','+faststart',movie]);
if(frames(movie)!==840)throw Error('Frame count mismatch');
console.log('Complete',movie)

