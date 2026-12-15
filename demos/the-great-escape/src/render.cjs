// Local CPU Canvas renderer. No remote assets.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{spawn,spawnSync}=require('node:child_process');
const pp=require('puppeteer-core');
const here=__dirname, file=name=>path.join(here,name),bin='ffmpeg';
const mode=process.argv[2]||'proof',tail=mode==='tail',full=tail||mode==='master',W=full?3840:+process.argv[3]||960,H=W*9/16,N=tail?130:840;
const times=full?Array.from({length:N},(_,i)=>(i+(tail?710:0))/60):process.argv.slice(4).map(Number);
const scratch=file('scratch');fs.mkdirSync(scratch,{recursive:true});
process.env.TMP=process.env.TEMP=process.env.TMPDIR=scratch;
(async()=>{
 let encoder,browser,count=0;
 const server=http.createServer((req,res)=>{
 if(req.method!=='POST'){res.setHeader('content-type','text/html');res.end('<!doctype html><canvas></canvas>');return}
 let parts=[];req.on('data',x=>parts.push(x));req.on('end',()=>{
 const raw=Buffer.concat(parts);
 if(full){
 if(raw.length!==W*H*4||+req.url.slice(1)!==count)throw Error('wrong frame');
 encoder.stdin.write(raw,()=>res.end('ok'));
 if(count%60===0)console.log(count,new Date().toISOString());
 }else{fs.writeFileSync(file(mode+'-'+times[count]+'.jpg'),raw);res.end('ok')}
 count++
 })});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{
 browser=await pp.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-gpu','--disable-background-networking','--disable-component-update','--no-first-run','--disable-sync','--disable-extensions','--disable-dev-shm-usage','--num-raster-threads=2'],protocolTimeout:0,timeout:120000});
 const page=await browser.newPage();page.on('pageerror',console.error);
 await page.goto('http://127.0.0.1:'+server.address().port);
 await page.evaluate(()=>{if(!document.querySelector("canvas"))document.body.appendChild(document.createElement("canvas"))});await page.addScriptTag({content:fs.readFileSync(file('ink.js'),'utf8')});
 const info=await page.evaluate(w=>prepare(w),W);console.log(info);
 if(full){
 fs.writeFileSync(file('geometry.json'),JSON.stringify(info,null,2));
 const ff=(args)=>spawnSync(bin,['-hide_banner',...args],{cwd:here,encoding:'utf8'});
 const mix=ff(['-i','score.wav','-filter:a','ebur128=peak=true','-f','null','-']).stderr;
 const lufs=Number([...mix.matchAll(/I:\s+(-?\d+\.\d+) LUFS/g)].at(-1)[1]),gain=-30-lufs;
 if(!Number.isFinite(gain))throw Error(mix);
 console.log({lufs,gain});
 encoder=spawn(bin,['-hide_banner','-loglevel','warning','-y','-filter_threads','2','-f','rawvideo','-pix_fmt','rgba','-s',W+'x'+H,'-r','60','-i','-','-i','score.wav','-af','volume='+gain+'dB','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv','-c:v','libx264','-preset','veryfast','-threads','3','-crf','16','-maxrate','80M','-bufsize','120M','-g','120','-c:a','aac','-b:a','192k','-movflags','+faststart',tail?'scratch/tail.mp4':'The-Great-Escape.mp4'],{cwd:here,stdio:['pipe','inherit','inherit']});
 }
 const done=full&&new Promise(r=>encoder.on('exit',r));
 await page.evaluate(async({times,full})=>{
 for(let i=0;i<times.length;i++){
 paint(times[i]);
 const body=full?c.getImageData(0,0,canvas.width,canvas.height).data:await new Promise(r=>canvas.toBlob(r,'image/jpeg',.95));
 const res=await fetch('/'+i,{method:'POST',body});await res.text();
 }
 },{times,full});
 if(full){encoder.stdin.end();if(await done!==0||count!==N)throw Error('bad encode')}
 console.log('frames',count)
 }finally{if(encoder&&!encoder.stdin.ended)encoder.stdin.end();if(browser)await browser.close();server.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
