const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),{spawn}=require('child_process'),{once}=require('events')
const puppet=require('puppeteer-core')
const ff=process.env.FFMPEG_PATH || 'ffmpeg'
const out=n=>path.join(__dirname,n)
;(async()=>{
 const full=process.argv[2]==='final',width=full?3840:Number(process.argv[2])
 const browser=await puppet.launch({...(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {channel:'chrome'}),headless:true,args:['--enable-gpu',...(process.platform==='win32'?['--use-angle=d3d11']:[]),'--ignore-gpu-blocklist','--allow-file-access-from-files','--disable-background-networking','--disable-gpu-watchdog','--disable-dev-shm-usage','--no-first-run']})
 try{
 const page=await browser.newPage()
 page.on('console',m=>console.log(m.text())).on('pageerror',e=>console.error(e))
 await page.goto(pathToFileURL(out('index.html')).href+'?w='+width,{timeout:60000})
 await page.waitForFunction('window.take',{timeout:15000})
 const frames=full?Array.from({length:900},(_,i)=>i):process.argv.slice(3).map(Number)
 let pipe,exit
 if(full){
 pipe=spawn(ff,['-hide_banner','-loglevel','warning','-nostats','-threads','2','-f','image2pipe','-framerate','60','-vcodec','mjpeg','-i','-','-i',out('score.wav'),'-filter_threads','2','-vf','scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-preset','veryfast','-threads','3','-crf','15','-maxrate','55M','-bufsize','90M','-g','120','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','256k','-movflags','+faststart','-n',out('Midnight-Interchange.mp4')],{stdio:['pipe','inherit','inherit'],windowsHide:true})
 exit=once(pipe,'exit')
 }
 for(let i of frames){
 const jpg=Buffer.from(await page.evaluate(i=>window.take(i),i),'base64')
 if(!full)fs.writeFileSync(out('test'+i+'.jpg'),jpg)
 else if(!pipe.stdin.write(jpg))await once(pipe.stdin,'drain')
 if(!full||i%30===0)console.log(i,jpg.length,new Date().toISOString())
 }
 if(full){pipe.stdin.end();if((await exit)[0])throw Error('encoder')}
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
