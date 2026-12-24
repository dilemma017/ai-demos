// Quarter notes, pitches and rests. Each event starts at a frame boundary.
// Reference for the form: LPO, The Twelve Days of Christmas, melody, page 1.
export const FPS=60, SR=48000, SPF=SR/FPS;
export const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(v,h));
export const smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
export const mix=(a,b,u)=>a+(b-a)*u;
export function score(day){
  if(!(day>=1 && day<=12 && Number.isInteger(day))) throw Error('Day outside dial');
  const beat=day<5?44:36, notes=[], marks=[], phrases=[];
  let f=12, voice=day;
  const n=(m,d=1,accent=1)=>{
    if(m) notes.push({f,m,d:Math.round(d*beat),voice,phrase:phrases.at(-1)?.hour||0,accent});
    f+=beat*d;
  };
  const half=(...p)=>p.forEach(m=>n(m,.5,.92));
  const enter=hour=>{voice=hour;phrases.push({hour,f})};
  const chord=(root,third,fifth,beats=1)=>marks.push({f,triad:[root,third,fifth],beats});
  chord(48,52,55); half(67,67);
  chord(48,52,55,2);
  if([2,7,11].includes(day)) half(67,72); else n(67);
  half(72,72);
  chord(43,50,59,2); n(72); half(71,72);
  chord(43,50,55,2); half(74,76,77,74);
  chord(48,52,55,2); n(76);
  if(day===1){ n(0,.5); enter(1); half(77); }
  else {
    n(0);
    for(let i=day;i>=6;i--){
      enter(i);chord(48,52,55,3);
      if(i===7 || i===11) half(79,79); else n(79);
      half(74,76,77,74);
    }
    if(day>=5){
      enter(5);chord(43,50,55,2);n(79,2);
      chord(50,54,57,2);half(81);n(78,1.5);
      chord(43,50,59,4);n(79,4);
      enter(4);chord(48,52,55,3);half(79,77,76,74);n(72);
      enter(3);chord(41,48,57,3);n(77);n(69);n(72);
      enter(2);chord(43,50,59,3);half(74,72,71,69);n(67);
    }else{
      for(let i=day;i>=2;i--){enter(i);chord(43,50,59,3);n(79);half(74,76);n(77)}
    }
    enter(1);chord(48,52,55);half(76,77);
  }
  chord(48,52,55,2);n(79);half(81,77);
  chord(43,50,59,2);half(76,72);n(74);
  const last=f;
  chord(36,48,55,2);n(72,day===12?4:2,1.12);
  return {day,beat,notes,marks,phrases,last,frames:last+(day===12?252:196)};
}
export function handHour(s,f){
  let h=s.day;
  for(const p of s.phrases){
    if(f<p.f-14) break;
    h=mix(h,p.hour,smooth(p.f-14,p.f,f));
  }
  return h;
}
export function hit(f,event,prep=9,decay=11){
  const u=f-event.f;
  return u<0 ? smooth(-prep,0,u) : 1-smooth(0,decay,u);
}
export function motion(notes,f,prep=9,decay=11){
  let force=0;
  for (const e of notes) if(Math.abs(f-e.f)<=Math.max(prep,decay)) force=Math.max(force,hit(f,e,prep,decay));
  return force;
}
export function spring(notes,f,w=.56,fall=11){
  let v=0;
  for(const n of notes){ const d=f-n.f; if(d>=0&&d<fall*8) v+=Math.sin(w*d)*Math.exp(-d/fall); }
  return v;
}
