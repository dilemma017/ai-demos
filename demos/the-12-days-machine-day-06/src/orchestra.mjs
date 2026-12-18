import {T,P,group,cyl,tor,pale,gold,white,rod,star,finish} from './kit.mjs';
import {rings} from './rings.mjs';
import {geese} from './geese.mjs';
import {angle,world} from './dial.mjs';
import {winter} from './window.mjs';
import {mix,smooth} from './score.mjs';
import {instruments} from './parts.mjs';
import {pear} from './pear.mjs';
import {doves} from './doves.mjs';
import {relay} from './relay.mjs';
import {hens} from './hens.mjs';
import {pipes} from './pipes.mjs';
import {clearance} from './clearance.mjs';
import {shots} from './shots.mjs';

const cast=[null,pear,doves,hens,pipes,rings,geese];
function teaser(q,s){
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
  const units=roots.map((q,i)=>cast[i+1](q,s));
  const test=clearance(roots),bridge=relay(scene,s);
  const finalDetail=group(clock.stations[s.day+1]),end=teaser(finalDetail,s);
  const cuts=shots(s);
  function pose(f){
    const players={};
    const one=units[0].tick(f),two=units[1].tick(f);
    bridge(f,two.turn,one.wheel);
    for(let i=2;i<s.day;i++)players[i+1]=units[i].tick(f);
    finalDetail.visible=f>=s.last+62;
    end(f);
    const bounds=test();
    const [shot,axis,curve]=cuts.findLast(c=>f>=c[2][0][0]);
    const [h,x,y,z,u,v,w,fov,ap,tx,ty,tz,exp]=tween(curve,f);
    lens.light(world(axis,0,1.75,0),-angle(axis));
    weather(f,lens.canvas.height,axis);
    return {state:{one,two,players,bounds,shot},args:[world(h,x,y,z),world(h,u,v,w),fov,ap,world(h,tx,ty,tz),exp]};
  }
  return {details:{models:instruments.slice(1,s.day+1),voices:s.notes.length,cuts:cuts.map(([name,axis,c])=>[c[0][0],name])},
    pose,frame(f){const {state,args}=pose(f);return {...lens.shoot(...args),...state}}};
}
