import {T,V,P,group,ball,box,cyl,rod,tube,star,tor,disk,stud,paint,gold,pale,bronze,ruby,pine,cream,wood,jade,white,finish} from './kit.mjs';
import {angle,world} from './dial.mjs';
import {winter} from './window.mjs';
import {mix,smooth} from './score.mjs';
import {instruments} from './parts.mjs';
import {pear} from './pear.mjs';
import {doves} from './doves.mjs';
import {relay} from './relay.mjs';
import {geese} from './geese.mjs';
import {rings} from './rings.mjs';
import {nest} from './egg.mjs';
import {pipes} from './pipes.mjs';
import {hens} from './hens.mjs';
import {bellows} from './carving.mjs';
import {clearance} from './clearance.mjs';
import {shots} from './shots.mjs';

import {swans} from './swans.mjs';
import {nextDetail} from './ballroom.mjs';
import {milkmaids,petticoat} from './milkmaids.mjs';
import {drummers} from './regiment.mjs';
import {finale} from './finale.mjs';
import {pipers} from './pipers.mjs';
import {batons} from './wind-shots.mjs';
const cast=[null,pear,doves,hens,pipes,rings,geese,swans,milkmaids,dancers,lords,pipers,drummers];
import {dancers,winding} from './dancers.mjs';
import {lords,breeze} from './lords.mjs';
function teaser(q,s){
  if(s.day===11)return batons(q,s);
  if(s.day===10)return breeze(q,s);
  if(s.day===9)return winding(q,s);
  if(s.day===3){
    box(q,wood,0,.474,.72,2.076,.164,1.034,.058);
    const air=bellows(q,0,.605,.72);
    return f=>air.draw(.05+.92*smooth(87,159,f-s.last)-.18*smooth(157,192,f-s.last));
  }
  if(s.day===4){
    const g=group(q,-1.99,1.363,.139);
    tor(g,gold,0,0,0,.743,.094,false,112);
    tor(g,pale,0,0,.072,.745,.017,false,112);
    box(q,pine,-1.99,.474,.145,.848,.159,1.58,.064);
    box(q,bronze,-1.99,.555,.145,.624,.047,1.451,.021);
    box(q,paint(0x291223),-1.99,.571,.145,.518,.032,1.397,.013);
    const glint=star(g,pale,0,.705,.128,.139,4,.232);
    return f=>{
      const u=smooth(77,179,f-s.last);g.rotation.y=-1.342+u*.932;
      g.position.y=1.339-.526*(1-u);
      glint.scale.setScalar(Math.sin(P*u));glint.rotation.z=u*P;
    };
  }
  if(s.day===5){
    cyl(q,bronze,-2.445,.432,-2.492,.579,.071);
    tor(q,pale,-2.445,.471,-2.492,.526,.025,true);
    const up=nest(q);return f=>up(smooth(100,166,f-s.last));
  }
  if(s.day===6){
    // A cold reflection on the unopened lid. No Day 7 performers.
    const frost=finish(0xc3ebff,.69,.195,2,.07).clone();
    const p=group(q,-1.809,.513,.189);p.scale.set(.874,1,.874);
    cyl(p,gold,0,0,0,1.121,.141,1.082,112);
    cyl(p,frost,0,.079,0,1.044,.048,1.027,96);
    tor(p,pale,0,.101,0,1.061,.023,true,96);
    const gleam=group(p);
    for(let j=0;j<6;j++){
      const arm=group(gleam);arm.rotation.y=P*j/3;
      rod(arm,white,[0,.104,0],[0,.104,.736],.017);
      for(const sign of [-1,1])for(const dz of [.382,.557])
        rod(arm,white,[0,.104,dz],[.132*sign,.104,dz+.109],.012);
    }
    const glint=star(p,pale,-.62,.141,0,.105,4,.234);
    return f=>{
      const t=smooth(83,177,f-s.last);
      frost.color.set(0xffbe52).lerp(new T.Color(0x52c4ff),t);
      frost.emissive.set(0x53bcff);frost.emissiveIntensity=.31*t;
      gleam.scale.setScalar(Math.max(.001,t));gleam.rotation.y=.732*t;
      glint.position.x=1.55*t-.746;glint.scale.setScalar(Math.sin(P*t));glint.rotation.z=3*t;
    };
  }
  if(s.day===8)return petticoat(q,s);
  return nextDetail(q,s);
}
function tween(curve,f){
  let i=curve.findIndex(a=>a[0]>f);
  if(i<0)return curve.at(-1).slice(1);
  if(!i)return curve[0].slice(1);
  const a=curve[i-1],b=curve[i],u=smooth(a[0],b[0],f);
  return a.slice(1).map((v,j)=>mix(v,b[j+1],u));
}
export function orchestra(s,clock,lens,scene){
  if(!cast[s.day])throw Error('Station not built');
  const weather=winter(scene);
  const roots=Array.from({length:s.day},(_,i)=>group(clock.stations[i+1]));
  if(s.day===12)return finale(s,clock,lens,scene,{cast,roots,weather});
  const units=roots.map((q,i)=>cast[i+1](q,s));
  const test=clearance(roots),bridge=relay(scene,s);
  const finalDetail=group(clock.stations[s.day+1]),end=teaser(finalDetail,s);
  const cuts=shots(s);
  const frost=s.day===7?teaser(clock.stations[7].userData.cover,{day:6,last:1236}):null;
  if(frost)frost(1431);
  const pennant=s.day===11?breeze(clock.stations[11].userData.cover,{last:1668}):null;
  const endClear=s.day>=7?clearance([finalDetail]):null;
  function pose(f){
    const players={};
    if(pennant)roots[10].visible=true;
    if(frost)roots[6].visible=true;
    const one=units[0].tick(f),two=units[1].tick(f);
    bridge(f,two.turn,one.wheel);
    for(let i=2;i<s.day;i++)players[i+1]=units[i].tick(f);
    finalDetail.visible=f>=s.last+62;
    const endState=end(f);
    const bounds=test();
    const [shot,axis,curve]=cuts.findLast(c=>f>=c[2][0][0]);
    const [h,x,y,z,u,v,w,fov,ap,tx,ty,tz,exp]=tween(curve,f);
    lens.light(world(axis,0,1.75,0),-angle(axis));
    const opening=frost&&f<9;
    if(frost){roots[6].visible=!opening;clock.stations[7].userData.cover.visible=opening}
    if(endClear&&finalDetail.visible){
      const d=endClear()[0];if(d<=0)throw Error('Teaser clearance '+d+' at '+f);
      bounds.push(d);
    }
    if(pennant){
      roots[10].visible=f>=10;
      clock.stations[11].userData.cover.visible=f<10;
      if(f<10)pennant(1863+f,.62*smooth(0,9,f));
      if(finalDetail.visible)players[11][0].stickGap=+endState.toFixed(7);
    }
    scene.userData.reflect=!opening&&units[6]?.mirror;
    weather(opening?1431+f:pennant&&f<10?1863+f:f,lens.canvas.height,axis);
    return {state:{one,two,players,bounds,shot},args:[world(h,x,y,z),world(h,u,v,w),fov,ap,world(h,tx,ty,tz),exp]};
  }
  return {details:{models:instruments.slice(1,s.day+1),voices:s.notes.length,cuts:cuts.map(([name,axis,c])=>[c[0][0],name])},
    pose,frame(f){const {state,args}=pose(f);return {...lens.shoot(...args),...state}}};
}
