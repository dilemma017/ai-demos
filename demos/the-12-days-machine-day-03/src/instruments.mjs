// Short wooden attack and a resonant tone for each hen.
export function sound(e,a,x,{hz,partial,tick}){
  const f=hz(e.m),p=e.player;
  for(const [ratio,w,t] of [[1,1,.226],[3.986,.35,.078],[9.12,.122,.037],[13.17,.055,.021],[.5,.31,.162],[2.015,.15,.113]])
    partial(e.f,f*ratio,a*w*1.30,t*(1.08-p*.09),x,.00084,.19);
  partial(e.f,294+p*63,.23*a,.048,x,.001);
  tick(e.f,.49*a,x,1.27+.12*p);
}
