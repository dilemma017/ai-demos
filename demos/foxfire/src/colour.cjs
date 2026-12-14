require('node:fs').mkdirSync(require('node:path').join(__dirname,'../out'),{recursive:true})
// Make H.264 VUI and MP4 colr agree. The Canvas JPEG carries an ICC profile
// that can displace the nclx primaries and transfer fields in the muxer.
const fs=require('fs'),path=require('path'),{spawnSync}=require('child_process'),crypto=require('crypto')
const film=path.join(__dirname,'../out/Foxfire.mp4'),tmp=path.join(__dirname,'../out/Foxfire-colour.tmp.mp4')
const toolPath=name=>process.env[name.toUpperCase()+'_PATH']||name
function run(exe,args){
 const r=spawnSync(toolPath(exe),args,{windowsHide:true})
 if(r.status!==0)throw Error(r.stderr.toString())
 return r.stdout
}
const read=f=>JSON.parse(run('ffprobe',['-v','error','-show_streams','-of','json',f])).streams
const ok=v=>v.color_space==='bt709'&&v.color_transfer==='bt709'&&v.color_primaries==='bt709'&&v.color_range==='tv'
let [before,a]=read(film)
if(before.nb_frames!=='870'||before.width!==3840||before.height!==2160||a.codec_name!=='aac')throw Error('wrong input')
if(ok(before))process.exit(0)
let hash=crypto.createHash('sha256').update(fs.readFileSync(film)).digest('hex')
run('ffmpeg',['-hide_banner','-nostdin','-v','error','-n','-i',film,'-map','0','-c','copy','-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0','-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart+write_colr',tmp])
let data=fs.readFileSync(tmp),pos=data.indexOf(Buffer.from('colrprof'))
if(pos>4&&pos<data.indexOf(Buffer.from('mdat'))){
 // Replace exactly the profile box and use an adjacent free box for its padding.
 const len=data.readUInt32BE(pos-4)
 if(len<27||len>8192||data.toString('ascii',pos+44,pos+48)!=='acsp')throw Error('unexpected ICC')
 data.fill(0,pos-4,pos-4+len)
 data.writeUInt32BE(19,pos-4);data.write('colrnclx',pos)
 for(let i=8;i<=12;i+=2)data.writeUInt16BE(1,pos+i)
 data.writeUInt32BE(len-19,pos+15);data.write('free',pos+19)
 fs.writeFileSync(tmp,data)
}
let [v,b]=read(tmp)
console.log(v.color_range,v.color_space,v.color_primaries,v.color_transfer,v.nb_frames,b.nb_frames)
if(!ok(v)||v.nb_frames!==before.nb_frames||b.nb_frames!==a.nb_frames||v.duration!==before.duration)throw Error('metadata check failed')
if(crypto.createHash('sha256').update(fs.readFileSync(film)).digest('hex')!==hash)throw Error('input changed')
console.log('Validated remux',data.length)


fs.renameSync(tmp,film)
