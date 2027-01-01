/* Draws One Robot, Three Souls in headless Chrome.
   node render.cjs stills 1152 1.6 16.3 50.5
   node render.cjs film 1920 */
'use strict'
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process')
const {once}=require('node:events')
const puppeteer=require('puppeteer')
const here=f=>path.join(__dirname,f)
const [mode,width,...times]=process.argv.slice(2)
const W=Number(width),H=W*9/16,CPU=process.env.RENDER==='cpu',movie=mode==='film'
if(!['stills','film'].includes(mode)||W%32||W<320||W>3840||!Number.isInteger(H)){console.error('node render.cjs stills <width> <seconds ...>\nnode render.cjs film <width>');process.exit(1)}
const frames=movie?Array.from({length:3480},(_,i)=>i/60):times.map(Number)
if(!frames.length||frames.some(t=>!(t>=0&&t<58)))throw Error('Times go from 0 to 58 seconds')
const notes=fs.readFileSync(here('notes.json'),'utf8')
const three=fs.readFileSync(path.join(path.dirname(require.resolve('three')),'three.cjs'),'utf8')
const OPENING=['figure','movement','house','light','mirror'].map(n=>'opening/'+n+'.js')
const FILM=['rig','moves','palace','lighting','camera','optics','cinema','macro','grand'].map(n=>'film/'+n+'.js')
// The first three seconds are their own scene.
async function scene(browser,files,list,each){
 if(!list.length)return
 const page=await browser.newPage();let fatal
 page.on('pageerror',e=>{fatal=e})
 page.on('console',m=>{if(m.type()==='error')fatal=Error(m.text())})
 const caps=await page.evaluate(()=>{const gl=document.createElement('canvas').getContext('webgl2');if(!gl)throw Error('WebGL2 is not available')
  const i=gl.getExtension('WEBGL_debug_renderer_info'),s={device:i?gl.getParameter(i.UNMASKED_RENDERER_WEBGL):'',maxTex:gl.getParameter(gl.MAX_TEXTURE_SIZE),float:!!gl.getExtension('EXT_color_buffer_float'),samples:Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES))}
  gl.getExtension('WEBGL_lose_context').loseContext();return s})
 await page.addScriptTag({content:'(function(){var exports={};'+three+'\nwindow.T=exports;})();'})
 await page.addScriptTag({content:`const W=${W},H=${H},MASTER=${W===3840},CPU=${CPU},SCORE=${notes},CAPS=${JSON.stringify(caps)};\n`+files.map(f=>fs.readFileSync(here(f),'utf8')).join('\n')})
 for(const t of list){
  if(fatal)throw fatal
  const data=await page.evaluate(t=>{draw(t,Math.round(t*60));return renderer.domElement.toDataURL('image/png').split(',')[1]},t)
  if(fatal)throw fatal
  await each(t,Buffer.from(data,'base64'))
 }
 await page.close()
}
async function main(){
 const browser=await puppeteer.launch({headless:true,protocolTimeout:900000,executablePath:process.env.CHROME||undefined,
  args:[...(CPU?['--use-gl=angle','--use-angle=swiftshader-webgl','--enable-unsafe-swiftshader']:['--enable-gpu','--ignore-gpu-blocklist']),...(process.env.NO_SANDBOX?['--no-sandbox']:[]),'--mute-audio']})
 let enc,done
 try{
  if(movie){
   enc=cp.spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-framerate','60','-vcodec','png','-i','-','-i',here('../one-robot-three-souls.mp4'),'-map','0:v','-map','1:a','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
    '-c:v','libx264','-crf','14','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','copy','-movflags','+faststart',here('../rebuilt.mp4')],{stdio:['pipe','inherit','inherit']})
   done=once(enc,'close')
  }
  let n=0
  const each=async(t,png)=>{
   if(movie){if(!enc.stdin.write(png))await once(enc.stdin,'drain')}
   else fs.writeFileSync(`still-${t}.png`,png)
   if(++n%60===0||!movie)console.log(`${n}/${frames.length}`)
  }
  await scene(browser,OPENING,frames.filter(t=>t<3),each)
  await scene(browser,FILM,frames.filter(t=>t>=3),each)
  if(enc){enc.stdin.end();const [code]=await done;if(code)throw Error('FFmpeg stopped')}
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
