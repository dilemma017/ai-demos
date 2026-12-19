const fs=require("fs"), path=require("path"),cp=require("child_process"),{once}=require("events");
const at=n=>path.resolve(__dirname,n),read=n=>fs.readFileSync(at(n),'utf8');

const puppeteer=require('puppeteer-core'),WS=require('ws');
const ff='ffmpeg';
const [mode,...args]=process.argv.slice(2),final=mode==='final',test=mode==='proof';
if(!final && (!test || !args.length || args.some(t=>!/^\d+(\.\d+)?$/.test(t) || +t>=14))) throw Error('Use proof with timestamps in seconds, or final');
const W=final||test?3840:960,H=W*9/16, frames=840;
(async()=>{
const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,protocolTimeout:7200000,
args:['--enable-gpu','--use-angle=d3d11','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--ignore-gpu-blocklist','--disable-extensions','--disable-background-networking','--no-first-run']});
let server,enc;
try{
const p=await browser.newPage();let failed=false;
p.on('pageerror',e=>{failed=true;console.error(e.message)});p.on('console',m=>{if(m.type()==='error')failed=true;console.log(m.text())});
await p.addScriptTag({content:'var exports={};\n'+fs.readFileSync(require.resolve('three'),'utf8')+'\nwindow.THREE=exports;'});
await p.addScriptTag({content:'(()=>{const W='+W+',H='+H+';\n'+['stage.js','coupe.js','spray.js','film.js'].map(read).join('\n')+'\n})();'});
if(failed)throw Error('initialization');
if(!final){
for(const t of args){
const data=await p.evaluate(t=>{draw(+t);return canvas.toDataURL('image/jpeg',.98).split(',')[1]},t);
if(failed)throw Error('shader');fs.writeFileSync(at(mode+t+'.jpg'),Buffer.from(data,'base64'));console.log(t);
}
}else{
const token=require('crypto').randomBytes(16).toString('hex');
server=new WS.WebSocketServer({host:'127.0.0.1',port:0,path:'/'+token,perMessageDeflate:false});
await once(server,'listening');
const conn=once(server,'connection');
await p.evaluate(url=>{window.sock=new WebSocket(url)},'ws://127.0.0.1:'+server.address().port+'/'+token);
const [sock]=await conn;
const bufSize=W*H*4;
enc=cp.spawn(ff,['-hide_banner','-loglevel','warning','-n','-f','rawvideo','-pix_fmt','rgba','-s',W+'x'+H,'-r','60','-i','pipe:0','-i',at('score.wav'),'-filter_threads','2','-vf','vflip,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','h264_nvenc','-preset','p5','-rc','vbr','-cq','17','-b:v','48M','-maxrate','70M','-bufsize','90M','-g','120','-bf','3','-threads','2','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','192k','-movflags','+faststart',at('Redline-Mirage.mp4')],{stdio:['pipe','inherit','inherit'],windowsHide:true});
const closed=once(enc,'close');let n=0,start=Date.now();
enc.stdin.on('error',()=>sock.terminate());
enc.on('exit',code=>{if(code) sock.terminate()});
sock.on('message',b=>{if(b.length!==bufSize)throw Error('frame size');
n++;if(n%30===0||n===1){const line=n+' frames in '+((Date.now()-start)/1000).toFixed(1)+'s';console.log(line);fs.appendFileSync(at('render.log'),line+'\n')}
if(n===frames)enc.stdin.end(b);else if(enc.stdin.write(b)) sock.send('ok');else enc.stdin.once('drain',()=>sock.send('ok'));
if(n===frames) sock.send('end');
});
await p.evaluate(n=>new Promise((resolve,reject)=>{
const rgba=new Uint8Array(canvas.width*canvas.height*4),gl=canvas.getContext('webgl2');let i=0;
function send(){draw(i++/60);gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,rgba);if(gl.isContextLost())return reject(Error('context'));sock.send(rgba)}
sock.onclose=()=>reject(Error('encoding'));sock.onmessage=e=>e.data==='end'?resolve():send();send()
}),frames);
const [code]=await closed;if(code||failed||n!==frames)throw Error('failed export');console.log('Complete',n)
}
}finally{if(enc&&enc.exitCode===null)enc.kill();if(server)server.close();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

