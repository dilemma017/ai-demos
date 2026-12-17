const fs=require('fs'), path=require('path'),http=require('http'), {spawn}=require('child_process');
const root=__dirname, local=f=>path.join(root,f);
const puppet=require('puppeteer-core');
const three=path.join(path.dirname(require.resolve('three')), 'three.module.js');
const ff='ffmpeg';
const [mode='test',w0='1280',...ts]=process.argv.slice(2), film=mode==='part', w=film?3840:+w0,h=w*9/16, first=film?Number(w0):0, frames=film?Number(ts[0]):ts.length;
if(film)console.log('Segment',first,frames);
let enc, count=0,start;
const server=http.createServer((req,res)=>{
 if(req.url==='/favicon.ico'){res.writeHead(204).end();return}
 if(req.url==='/'||req.url==='/three'||req.url==='/film'){
 res.setHeader('content-type',req.url==='/'?'text/html':'text/javascript');res.end(req.url==='/'?'<script type="module" src="/film"></script>':fs.readFileSync(req.url==='/three'?three:local('film.js')));return}
 if(req.method!=='POST'||req.url!='/frame/'+count){res.writeHead(404).end();return}
 let parts=[];req.on('data',d=>parts.push(d));req.on('end',()=>{
 const buf=Buffer.concat(parts);if(buf.length!==w*h*4)throw Error('short frame');
 const id=count++; if(!film)enc=spawn(ff,['-loglevel','error','-y','-threads','2','-f','rawvideo','-pix_fmt','rgba','-s',w+'x'+h,'-i','-','-vf','vflip','-frames:v','1','-threads','2',local('look-'+ts[id]+'.png')],{stdio:['pipe','ignore','inherit']});
 if(film)enc.stdin.write(buf,()=>res.end('ok'));else {enc.on('close',code=>{if(code)throw Error(code);res.end('ok')});enc.stdin.end(buf)}
 if(id%30===0||!film){const msg=count+' / '+frames+'  '+((Date.now()-start)/1000).toFixed(1)+'s';console.log(msg);if(film)fs.appendFileSync(local('render.log'),msg+'\n')}
 })
});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await puppet.launch({executablePath:process.env.CHROME_PATH,headless:true,protocolTimeout:1800000,args:['--enable-gpu',...(process.platform==='win32'?['--use-angle=d3d11']:[]),'--disable-background-networking','--disable-component-update','--no-first-run','--disable-dev-shm-usage','--disable-renderer-backgrounding']});
 const pg=await browser.newPage();pg.on('console',m=>console.log(m.text()));pg.on('pageerror',console.error);pg.on('error',e=>{console.error(e);browser.close()});
 await pg.goto('http://127.0.0.1:'+server.address().port+'/');await pg.waitForFunction('window.render!=null',{timeout:15000});
 let done;
 if(film){
 enc=spawn(ff,['-hide_banner','-loglevel','warning','-y','-threads','2','-f','rawvideo','-pixel_format','rgba','-video_size',w+'x'+h,'-framerate','60','-i','-','-filter_threads','2','-vf','vflip,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','veryfast','-threads:v','3','-crf','16','-maxrate','78M','-bufsize','120M','-g','120','-movflags','+faststart',local('part-'+first+'.mp4')],{stdio:['pipe','ignore','inherit']});
 done=new Promise(r=>enc.on('close',r));}
 start=Date.now();await pg.evaluate(async (w,h,ts)=>{await window.render(w,h,ts)},w,h,film?Array.from({length:frames},(_,i)=>(i+first)/60):ts.map(Number));
 if(film){enc.stdin.end();if(await done)throw Error('encoding failed')} console.log('Finished',count,(Date.now()-start)/1000);if(film)fs.appendFileSync(local('render.log'),'Finished '+count+'\n')
}finally{if(enc&&!enc.stdin.writableEnded)enc.stdin.end();if(browser)await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
