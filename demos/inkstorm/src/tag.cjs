const fs=require('fs'),path=require('path'),cp=require('child_process')
const ff={ffmpeg:process.env.FFMPEG_PATH||'ffmpeg',ffprobe:process.env.FFPROBE_PATH||'ffprobe'}
const src=path.join(__dirname,'..','out','Inkstorm.mp4'),dst=path.join(__dirname,'..','out','Inkstorm.tagged.mp4')
function run(exe,args){
 const r=cp.spawnSync(ff[exe],args,{windowsHide:true,encoding:'utf8'})
 if(r.status!==0)throw Error(r.stderr)
 return r.stdout
}
function check(file){
 const v=JSON.parse(run('ffprobe',['-v','error','-select_streams','v','-show_streams','-of','json',file])).streams[0]
 console.log(v.color_space,v.color_primaries,v.color_transfer,v.nb_frames,v.side_data_list)
 return [v.color_space,v.color_primaries,v.color_transfer].every(x=>x==='bt709')&&v.nb_frames==='720'&&!v.side_data_list?.some(s=>s.side_data_type==='ICC Profile')
}
if(!check(src)){
 run('ffmpeg',['-v','error','-n','-i',src,'-map','0','-c','copy','-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-movflags','+write_colr+faststart',dst])
 if(!check(dst))throw Error('Check color metadata')
 fs.renameSync(dst,src)
}
