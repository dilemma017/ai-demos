// Orchestration remains independent of the melody. The mechanics and audio
// use the identical player number even where the accompaniment overlaps it.
import {score} from './score.mjs';
export const instruments=['','Partridge','Turtle-Doves','French-Hens','Calling-Birds'];
const fingering=[0,3,1,2,0,3,2,1,0,1,2,3,1];
const solos={3:[2,0,1,2],4:[0,3,1,2]};
export function arrange(day){
  const s=score(day);
  const counts={};
  for(const n of s.notes){
    const key=n.phrase;
    const i=counts[key]??0;counts[key]=i+1;
    n.player=n.voice===1?0:n.voice===2?i%2:(key?solos[key]:fingering)[i];
  }
  const cue=h=>s.phrases.find(p=>p.hour===h).f;
  const add=(voice,player,f,m,d,accent)=>s.notes.push({f,m,d,accent,voice,player,phrase:0,support:true});
  // Two xylophone notes under the organ.
  add(3,0,cue(4),60,s.beat,.24);
  add(3,1,cue(4)+s.beat*2,64,s.beat,.23);
  s.notes.sort((a,b)=>a.f-b.f||+!!a.support-+!!b.support);
  for(const e of s.notes)if(!Number.isInteger(e.player)||e.player<0||e.player>=e.voice)throw Error('Missing player '+JSON.stringify(e));
  return s;
}
export function line(s,h,i){return s.notes.filter(e=>e.voice===h&&(i===undefined||e.player===i))}
export function ringRoll(notes,f){
  const e=notes.findLast(n=>n.f<=f);return e?f-e.f:10000;
}
export const round=x=>+x.toFixed(6);
