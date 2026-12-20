const fs=require('fs'),http=require('http'),path=require('path'),{spawn}=require('child_process'),{once}=require('events');
const dir=__dirname, local=n=>path.join(dir,n), pp=require('puppeteer-core');
const threeModule=path.join(path.dirname(require.resolve('three')),'three.module.js');
const ff=process.env.FFMPEG_PATH || 'ffmpeg';
const final=process.argv[2]==='segment', start=Number(process.argv[3]), end=Number(process.argv[4]), W=final?3840:+process.argv[2],H=W*9/16, frames=final?Array.from({length:end-start},(_,i)=>i+start):process.argv.slice(3).map(v=>Math.round(Number(v)*60));
let browser,encoder,count=0,server,started;
async function request(req,res){
 const u=req.url.slice(1);
 const host='127.0.0.1:'+server.address().port;
 if(req.headers.host!==host||(u==='pixels'&&(req.method!=='POST'||req.headers.origin!=='http://'+host||Number(req.headers['content-length'])!==W*H*4))){res.writeHead(403);res.end();return}
 if(u==='pixels'){
  const chunks=[];for await(const chunk of req)chunks.push(chunk);
  const buffer=Buffer.concat(chunks); if(buffer.length!==W*H*4)throw Error('wrong resolution');
  if(!encoder){
   const dest=final?['-map','0:v','-vf','vflip,scale=in_range=full:out_range=tv:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p','-c:v','libx264','-threads:v','3','-preset','veryfast','-crf','15','-maxrate','62M','-bufsize','90M','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',local('work-'+start+'.mp4')]:['-vf','vflip','-frames:v','1','-threads','2',local('frame-'+W+'-'+frames[count]+'.png')];
   encoder=spawn(ff,['-loglevel','error','-y','-threads','2','-filter_threads','2','-f','rawvideo','-pix_fmt','rgba','-s',W+'x'+H,'-framerate','60','-i','pipe:0',...dest],{stdio:['pipe','ignore','inherit']});
   encoder.done=once(encoder,'close'); encoder.stdin.on('error',e=>console.error(e));
  }
  if(!encoder.stdin.write(buffer))await once(encoder.stdin,'drain');
  count++;
  if(!final||count===frames.length){encoder.stdin.end();if((await encoder.done)[0]!==0)throw Error('ffmpeg failed');encoder=null}
  if(!final||count%30===0||count===1)console.log(count,frames[count-1],((Date.now()-started)/1000).toFixed(1)+'s');
  res.end('ok');return
 }
 if(u==='favicon.ico'){res.writeHead(204);res.end();return}
 if(!u){res.setHeader('Content-Type','text/html');res.end('<canvas></canvas><script type=module src="/film.js"></script>');return}
 if(!['film.js','three.module.js'].includes(u)){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type','application/javascript');res.end(fs.readFileSync(u==='film.js'?local(u):threeModule))
}
(async()=>{
 server=http.createServer((a,b)=>request(a,b).catch(e=>{console.error(e);b.writeHead(500);b.end()}));server.listen(0,'127.0.0.1');await once(server,'listening');
 browser=await pp.launch({...(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {channel:'chrome'}),headless:true,protocolTimeout:150000,args:['--enable-gpu',...(process.platform==='win32'?['--use-angle=d3d11']:[]),'--disable-background-networking','--no-first-run','--disable-extensions','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
 const pg=await browser.newPage();let failed=false;
 pg.setDefaultNavigationTimeout(90000);
 pg.on('pageerror',e=>{failed=true;console.error(e)});pg.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404'))failed=true;console.log(m.text())});
 await pg.setCacheEnabled(false);await pg.goto('http://127.0.0.1:'+server.address().port+'/');
 await pg.evaluate(([w,h])=>window.init(w,h),[W,H]);console.log(W,H,frames.length);started=Date.now();
 for(const frame of frames){await pg.evaluate(i=>window.draw(i/60),frame);if(failed)throw Error('render error')}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(encoder){encoder.stdin.end();await encoder.done;}if(browser)await browser.close();if(server)server.close();if(server)server.closeAllConnections()})
