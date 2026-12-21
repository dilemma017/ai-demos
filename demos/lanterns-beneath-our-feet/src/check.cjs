// Decode and inspect the actual deliverable. Single decoder thread, no dependencies.
const {spawnSync,spawn}=require('node:child_process'),fs=require('node:fs'),path=require('node:path');
const tools={ffmpeg:process.env.FFMPEG_PATH || 'ffmpeg',ffprobe:process.env.FFPROBE_PATH || 'ffprobe'};
const movie=path.resolve(__dirname,process.argv[2] || 'Lanterns-Beneath-Our-Feet.mp4');
function run(app,args,input){const r=spawnSync(tools[app],args,{input,maxBuffer:16000000});if(r.error)throw r.error;if(r.status!==0)throw Error(String(r.stderr));return r}
let details=JSON.parse(run('ffprobe',['-v','error','-show_entries','stream=codec_name,width,height,pix_fmt,color_range,color_space,color_transfer,color_primaries,r_frame_rate,avg_frame_rate,duration,bit_rate,nb_frames,sample_rate,channels:format=duration,size,bit_rate','-of','json',movie]).stdout);
let base=['-hide_banner','-nostats','-threads','1','-filter_threads','1','-i',movie];
let audio=run('ffmpeg',[...base,'-vn','-af','ebur128=peak=true','-f','null','-']).stderr.toString().split('Summary:').pop().split('[out#')[0].trim();
let pcm=run('ffmpeg',[...base,'-vn','-ac','2','-ar','48000','-f','f32le','-']).stdout;
let rms=[];
for(let i=0;i<pcm.length-3840;i+=3840){let s=0;for(let j=i;j<i+3840;j+=4)s+=pcm.readFloatLE(j)**2;rms.push({sec:i/384000,dB:+(10*Math.log10(s/960)).toFixed(1)})}
function loudest(a,b){return rms.filter(e=>e.sec>=a&&e.sec<b).sort((a,b)=>b.dB-a.dB)[0]}
let accents=[[0,.25],[2.18,2.52],[4.3,5.7],[6.75,7.36],[9.4,9.78],[11.1,11.38],[14.8,15.4],[15.9,16]].map(([a,b])=>loudest(a,b));
const w=480,h=270,stride=w*h*3;
let frame=Buffer.alloc(stride),prev=Buffer.alloc(stride),n=0,offset=0,deltas=[],ids=[0,39,106,133,145,204,258,286,314,346,390,435,484,530,552,570,591,617,646,672,700,745,788,826,863,896,920,959];
function png(data,dims,filename){run('ffmpeg',['-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',dims,'-i','-','-frames:v','1','-threads','1','-y',path.join(__dirname,filename+'.png')],data)}
let sheet=Buffer.alloc(4*7*stride);
function analyze(){
 if(n>0){let delta=0;for(let i=0;i<stride;i++)delta+=Math.abs(frame[i]-prev[i]);deltas.push({frame:n,sec:+(n/60).toFixed(3),delta:+(delta/stride).toFixed(4)})}
 let ix=ids.indexOf(n);if(ix>=0){for(let j=0;j<h;j++){let i=((ix>>2)*h+j)*w*12+(ix%4)*w*3;frame.copy(sheet,i,j*w*3,(j+1)*w*3)}}
 n++;[frame,prev]=[prev,frame]
}
const proc=spawn(tools.ffmpeg,[...base,'-loglevel','error','-an','-vf','scale=480:270:flags=neighbor:in_color_matrix=bt709','-pix_fmt','rgb24','-threads','1','-f','rawvideo','-'],{stdio:['ignore','pipe','inherit']});
proc.stdout.on('data',data=>{let pos=0;while(pos<data.length){let size=Math.min(stride-offset,data.length-pos);data.copy(frame,offset,pos,pos+size);offset+=size;pos+=size;if(offset===stride){analyze();offset=0}}});
proc.on('close',code=>{
 if(code||offset||n!==960)throw Error('short decode '+n);
 deltas.sort((a,b)=>a.delta-b.delta);let check={...details,decoded:n,identicalNeighbors:deltas.filter(x=>x.delta===0).length,leastChange:deltas[0],mostChange:deltas.slice(-6),audio,accents,reviewFrames:ids};
 fs.writeFileSync(path.join(__dirname,'measurements.json'),JSON.stringify(check,null,2));console.log(JSON.stringify(check,null,2));png(sheet,'1920x1890','review');
 run('ffmpeg',[...base,'-ss','00:00:09.250','-frames:v','1','-threads','1','-y',path.join(__dirname,'preview.png')]);
});
