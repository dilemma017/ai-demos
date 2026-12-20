// Decode and inspect the local delivery file. No network or browser access.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),{spawnSync}=require('child_process');
const dir=__dirname, local=n=>path.join(dir,n);
const programs={ffmpeg:process.env.FFMPEG_PATH||'ffmpeg',ffprobe:process.env.FFPROBE_PATH||'ffprobe'};
const movie=process.argv[2] ? path.resolve(process.argv[2]) : local('Beyond-the-Blue-Hour.mp4');
function run(app,params) {
 const result=spawnSync(programs[app],params,{maxBuffer:48*1024*1024});
 if(result.error)throw result.error;
 if(result.status!==0)throw Error(result.stderr.toString().slice(-1024));
 return result
}
function ff(...params){return run('ffmpeg',['-hide_banner','-y','-threads','2','-filter_threads','2','-filter_complex_threads','2','-i',movie,...params])}
const meta=JSON.parse(run('ffprobe',['-v','error','-show_entries','stream=codec_name,profile,pix_fmt,color_range,color_space,color_transfer,color_primaries,width,height,r_frame_rate,avg_frame_rate,nb_frames,duration,bit_rate,start_time,sample_rate,channels:format=duration,size,bit_rate','-of','json',movie]).stdout);
const [v,a]=meta.streams;
console.log(meta);
if(+v.duration!==14||a.channels!==2||+a.sample_rate!==48000||v.color_range!=='tv'||v.width!==3840||v.height!==2160||v.avg_frame_rate!=='60/1'||+v.nb_frames!==840||v.codec_name!=='h264'||v.pix_fmt!=='yuv420p'||v.color_space!=='bt709'||v.color_primaries!=='bt709'||v.color_transfer!=='bt709'||a.codec_name!=='aac'||+a.duration!==14)throw Error('delivery mismatch');
const report=ff('-vn','-af','ebur128=peak=true','-f','null','-').stderr.toString();
const summary=report.split('Summary:').pop().split('[out#')[0].trim();
console.log(summary);
const timestamps=[0,60,144,195,251,318,384,420,469,508,556,591,628,680,756,839];
const select=timestamps.map(t=>'eq(n\\,'+t+')').join('+');
const graph='[0:v]split=3[v1][v2][v3];[v1]select='+select+',scale=512:288:flags=lanczos,tile=4x4[sheet];[v2]select=eq(n\\,803),scale=1600:900:flags=lanczos[still];[v3]scale=320:180:flags=area,format=gray[diff]';
const frames=ff('-loglevel','error','-filter_complex',graph,'-map','[sheet]','-frames:v','1','-threads','2',local('sequence.png'),'-map','[still]','-frames:v','1','-threads','2',local('preview.png'),'-map','[diff]','-threads','2','-fps_mode','passthrough','-pix_fmt','gray','-f','rawvideo','-').stdout;
const delta=[],size=320*180;
for(let start=size;start<frames.length;start+=size){
 let change=0;for(let i=start;i<start+size;i++)change+=Math.abs(frames[i]-frames[i-size]);
 delta.push(change/size)
}
const motion={decoded:frames.length/size,identicalNeighbors:delta.filter(x=>x===0).length,min:Math.min(...delta),max:Math.max(...delta),perSecond:[]};
for(let i=0;i<14;i++){const section=delta.slice(i*60,i*60+60);motion.perSecond.push(+(section.reduce((s,n)=>s+n,0)/section.length).toFixed(4))}
motion.joins=[490,560,630,700,770].map(i=>({frame:i,prev:delta[i-2],first:delta[i-1],next:delta[i]}));
const times=JSON.parse(run('ffprobe',['-v','error','-select_streams','v','-show_packets','-show_entries','packet=pts_time','-of','json',movie]).stdout).packets.map(v=>+v.pts_time).sort((a,b)=>a-b);
motion.timeErrors=times.filter((t,i)=>Math.abs(t-i/60)>.000001).length;
if(times.length!==840||motion.timeErrors)throw Error('timing discontinuity');
console.log(motion);
ff('-loglevel','error','-vn','-af','volume=9dB','-ac','1','-ar','16000','-c:a','pcm_s16le',local('listen-check.wav'));
const sha256=crypto.createHash('sha256').update(fs.readFileSync(movie)).digest('hex');
fs.writeFileSync(local('validation.json'),JSON.stringify({sha256,meta,summary,timestamps,motion},null,2));
if(motion.decoded!==840||motion.identicalNeighbors)throw Error('frame check failed');
