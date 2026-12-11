import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import crypto from 'node:crypto';
const dir=path.dirname(fileURLToPath(import.meta.url)),file=n=>path.join(dir,n);
const chrome=process.env.CHROME_BIN || 'chrome-headless-shell';
const ff=process.env.FFMPEG_BIN || 'ffmpeg';
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'swallows-clearance-'));
const browser=spawn(chrome,['--remote-debugging-pipe','--allow-file-access-from-files','--disable-background-networking',...(process.argv.includes('--gpu')?['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']:['--enable-unsafe-swiftshader']),'--no-first-run','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','pipe','pipe','pipe'],windowsHide:true});
browser.stderr.on('data',b=>{if(/ERROR.*(?:GL|WebGL)/.test(b))console.error(b.toString().slice(-350));});
let tail='',id=0;const calls=new Map();
browser.stdio[4].on('data',b=>{tail+=b.toString();let sep;while((sep=tail.indexOf('\0'))>=0){const m=JSON.parse(tail.slice(0,sep));tail=tail.slice(sep+1);if(m.id&&calls.has(m.id)){const [ok,no]=calls.get(m.id);calls.delete(m.id);m.error?no(Error(m.error.message)):ok(m.result);}if(m.method==='Runtime.exceptionThrown')console.error(m.params.exceptionDetails.exception?.description??m.params.exceptionDetails.text);}});
browser.on('exit',()=>{for(const [,no] of calls.values())no(Error('Browser closed'));});
function send(method,params={},sessionId){const n=++id;return new Promise((ok,no)=>{calls.set(n,[ok,no]);browser.stdio[3].write(JSON.stringify({id:n,method,params,sessionId})+'\0');});}
let encoder;
try{
 const {targetInfos}=await send('Target.getTargets');const {sessionId}=await send('Target.attachToTarget',{targetId:targetInfos.find(x=>x.type==='page').targetId,flatten:true});
 const call=(m,p)=>send(m,p,sessionId);await call('Runtime.enable');
 await call('Emulation.setDeviceMetricsOverride',(process.argv[2]==='mobile'?{width:390,height:844,deviceScaleFactor:1,mobile:true}:{width:1920,height:1080,deviceScaleFactor:1,mobile:false}));
 await call('Page.navigate',{url:pathToFileURL(file('../index.html')).href+(process.argv[2]==='mobile'?'':'?capture')});
 const ev=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text);return r.result.value;};
 let ready=false;for(let i=0;i<130&&!ready;i++){await new Promise(r=>setTimeout(r,250));ready=await ev('!!window.work');}if(!ready)throw Error('Exhibit failed to initialise');
 const mode=process.argv[2]??'proof';const jpeg=async expr=>Buffer.from(await ev(expr),'base64');
 const snap='canvas.toDataURL("image/jpeg",.96).split(",")[1]';
 if(mode==='proof'){
 const report=await ev('projectorClearance()');if(report.minimumGap<.15)throw Error('Insufficient clearance '+JSON.stringify(report));
 fs.writeFileSync(file('clearance.json'),JSON.stringify(report,null,2));console.log(report);
 const ref=JSON.parse(fs.readFileSync(file('reference-frame.json'))).frame;
 await ev('work.size(960,540)');for(const i of [49,99,ref-4,ref,ref+4,840,925])fs.writeFileSync(file('proof-'+i+'.jpg'),await jpeg('work.draw('+i+'/60);'+snap));
 }else if(mode==='render'){
 await ev('work.size(1920,1080)');
 encoder=spawn(ff,['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','60','-c:v','mjpeg','-i','pipe:0','-an','-vf','scale=out_color_matrix=bt709','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p',file('corrected-picture.mp4')],{stdio:['pipe','ignore','inherit'],windowsHide:true});
 const gesture=JSON.parse(fs.readFileSync(file('gesture.json'))).sampled;if(gesture.length!==181)throw Error('Lost crank recording');await ev('window.gestureTurns='+JSON.stringify(gesture));
 const done=once(encoder,'exit');for(let i=0;i<1320;i++){const b=await jpeg('work.draw('+i+'/60,'+(i>=900&&i<=1080?'window.gestureTurns['+(i-900)+']-3':'undefined')+');canvas.toDataURL("image/jpeg",.965).split(",")[1]');if(!encoder.stdin.write(b))await once(encoder.stdin,'drain');}encoder.stdin.end();const [code]=await done;if(code)throw Error('Encoder '+code);
 }else{throw Error('Expected look or render');}
}finally{browser.kill();if(encoder&&encoder.exitCode===null)encoder.kill();}

