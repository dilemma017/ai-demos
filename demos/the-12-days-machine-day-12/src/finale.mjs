import {T,V,P} from './kit.mjs';
import {angle,world} from './dial.mjs';
import {instruments} from './parts.mjs';
import {relay} from './relay.mjs';
import {clearance} from './clearance.mjs';
import {cameraBook} from './finale-shots.mjs';
import {chapter} from './chapter.mjs';
import {census} from './census.mjs';

export function finale(s,clock,lens,scene,{cast,roots,weather}){
  // The partridge leads the salute. The other heads follow together
  // and the five pivots tip in order on the silent reply.
  const units=roots.map((q,i)=>cast[i+1](q,{...s,last:s.last+(i===0?0:i===4?104:38)}));
  const bridge=relay(scene,s),bounds=clearance(roots),book=cameraBook(s);
  const lights=chapter(scene,clock,s),population=census(roots,clock,s,lens,scene);
  const stats={wide:0,minInside:78,minEdge:1e6,minDistance:1e6};
  function pose(f){
    const players={},one=units[0].tick(f),two=units[1].tick(f);
    bridge(f,two.turn,one.wheel);
    for(let i=2;i<12;i++)players[i+1]=units[i].tick(f);
    const view=book.at(f),{axis,args,shot,room}=view;
    const lamps=lights(f,room,book.background[f]);
    lens.roomLight(room?24:7);
    lens.light(room?V(0,1.65,0):world(axis,0,1.75,0),-angle(axis));
    scene.userData.reflect=units[6].mirror;
    weather(f,lens.canvas.height,axis);
    const state={one,two,players,bounds:bounds(),shot};
    const t=population.track(f,view,state,lamps);
    if(view.wide){
      stats.wide++; stats.minInside=Math.min(stats.minInside,t.inside);
      stats.minEdge=Math.min(stats.minEdge,t.margin);
      if(t.nearest<stats.minDistance){stats.minDistance=t.nearest;stats.pair=t.pair;stats.f=f}
    }
    state.finale=t;
    if(two.left.space<-.00001||two.right.space<-.00001||one.space<-.00001)throw Error('Tree or swing '+f);
    if(s.tutti.includes(f)&&(!view.wide||t.observed.length!==12))throw Error('Missing tutti '+f);
    return {state,args};
  }
  return {details:{models:instruments.slice(1),voices:s.notes.length,cuts:book.cuts,tutti:s.tutti,...population.info},
    pose,summary:()=>({...stats}),visible:population.visiblePixels,
    frame(f){const {state,args}=pose(f);return {...lens.shoot(...args),...state}}};
}
