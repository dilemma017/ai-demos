const fs=require('fs'),path=require('path'),cp=require('child_process'),{once}=require('events')
const P=s=>path.join(__dirname,s),puppeteer=require('puppeteer-core')
const ff='ffmpeg'
const args=process.argv.slice(2),final=args[0]==='film',w=final?3840:+args.shift()||960,h=w*9/16,N=840
async function start(){
let b=await puppeteer.launch({timeout:180000,protocolTimeout:240000,executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,pipe:true,args:['--disable-background-networking','--enable-gpu','--use-angle=d3d11','--disable-gpu-watchdog','--disable-background-timer-throttling','--disable-renderer-backgrounding','--no-first-run']})
try{
const page=await b.newPage()
let error=false;page.on('pageerror',e=>{error=true; console.error(e)})
page.on('console',m=>{if(m.type()==='error')error=true;console.log(m.text())})
await page.setContent('<body style="margin:0"></body>')
await page.addScriptTag({type:'module',content:fs.readFileSync(path.join(path.dirname(require.resolve('three')),'three.module.js'),'utf8').replace(/export \{([^}]*)\};\s*$/,(_,a)=>'window.T={'+a.replace(/(\w+) as (\w+)/g,'$2:$1')+'};')})
await page.waitForFunction('window.T',{timeout:150000})
await page.evaluate(([w,h])=>{window.W=w;window.H=h},[w,h])
await page.addScriptTag({content:['scene','aircraft','gorge','valley','camera'].map(x=>fs.readFileSync(P(x+'.js'),'utf8')).join('\n;\n')})
console.log(await page.evaluate(()=>window.device));console.log(JSON.stringify(await page.evaluate(()=>window.check())))
let proc,done
if(final){
proc=cp.spawn(ff,['-hide_banner','-loglevel','warning','-y','-threads','2','-f','image2pipe','-framerate','60','-vcodec','mjpeg','-i','pipe:0','-i',P('score.wav'),'-filter_threads','2','-vf','scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-c:v','libx264','-preset','veryfast','-threads','3','-crf','16','-maxrate','78M','-bufsize','120M','-g','120','-c:a','aac','-b:a','224k','-movflags','+faststart',P('Ravine-Express.mp4')],{stdio:['pipe','ignore','inherit'],windowsHide:true})
done=once(proc,'exit');proc.stdin.on('error',console.error)
}
let now=Date.now()
for(const i of final?Array.from({length:N},(_,i)=>i):args.map(Number)){
let jpeg=await page.evaluate(i=>window.draw(i/60),i)
let buf=Buffer.from(jpeg.split(',')[1],'base64')
if(error||buf.length<5000)throw Error('empty frame')
if(final){if(proc.exitCode!==null)throw Error('encoder stopped');if(!proc.stdin.write(buf))await once(proc.stdin,'drain')}
else fs.writeFileSync(P('test'+i+'.jpg'),buf)
if(final&&!(i%60))fs.appendFileSync(P('render.log'),new Date().toISOString()+' frame '+i+' '+JSON.stringify(await page.evaluate(()=>window.device))+'\n')
if(!final||!(i%60))console.log(i,buf.length,Math.round((Date.now()-now)/100)/10+'s')
}
if(proc){proc.stdin.end();if((await done)[0])throw Error('encoding')}
}finally{await b.close()}
}
start().catch(e=>{console.error(e);process.exit(1)})
