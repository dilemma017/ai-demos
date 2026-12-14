require('node:fs').mkdirSync(require('node:path').join(__dirname,'../out'),{recursive:true})
const puppeteer=require('puppeteer-core'), WS=require('ws'),fs=require('fs'),path=require('path'),{spawn}=require('child_process')
const toolPath=name=>process.env[name.toUpperCase()+'_PATH']||name
const file=f=>path.join(__dirname,'../out',f)
const [mode,...args]=process.argv.slice(2), final=mode==='final', width=final||mode==='proof'?3840:1280
async function render(){
 if(!process.env.CHROME_PATH) throw Error('Set CHROME_PATH to the Chrome executable')
 if(final && fs.existsSync(file('Foxfire.mp4'))) throw Error('out/Foxfire.mp4 already exists')
 const server=new WS.Server({host:'127.0.0.1',port:0})
 await new Promise(r=>server.once('listening',r))
 let browser
 try {
 browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH,headless:'shell',protocolTimeout:0,args:['--disable-gpu','--disable-accelerated-2d-canvas','--disable-background-networking','--disable-dev-shm-usage','--no-first-run','--disable-features=Translate','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
 const page=await browser.newPage()
 page.on('console',m=>console.log(m.text()))
 page.on('pageerror',e=>console.log(e))
 await page.evaluate(w=>window.W=w,width)
 for (const f of ['timing.js','paint.js','fox.js','forest.js','valley.js','film.js'])await page.addScriptTag({path:path.join(__dirname,f)})
 const frames=final?Array.from({length:870},(_,i)=>i):args.map(Number)
 let i=0,proc,done
 if(final){
 const ff=['-nostdin','-hide_banner','-loglevel','warning','-n','-threads','2','-f','image2pipe','-framerate','60','-vcodec','mjpeg','-i','pipe:0','-i',file('score.wav'),'-filter_threads','2','-vf','scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709:flags=bicubic+accurate_rnd,format=yuv420p','-c:v','libx264','-threads','3','-preset','veryfast','-crf','15','-maxrate','78M','-bufsize','126M','-pix_fmt','yuv420p','-color_range','tv','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-c:a','aac','-b:a','224k','-movflags','+faststart',file('Foxfire.mp4')]
 proc=spawn(toolPath('ffmpeg'),ff,{stdio:['pipe','inherit','inherit'],windowsHide:true})
 done=new Promise(r=>proc.on('close',r))
 }
 let start=Date.now()
 server.once('connection',socket=>socket.on('message',buf=>{
 let n=frames[i++]
 if(!final){fs.writeFileSync(file(mode+n+'.jpg'),buf);socket.send('ok')}
 else if(proc.stdin.write(buf))socket.send('ok');else proc.stdin.once('drain',()=>socket.send('ok'))
 if(!final||i%30===0){let s=i+'/'+frames.length+' '+Math.round((Date.now()-start)/100)/10+' s '+buf.length; console.log(s);if(final) fs.appendFileSync(file('progress.txt'),s+'\n')}
 }))
 await page.evaluate(async (port,frames)=>{
 let socket=new WebSocket('ws://127.0.0.1:'+port)
 await new Promise(r=>socket.onopen=r)
 for(let f of frames){
 draw(f/60)
 let blob=await new Promise(r=>canvas.toBlob(r,'image/jpeg',.98))
 await new Promise(r=>{socket.onmessage=r;socket.send(blob)})
 }
 socket.close()
 },server.address().port,frames)
 if(final){proc.stdin.end();if(await done)throw Error('encoder failed')}
 }finally{server.close();if(browser)await browser.close()}
}
render().catch(e=>{console.error(e);process.exit(1)})
