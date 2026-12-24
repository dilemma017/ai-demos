import {T} from './kit.mjs';
import {arrange} from './parts.mjs';
import {dial} from './dial.mjs';
import {cameraRig} from './lens.mjs';
export async function build(day,W,H,diagnose=false){
  const s=arrange(day),scene=new T.Scene(),lens=cameraRig(scene,W,H,false),clock=dial(scene,day);
  const unit=(await import('./episode.mjs')).direct(s,clock,lens,scene);
  return {gl:lens.gl,canvas:lens.canvas,details:unit.details,verify(){
    if(!unit.pose)throw Error('Use on production orchestra models only');
    const min=[],errors=[],contacts={},camera=[];
    let maxPan=0,minBirdSpace=Infinity,atBird;
    for(let f=0;f<s.frames;f++){
      clock.tick(s,f);
      const {state:st,args}=unit.pose(f);
      if(day===12&&st.two.birdSpace<minBirdSpace){minBirdSpace=st.two.birdSpace;atBird=f}
      const [pos,at]=args;
      const prev=camera.at(-1);
      const dir=at.clone().sub(pos).normalize();
      if(prev&&prev.shot===st.shot)maxPan=Math.max(maxPan,prev.dir.angleTo(dir));
      camera.push({shot:st.shot,dir});
      st.bounds.forEach((v,i)=>min[i]=Math.min(v,min[i]??Infinity));
      for(const n of s.notes.filter(n=>n.f===f)){
        const ok=n.voice===1?st.one.error!==null&&st.one.error<.00001:n.voice===2?
          st.two[n.player?'right':'left'].strike:st.players[n.voice][n.player].strike;
        if(!ok)errors.push(n);
        contacts[n.voice]=(contacts[n.voice]??0)+1;
      }
    }
    if(min.some(x=>x<=0)||errors.length)throw Error(JSON.stringify({min,errors}));
    return {min,contacts,frames:s.frames,maxPan,...day===12&&{minBirdSpace,atBird},...unit.summary&&{realFigures:unit.summary()}};
  },draw(f){
    clock.tick(s,f);
    const state=unit.frame(f);
    if(diagnose&&state.finale?.wide)state.coverage=unit.visible();
    return state;
  }};
}
