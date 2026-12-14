const fs=require('fs'), path=require('path'), {spawn}=require('child_process'), {once}=require('events');
const pp=require('puppeteer-core');
const out=path.join(__dirname,'../out'); fs.mkdirSync(out,{recursive:true});
const here=f=>path.join(out,f);
const final=process.argv[2]==='final', W=final?3840:+process.argv[2]||1152,H=W*9/16;
const ff=process.env.FFMPEG_PATH||'ffmpeg';
const N=840;
if(final && ['Cathedral-of-Tides.mp4','Cathedral-of-Tides-4K60.mp4'].some(f=>fs.existsSync(here(f)))) throw Error('Move the existing movie out of out/ before rendering again');
(async()=>{
const browser=await pp.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,
args:['--disable-background-networking','--disable-sync','--no-first-run','--allow-file-access-from-files','--enable-gpu','--use-angle=d3d11','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
let enc;
try{
const page=await browser.newPage();page.on('console',m=>console.log(m.text()));page.on('pageerror',m=>console.error(m));
await page.goto(require('url').pathToFileURL(path.join(__dirname,'studio.html')).href+'?w='+W);
await page.waitForFunction('window.shot!==undefined',{timeout:15000});
const info=await page.evaluate(()=>window.info);console.log(info);
console.log(await page.evaluate(()=>window.audit()));
if(final && (!info.gpu.includes('NVIDIA')||info.width!==3840||info.height!==2160)) throw Error('Check device');
const frames=final?Array.from({length:N},(_,i)=>i):process.argv.slice(3).map(t=>Math.round(+t*60));
let done;
if(final){
enc=spawn(ff,['-hide_banner','-loglevel','warning','-nostats','-n','-threads','2','-f','image2pipe','-c:v','mjpeg','-framerate','60','-i','pipe:0','-i',here('score.wav'),'-filter_threads','2','-vf','scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','h264_nvenc','-preset','p6','-rc','vbr','-cq','16','-b:v','46M','-maxrate','68M','-bufsize','90M','-g','120','-bf','3','-threads','2','-c:a','aac','-b:a','256k','-movflags','+faststart',here('Cathedral-of-Tides.mp4')],{stdio:['pipe','ignore','inherit']});
done=once(enc,'exit');enc.stdin.on('error',e=>console.error(e));
}
const start=Date.now();if(final)fs.writeFileSync(here('render.log'),JSON.stringify(info)+'\n')
for(const i of frames){
const bytes=Buffer.from(await page.evaluate(i=>window.shot(i),i),'base64');
if(bytes.length<10000) throw Error('Empty frame '+i);
if(final){
if(enc.exitCode!==null)throw Error('encoder stopped');
if(!enc.stdin.write(bytes))await once(enc.stdin,'drain');
if(i%60===0){const progress=i+' / '+N+' · '+((Date.now()-start)/1000).toFixed(2)+'s';console.log(progress);fs.appendFileSync(here('render.log'),progress+'\n')}
}else fs.writeFileSync(here('p'+i+'.jpg'),bytes)
}
if(enc){enc.stdin.end();if((await done)[0]!==0)throw Error('encode')}
console.log('Complete',frames.length,(Date.now()-start)/1000);
} finally {if(enc&&!enc.stdin.writableEnded)enc.stdin.end();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
