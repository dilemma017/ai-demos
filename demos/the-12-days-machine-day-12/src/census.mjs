import {T,V,P} from './kit.mjs';
import {angle,inner} from './dial.mjs';
import {handHour} from './score.mjs';
import {round} from './parts.mjs';
// Collect a landmark on each moving head or chime, never a placeholder.
// The actual subtree ID pass below measures visible silhouette pixels.
export function census(roots,clock,s,lens,scene){
  const landmarks=[],counts=[];
  for(const [i,root] of roots.entries()){
    const n=landmarks.length;
    root.traverse(o=>{
      const v=o.userData.soloist;
      if(v)landmarks.push({o,base:v===true?V():V(...v),hour:i+1,part:landmarks.length-n});
    });
    counts.push(landmarks.length-n);
  }
  if(landmarks.length!==78||counts.some((n,i)=>n!==i+1))throw Error('Real figure counts '+counts);
  const cam=new T.PerspectiveCamera(28,16/9,.16,158);
  const hand=clock.hand;
  hand.rotation.y=0;hand.updateWorldMatrix(true,true);
  const box=new T.Box3().setFromObject(hand,true);
  const radius=Math.max(...[box.min.x,box.max.x].flatMap(x=>[box.min.z,box.max.z].map(z=>Math.hypot(x,z))));
  const underside=box.min.y-.404;
  if(radius>=inner||underside<=0)throw Error('Hand envelope');
  function track(f,view,st,detail){
    const [eye,at,fov]=view.args;
    cam.position.copy(eye);cam.fov=fov;cam.lookAt(at);cam.updateProjectionMatrix();cam.updateMatrixWorld();
    const tip=hand.localToWorld(V(0,0,-5.19));
    const needle=-hand.rotation.y*6/P,fromTip=Math.atan2(tip.x,-tip.z);
    const err=Math.abs(Math.sin(fromTip-angle(handHour(s,f))));
    if(err>1e-6||Math.abs(needle-handHour(s,f))>1e-6)throw Error('Hand out of phase '+f);
    const projected=landmarks.map(({o,base})=>base.clone().applyMatrix4(o.matrixWorld).project(cam));
    const inside=projected.filter(v=>Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))<1).length;
    let nearest=Infinity,pair,margin=Infinity;
    for(let i=0;i<projected.length;i++){
      const a=projected[i];margin=Math.min(margin,(1-Math.abs(a.x))*1920,(1-Math.abs(a.y))*1080);
      if(!view.wide)continue;
      for(let j=0;j<i;j++){
        const b=projected[j],d=((b.x-a.x)*1920)**2+((b.y-a.y)*1080)**2;
        if(d<nearest){nearest=d;pair=[j,i]}
      }
    }
    const pos=v=>[round(v.x),round(v.y)];
    const observed=Object.entries(st.players).filter(([h,row])=>row.some(d=>d.strike)).map(([h])=>Number(h));
    if(st.one.error!==null)observed.unshift(1);
    if(st.two.left.strike||st.two.right.strike)observed.push(2);
    observed.sort((a,b)=>a-b);
    const bow=landmarks.map(({o})=>{
      const a=V(0,1,0).transformDirection(o.matrixWorld);
      return a.toArray().map(round);
    });
    return {wide:view.wide,inside,needle:round(needle),error:err,tip:pos(tip.project(cam)),pin:pos(V(0,.646,0).project(cam)),
      margin:round(margin),nearest:view.wide?round(Math.sqrt(nearest)):null,pair,observed,...detail,
      ...f>=s.last-4&&{bow},...view.wide&&{centers:projected.map(pos)}};
  }
  let target;
  function visiblePixels(){
    const {renderer}=lens,W=lens.canvas.width,H=lens.canvas.height;
    if(!target)target=new T.WebGLRenderTarget(W,H,{depthBuffer:true});
    const oldTarget=renderer.getRenderTarget(),shadows=renderer.shadowMap.enabled,bg=scene.background,env=scene.environment;
    const items=[],masked=[],mat=[];
    const idMaterial=id=>{
      if(!mat[id])mat[id]=new T.MeshBasicMaterial({color:new T.Color().setRGB(id/255,0,1),toneMapped:false});
      return mat[id];
    };
    const pixels=new Uint8Array(W*H*4);
    try{
      scene.background=new T.Color(0);scene.environment=null;renderer.shadowMap.enabled=false;
      scene.traverseVisible(o=>{
        if(o.isSprite||o.isPoints||o.isMesh&&o.material.transparent){masked.push(o);o.visible=false}
        else if(o.isMesh){items.push([o,o.material]);o.material=idMaterial(0)}
      });
      for(const [i,{o}] of landmarks.entries())o.traverseVisible(m=>{if(m.isMesh)m.material=idMaterial(i+1)});
      hand.traverseVisible(m=>{if(m.isMesh)m.material=idMaterial(79)});
      renderer.setRenderTarget(target);renderer.render(scene,cam);
      renderer.readRenderTargetPixels(target,0,0,W,H,pixels);
    }finally{
      renderer.setRenderTarget(oldTarget);renderer.shadowMap.enabled=shadows;scene.background=bg;scene.environment=env;
      for(const [o,m] of items)o.material=m;
      for(const o of masked)o.visible=true;
      for(const m of mat)if(m)m.dispose();
    }
    const sizes=Array(80).fill(0);
    for(let i=0;i<pixels.length;i+=4)if(pixels[i+2]===255)sizes[pixels[i]]++;
    const heads=sizes.slice(1,79),min=Math.min(...heads);
    return {W,H,visible:heads.filter(Boolean).length,min,smallest:heads.indexOf(min),pointer:sizes[79],heads};
  }
  return {track,visiblePixels,info:{counts,total:landmarks.length,handClearance:inner-radius,underside,
    subjects:landmarks.map(({hour,part})=>[hour,part])}};
}
