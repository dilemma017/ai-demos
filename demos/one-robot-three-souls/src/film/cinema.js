function project(v,ref){
 const c=ref?reflectionCamera:camera
 const r=v.clone().project(c)
 return V(r.x*W/H*.5,r.y*(ref?-.5:.5),r.z)
}
function samplePose(t,output,clear){
 const m=mood(t)
 for(let [k,v] of Object.entries(m))if(k!=='t')ui[k].value=v
 pose(t,lead)
 if(typeof focusDetail==='function')focusDetail(t)
 if(t>=29.51){
  pose(t,rouge)
  pose(t,violet)
 }
 const j=optics(t)
 lights(m);phrase(m)
 if(typeof gild==='function')gild(m)
 ui.reply.value=m.coda
 ui.cue.value.copy(project(lead.heart,false))
 ui.echo.value.copy(project(lead.heart,true))
 ui.signal.value.copy(project(lead.source,false))
 ui.mirrorSignal.value.copy(project(lead.source,true))
 ui.realLight.value=.676*lead.a.effect+.448*lead.a.accent
 ui.ghostLight.value=.66*ui.realLight.value
 const point=(p,ref=false)=>{
   const v=project(p,ref)
   return [+(.5+v.x*H/W).toFixed(5),+(.5-v.y).toFixed(5)]
 }
 const marks={}
 for(let p of players){
  if(p.id&&t<29.51)continue
  let upper=p.head.localToWorld(V(0,.27,-.075))
  marks[p.id]={face:point(p.eye),crown:point(upper),tip:point(p.tip),contact:point(p.source),hand:point(p.hand),neck:point(p.neck),echo:point(p.eye,true),echoCrown:point(upper,true),reach:p.reach.map(x=>+x.toFixed(5)),angle:+(p.head.rotation.x+p.torso.rotation.x).toFixed(4),onset:p.a.at.t}
 }
 const low=ui.baseDir.value.y-ui.lens.value*ui.dY.value.y
 const eye=camera.position
 const reflect=low<0&&(eye.y/-low<6.56+4*m.chorus+Math.hypot(eye.x,eye.z))
 renderer.setScissorTest(false)
 renderer.setRenderTarget(output)
 if(clear)renderer.clear(true,true,true)
 renderer.shadowMap.needsUpdate=true
 for(let row=0;row<parts;row++){
  const y=row*subH,bottom=H-y-subH
  camera.setViewOffset(W,H,0,y-pad,W,tileH)
  reflectionCamera.setViewOffset(W,H,0,bottom-pad,W,tileH)
  setCast(t,false)
  renderer.setRenderTarget(direct)
  renderer.clear(true,true,true);renderer.render(scene,camera)
  renderer.setRenderTarget(glass)
  renderer.clear(true,true,true)
  const dy=ui.baseDir.value.y+2.*ui.lens.value*(bottom/H-.5)*ui.dY.value.y
  if(reflect&&dy<0){
   setCast(t,true)
   renderer.render(scene,reflectionCamera)
  }
  ui.tile.value.x=bottom
  renderer.setRenderTarget(output)
  renderer.setScissor(0,bottom,W,subH);renderer.setScissorTest(true)
  renderer.render(comp,screenCam)
  renderer.setScissorTest(false)
 }
 camera.clearViewOffset();reflectionCamera.clearViewOffset()
 return {shot:j,marks,reflect,chains:chain,orbs:orbN,deviceScale:W,tiles:parts,cast:[spiritLevel(t,-1),spiritLevel(t,1),spiritLevel(t,-1,true),spiritLevel(t,1,true)].map(v=>+v.toFixed(4))}
}
const integrated=CAPS.float?new T.WebGLRenderTarget(W,H,{type:T.HalfFloatType,depthBuffer:false,stencilBuffer:false}):null
const finish=new T.Scene()
if(integrated){
 const resolve=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms:{source:{value:integrated.texture},size:{value:new T.Vector2(W,H)}},depthTest:false,depthWrite:false,
  vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:'uniform sampler2D source; uniform vec2 size; void main(){vec3 x=texture2D(source,gl_FragCoord.xy/size).rgb;gl_FragColor=vec4(sqrt(max(x,vec3(0.))),1.);}'
 }))
 resolve.frustumCulled=false;finish.add(resolve)
}
function draw(t,i){
 // Temporal samples around the centre of exposure are re-animated poses.
 // Keep both sides of each editorial cut independent, including the downbeat.
 const rush=t>=47.61&&t<47.89||t>48.055&&t<49.15
 const plucks=t>=21.033&&t<22.968
 const faster=t<11.881||t>=20.49&&t<21.034||t>=29.692&&t<30.93||t>=31.602&&t<31.985||t>=33.966&&t<34.327||t>=36&&t<37.47||t>=51.845&&t<54.282||t>=55.274&&t<56.24
 const precision=typeof macroShutter==='function'?macroShutter(t):null
 const count=MASTER&&integrated&&(t-cuts[take(t)]>.006)?(precision?precision.samples:rush||plucks?5:faster?3:1):1
 if(count===1){ui.exposure.value=0;return {...samplePose(t,null,true),subsamples:1}}
 const length=precision?precision.angle:rush?.257:plucks?.313:.218
 ui.exposure.value=1/count
 let report
 for(let k=0;k<count;k++){
  // A soft shutter suppresses multiple contours on the fastest plucks.
  if(precision)ui.exposure.value=(.25+.75*sin(PI*(k+.5)/count)**2)/(.625*count)
  const offset=(k-(count-1)*.5)*length/count
  const frame=samplePose(t+offset/60,integrated,k===0)
  if(k===(count-1)*.5)report=frame
 }
 renderer.setRenderTarget(null);renderer.clear(true,true,true);renderer.render(finish,screenCam)
 return {...report,subsamples:count}
}
