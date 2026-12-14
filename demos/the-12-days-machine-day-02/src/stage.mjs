import {T} from './kit.mjs';
import {score,mix,smooth} from './score.mjs';
import {angle,world,dial} from './dial.mjs';
import {cameraRig} from './lens.mjs';
import {winter} from './window.mjs';
import {pear} from './pear.mjs';
import {doves} from './doves.mjs';
import {relay,slats} from './relay.mjs';

function move(curve,f){
  let i=curve.findIndex(a=>a[0]>f);if(i<0)return curve.at(-1).slice(1);
  if(!i)return curve[0].slice(1);
  const a=curve[i-1],b=curve[i],u=smooth(a[0],b[0],f);
  return a.slice(1).map((v,j)=>mix(v,b[j+1],u));
}
function camera(f){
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

export function build(day,W,H){
  const s=score(day),scene=new T.Scene(),lens=cameraRig(scene,W,H,false);
  const clock=dial(scene),weather=winter(scene);
  const one=pear(clock.stations[1],s),two=doves(clock.stations[2],s);
  const transfer=relay(scene,s),next=slats(clock.stations[2],s);
  const anchor=1.5;
  lens.light(world(anchor,0,1.75,0),-angle(anchor));
  return {gl:lens.gl,canvas:lens.canvas,details:{models:['partridge','dove-left','dove-right'],voices:s.notes.length},draw(f){
    clock.tick(s,f);
    weather(f,lens.canvas.height);
    const detail=one.tick(f),extra=two.tick(f);
    transfer(f,extra.turn,detail.wheel);
    extra.slats=next(f);
    const [x,y,z,u,v,w,fov,ap,tx,ty,tz,exp,h]=camera(f);
    return {...lens.shoot(world(h,x,y,z),world(h,u,v,w),fov,ap,world(h,tx,ty,tz),exp),one:detail,two:extra};
  }};
}
