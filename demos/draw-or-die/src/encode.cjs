const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict');
const {once}=require('node:events'),{setTimeout:pause}=require('node:timers/promises');
const {createHash}=require('node:crypto'),file=n=>path.join(__dirname,n);

const meta=JSON.parse(fs.readFileSync(file('render.json'),'utf8'));
const temp=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'draw-final-'));
const out=path.join(temp,'movie.mp4'),final=file('Draw or Die - 4K60.mp4');
assert(!fs.existsSync(final));
function tool(bin,args){
  const res=cp.spawnSync(bin,args,{encoding:'utf8',windowsHide:true,maxBuffer:8e6});
  assert.equal(res.status,0,res.error?.message||res.stderr?.slice(-500));return res;
}
async function encode(){
  const args=['-n','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-framerate','60','-threads','3','-i','pipe:0','-i',file('mix.wav'),'-map','0:v','-map','1:a',
    '-vf','scale=in_range=full:out_range=limited:in_color_matrix=bt601:out_color_matrix=bt709:flags=lanczos+accurate_rnd,format=yuv420p',
    '-color_trc','bt709','-colorspace','bt709','-color_primaries','bt709','-color_range','tv',
    '-c:v','libx264','-threads','8','-preset','fast','-crf','15','-maxrate','24M','-bufsize','32M','-g','120','-profile:v','high','-level:v','5.2',
    '-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart','-metadata','title=Draw or Die',out];
  const encoder=cp.spawn('ffmpeg',args,{windowsHide:true,stdio:['pipe','ignore','inherit']});
  const done=once(encoder,'close');
  let error;
  encoder.stdin.on('error',e=>error=e);
  let prev='',duplicates=[];
  try {
    for(let i=0;i<1080;i++){
      const src=path.join(meta.dest,i+'.jpg');
      let jpg=null;
      for(let j=0;j<600;j++){
        if(fs.existsSync(src)){
          const data=await fs.promises.readFile(src);
          if(data.length>1000&&data.readUInt16BE(data.length-2)===0xffd9){jpg=data;break}
        }
        await pause(300);
      }
      assert(jpg,'Frame missing: '+i);
      const hash=createHash('sha256').update(jpg).digest('hex');
      if(prev===hash)duplicates.push(i);prev=hash;
      if(error)throw error;
      if(!encoder.stdin.write(jpg))await once(encoder.stdin,'drain');
      if(i%180===0)console.log('Frame',i,new Date().toISOString());
    }
    encoder.stdin.end();
    assert.equal((await done)[0],0);
  } finally { if(encoder.exitCode===null)encoder.kill() }
  const probe=JSON.parse(tool('ffprobe',['-v','error','-show_streams','-show_format','-of','json',out]).stdout);
  const [v,a]=probe.streams;
  assert.deepEqual([v.width,v.height,+v.nb_frames,v.avg_frame_rate,v.r_frame_rate,v.codec_name,v.pix_fmt,a.codec_name,a.channels,+a.sample_rate],[3840,2160,1080,'60/1','60/1','h264','yuv420p','aac',2,48000]);
  assert(+v.duration===18&&+a.duration===18&&+v.start_time===+a.start_time);
  const audio=tool('ffmpeg',['-hide_banner','-nostats','-i',out,'-vn','-af','ebur128=peak=true','-f','null','-']).stderr.split('Summary:').at(-1);
  const lufs=Number(audio.match(/I:\s*([-\d.]+) LUFS/)[1]), peak=Number(audio.match(/Peak:\s*([-\d.]+) dBFS/)[1]);
  assert(Math.abs(lufs+30.25)<.7&&peak<-2,audio);
  const check=tool('ffmpeg',['-v','error','-xerror','-threads','8','-i',out,'-map','0:v','-an','-vf','scale=640:360:flags=area','-f','framehash','-hash','sha256','pipe:1']);
  const frames=check.stdout.split('\n').filter(l=>l.startsWith('0,')).map(l=>l.split(',').map(s=>s.trim()));
  assert.equal(frames.length,1080);assert(frames.every((f,i)=>+f[2]===i));
  const decodedRepeats=frames.flatMap((f,i)=>i&&frames[i-1][5]===f[5]?[i]:[]);
  function sheet(name,times,filter,grid){
    const select=times.map(i=>'eq(n,'+i+')').join('+');
    tool('ffmpeg',['-y','-loglevel','error','-threads','8','-i',out,'-an','-vf',"select='"+select+"',"+filter+',tile='+grid,'-frames:v','1','-q:v','2',file(name)]);
  }
  sheet('review.jpg',[12,78,180,205,225,330,375,495,552,670,685,693,710,744,784,846,893,930,982,1079],'scale=472:266','4x5');
  sheet('stairs.jpg',[165,170,174,177,180,184,199,204,217,222,228,234],'crop=1220:1000:590:594,scale=427:350','4x3');
  sheet('graphite.jpg',[663,675,680,686,692,699,704,708,733,744,758,784],'crop=1616:800:1272:640,scale=525:260','3x4');
  tool('ffmpeg',['-y','-v','error','-i',out,'-vn','-af','volume=10dB','-b:a','80k',file('review.mp3')]);
  const report={...meta,completed:new Date(),codec:v.codec_name,rate:v.avg_frame_rate,videoBps:+v.bit_rate,audioBps:+a.bit_rate,seconds:+v.duration,bytes:+probe.format.size,audio:a.codec_name,hz:+a.sample_rate,channels:a.channels,lufs,peak,duplicates,decodedRepeats,decoded:frames.length,sha256:createHash('sha256').update(fs.readFileSync(out)).digest('hex')};
  fs.copyFileSync(out,final,fs.constants.COPYFILE_EXCL);
  assert.equal(createHash('sha256').update(fs.readFileSync(final)).digest('hex'),report.sha256);
  fs.writeFileSync(file('verification.json'),JSON.stringify(report,null,2));
  console.log(report)
}
encode().catch(e=>{console.error(e);process.exitCode=1});
