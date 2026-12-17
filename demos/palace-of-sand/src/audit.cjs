const fs=require('fs'),path=require('path'), {spawnSync}=require('child_process');

const file=path.join(__dirname,'Palace-of-Sand.mp4');
function run(app,args){
 const r=spawnSync(app,args,{cwd:__dirname,encoding:'utf8',maxBuffer:24e6});
 if(r.status!==0)throw Error(r.stderr||r.error);return r
}
const p=JSON.parse(run('ffprobe',['-v','error','-show_entries','stream=codec_name,width,height,avg_frame_rate,r_frame_rate,nb_frames,duration,pix_fmt,color_space,color_transfer,color_primaries,bit_rate,channels,sample_rate:format=duration,size,bit_rate','-of','json',file]).stdout);
const v=p.streams[0];
if(v.width!==3840||v.height!==2160||v.avg_frame_rate!=='60/1'||+v.nb_frames!==840||v.pix_fmt!=='yuv420p'||v.codec_name!=='h264'||[v.color_space,v.color_primaries,v.color_transfer].some(s=>s!=='bt709')||p.streams[1].codec_name!=='aac')throw Error('Incorrect stream parameters');
const loud=run('ffmpeg',['-hide_banner','-nostats','-y','-threads','2','-i',file,'-vn','-af','ebur128=peak=true:framelog=verbose','-f','null','-','-map','0:a','-ac','1','-ar','24000','-b:a','56k','-threads','1','listen.mp3']).stderr.split('Summary:').pop();
const picks=[0,48,122,205,273,367,470,510,568,604,644,673,703,738,770,839];
const stills=picks.map(n=>'eq(n\\,'+n+')').join('+');
const result=run('ffmpeg',['-v','error','-xerror','-y','-threads','2','-i',file,'-filter_complex_threads','2','-filter_complex','[0:v]split=5[small][still][view][detail][join];[small]scale=320:180,format=gray[hash];[still]select='+stills+',scale=480:270,tile=4x4[sheet];[view]select=eq(n\\,482),scale=1920:1080[poster];[detail]select=between(n\\,678\\,683),crop=620:342:2400:550,tile=2x3[cut];[join]select=between(n\\,486\\,489)+between(n\\,662\\,665),scale=448:252,tile=4x2[seams]','-map','[seams]','-frames:v','1','-q:v','2','-threads','1','seams.jpg','-map','[sheet]','-frames:v','1','-q:v','2','-threads','1','timeline.jpg','-map','[poster]','-frames:v','1','-q:v','2','-threads','1','preview.jpg','-map','[cut]','-frames:v','1','-q:v','2','-threads','1','motion.jpg','-map','[hash]','-threads','1','-f','framemd5','-']);
if(result.stderr)throw Error(result.stderr);
let hashes=result.stdout.split(/\r?\n/).filter(x=>/^0,/.test(x)).map(x=>x.split(',').pop().trim());
const pts=run('ffprobe',['-v','error','-select_streams','v','-show_entries','packet=pts_time','-of','csv=p=0',file]).stdout.trim().split(/\r?\n/).map(Number).sort((a,b)=>a-b);
if(pts.length!==840||pts.some((s,i)=>!Number.isFinite(s)||Math.abs(s-i/60)>.000001))throw Error('Frame spacing');
const audit={...p,verifiedTimestamps:pts.length,decoded:hashes.length,unique320:new Set(hashes).size,selectedFrames:picks,detailFrames:'678..683',loudness:loud.trim(),sha256:require('crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex')};
console.log(JSON.stringify(audit,null,2));fs.writeFileSync(path.join(__dirname,'audit.json'),JSON.stringify(audit,null,2));
if(hashes.length!==840||audit.unique320!==840)throw Error('Inspect timing and decoded frames');
