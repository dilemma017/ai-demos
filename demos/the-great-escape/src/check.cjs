// Run after a successful export.
const {spawnSync}=require('node:child_process'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const movie='The-Great-Escape.mp4';
const write=(name,x)=>fs.writeFileSync(path.join(__dirname,name),x);
function call(tool,args){
 const p=spawnSync(tool,args,{cwd:__dirname,encoding:'utf8',maxBuffer:24e6});
 if(p.status!==0)throw Error(p.stderr);return p
}
const data=JSON.parse(call('ffprobe',['-v','error','-show_format','-show_streams','-of','json',movie]).stdout);
write('probe.json',JSON.stringify(data,null,2));
const v=data.streams.find(x=>x.codec_type==='video'),a=data.streams.find(x=>x.codec_type==='audio');
const common=['-hide_banner','-y','-threads','2','-filter_threads','2','-i',movie];
const output=call('ffmpeg',[...common,'-vn','-af','ebur128=peak=true','-f','null','-','-vn','-ac','1','-ar','16000','check.wav']).stderr;
const summary=output.slice(output.lastIndexOf('Summary:'));
write('levels.txt',summary);
console.log(summary);
const I=Number(summary.match(/I:\s+(-?\d+\.\d+) LUFS/)[1]);
const peak=Number(summary.match(/Peak:\s+(-?\d+\.\d+)/)[1]);
const frames=[0,63,85,87,98,118,147,180,215,244,249,277,309,342,355,366,373,409,440,457,497,516,523,541,573,612,651,692,716,734,746,761,772,790,821,839];
const select=frames.map(n=>'eq(n\\,'+n+')').join('+');
const p=call('ffmpeg',[...common,'-an','-vf','scale=240:136:flags=area,format=gray','-threads','2','-f','framemd5','-','-an','-vf','select='+select+',scale=560:315:flags=lanczos,tile=3x3','-q:v','2','-threads','2','-fps_mode','passthrough','sheet-%02d.jpg']);
const hashes=p.stdout.split(/\r?\n/).filter(x=>x.match(/^0,/)).map(x=>x.split(',').at(-1).trim());
let duplicates=0;hashes.forEach((v,i)=>{if(v===hashes[i-1])duplicates++});
write('frames.md5',p.stdout);
for(let f of [1.617,6.1,12.77]){
 call('ffmpeg',['-hide_banner','-y','-ss',String(f),'-threads','2','-filter_threads','2','-i',movie,'-an','-frames:v','1','-q:v','2','-threads','2','still-'+f+'.jpg'])
}
let info={video:v.codec_name,rate:v.avg_frame_rate,width:v.width,height:v.height,pix:v.pix_fmt,primaries:v.color_primaries,space:v.color_space,trc:v.color_transfer,bitrate:v.bit_rate,seconds:data.format.duration,bytes:data.format.size,audio:a.codec_name,hz:a.sample_rate,channels:a.channels,lufs:I,peak,decoded:hashes.length,distinct:new Set(hashes).size,duplicates,frames,sha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname,movie))).digest('hex')};
console.log(info);write('checks.json',JSON.stringify(info,null,2));
if(v.width!==3840||v.height!==2160||v.avg_frame_rate!=='60/1'||v.pix_fmt!=='yuv420p'||v.color_space!=='bt709'||v.color_primaries!=='bt709'||v.color_transfer!=='bt709'||Math.abs(I+30)>1||peak>=-1||hashes.length!==840||duplicates>0)throw Error('check results')
