const fs=require('fs'),path=require('path'),{execFileSync:exec}=require('child_process')
const outputDir=path.join(__dirname,'..','out')
fs.mkdirSync(outputDir,{recursive:true})
const ffmpeg=process.env.FFMPEG_PATH || 'ffmpeg', ffprobe=process.env.FFPROBE_PATH || 'ffprobe'
const out=n=>path.join(outputDir,n)
const file=out('The Glass Orchard.mp4')
const report=JSON.parse(exec(ffprobe,['-v','error','-show_format','-show_streams','-of','json',file]))
const v=report.streams.find(x=>x.codec_type==='video'),a=report.streams.find(x=>x.codec_type==='audio')
fs.writeFileSync(out('probe.json'),JSON.stringify(report,null,2))
console.log(v.width,v.height,v.avg_frame_rate,v.nb_frames,v.pix_fmt,v.color_space,v.bit_rate,a.codec_name,a.sample_rate,report.format.size,report.format.duration)
if(v.width!==3840||v.height!==2160||v.avg_frame_rate!=='60/1'||+v.nb_frames!==720||v.pix_fmt!=='yuv420p'||v.codec_name!=='h264'||v.color_space!=='bt709'||v.color_primaries!=='bt709'||v.color_transfer!=='bt709'||a.codec_name!=='aac')throw Error('technical mismatch')
const ff=(...args)=>exec(ffmpeg,['-nostdin','-hide_banner','-v','error','-y','-threads','2','-filter_threads','2',...args],{maxBuffer:12e6})
ff('-i',file,'-vn','-af','ebur128=peak=true:metadata=1,ametadata=mode=print:file=-','-f','null','-').toString().split('frame:').slice(-1).forEach(s=>{console.log(s);fs.writeFileSync(out('levels.txt'),s)})
ff('-i',file,'-vn','-ac','1','-ar','16000',out('listen.wav'))
const frames=[0,55,148,160,197,230,252,297,344,383,419,466,511,562,646,719]
ff('-i',file,'-an','-vf','select='+frames.map(n=>'eq(n\\,'+n+')').join('+')+',scale=480:270:flags=lanczos,tile=4x4','-frames:v','1','-threads','2',out('overview.png'))
for(let [n,label] of [[152,'touch'],[519,'flight']]){
 ff('-ss',String(n/60),'-i',file,'-an','-vf','scale=368:208,tile=4x3','-frames:v','1','-threads','2',out(label+'.png'))
}
ff('-ss','0.9','-i',file,'-an','-vf','scale=1440:810:flags=lanczos','-frames:v','1','-threads','2',out('preview.png'))
ff('-ss','2.65','-i',file,'-an','-vf','crop=1360:680:1470:690','-frames:v','1','-threads','2',out('detail.png'))
const result=ff('-i',file,'-an','-vf','scale=320:180,format=gray','-threads','2','-f','framemd5','-').toString()
const hashes=result.split(/\r?\n/).filter(x=>x&&!x.startsWith('#')).map(x=>x.split(',').pop().trim())
const summary=hashes.length+' decoded, '+new Set(hashes).size+' distinct 320x180 grayscale frames'
console.log(summary);fs.writeFileSync(out('motion.txt'),summary)
if(hashes.length!==720||new Set(hashes).size!==720)throw Error('motion check')
