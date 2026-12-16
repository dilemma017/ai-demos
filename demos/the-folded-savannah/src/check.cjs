// Read back the delivered file. Decode every frame, compare luma, extract sheets and audio.
const fs=require('fs'),p=require('path'),{spawnSync}=require('child_process'),hash=require('crypto').createHash('sha256');
const f=n=>p.join(__dirname,n);
const movie=p.resolve(process.argv[2] || f('../the-folded-savannah.mp4'));
function run(app,args,options={}){
 const x=spawnSync(app,args,{windowsHide:true,maxBuffer:160*1024*1024,...options});
 if(x.status!==0)throw Error((x.error||'')+x.stderr);
 return x
}
const info=JSON.parse(run('ffprobe',['-v','error','-show_entries','stream=codec_name,width,height,color_range,color_space,color_transfer,color_primaries,pix_fmt,avg_frame_rate,r_frame_rate,nb_frames,duration,sample_rate,channels,bit_rate:format=duration,size,bit_rate','-of','json',movie]).stdout);
const args=['-nostats','-hide_banner','-y','-threads','2','-i',movie,'-filter_threads','2'];
const ff=(...v)=>run('ffmpeg',[...args,...v]);
const loud=ff('-vn','-af','ebur128=peak=true:framelog=verbose','-f','null','-').stderr.toString().split('Summary:').pop();
console.log(info,loud);
const pcm=ff('-vn','-ac','1','-ar','24000','-f','s16le','pipe:1').stdout;
let rms=[];
for(let n=0;n<720;n++){
 let sum=0;
 for(let j=0;j<400;j++){let v=pcm.readInt16LE(2*(400*n+j))/32768;sum+=v*v}
 rms.push(+(10*Math.log10(sum/400+1e-12)).toFixed(2))
}
const peaks=[.69,5.15,8.15].map(t=>{let i=Math.round(t*60),slice=rms.slice(i-3,i+7),db=Math.max(...slice);return {cue:t,peakAt:(i-3+slice.indexOf(db))/60,rmsDb:db}});
ff('-vn','-ac','1','-ar','16000','-c:a','pcm_s16le',f('listen.wav'));
const frames=[0,38,96,101,106,111,116,121,126,131,166,224,309,327,353,381,420,460,489,497,506,552,664,719];
let pick=frames.map(i=>'eq(n\\,'+i+')').join('+');
const buf=ff('-an','-vf','scale=256:144:flags=area,format=gray','-threads:v','1','-f','rawvideo','pipe:1','-an','-vf','select='+pick+',scale=512:288:flags=lanczos,tile=3x4','-frames:v','2','-fps_mode','passthrough','-threads:v','1',f('proof%d.png')).stdout;
let dif=[],stride=256*144;
for(let i=stride;i<buf.length;i+=stride){
 let sum=0;for(let j=i;j<i+stride;j++)sum+=Math.abs(buf[j]-buf[j-stride]);
 dif.push(+(sum/stride).toFixed(4))
}
run('ffmpeg',['-hide_banner','-y','-threads','2','-ss','6.35','-i',movie,'-an','-frames:v','1','-vf','scale=1600:900:flags=lanczos','-threads:v','1',f('preview.jpg')]);
let stats={frames:buf.length/stride,changed:dif.filter(v=>v>0).length,minDiff:Math.min(...dif),maxDiff:Math.max(...dif),maxFrame:dif.indexOf(Math.max(...dif))+1};
console.log(stats,peaks);const report={info,loud,stats,peaks,frames,sha256:hash.update(fs.readFileSync(movie)).digest('hex')};
fs.writeFileSync(f('verification.json'),JSON.stringify(report,null,2));fs.writeFileSync(f('motion.csv'),'frame,lumaAbsDiff,audioRmsDb\n'+rms.map((v,i)=>[i,i?dif[i-1]:'',v].join(',')).join('\n'));
if(stats.changed!==719||stats.frames!==720)throw Error('check frames')
