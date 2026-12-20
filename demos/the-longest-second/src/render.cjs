const fs=require('fs'),path=require('path'),http=require('http'),{spawn}=require('child_process'),{once}=require('events')
const puppet=require('puppeteer-core')
const out=file=>path.join(__dirname,file)
const ff=process.env.FFMPEG_PATH||'ffmpeg'
const mode=process.argv[2]||'test',sample=mode==='sample',full=mode==='final'||sample,w=full||mode==='proof'?3840:960
const movie=out(sample?'jump-test.mp4':'The-Longest-Second.mp4')
if(!['test','proof','final','sample'].includes(mode)) throw Error('Expected test, proof, sample or final')
if(full&&fs.existsSync(movie)) throw Error('Output already exists: '+movie)
if(full&&!fs.existsSync(out('score.wav'))) throw Error('Run npm run score first')
;(async()=>{
let browser,server,enc
try{
 browser=await puppet.launch({...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'}),headless:true,args:['--disable-gpu','--no-first-run','--disable-background-networking','--disable-extensions','--disable-sync','--disable-component-update','--no-default-browser-check','--disable-crash-reporter'],protocolTimeout:900000})
 const page=await browser.newPage()
 if(full){
 enc=spawn(ff,['-loglevel','warning','-n','-f','rawvideo','-pix_fmt','rgba','-s','3840x2160','-r','60','-i','pipe:0','-i',out('score.wav'),'-filter_threads','2','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-threads','3','-preset','veryfast','-crf','16','-maxrate','58M','-bufsize','90M','-c:a','aac','-b:a','256k','-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0','-movflags','+faststart',...(sample?['-t','0.05']:[]),movie],{stdio:['pipe','ignore','inherit']})
 enc.on('error',err=>console.error(err.message))
 const started=once(enc,'spawn'); await started
 enc.stdin.on('error',e=>console.error(e.message))
 }
 server=http.createServer(async(req,res)=>{
 if(req.method==='GET'){res.end('<html></html>');return}
 if(req.method!=='POST'||req.url!=='/frame'||req.headers.origin!=='http://127.0.0.1:'+server.address().port||Number(req.headers['content-length'])!==3840*2160*4||!enc||enc.exitCode!==null){res.writeHead(500);res.end();return}
 try{for await(const buf of req)if(!enc.stdin.write(buf))await once(enc.stdin,'drain')}catch{res.writeHead(500);res.end();return}
 res.end('ok')})
 server.listen(0,'127.0.0.1');await once(server,'listening')
 await page.goto('http://127.0.0.1:'+server.address().port)
 await page.addScriptTag({path:out('film.js')})
 await page.evaluate(w=>init(w),w)
 if(full){
 let start=Date.now()
 for(let n=sample?351:0;n<(sample?354:720);n++){
 await page.evaluate(async n=>{draw(n/60);let r=await fetch('/frame',{method:'POST',body:g.getImageData(0,0,3840,2160).data});if(!r.ok)throw Error('encoder stopped')},n)
 if(n%30===0||n===719){let message=(n+1)+' / 720, '+((Date.now()-start)/1000).toFixed(1)+'s';console.log(message);fs.appendFileSync(out('render.log'),message+'\n')}}
 const done=once(enc,'close');enc.stdin.end();let [code]=await done;if(code!==0)throw Error('ffmpeg '+code)
 }else{
 let times=process.argv.slice(3).map(Number);if(!times.length)times=[0,1.3,1.56,2,3,4,5.4,6.1,7.3,8.5,9.5,9.85,10.05,10.32,11.86]
 for(let t of times){let data=await page.evaluate(t=>{draw(t);return screen.toDataURL('image/jpeg',.962).split(',')[1]},t)
 fs.writeFileSync(out(mode+t+'.jpg'),Buffer.from(data,'base64'))}
 }
}finally{server?.close();enc?.stdin.end();if(browser)await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
