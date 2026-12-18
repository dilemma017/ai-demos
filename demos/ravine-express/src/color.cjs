// Complete H.264 VUI tags without recompressing. Check A/V packet contents before replacing.
const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto')
const P=s=>path.join(__dirname,s),movie=P('Ravine-Express.mp4'),temp=P('color-check.mp4')
function run(exe,args){let r=cp.spawnSync(exe,args,{windowsHide:true,maxBuffer:160*1024*1024});if(r.error)throw r.error;if(r.status!==0)throw Error(r.stderr.toString());return r.stdout.toString()}
function packets(file){return run('ffprobe',['-v','error','-show_packets','-show_data_hash','sha256','-show_entries','packet=stream_index,pts,dts,duration,data_hash','-of','compact',file])}
let hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
const initial=hash(movie)
if(!process.argv.includes('resume'))run('ffmpeg',['-hide_banner','-v','error','-y','-threads','2','-i',movie,'-map','0','-c','copy','-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1','-movflags','+faststart',temp])
let m=JSON.parse(run('ffprobe',['-v','error','-show_streams','-show_format','-of','json',temp])),v=m.streams[0]
console.log(v.color_space,v.color_transfer,v.color_primaries,v.nb_frames,m.format.size)
if([v.color_space,v.color_transfer,v.color_primaries].some(x=>x!=='bt709'))throw Error('color')
let before=packets(movie),after=packets(temp)
if(!before||before!==after||hash(movie)!==initial)throw Error('packet mismatch or original changed')
let check={input:initial,output:hash(temp),avPacketsAndTimestampsIdentical:true,packetReportHash:crypto.createHash('sha256').update(after).digest('hex')}
const final=P('Ravine-Express-4K60.mp4')
fs.copyFileSync(temp,final)
if(hash(final)!==check.output)throw Error('final hash')
fs.writeFileSync(P('color.json'),JSON.stringify(check,null,2))
console.log(check)
