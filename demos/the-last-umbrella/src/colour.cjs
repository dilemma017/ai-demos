// Complete the H.264 VUI and MP4 colour tags without re-encoding.
const cp=require("child_process"),fs=require("fs"),assert=require("assert"),crypto=require("crypto");
const path = require('node:path');
const out = path.resolve(__dirname, '../out');
fs.mkdirSync(out, { recursive: true });
process.chdir(out);
const movie="The Last Umbrella.mp4",tmp="colour.part";
function run(exe,args){return cp.execFileSync(process.env[exe.toUpperCase() + '_PATH'] || exe,args,{encoding:'utf8',maxBuffer:6e6})}
const info=f=>JSON.parse(run("ffprobe",["-v","error","-select_streams","v:0","-show_entries","stream=color_range,color_space,color_transfer,color_primaries,nb_frames","-of","json",f])).streams[0];
function packets(f){
 const rows=run('ffprobe',['-v','error','-show_packets','-show_entries','packet=stream_index,pts,dts,data_hash','-show_data_hash','sha256','-of','csv=p=0',f]).trim();
 assert(rows.match(/SHA256:/g).length>=1498);
 return crypto.createHash('sha256').update(rows).digest('hex');
}
const before=info(movie),good=i=>i.color_range==='tv'&&i.color_space==='bt709'&&i.color_transfer==='bt709'&&i.color_primaries==='bt709'&&i.nb_frames==='840';
if(!good(before)){
 run('ffmpeg',['-hide_banner','-v','error','-n','-i',movie,'-map','0','-c','copy','-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0','-color_range:v','tv','-colorspace:v','bt709','-color_trc:v','bt709','-color_primaries:v','bt709','-movflags','+faststart+write_colr','-f','mp4',tmp]);
 const after=info(tmp);console.log({before,after});assert(good(after));
 const oldPackets=packets(movie),newPackets=packets(tmp);
 console.log({oldPackets,newPackets});assert.strictEqual(oldPackets,newPackets);
 fs.writeFileSync("colour-check.json",JSON.stringify({before,after,oldPackets,newPackets},null,2));
 fs.renameSync(tmp,movie);assert(good(info(movie)));
}
