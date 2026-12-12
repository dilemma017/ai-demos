import {angle,world} from './base.mjs';
import {winter} from './window.mjs';
import {mix,smooth} from './score.mjs';
import {lantern} from './coda.mjs';
import {pear} from './pear.mjs';
function move(curve,f){
  let i=curve.findIndex(a=>a[0]>f);if(i<0)return curve.at(-1).slice(1);
  if(!i)return curve[0].slice(1);
  const a=curve[i-1],b=curve[i],u=smooth(a[0],b[0],f);
  return a.slice(1).map((v,j)=>mix(v,b[j+1],u));
}
function first(f){
  // Rows: frame, camera xyz, aim xyz, vertical FOV, aperture, focal point xyz, exposure.
  if(f<181)return move([
    [0,.528,2.875,4.94,.041,2.646,.06,23.5,.058,.146,2.57,.183,.687],
    [180,-1.69,3.126,6.57,-.106,2.607,0,26.2,.056,-.229,2.71,.211,.695]],f);
  if(f<356)return move([
    [181,-2.61,1.244,4.89,-.91,1.381,.791,26.8,.052,-.97,1.25,.84,.686],
    [313,-.361,1.922,6.102,-.64,1.984,.44,32.1,.039,-.52,2.268,.521,.69],
    [356,.108,2.161,6.5,-.51,2.09,.29,31.9,.039,-.48,2.299,.345,.69]],f);
  return move([
    [356,2.588,3.82,7.44,.073,2.171,0,33.3,.047,0,2.5,.12,.663],
    [531,.171,3.08,8.209,.011,2.202,0,32.41,.054,-.21,2.33,.16,.66],
    [674,-1.098,2.66,8.396,.042,2.196,0,31.57,.052,-.21,2.33,.221,.66],
    [780,.612,2.738,8.93,1.116,2.12,0,30.23,.036,2.972,1.89,.1,.668]],f);
}
import {T} from './kit.mjs';
import {baseplate} from './base.mjs';
import {cameraRig} from './lens.mjs';
import {score} from './score.mjs';

export function build(day,W,H){
  const s=score(day),scene=new T.Scene(),lens=cameraRig(scene,W,H,false);
  const panel=baseplate(scene),weather=winter(scene);
  const one=pear(panel,s),shadow=lantern(panel,s);
  lens.light(world(1,0,1.75,0),-angle(1));
  return {gl:lens.gl,canvas:lens.canvas,details:{models:['partridge'],voices:s.notes.length},draw(f){
    weather(f,H);
    const detail=one.tick(f);
    detail.shadow=shadow(f);
    const [x,y,z,u,v,w,fov,ap,tx,ty,tz,exp]=first(f);
    return {...lens.shoot(world(1,x,y,z),world(1,u,v,w),fov,ap,world(1,tx,ty,tz),exp),one:detail};
  }};
}
