import {group,box,tor,paint,P,star,gold,pale,pine,bronze} from './kit.mjs';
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

const cast=[null,pear,doves,hens,pipes];
function teaser(q,s){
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
