const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto');
const at=n=>path.resolve(__dirname,n);
const movie=at('Redline-Mirage-4K60.mp4');
function run(tool,args){
 let r=cp.spawnSync(tool,args,{windowsHide:true,maxBuffer:64000000});
 if(r.status)throw Error(r.stderr.toString());return r
}
const meta=JSON.parse(run('ffprobe',['-v','error','-show_format','-show_streams','-of','json',movie]).stdout);
const vid=meta.streams.find(st=>st.codec_type==='video'),aud=meta.streams.find(st=>st.codec_type==='audio');
const base=['-hide_banner','-threads','2','-filter_threads','2','-i',movie];
const loud=run('ffmpeg',[...base,'-vn','-af','ebur128=peak=true','-f','null','-']).stderr.toString().split('Summary:').pop();
const measure=(re)=>Number(loud.match(re)[1]);
const LUFS=measure(/I:\s*([-\d.]+)/),dBTP=measure(/Peak:\s*([-\d.]+)/);
const checkpoints=[0,24,90,110,156,214,278,304,339,385,407,470,512,555,599,645,660,691,732,839];
const cine=run('ffmpeg',[...base,'-an','-v','error','-vf','scale=224:126:flags=area,format=gray','-pix_fmt','gray','-threads','2','-c:v','rawvideo','-f','rawvideo','pipe:1']);
if(cine.stderr.length)throw Error(cine.stderr.toString());
const L=224*126,frames=cine.stdout.length/L,diffs=[];
for(let i=1;i<frames;i++){
 let n=0;for(let j=i*L;j<(i+1)*L;j++)n+=Math.abs(cine.stdout[j]-cine.stdout[j-L]);
 diffs.push(n/L)
}
const inspect=checkpoints.map(i=> 'eq(n\\,'+i+')').join('+');
run('ffmpeg',[...base,'-v','error','-vf','select='+inspect+',scale=480:270:flags=lanczos,tile=4x5','-frames:v','1','-threads','2','-q:v','2','-y',at('contact.jpg')]);
run('ffmpeg',[...base,'-v','error','-vf','select=between(n\\,334\\,339),scale=480:270:flags=lanczos,tile=3x2','-frames:v','1','-threads','2','-q:v','2','-y',at('motion.jpg')]);
const check={frames,minFrameMAD:Math.min(...diffs),repeatedPairs:diffs.filter(d=>d===0).length,
cuts:diffs.map((d,i)=>[d,i+1]).sort((a,b)=>b[0]-a[0]).slice(0,7),LUFS,dBTP,contactFrames:checkpoints,sha256:crypto.createHash('sha256').update(fs.readFileSync(movie)).digest('hex')};
console.log(vid.width,vid.height,vid.codec_name,vid.r_frame_rate,vid.pix_fmt,vid.color_space,vid.bit_rate,aud.codec_name,aud.sample_rate,meta.format.size,meta.format.duration,check);
fs.writeFileSync(at('check.json'),JSON.stringify({check,meta},null,2));
if(frames!==840||check.repeatedPairs||vid.width!==3840||vid.height!==2160||vid.avg_frame_rate!=='60/1'||vid.pix_fmt!=='yuv420p'||vid.color_space!=='bt709'||vid.color_transfer!=='bt709'||vid.color_primaries!=='bt709'||vid.codec_name!=='h264'||aud.codec_name!=='aac'||Math.abs(LUFS+30)>1||dBTP>-7||Math.abs(+aud.duration-14)>.05)throw Error('Review results');

