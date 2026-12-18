// Orchestration remains independent of the melody. The mechanics and audio
// use the identical player number even where the accompaniment overlaps it.
import {score} from './score.mjs';
export const instruments=['','Partridge','Turtle-Doves','French-Hens','Calling-Birds','Gold-Rings','Geese'];
const fingering=[0,1,2,3,4,5,0,1,2,3,4,5,0];
const solos={3:[2,0,1],4:[3,2,1,0,2],5:[2,4,1,2],6:[1,2,3,4,5]};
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
  // G-D-G on the long note. Three strikers land at once.
  add(5,0,cue(5)+144,55,130,.32);
  add(5,3,cue(5)+144,74,130,.25);
  add(4,1,cue(5)+180,71,57,.22);
  add(4,0,cue(5)+216,67,48,.19);
  // The geese and the rings answer each other.
  add(5,0,cue(6),60,60,.34);
  add(5,4,cue(6)+72,67,32,.26);
  add(6,0,cue(5)+72,50,45,.28);
  add(6,5,cue(5)+144,43,60,.31);
  s.notes.sort((a,b)=>a.f-b.f||+!!a.support-+!!b.support);
  for(const e of s.notes)if(!Number.isInteger(e.player)||e.player<0||e.player>=e.voice)throw Error('Missing player '+JSON.stringify(e));
  return s;
}
export function line(s,h,i){return s.notes.filter(e=>e.voice===h&&(i===undefined||e.player===i))}
export function ringRoll(notes,f){
  const e=notes.findLast(n=>n.f<=f);return e?f-e.f:10000;
}
export const round=x=>+x.toFixed(6);
