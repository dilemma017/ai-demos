const fast=1.25, slow=.96875/7.95, period=22;
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
function motor(time){
 const legs=[[0,2.55,fast,fast],[2.55,4.1,fast,slow],[4.1,9.2,slow,slow],[9.2,13.35,slow,0],[13.35,15,0,0],[15,18,0,fast],[18,period,fast,fast]];
 let turns=0,speed=fast;
 for(const [a,b,v,w] of legs){const h=clamp((time-a)/(b-a));turns+=(b-a)*(v*h+(w-v)*(h**3-.5*h**4));if(time>=a&&time<=b)speed=v+(w-v)*ease(h);}
 return {turns,speed};
}