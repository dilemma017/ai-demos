const fs=require('fs'),p=require('path'),pp=require('puppeteer-core'),{spawn}=require('child_process'),{once}=require('events');
const dir=__dirname, file=n=>p.join(dir,n), ff='ffmpeg';
if(!process.env.CHROME_PATH) throw Error('Set CHROME_PATH to the full path of Chrome Headless Shell.');
const final=process.argv[2]==='final', W=final?3840:+process.argv[2], total=720;
(async()=>{
const browser=await pp.launch({executablePath:process.env.CHROME_PATH,headless:'shell',args:['--disable-gpu','--disable-accelerated-2d-canvas','--disable-webgl','--disable-background-networking','--disable-dev-shm-usage','--disable-extensions','--no-first-run'],timeout:120000,protocolTimeout:150000});
try{
 const page=await browser.newPage();
 await page.evaluate(w=>{window.W=w},W);
 await page.addScriptTag({path:file('savannah.js')});
 const get=async f=>Buffer.from(await page.evaluate(([i,j])=>{draw(i/60);return canvas.toDataURL(j?'image/jpeg':'image/png',0.978).split(',')[1]},[f,final]),'base64');
 if(!final){for(const f of process.argv.slice(3)){fs.writeFileSync(file('test'+f+'.png'),await get(+f));console.log(f)}return}
 const size=await page.evaluate(()=>[canvas.width,canvas.height]);if(size.join('x')!=='3840x2160')throw Error('wrong size');
 fs.appendFileSync(file('frames.log'),size.join('x')+' at 60 fps, CPU Canvas2D\n');
 const proc=spawn(ff,['-loglevel','error','-n','-threads','2','-f','image2pipe','-framerate','60','-vcodec','mjpeg','-i','pipe:0','-i',file('score.wav'),'-filter_threads','2','-vf','scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709:flags=bicubic,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','veryfast','-threads:v','3','-crf','16','-maxrate','55M','-bufsize','90M','-g','120','-c:a','aac','-b:a','192k','-af','volume='+(process.argv[3] ?? -9.2)+'dB','-movflags','+faststart',file('The-Folded-Savannah.mp4')],{stdio:['pipe','ignore','inherit'],windowsHide:true});
 const done=once(proc,'exit'); let started=Date.now();
 for(let i=0;i<total;i++){let b=await get(i);if(!proc.stdin.write(b))await once(proc.stdin,'drain');if(!(i%30)){let log=i+' / '+total+' in '+Math.round((Date.now()-started)/1000)+' s';console.log(log);fs.appendFileSync(file('frames.log'),log+'\n')}}
 proc.stdin.end();if((await done)[0])throw Error('ffmpeg failed');fs.appendFileSync(file('frames.log'),'720/720 done\n');
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
