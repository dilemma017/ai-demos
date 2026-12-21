// Local WebGL production driver. No network resources.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process');
const root=__dirname, file=s=>path.join(root,s);
const pp=require('puppeteer-core');
const ff=process.env.FFMPEG_PATH || 'ffmpeg';
const final=process.argv[2]==='final', W=final?3840:+process.argv[2],H=W*9/16;
const first=Number(process.argv[3]||0), count=Number(process.argv[4]||840);
const times=final?Array.from({length:count},(_,i)=>(i+first)/60):process.argv.slice(3).map(Number);
let child, browser, written=0, start=Date.now();
const server=http.createServer((req,res)=>{
 if(req.url==='/favicon.ico'){res.writeHead(204).end();return}
 if(req.url==='/'){res.setHeader('content-type','text/html');return res.end('<body style="margin:0"><script type=module src="/scene.js"></script>')}
 if(req.url==='/three.js'||req.url==='/scene.js'){
 res.setHeader('content-type','text/javascript');return fs.createReadStream(req.url==='/three.js'?path.join(path.dirname(require.resolve('three')),'three.module.min.js'):file('scene.js')).pipe(res)}
 if(req.url==='/pixels'&&req.method==='POST'){
 let chunks=[];req.on('data',d=>chunks.push(d));req.on('end',()=>{
 const data=Buffer.concat(chunks); if(data.length!==W*H*4)throw Error(data.length);
 if(final)child.stdin.write(data,()=>res.end('ok'));
 else{let r=cp.spawnSync(ff,['-loglevel','error','-y','-threads','2','-f','rawvideo','-pix_fmt','rgba','-s',W+'x'+H,'-i','-','-vf','vflip','-frames:v','1','-threads','2',file('test-'+times[written]+'.png')],{input:data,windowsHide:true});if(r.status)throw Error(r.stderr);res.end('ok')}
 if(++written%10===0||!final||written===times.length){let info=(first+written)+'/840'+' '+Math.round((Date.now()-start)/100)/10+' s';console.log(info);if(final)fs.writeFileSync(file('progress.txt'),info)}
 });return}
 res.writeHead(404).end()
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 browser=await pp.launch({executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,protocolTimeout:180000,args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--disable-background-networking','--disable-extensions','--disable-renderer-backgrounding','--no-first-run']});
 let page=await browser.newPage();page.on('pageerror',e=>console.error(e));page.on('console',m=>console.log(m.text().slice(0,3500)));
 await page.goto('http://127.0.0.1:'+server.address().port);
 await page.evaluate(([w,h])=>window.init(w,h),[W,H]);
 let exit;
 if(final){
 child=cp.spawn(ff,['-hide_banner','-loglevel','warning','-n','-threads','2','-f','rawvideo','-pix_fmt','rgba','-s',W+'x'+H,'-r','60','-i','-',...(process.argv[5]?['-an']:['-i',file('score.wav')]),'-filter_threads','2','-vf','vflip,scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','h264_nvenc','-preset','p6','-tune','hq','-rc','vbr','-cq','17','-b:v','44M','-maxrate','65M','-bufsize','90M','-profile:v','high','-g','120','-bf','3','-threads','2',...(process.argv[5]?[]:['-c:a','aac','-b:a','256k']),'-movflags','+faststart',file(process.argv[5]||'Skywhale-Crossing.mp4')],{stdio:['pipe','ignore','inherit'],windowsHide:true});
 exit=new Promise(r=>child.on('close',r));child.stdin.on('error',e=>{console.error(e);browser.close()})}
 for(const time of times) await page.evaluate(t=>window.frame(t),time);
 if(child){child.stdin.end();if(await exit)throw Error('ffmpeg failed')}
 if(written!==times.length)throw Error('incomplete')
})().catch(err=>{console.error(err);process.exitCode=1;child?.stdin.end()}).finally(async()=>{server.close();server.closeAllConnections();await browser?.close()})
