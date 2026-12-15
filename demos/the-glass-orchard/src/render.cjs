const fs=require('fs'),path=require('path'),http=require('http'),{spawn}=require('child_process'),{once}=require('events')
const outputDir=path.join(__dirname,'..','out')
fs.mkdirSync(outputDir,{recursive:true})
const pup=require('puppeteer-core')
const ff=process.env.FFMPEG_PATH || 'ffmpeg'
const out=f=>path.join(outputDir,f)
const movie=process.argv[2]==='final', W=movie?3840:+process.argv[2], H=W*9/16, frames=movie?Array.from({length:720},(_,i)=>i/60):process.argv.slice(3).map(Number)
let browser,encoder,count=0
const server=http.createServer(async(req,res)=>{
 if(req.url=='/pixels'&&req.method=='POST'&&movie){
 let buf=[];for await(const chunk of req)buf.push(chunk)
 const data=Buffer.concat(buf)
 if(data.length!==W*H*4)throw Error('wrong dimensions')
 if(!encoder.stdin.write(data))await once(encoder.stdin,'drain')
 count++;res.end('ok');return}
 let file={'/three.js':path.join(path.dirname(require.resolve('three')),'three.module.min.js'),'/film.js':path.join(__dirname,'film.js')}[req.url]
 if(file){res.setHeader('Content-Type','text/javascript');res.end(fs.readFileSync(file))}else res.end('<body><script type=module src=/film.js></script>')
})
async function main(){
 server.listen(0,'127.0.0.1');await once(server,'listening')
 browser=await pup.launch({executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,userDataDir:out('chrome-'+(movie?'film':'test')),args:['--enable-gpu','--use-angle=d3d11','--disable-background-networking','--no-first-run','--disable-extensions','--disable-sync','--disable-dev-shm-usage','--disable-renderer-backgrounding']})
 const page=await browser.newPage()
 page.on('console',m=>console.log(m.text()));page.on('pageerror',m=>console.error(m))
 await page.goto('http://127.0.0.1:'+server.address().port+'/?w='+W)
 const info=await page.evaluate(()=>window.info)
 console.log(info);if(!info||/SwiftShader/i.test(info))throw Error('GPU unavailable')
 let done
 if(movie){
 fs.writeFileSync(out('render.log'),info+'\n')
 encoder=spawn(ff,['-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',W+'x'+H,'-r','60','-i','pipe:0','-i',out('score.wav'),'-filter_threads','2','-vf','vflip,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','veryfast','-threads:v','3','-crf','15','-maxrate','78M','-bufsize','120M','-g','120','-c:a','aac','-b:a','256k','-af','volume='+process.argv[3]+'dB','-movflags','+faststart',out('The Glass Orchard.mp4')],{stdio:['pipe','inherit','inherit']})
 done=once(encoder,'close')
 }
 let start=Date.now()
 for(const t of frames){
 let data=await page.evaluate(async(t,m)=>window.paint(t,m),t,movie)
 if(!movie)fs.writeFileSync(out('t'+t+'.png'),Buffer.from(data.split(',')[1],'base64'))
 if(!movie||count%30===0){let s=[t,count,(Date.now()-start)/1000].join(' ');console.log(s);if(movie)fs.appendFileSync(out('render.log'),s+'\n')}
 }
 if(movie){encoder.stdin.end();if((await done)[0]!==0||count!==720)throw Error('encode')}
}
main().catch(e=>{console.error(e);process.exitCode=1;encoder?.stdin.end()}).finally(async()=>{await browser?.close();server.close()})
