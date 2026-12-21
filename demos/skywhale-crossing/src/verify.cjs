const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process'),crypto=require('node:crypto');

const file=s=>path.join(__dirname,s),mp=file('Skywhale-Crossing.mp4');
function run(exe,args){
 const r=spawnSync(process.env[exe.toUpperCase()+'_PATH'] || exe,args,{windowsHide:true,maxBuffer:95*1024*1024});
 if(r.status!==0)throw Error(String(r.stderr)+' '+r.error);return r
}
let probe=JSON.parse(run('ffprobe',['-v','error','-show_entries','stream=codec_name,profile,width,height,pix_fmt,color_range,color_space,color_transfer,color_primaries,r_frame_rate,avg_frame_rate,duration,bit_rate,nb_frames,sample_rate,channels:format=duration,size,bit_rate','-of','json',mp]).stdout);
const args=['-nostdin','-hide_banner','-y','-threads','2','-filter_threads','2','-i',mp];
const out=run('ffmpeg',[...args,'-map','0:v','-vf','scale=320:180:flags=area,format=gray','-threads','2','-f','rawvideo','-','-map','0:a','-af','ebur128=peak=true:framelog=verbose','-f','null','-']);
const size=320*180,raw=out.stdout,d=[];
for(let i=size;i<raw.length;i+=size){
 let change=0;for(let j=i;j<i+size;j++)change+=Math.abs(raw[j]-raw[j-size]);d.push([i/size,change/size])
}
let audio=out.stderr.toString().split('Summary:').at(-1).split('[out#')[0].trim();
const packets=JSON.parse(run('ffprobe',['-v','error','-select_streams','v','-show_packets','-show_entries','packet=pts,duration','-of','json',mp]).stdout).packets.sort((a,b)=>a.pts-b.pts);
let report={probe,audio,timingErrors:packets.map((x,i)=>[i,x.pts-i*256]).filter(x=>x[1]!==0).slice(0,8),joins:[510,620,730].map(i=>d.slice(i-3,i+2)),sha256:crypto.createHash('sha256').update(fs.readFileSync(mp)).digest('hex'),decoded:raw.length/size,identicalPairs:d.filter(a=>a[1]===0).length,lowestDifference:d.sort((a,b)=>a[1]-b[1])[0],largestDifferences:d.reverse().slice(0,8)};
console.log(JSON.stringify(report,null,2));fs.writeFileSync(file('verification.json'),JSON.stringify(report,null,2));
let times=[0,72,159,246,322,324,394,416,436,512,528,585,633,669,690,714,742,775,810,839];
run('ffmpeg',[...args,'-vf',"select='"+times.map(t=>'eq(n,'+t+')').join('+')+"',scale=512:288:flags=lanczos,tile=4x5",'-frames:v','1','-q:v','2','-threads','2',file('filmstrip.jpg')]);
run('ffmpeg',[...args,'-vf',"select='between(n,408,432)*not(mod(n,4))',crop=1152:648:1472:566,scale=512:288,tile=4x2",'-frames:v','1','-q:v','2','-threads','2',file('blink.jpg')]);
run('ffmpeg',[...args,'-vf',"select='eq(n,144)',scale=1440:810:flags=lanczos",'-frames:v','1','-q:v','2','-threads','2',file('preview.jpg')]);
run('ffmpeg',[...args,'-vf',"select='between(n,508,511)+between(n,618,621)+between(n,728,731)',scale=448:252,tile=4x3",'-frames:v','1','-q:v','2','-threads','2',file('joins.jpg')]);
run('ffmpeg',[...args,'-vn','-ar','24000','-ac','1','-b:a','56k','-c:a','libmp3lame',file('listen.mp3')]);
if(report.decoded!==840||report.identicalPairs||report.timingErrors.length||!audio.includes('LUFS'))throw Error('check output')

