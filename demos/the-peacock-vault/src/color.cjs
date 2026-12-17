// Add BT.709 VUI fields with no change to coded video samples or audio packets.
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');

const src=path.join(__dirname,'The-Peacock-Vault.mp4'),out=path.join(__dirname,'tagged.tmp.mp4');
function run(bin,args){
 let r=spawnSync(bin,['-v','error',...args],{encoding:'utf8',windowsHide:true,maxBuffer:16000000})
 if(r.status!==0)throw Error(r.stderr||r.error);return r.stdout
}
function packets(f,st){
 return run('ffprobe',['-select_streams',st,'-show_packets','-show_entries','packet=pts,dts,duration,data_hash','-show_data_hash','sha256','-of','csv=p=0',f]).trim()
}
function tagged(f){
 let v=JSON.parse(run('ffprobe',['-select_streams','v','-show_streams','-of','json',f])).streams[0];
 return [v.color_range,v.color_space,v.color_transfer,v.color_primaries,v.nb_frames].join(',')==='tv,bt709,bt709,bt709,840'
}
if(!tagged(src)){
 run('ffmpeg',['-n','-i',src,'-map','0','-c','copy','-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-movflags','+faststart',out])
 if(!tagged(out))throw Error('Missing tags')
 for(let st of ['v','a']){
   let p=packets(src,st),q=packets(out,st);
   console.log(st,p.split('\n').length,p===q);
   if(p.length<10000||p!==q)throw Error('Packet integrity failed. Original retained.')
 }
 fs.renameSync(out,src)
}
console.log('BT.709 verified')
