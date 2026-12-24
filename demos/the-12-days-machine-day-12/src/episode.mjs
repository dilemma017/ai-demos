import {orchestra} from './orchestra.mjs';
import {doves} from './doves.mjs';
import {relay,slats} from './relay.mjs';
import {T,V,P,group,ball,box,cyl,tube,disk,tor,paint,bronze,ruby,pine,cream,pale,gold} from './kit.mjs';
import {angle,world} from './dial.mjs';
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
function second(f){
  // The lens travels along the beam and then down the jointed connecting rod.
  if(f<168)return move([
    [0,-.667,2.127,6.695,0,2.073,0,30.088,.043,0,2.13,.207,.665,2],
    [167,1.279,2.69,6.97,0,2.071,0,29.88,.041,.219,2.26,.256,.664,2]],f);
  if(f<266)return move([
    [168,2.15,1.553,4.715,.838,1.374,.354,24.334,.049,1.194,1.139,.425,.70,2],
    [194,1.255,1.613,4.868,.561,1.371,.358,24.8,.044,1.218,1.163,.42,.696,2],
    [212,.453,1.583,5.217,-.107,1.409,.35,24.9,.04,-.7,1.171,.426,.692,2],
    [236,-.130,1.644,5.163,-.107,1.398,.352,24.7,.04,.62,1.172,.427,.695,2],
    [265,-1.332,1.434,4.635,-.919,1.372,.33,24.888,.044,-1.211,1.238,.421,.687,2]],f);
  if(f<466)return move([
    [266,2.369,2.924,7.515,.03,2.114,0,29.114,.046,0,2.155,.17,.662,2],
    [376,.03,2.28,7.63,0,2.056,0,28.112,.048,.129,2.371,.236,.672,2],
    [465,-.861,2.462,7.321,-.083,2.04,0,28.736,.049,-.34,1.626,.216,.675,2]],f);
  if(f<536)return move([
    [466,.351,1.731,6.392,.163,1.34,.433,28.4,.039,.354,1.223,.43,.699,2],
    [494,-.297,1.826,6.743,-.151,1.394,.409,27.88,.039,.153,1.149,.452,.692,1.963],
    [535,.508,1.531,6.4,.517,1.265,.53,27.3,.039,.037,.917,.797,.696,1]],f);
  if(f<730)return move([
    [536,-.713,2.74,5.808,.122,2.632,.064,23.823,.044,-.038,2.698,.183,.677,1],
    [660,1.256,3.124,7.464,.013,2.298,0,31.8,.046,0,2.495,.137,.661,1],
    [730,1.036,3.245,8.27,.155,2.229,0,32.255,.047,0,2.391,.153,.659,1]],f);
  return move([
    [730,-.52,3.719,14.18,-.066,2.154,-.25,29.635,.047,0,2.198,.109,.673,1.5],
    [837,.22,3.477,14.43,.024,2.141,-.238,29.365,.044,.131,2.072,.125,.675,1.5],
    [956,1.325,3.124,15.444,1.049,2.467,-.22,32.4,.046,.697,1.943,.088,.674,1.5]],f);
}
export function direct(s,clock,lens,scene){
  if(s.day>2)return orchestra(s,clock,lens,scene);
  const weather=winter(scene);
  const one=pear(clock.stations[1],s);
  const foreshadow=s.day===1?lantern(clock.stations[1],s):null;
  const two=s.day>=2?doves(clock.stations[2],s):null;
  const transfer=two?relay(scene,s):null;
  const next=s.day===2?slats(clock.stations[2],s):null;
  const anchor=(s.day+1)/2;
  lens.light(world(anchor,0,1.75,0),-angle(anchor));
  return {details:{models:s.day===1?['partridge']:['partridge','dove-left','dove-right'],voices:s.notes.length},frame(f){
    weather(f,lens.canvas.height);
    const detail=one.tick(f);
    if(foreshadow)detail.shadow=foreshadow(f);
    const extra=two?.tick(f);
    if(transfer)transfer(f,extra.turn,detail.wheel);
    if(next)extra.slats=next(f);
    const [x,y,z,u,v,w,fov,ap,tx,ty,tz,exp,h=1]=s.day===1?first(f):second(f);
    return {...lens.shoot(world(h,x,y,z),world(h,u,v,w),fov,ap,world(h,tx,ty,tz),exp),one:detail,two:extra};
  }};
}
