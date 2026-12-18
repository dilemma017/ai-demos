import {T} from './kit.mjs';
import {arrange} from './parts.mjs';
import {dial} from './dial.mjs';
import {cameraRig} from './lens.mjs';
import {orchestra} from './orchestra.mjs';
export async function build(day,W,H){
  const s=arrange(day),scene=new T.Scene(),lens=cameraRig(scene,W,H,false),clock=dial(scene,day);
  const unit=orchestra(s,clock,lens,scene);
  return {gl:lens.gl,canvas:lens.canvas,details:unit.details,verify(){
    const min=[],errors=[],contacts={},camera=[];
    let maxPan=0;
    for(let f=0;f<s.frames;f++){
      clock.tick(s,f);
      const {state:st,args}=unit.pose(f);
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
    return {min,contacts,frames:s.frames,maxPan};
  },draw(f){
    clock.tick(s,f);
    return unit.frame(f);
  }};
}
