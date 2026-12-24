import {SPF,SR} from './score.mjs';
// Resonator, organ pipe, tuned bronze hoop and low steel tongue.
export function sound(e,a,x,{hz,partial,tick,out,noise,pan}){
  const f=hz(e.m),p=e.player;
  if(e.voice===3){
    for(const [ratio,w,t] of [[1,1,.226],[3.986,.35,.078],[9.12,.122,.037],[13.17,.055,.021],[.5,.31,.162],[2.015,.15,.113]])
      partial(e.f,f*ratio,a*w*1.30,t*(1.08-p*.09),x,.00084,.19);
    partial(e.f,294+p*63,.23*a,.048,x,.001);
    tick(e.f,.49*a,x,1.27+.12*p);
  }
  if(e.voice===4){
    const len=Math.min(out.length/2-e.f*SPF,Math.round((e.d*.82+5)*SPF)),[l,r]=pan(x);
    let phase=0,air=0;
    for(let i=0;i<len;i++){
      const t=i/SR;
      phase+=2*Math.PI*f/SR*(1-.027*Math.exp(-t*79)+.0027*Math.sin(t*32+p)*Math.min(1,5*t));
      air=air*.72+.28*noise();
      const puff=1-Math.exp(-t*91),damp=Math.min(1,(len-i)/5900);
      const flow=.59*a*puff*damp*damp*(1+.042*Math.sin(t*32+p));
      const v=flow*(Math.sin(phase)+(.14+.03*p)*Math.sin(phase*2)+.087*Math.sin(phase*3)+.09*Math.sin(phase*.5)+air*(.021+.22*Math.exp(-54*t)));
      out[2*(i+e.f*SPF)]+=v*l;out[2*(i+e.f*SPF)+1]+=v*r;
    }
    tick(e.f,.178*a,x,.81);
  }
  if(e.voice===5){
    const sustain=e.d>=60, dur=sustain?Math.min(1.82,e.d/86):.44;
    for(const [ratio,w,t] of [[1,.76,1],[.5,.37,.87],[2.002,.239,.55],[2.69,.105,.29],[4.07,.062,.27],[6.792,.031,.13]]){
      const h=ratio*f;
      partial(e.f,h,a*w,t*dur,x,.003);
      partial(e.f+.06,h*(1.0021+.00013*p),a*w*.40,t*dur*.9,x*.47+.19,.005);
      if(sustain)partial(e.f+.12,h*.9984,a*w*.26,t*dur,-.29+.41*x,.018);
    }
    tick(e.f,.25*a,x,1.53);
  }
  // The skating comb, tinned milk churn, gut harp and felted jumping pad.
  if(e.voice===7){
    for(const [r,w,t] of [[1,.93,.381],[1.003,.25,.52],[2,.19,.28],[2.756,.18,.094],[4.19,.084,.088],[6.334,.059,.041],[.5,.23,.26]])
      partial(e.f,f*r,a*w,t*(1.12-.031*p),x,.0024,.21);
    partial(e.f+.6,f*2.002,.117*a,.38,-x,.009);
    tick(e.f,.205*a,x,1.79);
  }
  if(e.voice===8){
    for(const [r,w,t] of [[.5,1.11,.249],[1,.81,.21],[1.982,.27,.12],[2.37,.153,.106],[3.77,.14,.084],[5.071,.063,.043],[.25,.36,.15]])
      partial(e.f,f*r,a*w,t*(1+.042*(p%4)),x,.0011);
    partial(e.f,362-p*9,.183*a,.069,x,.003);
    tick(e.f,.35*a,x,.94);tick(e.f+4,.105*a,x,1.232);
  }
  if(e.voice===9){
    for(let k=1;k<=14;k++){
      const pluck=Math.sin((.191+.011*p)*Math.PI*k)/Math.pow(k,1.37);
      partial(e.f,k*f*(1+.000096*k*k),1.37*a*pluck,.38/Math.sqrt(k),x,.0013,.12*k);
      if(k<4)partial(e.f+.23,k*f*.998,.293*a*pluck,.54/k,-x,.005);
    }
    partial(e.f,f/2,.427*a,.218,x,.002);
    tick(e.f,.21*a,x,1.63);
  }
  if(e.voice===10){
    for(const [r,w,t] of [[1,.947,.176],[.5,.889,.16],[.25,.712,.138],[2.002,.319,.12],[3.24,.19,.049],[4.51,.116,.033]])
      partial(e.f,f*r,a*w,t,x,.0014);
    const [l,r]=pan(x);
    for(let j=0;j<SR*.45;j++){
      const t=j/SR,k=2*(e.f*SPF+j);
      const v=.61*a*Math.sin(2*Math.PI*(78*t+1.72*(1-Math.exp(-44*t))))*Math.exp(-20*t);
      out[k]+=l*v;out[k+1]+=r*v;
    }
    tick(e.f,.41*a,x,.65);tick(e.f-10,.095*a,x,1.005);
    if(p===9)tick(e.f+11,.13*a,x,1.51);
  }
  if(e.voice===11){
    // Recorder with a wooden resonator, rounded attack and a little
    // turbulent chiff in the mouthpiece. A lower bore than the bird pipes.
    const [l,r]=pan(x),len=Math.round((e.d*.92+3)*SPF);
    let phase=0,wind=0;
    for(let i=0;i<len;i++){
      const t=i/SR,k=2*(e.f*SPF+i);
      const envelope=(1-Math.exp(-t*82))*Math.min(1,(len-i)/5300)**1.5;
      const breath=Math.sin(t*28+p*.28)*(1-Math.exp(-5*t));
      phase+=Math.PI*2*f/SR*(1-.017*Math.exp(-t*65)+breath*.0036);
      const fresh=noise(),air=fresh-wind;wind=wind*.51+fresh*.49;
      const v=.61*a*envelope*(1+.051*breath)*(
        Math.sin(phase)+.305*Math.sin(phase/2+.24)+.072*Math.sin(phase*2)
        +(.17+.017*(p%4))*Math.sin(1.5*phase)+.043*Math.sin(phase*3)
        +(.013+.091*Math.exp(-52*t))*air);
      out[k]+=v*l;out[k+1]+=v*r;
    }
    tick(e.f,.157*a,x,1.21);
  }
  if(e.voice===12){
    // Two heads coupled through the wooden shell. The pitched modes
    // carry the carol. The brush of the wire snares dies much sooner.
    const [l,r]=pan(x),gain=e.d<=7?.85:1;
    const decay=e.d<=7?.58:1;
    for(const [ratio,w,t] of [[1,.91,.189],[.5,.71,.143],[.25,.84,.111],[1.5,.17,.078],[2.12,.14,.037],[3.57,.087,.033]])
      partial(e.f,f*ratio,a*w*gain,t*decay,x,.00117,.19);
    let low=0,prev=0;
    for(let j=0;j<SR*.37;j++){
      const t=j/SR,k=2*(e.f*SPF+j),w=noise();
      low=.63*low+.37*w;
      const body=Math.sin(2*Math.PI*((121+(11-p)*3.1)*t+1.23*(1-Math.exp(-61*t))));
      const rattle=(low-prev*.81)*.96+.065*w;
      prev=.78*prev+.22*low;
      const v=a*gain*(1-Math.exp(-3100*t))*(.74*body*Math.exp(-t*23/decay)
        +rattle*(1.71*Math.exp(-t*24/decay)+.52*Math.exp(-t*197)));
      out[k]+=l*v;out[k+1]+=r*v;
    }
    tick(e.f,.27*a,x,1.63+.061*(p%4));
  }
  if(e.voice===6){
    for(const [ratio,w,t] of [[.5,.91,.263],[1,.85,.218],[2.01,.31,.149],[2.76,.152,.091],[4.17,.12,.054],[.25,.25,.14]])
      partial(e.f,f*ratio,w*a,t,x,.0014);
    tick(e.f,.46*a,x,.85+.066*p);
    for(let j=0;j<4;j++)tick(e.f-10+j*2,.031*a,x,.43+.03*j);
    tick(e.f+13,.115*a,x,.49);
  }
}
