// node render.mjs sheet w h f1,f2,...  out | node render.mjs seg shotIndex w h crf out | step
import {createRequire} from 'module';const require=createRequire(import.meta.url);const {chromium}=require('playwright');import fs from 'fs';import {spawn} from 'child_process';
const [,,mode,...a]=process.argv;
const br=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const pg=await br.newPage({viewport:{width:1280,height:720}});pg.on('console',m=>{if(!/Driver/.test(m.text()))console.log('>',m.text().slice(0,900))});pg.on('pageerror',e=>console.log('ERR',e.message.slice(0,1500)));
await pg.goto('file://'+(process.env.HTML||process.cwd()+'/out/the-rectangle-final.html')+'#film');await pg.evaluate(()=>window.boot);
const grab=(i,w,h,q=.95)=>pg.evaluate(([i,w,h,q])=>{const c=document.getElementById('c');if(c.width!==w){c.width=w;c.height=h;resize(w,h)}filmFrame(i);return c.toDataURL('image/jpeg',q)},[i,w,h,q]).then(d=>Buffer.from(d.split(',')[1],'base64'));
const info=await pg.evaluate(()=>filmInfo());
if(mode==='info')console.log(JSON.stringify(info));if(mode==='events')fs.writeFileSync(a[0],JSON.stringify(await pg.evaluate(()=>filmEvents()),null,1));
if(mode==='stills'){const[w,h,list,dir]=a;fs.mkdirSync(dir,{recursive:true});let fr=list.split(',').map(s=>{const[n,o]=s.split(':');if(o===undefined)return +n;const k=info.shots[+n];return k[1]+Math.min(k[2]-1,Math.round(+o*60))}).sort((x,y)=>x-y);const t=Date.now();for(const f of fr)fs.writeFileSync(`${dir}/${String(f).padStart(5,'0')}.jpg`,await grab(f,+w,+h,.93));console.log('ms/frame',(Date.now()-t)/fr.length)}
if(mode==='seg'){const[ks,w,h,step,crf,dir]=a;fs.mkdirSync(dir,{recursive:true});for(const k of ks.split(',').map(Number)){const[n,s,c]=info.shots[k];const out=`${dir}/${String(k).padStart(2,'0')}.mp4`,tmp=out.replace('.mp4','.tmp.mp4');
  const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-framerate',String(60/step),'-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','medium','-crf',crf,'-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-video_track_timescale','60000',tmp],{stdio:['pipe','inherit','inherit']});
  const t=Date.now();for(let i=0;i<c;i+=+step){const b=await grab(s+i,+w,+h);if(!ff.stdin.write(b))await new Promise(r=>ff.stdin.once('drain',r))}ff.stdin.end();await new Promise((r,j)=>ff.on('close',x=>x?j(x):r()));fs.renameSync(tmp,out);console.log(k,n,c,'frames',((Date.now()-t)/1000).toFixed(0)+'s')}}
await br.close();
