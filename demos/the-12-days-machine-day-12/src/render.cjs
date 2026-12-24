// Node entry point. All dependencies are local. Raw pixels travel over a private
// loopback socket with encoder backpressure. No screen recording or wall clock.
const {ffmpeg,chrome,puppeteer,three,get}=require('./paths.cjs');
const {WebSocketServer}=require('ws');
const http=require('node:http'), fs=require('node:fs'),path=require('node:path');
const {randomUUID,createHash}=require('node:crypto'),{spawn}=require('node:child_process'),{once}=require('node:events');
const [kind,id,tag,width='3840',selection='']=process.argv.slice(2);
const day=Number(id), W=Number(width), H=W*9/16;
const audio=kind==='movie',movie=audio||kind==='clip';
if(day!==12||!['movie','clip','still','check'].includes(kind)||!tag||!/^[a-zA-Z0-9_-]+$/.test(tag)||!Number.isInteger(W)||W%16||W<320||W>3840||movie&&W!==3840) throw Error('Expected mode, 12, tag, width and optional frames');
const base='checks',logfile=get(base,tag+'.json'),file=get(audio?'out':base,tag+'.mp4');
const report={kind,id,day,tag,W,H,fps:60,shots:[],motion:[],frames:0,started:new Date().toISOString()};
let encoder,done,browser,port,next,server,nonce=randomUUID(),errors=[];
const sha=b=>createHash('sha256').update(b).digest('hex');
const put=(p,b)=>fs.writeFileSync(p,b,{flag:'wx'});
function launchEncoder(){
  const wav=get(base,tag+'.wav');
  const args=['-n','-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s',W+'x'+H,'-r','60','-i','pipe:0',
  ...(audio?['-i',wav,'-c:a','aac','-b:a','320k','-ar','48000']:['-an']),
  '-vf','vflip,scale=in_range=full:out_range=limited:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p',
  '-c:v','libx264','-preset','medium','-profile:v','high','-level:v','5.2','-crf','15','-maxrate','23000k','-bufsize','27500k','-g','120','-bf','3',
  '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',file];
  report.encoder=args;
  encoder=spawn(ffmpeg,args,{stdio:['pipe','ignore','inherit'],windowsHide:true});
  encoder.stdin.on('error',e=>errors.push(String(e)));
  done=once(encoder,'close');
}
async function handle(req,res){
  const u=req.url;
  if(req.headers.host!=='127.0.0.1:'+port || !u.startsWith('/'+nonce+'/')){res.writeHead(404);res.end();return}
  const name=u.slice(nonce.length+2);
  if(name===''){res.setHeader('content-type','text/html');res.end('<!doctype html><meta charset="utf-8"><script type="importmap">{"imports":{"three":"./three.js"}}</script><body></body>');return}
  let source;
  if(name==='three.js') source=path.join(three,'build/three.module.min.js');
  else if(name==='rounded.js') source=path.join(three,'examples/jsm/geometries/RoundedBoxGeometry.js');
  else if(/^[a-z0-9-]+\.mjs$/.test(name)) source=get('src',name);
  if(!source || !fs.existsSync(source)){res.writeHead(404);res.end();return}
  res.setHeader('content-type','application/javascript');res.end(fs.readFileSync(source));
}
async function main(){
  if(fs.existsSync(logfile)||movie&&fs.existsSync(file)) throw Error('Choose a fresh version');
  const {arrange}=await import('./parts.mjs'),s=arrange(day);
  report.score=sha(JSON.stringify(s));report.phrases=s.phrases;
  const [a=0,b=s.frames]=selection?selection.split(',').map(Number):[];
  let frames=selection?selection.split(',').map(Number):[0,12,s.last,s.frames-1];
  if(movie){if(audio&&selection) throw Error('Full episode required');next=a;frames=Array.from({length:b-a},(_,i)=>a+i)}
  if(frames.some(x=>x<0||x>=s.frames||!Number.isInteger(x)))throw Error('Frame outside score');
  server=http.createServer((req,res)=>handle(req,res).catch(e=>{errors.push(String(e));res.writeHead(500);res.end()}));
  server.listen(0,'127.0.0.1');await once(server,'listening');port=server.address().port;
  if(movie){
    const wss=new WebSocketServer({noServer:true,perMessageDeflate:false,maxPayload:W*H*4});
    server.on('upgrade',(req,socket,head)=>{
      if(req.headers.origin!=='http://127.0.0.1:'+port||req.url!=='/'+nonce+'/rgba'||wss.clients.size){socket.destroy();return}
      wss.handleUpgrade(req,socket,head,ws=>{
        ws.on('error',e=>errors.push(String(e)));
        ws.on('message',(data,binary)=>{
          if(!binary||data.length!==W*H*4||!encoder||encoder.stdin.destroyed){ws.close();return}
          encoder.stdin.write(data,e=>{if(e){errors.push(String(e));ws.close();return}
            report.frames++;ws.send(String(next++))});
        });
      });
    });
  }
  browser=await puppeteer.launch({executablePath:chrome,headless:true,pipe:true,protocolTimeout:720000,
    args:['--enable-gpu',...(process.platform==='win32'?['--use-angle=d3d11']:[]),'--ignore-gpu-blocklist','--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
  const page=await browser.newPage();
  page.on('pageerror',e=>{errors.push(e.message); console.error(e)});
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text()); if(m.type()!=='debug') console.log(m.text().slice(-1600))});
  await page.goto('http://127.0.0.1:'+port+'/'+nonce+'/');
  report.build=await page.evaluate(async({day,W,H,movie,diagnose})=>{
    const mod=await import('./stage.mjs'), stage=await mod.build(day,W,H,diagnose);
    const {canvas,gl}=stage,debug=gl.getExtension('WEBGL_debug_renderer_info');
    const rgba=movie?new Uint8Array(W*H*4):null;
    let ws;
    if(movie){
      ws=new WebSocket(location.href.replace('http:','ws:')+'rgba');
      await new Promise((ok,fail)=>{ws.onopen=ok;ws.onerror=fail});
    }
    const small=document.createElement('canvas');small.width=Math.min(1280,W);small.height=small.width*9/16;
    const ctx=small.getContext('2d');ctx.imageSmoothingQuality='high';
    window.verifyGeometry=()=>stage.verify();
    window.shot=async(f,save)=>{
      const state=stage.draw(f);
      if(gl.isContextLost())throw Error('GPU context lost');
      let jpg,thumb;
      if(save){ctx.drawImage(canvas,0,0,small.width,small.height);thumb=small.toDataURL('image/jpeg',.965).split(',')[1];jpg=canvas.toDataURL('image/jpeg',.98).split(',')[1]}
      if(movie){
        gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
        await new Promise((ok,fail)=>{
          ws.onclose=()=>fail(Error('Encoder connection closed'));
          ws.onmessage=e=>Number(e.data)===f?ok():fail(Error('Unexpected frame'));
          ws.send(rgba);
        });
      }
      return {state,jpg,thumb};
    };
    return {gpu:debug&&gl.getParameter(debug.UNMASKED_RENDERER_WEBGL),actual:[gl.drawingBufferWidth,gl.drawingBufferHeight],...stage.details};
  },{day,W,H,movie,diagnose:!movie});
  if(report.build.actual.join()!==[W,H].join())throw Error('Drawing buffer size mismatch');
  if(errors.length) throw Error(errors.join('\n'));
  console.log(JSON.stringify(report.build).slice(0,900));
  if(kind==='check'){
    report.geometry=await page.evaluate(()=>window.verifyGeometry());
    console.log(JSON.stringify(report.geometry));
  }
  if(movie) launchEncoder();
  const t=Date.now();
  const saves=new Set([0,12,s.last,s.frames-1,...s.phrases.map(p=>p.f),a,b-1,Math.floor((a+b)/2)]);
  for(const [i,f] of frames.entries()){
    const save=!movie||saves.has(f);
    const {state,jpg,thumb}=await page.evaluate((f,save)=>window.shot(f,save),f,save);
    if(errors.length) throw Error(errors.join('\n'));
    if(state.one)report.motion.push({f,one:state.one,two:state.two,players:state.players,bounds:state.bounds,shot:state.shot});
    if(save){
      const name=tag+'-'+f,bytes=Buffer.from(jpg,'base64');
      if(bytes.length<1200)throw Error('Empty image');
      put(get(base,name+'.jpg'),bytes);
      if(W>1280) put(get(base,name+'-sm.jpg'),Buffer.from(thumb,'base64'));
      report.shots.push({f,sha:sha(bytes),...state});
    }
    if(i===0||(i+1)%60===0||i===frames.length-1)console.log(f+'  '+((Date.now()-t)/1000).toFixed(2)+'s  '+((i+1)*1000/(Date.now()-t)).toFixed(2)+' fps rendered');
  }
  report.renderMs=Date.now()-t;
  if(movie){encoder.stdin.end();if((await done)[0]!==0||report.frames!==frames.length) throw Error('Encoder failure')}
  report.elapsedMs=Date.now()-t;
  put(logfile,JSON.stringify(report,null,2));console.log('Verified stream to '+tag);
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(encoder&&!encoder.stdin.writableEnded) encoder.stdin.end(); if(browser) await browser.close();if(server) server.close()});
