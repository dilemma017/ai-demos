// Two independent performances share the same rig and the same perspective.
// A specular ray below the floor is a ray from a camera at the opposite height.
const target=()=>new T.WebGLRenderTarget(W,H,{type:CAPS.float?T.HalfFloatType:T.UnsignedByteType,samples:CAPS.samples.includes(4)?4:0,depthBuffer:true,stencilBuffer:false})
const direct=target(),glass=target(),reflectionCamera=camera.clone(),comp=new T.Scene(),screenCam=new T.OrthographicCamera(-1,1,1,-1,.1,3)
const ui={exposure:{value:0},directMap:{value:direct.texture},mirrorMap:{value:glass.texture},hallMap:{value:theatre},
 res:{value:new T.Vector2(W,H)},lens:{value:0},when:{value:0},eye:{value:V()},baseDir:{value:V()},dX:{value:V()},dY:{value:V()},
 cue:{value:V()},echo:{value:V()},signal:{value:V()},mirrorSignal:{value:V()},wide:{value:0},macro:{value:0},reply:{value:0},realLight:{value:0},ghostLight:{value:0}}
const finalMat=new T.ShaderMaterial({uniforms:ui,transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendEquation:T.AddEquation,depthTest:false,depthWrite:false,vertexShader:`
void main(){gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`
uniform sampler2D directMap,mirrorMap,hallMap;uniform float exposure;
uniform vec3 eye,baseDir,dX,dY,cue,echo,signal,mirrorSignal;
uniform vec2 res; uniform float lens,when,macro,wide,reply,realLight,ghostLight;
float hash(vec2 p){
 vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
float sq(float v){return v*v;}
vec3 linearToDisplay(vec3 v){
 v=max(v,vec3(0.));
 // Warm, soft shoulder on the porcelain; the cyan edge remains saturated.
 vec3 a=(v*(2.51*v+.03))/(v*(2.43*v+.59)+.14);
 return pow(clamp(a,0.,1.),vec3(.45455));
}
vec3 boxes(vec3 o,vec3 r){
 float b=dot(o.xz,r.xz),a=dot(r.xz,r.xz);
 float t=(-b+sqrt(max(0.,b*b-a*(dot(o.xz,o.xz)-40.96))))/a;
 vec3 p=o+t*r;
 float azimuth=atan(p.x,-p.z)-.145;
 vec2 st=vec2(.5+azimuth*.15915494,p.y/10.0531);
 // The curved auditorium is behind the lens' sharp plane, with soft point lights.
 float k=mix(2.56,2.29,wide)+macro*1.95;
 vec3 c=textureLod(hallMap,st,k).rgb;
 vec3 low=textureLod(hallMap,st,k+1.48).rgb;
 c=c*.47+.41*low+low*low*1.87;
 float a1=abs(azimuth);
 c*=.81+.38*smoothstep(.35,1.15,a1);
 c*=.56+.44*smoothstep(-.1,.9,p.y);
 float fade=smoothstep(.04,.74,p.y)*(.74+.26*smoothstep(.18,.67,a1));
 return c*vec3(.145,.147,.175)*fade;
}
vec3 atmosphere(vec2 p,float energy,float cool){
 float t=.1*when;
 float r=dot(p*vec2(1.1,1.03),p*vec2(1.1,1.03));
 float n=.5*noise(p*6.+t)+.24*noise(p*11.-t)+.11*noise(p*23.+t)+.1;
 float ratio=(p.x+.12)/(1.08-p.y);
 float cone=exp(-ratio*ratio*3.9);
 float stream=noise(vec2(ratio*17.+t,2.5))+.42*noise(vec2(ratio*53.-t,1.));
 float beams=pow(max(0.,stream),3.3)*cone*max(0.,p.y+.36);
 vec3 lake=vec3(.009,.077,.131)+cool*vec3(.0,.051,.084);
 vec3 mist=lake*exp(-r*8.6)*(.46+n)*(.58+energy*.14)+vec3(.031,.102,.136)*beams;
 return mist+vec3(.0012,.0038,.0085);
}
float ring(float x,float r,float w){
 float dx=max(fwidth(x)*.68,.0007);
 return (1.-smoothstep(w,w+dx,abs(x-r)))*min(1.,w*1.7/dx);
}
vec3 flare(vec2 p,float power,vec3 color){
 float r=length(p);
 float film=exp(-44.*r)*.186+exp(-178.*r)*1.14+exp(-670.*r)*3.66;
 film+=.093*exp(-abs(p.y)*860.-abs(p.x)*14.);
 return power*(color*film+vec3(.41,.37,.31)*exp(-1250.*r));
}
void main(){
 vec2 uv=gl_FragCoord.xy/res,p=(gl_FragCoord.xy-.5*res)/res.y;
 vec3 ray=normalize(baseDir+2.*lens*(p.x*dX+p.y*dY));
 
 vec3 down=vec3(1.,-1.,1.);
 vec3 sky=boxes(eye,ray)+atmosphere(p-cue.xy,realLight,0.);
 vec4 hero=texture2D(directMap,uv);
 vec2 fp=eye.xz+ray.xz*eye.y/max(.0001,-ray.y);
 float rad=length(fp);
 float floorMask=1.-smoothstep(6.26,6.42,rad);
 if(floorMask>.0){
  vec3 room=.56*boxes(eye*down,ray*down)+1.15*atmosphere((p-echo.xy)*vec2(1.,-1.),ghostLight,reply);
  vec2 mirrored=vec2(uv.x,1.-uv.y);
  float etch=noise(fp*vec2(10.,133.))-.5;
  float grain=hash(gl_FragCoord.xy)-.5;
  
  float horizon=smoothstep(.17,1.1,rad);
  vec4 ghost=texture2D(mirrorMap,mirrored);
  vec3 surfaceColor=mix(vec3(.0015,.002,.003),vec3(.002,.006,.011),horizon);
  float shadow=.8*exp(-dot(fp,fp)*4.)+.83*exp(-dot(fp-vec2(-.33,.39),fp-vec2(-.33,.39))*44.)+.83*exp(-dot(fp-vec2(.33,.25),fp-vec2(.33,.25))*44.);
  float lines=ring(rad,.87,.0043)+.49*ring(rad,.904,.0017)+.75*ring(rad,1.87,.007)+.44*ring(rad,1.91,.003)+.31*ring(rad,2.65,.0025);
  float ang=atan(fp.x,fp.y);
  float jewels=pow(.5+.5*cos(ang*72.),20.)*ring(rad,1.891,.012);
  vec3 filigree=vec3(.351,.188,.052)*(lines+jewels)*(.22+.85*pow(.5+.5*cos(5.*ang+1.),3.));
  surfaceColor+=vec3(.002,.003,.004)*(etch+.25*grain);
  float strength=.76+.13*reply+.011*etch;
  float attenuation=1.-clamp(shadow,0.,.94);
  vec3 under=ghost.rgb+(1.-ghost.a)*room*.46;
  under+=flare(p-mirrorSignal.xy,ghostLight,mix(vec3(1.,.34,.04),vec3(.06,.68,1.),reply));
  vec3 floorColor=(surfaceColor+under*strength*vec3(.92,.975,1.))*attenuation+filigree*(1.-.91*ghost.a);
  sky=mix(sky,floorColor,floorMask);
 }
 vec3 sceneColor=hero.rgb+(1.-hero.a)*sky;
 sceneColor+=flare((p-signal.xy)/(1.+macro*1.8),realLight,vec3(1.,.35,.043));
 float vig=dot(p*vec2(.88,1.18),p*vec2(.88,1.18));
 sceneColor*=1.-.77*smoothstep(.072,.955,vig);
 vec3 result=linearToDisplay(sceneColor*.93);
 result+=(hash(gl_FragCoord.xy+floor(when*60.))-.5)*.007;
 gl_FragColor=vec4(exposure>0.?result*result*exposure:result,1.);
}`})
const quad=new T.Mesh(new T.PlaneGeometry(2,2),finalMat);quad.frustumCulled=false;comp.add(quad)
function lensAt(t){
 const pull=ease(.088,.422,t),spread=ease(.576,.931,t),settle=ease(.917,3.15,t)
 const base=contact.getWorldPosition(V()),pivot=V(-.045,1.016+.038*sin(6*t),.225)
 let target=base.clone().lerp(pivot,pull).lerp(V(-.044,.061-.045*settle,.12),spread)
 const a=mix(.703-.82*t,-.397+.16*(t-.35),pull)*(1-spread)+(-.226+.22*settle)*spread
 const d=mix(mix(.26+.34*t,2.305+.176*t,pull),5.03-.168*settle,spread)
 const h=mix(.135-.44*t,.02-.19*ease(.272,.626,t),pull)*(1-spread)+(.59-.125*settle)*spread
 const fov=mix(mix(29.5,35.6,pull),39.6,spread)
 camera.position.copy(target).add(V(sin(a)*d,h,cos(a)*d))
 camera.fov=fov;camera.lookAt(target)
 camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
 reflectionCamera.position.copy(camera.position);reflectionCamera.position.y*=-1
 target.y*=-1;reflectionCamera.fov=fov;reflectionCamera.lookAt(target)
 reflectionCamera.updateProjectionMatrix();reflectionCamera.updateMatrixWorld(true)
 ui.eye.value.copy(camera.position);ui.lens.value=Math.tan(fov*PI/360)
 ui.baseDir.value.set(0,0,-1).applyQuaternion(camera.quaternion)
 ui.dX.value.set(1,0,0).applyQuaternion(camera.quaternion)
 ui.dY.value.set(0,1,0).applyQuaternion(camera.quaternion)
 ui.wide.value=spread;ui.macro.value=1-pull;ui.when.value=t
 ui.reply.value=ease(1.34,1.52,t)
 return spread>.025
}
function project(v,ref){
 const c=ref?reflectionCamera:camera
 const r=v.clone().project(c)
 return V(r.x*W/H*.5,r.y*(ref?-.5:.5),r.z)
}
function pass(t,ref,existing){
 const a=existing||pose(t,ref),src=illuminate(t,ref,a)
 const pos=v=>project(v,ref)
 const flarePos=pos(src),chest=pos(torso.localToWorld(V(0,.35,.01)))
 const power=clamp(a.effect*.71+a.accent*.355,0,1.65)*(1-a.lift)
 if(ref){ui.echo.value.copy(chest);ui.mirrorSignal.value.copy(flarePos);ui.ghostLight.value=power}
 else{ui.cue.value.copy(chest);ui.signal.value.copy(flarePos);ui.realLight.value=power}
 const cam=ref?reflectionCamera:camera
 renderer.setRenderTarget(ref?glass:direct)
 renderer.clear(true,true,true);renderer.render(scene,cam)
 const point=x=>{let p=pos(x);return [+(.5+p.x*H/W).toFixed(5),+(.5-p.y).toFixed(5)]}
 const tip=bow.localToWorld(V(.682,0,.012)),frog=bow.localToWorld(V(-.042,0,.015))
 const reach=limbs.map(k=>+k.shoulder.getWorldPosition(V()).distanceTo(k.wrist.position).toFixed(4))
 return {tip:point(tip),frog:point(frog),face:point(head.localToWorld(V(0,.024,.113))),crown:point(head.localToWorld(V(0,.268,-.075))),reach,lift:+a.lift.toFixed(3),tilt:+(head.rotation.x+torso.rotation.x).toFixed(4),glow:+power.toFixed(4),contact:point(src)}
}
function samplePose(t,output,clear){
 const a=pose(t,false)
 const reflect=lensAt(t)
 const front=pass(t,false,a)
 let reflected=null
 if(reflect)reflected=pass(t,true)
 else{renderer.setRenderTarget(glass);renderer.clear(true,true,true);ui.ghostLight.value=0}
 renderer.setRenderTarget(output);if(clear)renderer.clear(true,true,true)
 renderer.render(comp,screenCam)
 return {front,reflected}
}

// Resolve the fast dolly and the six-frame peak of the bow lift with an open shutter.
// The skin, hands, lights, shadows, optics and reflection are evaluated again at
// each subframe. No blending between captured video frames or synthetic in-betweens.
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
 // Keep the dwell and the mirrored exchange sharp. A short shutter preserves strings
 // during the first pullback. Logs describe the exposure centre, exactly on the score.
 const f=t*60, p=MASTER&&integrated
 const count=!p?1:(f>=6&&f<=22?7:f>=35&&f<=53?5:f>=68&&f<=79?5:1)
 if(count===1){ui.exposure.value=0;return {...samplePose(t,null,true),subsamples:1}}
 const length=f<=22?.133:f<=53?.174:.214
 ui.exposure.value=1/count
 let report
 for(let k=0;k<count;k++){
  const offset=(k-(count-1)*.5)*length/count
  const frame=samplePose(t+offset/60,integrated,k===0)
  if(k===(count-1)*.5)report=frame
 }
 renderer.setRenderTarget(null);renderer.clear(true,true,true);renderer.render(finish,screenCam)
 return {...report,subsamples:count}
}
