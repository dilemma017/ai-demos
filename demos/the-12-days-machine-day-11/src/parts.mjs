// Orchestration remains independent of the melody. The mechanics and audio
// use the identical player number even where the accompaniment overlaps it.
import {score} from './score.mjs';
export const instruments=['','Partridge','Turtle-Doves','French-Hens','Calling-Birds','Gold-Rings','Geese','Swans','Milkmaids','Dancers','Lords','Pipers'];
const fingering={
  3:[0,1,2,2,1,0,0,1,0,1,2,0,1],
  4:[0,3,1,2,0,3,2,1,0,1,2,3,1],
  5:[2,1,3,0,4,2,1,3,0,1,2,3,4],
  6:[0,1,2,3,4,5,0,1,2,3,4,5,0],
  7:[1,3,5,6,4,2,0,1,3,5,6,4,2,0],
  8:[0,1,2,3,7,6,5,4,0,1,2,3,7],
  9:[1,0,2,3,4,5,6,7,8,2,4,6,1],
  10:[0,1,2,3,4,9,8,7,6,5,0,1,2],
  11:[0,1,2,3,4,10,9,8,7,6,5,1,2,3]
};
const solos={3:[2,0,1,2],4:[0,3,1,2],5:[2,4,1,2],6:[1,2,3,4,5],7:[0,1,2,3,4,5],8:[0,1,2,3,7],9:[0,1,4,7,8],10:[5,6,7,8,9],11:[0,2,4,6,8,10]};
export function arrange(day,proof=false){
  const s=score(day);
  if(day<3||proof)return s;
  if(day>11)throw Error('Unfinished movement');
  const parts={...solos, ...day>=5?{3:[2,0,1],4:[3,2,1,0,2]}:{}};
  const counts={};
  for(const n of s.notes){
    const key=n.phrase;
    const i=counts[key]??0;counts[key]=i+1;
    n.player=n.voice===1?0:n.voice===2?i%2:(key?parts[key]:fingering[day])[i];
  }
  const cue=h=>s.phrases.find(p=>p.hour===h).f;
  const add=(voice,player,f,m,d,accent)=>s.notes.push({f,m,d,accent,voice,player,phrase:0,support:true});
  // A quiet marimba answer under the doves.
  if(day===3){
    add(3,0,cue(2)+22,55,18,.29);
    add(3,1,cue(2)+55,59,16,.21);
    add(3,2,cue(2)+110,62,20,.25);
  }
  if(day>=4){
    add(3,0,cue(4),60,s.beat,.24);
    add(3,1,cue(4)+s.beat*2,64,s.beat,.23);
  }
  if(day>=5){
    // G-D-G on the long note. Three strikers land at once.
    add(5,0,cue(5)+144,55,130,.32);
    add(5,3,cue(5)+144,74,130,.25);
    add(4,1,cue(5)+180,71,57,.22);
    add(4,0,cue(5)+216,67,48,.19);
  }
  if(day>=6){
    add(5,0,cue(6),60,60,.34);
    add(5,4,cue(6)+72,67,32,.26);
    add(6,0,cue(5)+72,50,45,.28);
    add(6,5,cue(5)+144,43,60,.31);
  }
  if(day>=7){
    add(7,6,cue(7)+90,67,24,.34);
    add(7,3,cue(6)+36,72,25,.26);
    add(7,5,cue(5)+216,79,43,.18);
  }
  if(day>=8){
    for(const [i,t,m] of [[4,0,60],[5,36,55],[6,72,60]])add(8,i,cue(8)+t,m,28,.32);
    for(const [i,t,m] of [[0,0,48],[3,36,55],[7,72,52]])add(8,i,cue(7)+t,m,32,.39);
  }
  if(day>=9){
    for(const [i,t,m] of [[2,0,64],[3,36,67],[5,36,60],[6,72,60]])add(9,i,cue(9)+t,m,26,.29);
    for(const [i,t,m] of [[6,18,64],[4,54,67],[2,90,72]])add(9,i,cue(8)+t,m,23,.32);
  }
  if(day>=10){
    for(let i=0;i<5;i++)add(10,i,cue(10)+[0,36,54,72,90][i],[48,55,60,55,48][i],21,.31);
    add(10,0,cue(9),48,25,.27); add(10,2,cue(9)+72,55,32,.32);
  }
  addPipers(s,cue,add);
  s.notes.sort((a,b)=>a.f-b.f||+!!a.support-+!!b.support);
  for(const e of s.notes)if(!Number.isInteger(e.player)||e.player<0||e.player>=e.voice)throw Error('Missing player '+JSON.stringify(e));
  return s;
}
export function line(s,h,i){return s.notes.filter(e=>e.voice===h&&(i===undefined||e.player===i))}
export function ringRoll(notes,f){
  const e=notes.findLast(n=>n.f<=f);return e?f-e.f:10000;
}
export const round=x=>+x.toFixed(6);

function addPipers(s,cue,add){
  const wind=cue(11);
  // A pair of small bird pipes answers the larger choir in its breath.
  if(s.day===11){
    add(4,0,300,72,16,.47);
    add(4,3,318,76,15,.53);
  }
  for(const [i,t,m] of [[1,0,72],[3,36,67],[5,54,72],[7,72,69],[9,90,67]])
    add(11,i,wind+t,m,17,.265);
  add(4,2,wind+18,84,16,.34);
  add(4,1,wind+72,81,18,.29);
  add(11,7,cue(4)+18,69,18,.365);
  add(11,2,cue(4)+54,67,18,.36);
  add(11,9,cue(4)+90,64,16,.35);
}
