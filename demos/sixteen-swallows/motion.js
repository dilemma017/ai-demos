'use strict';
// Remove exactly three opening rotations, rejoining the former angular phase and speed.
const oldMotor=motor;
const easeStart=.28;
const easeEnd=2*(2.55+(4.1-2.55)/2-3/(fast-slow))-easeStart;
motor=function(t){
 if(t>=4.1){const original=oldMotor(t);return {turns:original.turns-3,speed:original.speed};}
 if(t<=easeStart)return {turns:t*fast,speed:fast};
 const length=easeEnd-easeStart;
 const h=clamp((t-easeStart)/length);
 const turns=fast*easeStart+length*(fast*h+(slow-fast)*(h**3-.5*h**4));
 return {turns:turns+Math.max(0,t-easeEnd)*slow,speed:fast+(slow-fast)*ease(h)};
};