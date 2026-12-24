// The last two movements. "lead" notes already exist in score.mjs.
// Every support note belongs to a physical player in its own sector.
export function finaleParts(s,cue,add){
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
  if(s.day!==12)return;

  // Orchestrate the roll as alternating skin strokes. Positions snake across
  // the stepped risers. The first stroke has time to land in isolation.
  const roll=[0,1,2,3,7,6,5,4,8,9,10,11];
  const lead=s.notes.filter(n=>n.voice===12);
  for(const [j,n] of lead.entries()){
    if(n.phrase===12)continue;
    n.player=[0,1,7,10,9,8,4,5,6,7,3,0,1][j];
  }
  for(const [j,t] of [36,42,54,60,66,72,78,90,96,108,114,126,132,138,144,150].entries())
    add(12,[2,3,6,5,4,8,9,11,0,1,2,3,7,6,5,0][j],t,t<84?55:60,6,.22+.17*(j/15));
  for(let n=0;n<12;n++)add(12,roll[n],270+n*5,60+7*(n%2),5,.18+.27*n/11);
  for(const [j,t] of [6,12,18,24,30,45,63,81,99].entries())add(12,[1,2,3,7,6,5,9,2,1][j],cue(12)+t,60+(j%2)*7,7,.26);
  for(let j=0;j<3;j++){
    add(12,10-j*3,wind+j*36,48+7*(j%2),16,.225);
    add(12,j+4,cue(10)+18+j*36,60,11,.176);
  }
  // The tuned skins carry the notes. A quiet pipe doubles the melody once
  // the drummers are in view, then plays its own line at eleven.
  for(const [j,e] of lead.entries())if(j>=3)add(11,(2*j+2)%11,e.f,e.m,e.d,.43);

  // The resolution of the full verse is followed by two bars of afterglow.
  // Leave the last C entirely to the partridge. The rocker already played
  // five notes and the next two strokes therefore start on the right.
  const f=s.last;
  s.tutti=[f,f+72];
  s.last=f+180;s.frames=s.last+310;
  const cadence=s.notes.find(e=>e.f===f&&e.voice===1);
  cadence.d=54;cadence.accent=.81;
  const rows=[
    [2,1,0,67,64,.55], [3,0,2,60,67,.35], [4,2,0,76,79,.44],
    [5,2,4,72,76,.43], [6,1,4,48,55,.43], [7,3,5,84,84,.37],
    [8,2,6,48,48,.43], [9,4,8,64,72,.5], [10,4,8,55,60,.32],
    [11,5,10,79,67,.57], [12,2,9,60,48,.39]
  ];
  for(const [v,a,b,m,n,g] of rows){
    add(v,a,f,m,54,g);
    add(v,b,f+72,n,49,g*.72);
  }
  add(1,0,f+72,76,38,.68);
  for(const [v,p,t,m,d,g] of [
    [9,0,18,67,18,.41],[7,1,36,76,25,.35],[11,2,36,72,32,.43],
    [8,0,36,55,26,.34],[12,7,36,55,20,.25],[9,7,54,72,19,.37],
    [3,1,90,64,17,.21],[4,3,108,72,32,.24],[9,1,108,67,26,.27],
    [11,0,108,64,30,.29],[7,6,117,72,21,.19]
  ])add(v,p,f+t,m,d,g);
  s.notes.push({f:s.last,m:60,d:144,voice:1,player:0,phrase:1,accent:1.04});
  s.marks.at(-1).beats=2;
}
