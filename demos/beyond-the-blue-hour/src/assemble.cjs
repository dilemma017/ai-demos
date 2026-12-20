// Resume on the first frame not yet covered by a validated local segment.
const fs=require('fs'),path=require('path'),{spawnSync}=require('child_process');
const local=n=>path.join(__dirname,n);
const ffmpeg=process.env.FFMPEG_PATH || 'ffmpeg', ffprobe=process.env.FFPROBE_PATH || 'ffprobe';
const movie=local('Beyond-the-Blue-Hour.mp4');
function ff(args){let r=spawnSync(ffmpeg,['-loglevel','error','-y','-threads','2',...args],{stdio:'inherit'});if(r.status!==0)throw Error('ffmpeg '+r.status)}
function length(file){
 if(!fs.existsSync(file))return 0;
 const r=spawnSync(ffprobe,['-loglevel','error','-show_entries','stream=codec_name,avg_frame_rate,nb_frames,width,height','-select_streams','v','-of','json',file]);
 if(r.status!==0)return 0;
 const v=JSON.parse(r.stdout).streams[0];
 return v && v.codec_name==='h264' && v.width===3840 && v.height===2160 && v.avg_frame_rate==='60/1'?Number(v.nb_frames):0
}
if(!fs.existsSync(local('score.wav')))throw Error('Generate the soundtrack first with npm run score');
if(fs.existsSync(movie))throw Error('Existing delivery file');
const clips=[];
for(let start=0;start<840;){
 const file='video-'+start+'.mp4',out=local(file),temp=local('work-'+start+'.mp4');
 let count=length(out);
 const end=Math.min(840,start+(start===0?490:70));
 if(!count){
  if(fs.existsSync(out))throw Error('Invalid segment: '+file);
  for(let tries=0;tries<3&&!count;tries++){
   console.log('Rendering',start,'through',end-1);
   const p=spawnSync(process.execPath,[local('render.cjs'),'segment',start,end],{stdio:'inherit'});
   count=length(temp);
   if(p.status===0&&count===end-start){fs.renameSync(temp,out);break}
   count=0;if(!p.status)throw Error('Invalid segment after successful render')
  }
 }
 if(count!==end-start||start+count>840)throw Error('Invalid length '+count);
 clips.push("file '"+file+"'\nduration "+(count/60).toFixed(9));start+=count;
 console.log('Complete',start,'of 840')
}
fs.writeFileSync(local('segments.txt'),clips.join('\n')+'\n');
ff(['-f','concat','-safe','1','-i',local('segments.txt'),'-i',local('score.wav'),'-map','0:v:0','-map','1:a:0','-c:v','copy','-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-c:a','aac','-b:a','256k','-movflags','+faststart',movie]);
if(length(movie)!==840)throw Error('Check joined file');
console.log('Complete MP4, 840 frames');
