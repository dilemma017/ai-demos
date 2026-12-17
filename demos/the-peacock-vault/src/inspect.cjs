// Check timestamps, stream parameters, decoded motion and mixed audio.
const fs=require('node:fs'),path=require('node:path'),{spawnSync,spawn}=require('node:child_process');
const {createCanvas}=require('@napi-rs/canvas');
const dir=__dirname, file=s=>path.join(dir,s),ff='ffmpeg',movie=file('The-Peacock-Vault.mp4')
function run(bin,args){
 let r=spawnSync(bin,args,{encoding:'utf8',windowsHide:true,maxBuffer:16000000})
 if(r.status!==0)throw Error(r.stderr||r.error);return r
}
let probe=JSON.parse(run('ffprobe',['-v','error','-show_format','-show_streams','-of','json',movie]).stdout);
const v=probe.streams.find(x=>x.codec_type==='video'),a=probe.streams.find(x=>x.codec_type==='audio');
console.log(v.width,v.height,v.nb_frames,v.r_frame_rate,v.bit_rate,v.color_space,v.pix_fmt,a.codec_name,a.bit_rate,probe.format.size)
let sound=run(ff,['-hide_banner','-threads','2','-i',movie,'-vn','-af','ebur128=peak=true:framelog=verbose','-f','null','-']).stderr.split('Summary:').pop();
console.log(sound)
run(ff,['-loglevel','error','-y','-threads','2','-i',movie,'-vn','-ac','1','-ar','16000',file('check.wav')])
let pts=run('ffprobe',['-v','error','-select_streams','v','-show_entries','packet=pts_time','-of','csv=p=0',movie]).stdout.trim().split(/\r?\n/).map(Number).sort((a,b)=>a-b);
let cadence=pts.length===840&&pts.every((p,i)=>Math.abs(p-i/60)<.00001);
let proc=spawn(ff,['-loglevel','error','-threads','2','-filter_threads','1','-i',movie,'-an','-vf','scale=448:252:flags=area','-pix_fmt','rgba','-f','rawvideo','-'],{stdio:['ignore','pipe','inherit'],windowsHide:true})
let sheets=[
  [0,36,82,123,150,179,201,220,241,269,291,327,353,372,384,395,406,420,432,441,449,454,460,470],
  [476,484,491,498,514,540,555,573,596,612,629,643,656,670,681,692,704,716,731,746,761,784,807,839],
  [185,186,187,188,189,190,191,192,448,451,454,457,460,463,466,469,690,693,696,699,702,705,708,711]
];
let canvases=sheets.map(()=>createCanvas(448*4,252*6))
let w=448,h=252,size=w*h*4,frame=Buffer.alloc(size),last=Buffer.alloc(size),pos=0,index=0,metrics=[];
function decoded(){
 if(index){
   let diff=0;for(let i=0;i<size;i+=4)diff+=Math.abs(frame[i]-last[i])+Math.abs(frame[i+1]-last[i+1])+Math.abs(frame[i+2]-last[i+2]);
   metrics.push({index,time:index/60,delta:+(diff/(w*h*3)).toFixed(5)})
 }
 sheets.forEach((list,k)=>{
  let i=list.indexOf(index);if(i<0)return;
  let c=canvases[k].getContext('2d'),im=c.createImageData(w,h);im.data.set(frame);c.putImageData(im,i%4*w,Math.floor(i/4)*h)
 })
 index++;[last,frame]=[frame,last]
}
proc.stdout.on('data',data=>{
 let j=0;while(j<data.length){
   let len=Math.min(data.length-j,size-pos);data.copy(frame,pos,j,j+len);pos+=len;j+=len;
   if(pos===size){decoded();pos=0}
 }
})
proc.on('close',code=>{
 if(code)throw Error('decode '+code)
 canvases.forEach((q,i)=>fs.writeFileSync(file('contact-'+i+'.jpg'),q.encodeSync('jpeg',94)));
 let sorted=metrics.slice().sort((x,y)=>x.delta-y.delta)
 let motion={frames:index,cadence,identical:metrics.filter(m=>m.delta===0).length,lowest:sorted[0],highest:sorted.slice(-6)};
 console.log(motion)
 fs.writeFileSync(file('qc.json'),JSON.stringify({probe,sound,motion,sheets,metrics},null,2));
 if(index!==840||!cadence||motion.identical||v.width!==3840||v.height!==2160||v.pix_fmt!=='yuv420p'||v.color_space!=='bt709'||v.codec_name!=='h264'||a.codec_name!=='aac')process.exitCode=1
})
