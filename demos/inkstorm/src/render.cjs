const fs=require('fs'),path=require('path'),{spawn}=require('child_process'),{once}=require('events')
const puppeteer=require('puppeteer-core')
const base=path.join(__dirname,'..','out'), file=s=>path.join(base,s), args=process.argv.slice(2),render=args[0]==='final'
const ff=(process.env.FFMPEG_PATH || 'ffmpeg')
fs.mkdirSync(base,{recursive:true})
if(!process.env.CHROME_PATH)throw Error('Set CHROME_PATH to your browser executable')
;(async()=>{
let browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH,userDataDir:file('local-profile'),headless:true,args:['--disable-gpu','--disable-background-networking','--disable-dev-shm-usage','--no-first-run','--disable-extensions','--disable-sync']})
try{
let page=await browser.newPage()
page.on('pageerror',console.error)
await page.evaluate(w=>window.width=w,render?3840:Number(args.shift()))
await page.addScriptTag({path:path.join(__dirname,'ink.js')})
let ffproc
if(render){
 ffproc=spawn(ff,['-hide_banner','-loglevel','warning','-nostats','-n','-threads','2','-f','image2pipe','-c:v','mjpeg','-framerate','60','-i','pipe:0','-i',file('score.wav'),'-filter_threads','2','-vf','scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','veryfast','-threads','3','-crf','15','-maxrate','78M','-bufsize','126M','-g','120','-c:a','aac','-b:a','224k','-movflags','+faststart',file('Inkstorm.mp4')],{stdio:['pipe','inherit','inherit'],windowsHide:true})
 ffproc.stdin.on('error',err=>console.error(err.message))
}
let start=Date.now()
for(let i=0;i<(render?720:args.length);i++){
 let t=render?i/60:Number(args[i])
 let jpg=Buffer.from(await page.evaluate(t=>window.paint(t,.967),t),'base64')
 if(render){
 if(ffproc.exitCode!=null)throw Error('FFmpeg terminated')
 if(!ffproc.stdin.write(jpg))await once(ffproc.stdin,'drain')
 }else fs.writeFileSync(file('test-'+t+'.jpg'),jpg)
 if(i%60===0||!render){let line=[i,t,jpg.length,Date.now()-start].join(' ');console.log(line);if(render)fs.appendFileSync(file('frames.log'),line+'\n')}
}
if(render){ffproc.stdin.end();let [code]=await once(ffproc,'close');if(code)throw Error('encoding '+code)}
}finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
