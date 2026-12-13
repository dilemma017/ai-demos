const outDir = require('path').join(__dirname, '..', 'out')
require('fs').mkdirSync(outDir, { recursive: true })
const tool = name => process.env[name.toUpperCase() + '_PATH'] || name
const fs=require('fs'),p=require('path'),cp=require('child_process'),{once}=require('events')
const puppet=require('puppeteer-core')
const dir=outDir, join=n=>p.join(dir,n)
const ff=tool('ffmpeg')
const full=process.argv[2]==='final', W=full?3840:Number(process.argv[2]), N=840
async function main(){
 const b=await puppet.launch({executablePath:process.env.CHROME_PATH,headless:'shell',userDataDir:join('cpu-profile'),args:['--disable-gpu','--disable-accelerated-2d-canvas','--disable-background-networking','--disable-extensions','--disable-dev-shm-usage','--no-first-run','--disable-component-update','--disk-cache-size=1','--no-default-browser-check']})
 try{
 const pg=await b.newPage()
 pg.on('pageerror',e=>console.error(e));pg.on('console',m=>console.log(m.text()))
 await pg.evaluate(w=>{window.W=w},W)
 await pg.addScriptTag({content:fs.readFileSync(p.join(__dirname,'sea.js'),'utf8')})
 let enc,ended
 if(full){
 enc=cp.spawn(ff,['-hide_banner','-loglevel','error','-n','-threads','2','-f','image2pipe','-framerate','60','-vcodec','mjpeg','-i','-','-i',join('score.wav'),'-filter_threads','2','-vf','scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-threads','3','-preset','veryfast','-crf','15','-maxrate','57M','-bufsize','90M','-g','120','-c:a','aac','-b:a','256k','-movflags','+faststart',join('Moonlit-Regatta.mp4')],{stdio:['pipe','ignore','inherit'],windowsHide:true})
 ended=once(enc,'close')
 }
 let start=Date.now()
 for(const f of full?Array.from({length:N},(_,i)=>i):process.argv.slice(3).map(Number)){
 const data=await pg.evaluate(f=>window.draw(f/60),f),buff=Buffer.from(data.split(',')[1],'base64')
 if(!full)fs.writeFileSync(join('test'+W+'-'+f+'.jpg'),buff)
 else if(!enc.stdin.write(buff))await once(enc.stdin,'drain')
 if(!full||f%30===0||f===N-1){const line=[f,W,W*9/16,buff.length,(Date.now()-start)/1000].join(' ');console.log(line);if(full)fs.appendFileSync(join('render.log'),line+'\n')}
 }
 if(enc){enc.stdin.end();if((await ended)[0]!==0)throw Error('encoder failed')}
 }finally{await b.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
