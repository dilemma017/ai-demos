'use strict';
Object.assign(TJ,(()=>{
const paints=[
 ['Factory',0,0],['Sandstorm',750,0xc3a377],['Woodland',1000,0x59673c],['Urban',1250,0x768086],
 ['Frost',1500,0xcdd4cf],['Veteran',2000,0x8c5032],['Black Steel',2500,0x303739],['Iron Legend',-1,0x283038]];
const trims=[['Stock',0],['Turret 07',350],['Wing stencil',550],['Kill tally',700],['Foundry 41',900]];
const ranks=['Recruit','Private','Corporal','Sergeant','Staff Sergeant','Lieutenant','Captain','Major','Colonel','General','Field Marshal','Legend'];
const xpSteps=[0,1000,2500,5000,8000,12000,18000,26000,36000,50000,70000,100000];
const rank=x=>xpSteps.filter(i=>i<=x).length-1;
const feats=['Eliminate a tank in midair','3 rear kills in one round','Kill within 2 s of landing','5 kills in one life','2 kills in one burst','5 consecutive shots on target','Knock a tank off the bridge','Burn a rival within 3 s of ramming','Pierce 2 kills with one shot'];
const tasks=[
 ['Collect 5 supplies',5,'crate'],['Survive for 60 s',1,'survive'],['Eliminate Ghost 3 times',3,'Ghost'],
 ['Destroy 6 tanks',6,'kill'],['Get 3 assists',3,'assist'],['Win a round',1,'win'],['Land 4 jumps',4,'jump'],
 ['Eliminate Rusty twice',2,'Rusty'],['Get a rear kill',1,'rear'],['Win in a Jackal',1,'light'],['Drive 1 km',1000,'drive']];
const products={h:TJ.hulls.map(h=>[h.name,h.price]),w:TJ.guns.map(w=>[w.name,w.price]),paint:paints,trim:trims};
const fresh=()=>({version:1,credits:0,xp:0,owned:{h:[1],w:[0],paint:[0],trim:[0]},equip:{h:1,w:0,paint:0,trim:0},
 opts:{classic:false,quality:'Ultra',map:true,mute:false,sfx:.55,music:.38,sensitivity:1},
 medals:Array.from({length:9},()=>({kills:0,wins:0,feat:false,rounds:0})),
 stats:{rounds:0,wins:0,total:0,kills:0,streak:0,longest:0,jump:0,ram:0,chain:0,consecutive:0,gold:0,tasks:0},
 quests:[[0,0],[1,0],[2,0]],next:3,history:{},rivalry:{},recent:[],skill:0});
function readStore(storage,key){
 try{
  let x=JSON.parse(storage.getItem(key));if(!x)return fresh();
  const base=fresh(),count=v=>Number.isSafeInteger(v)&&v>=0;
  if(x.version!==1||!Number.isInteger(x.skill)||Math.abs(x.skill)>2||!Array.isArray(x.recent)||!Number.isSafeInteger(x.xp)||!Number.isSafeInteger(x.credits)||x.credits<0||x.xp<0||
   !x.opts||!x.stats||!x.history||Array.isArray(x.history)||x.recent.length>5||!x.recent.every(n=>Number.isInteger(n)&&n>=1&&n<=7)||
   !x.rivalry||Array.isArray(x.rivalry)||typeof x.rivalry!=='object'||!Object.values(x.rivalry).every(n=>Number.isFinite(n)&&n>=0&&n<=4)||
   x.opts.sensitivity<.05||!['Ultra','High','Mobile'].includes(x.opts.quality)||!['sfx','music','sensitivity'].every(k=>Number.isFinite(x.opts[k])&&x.opts[k]>=0&&x.opts[k]<=(k==='sensitivity'?2:1))||
   !['mute','map','classic'].every(k=>typeof x.opts[k]==='boolean')||Object.keys(base.stats).some(k=>!Number.isFinite(x.stats[k])||x.stats[k]<0)||
   !Object.keys(x.history).every(n=>/^[A-Za-z]{2,12}$/.test(n))||!Object.values(x.history).every(h=>h&&['meet','for','against','wins'].every(k=>count(h[k]))&&typeof h.latest==='string'&&/^[A-Za-z]{2,12}$/.test(h.latest))||
   x.medals?.length!==9||!x.medals.every(m=>m&&count(m.kills)&&count(m.wins)&&count(m.rounds)&&typeof m.feat==='boolean')||
   x.quests?.length!==3||!x.quests.every(q=>Array.isArray(q)&&q.length===2&&count(q[0])&&tasks[q[0]]&&Number.isFinite(q[1])&&q[1]>=0&&q[1]<tasks[q[0]][1])||
   new Set(x.quests.map(q=>q[0])).size!==3||!count(x.next)||x.next>Number.MAX_SAFE_INTEGER-tasks.length||
   Object.keys(products).some(k=>!Array.isArray(x.owned[k])||!x.owned[k].every(i=>Number.isInteger(i)&&products[k][i])||
   !x.owned[k].includes(x.equip[k])))return base;
  x.opts={...base.opts,...x.opts};x.stats={...base.stats,...x.stats};
  return x;
 }catch{return fresh()}
}
function buy(p,key,i){
 const item=products[key]?.[i];
 if(!item||p.owned[key].includes(i)||item[1]<0||p.credits<item[1])return false;
 p.credits-=item[1];p.owned[key].push(i);return true
}
function medal(m){return m.kills>=60&&m.wins>=3&&m.feat?3:m.kills>=30&&m.wins>=1?2:m.kills>=10?1:0}
function challenge(p,k,n=1){
 for(let q of p.quests){
  let t=tasks[q[0]];if(t[2]!==k)continue;
  q[1]+=n;if(q[1]<t[1])continue;
  p.stats.tasks++;p.xp+=100;
  let next;
  do{next=p.next%tasks.length;p.next=(next+1)%tasks.length}while(p.quests.some(a=>a[0]===next)||next===9&&!p.owned.h.includes(0));
  q[0]=next;q[1]=0;return t[0]
 }
}
function order(w){
 return w.tanks.slice().sort((a,b)=>b.kills-a.kills||a.deaths-b.deaths||b.assists-a.assists||a.lastKill-b.lastKill||a.name.localeCompare(b.name))
}
function finish(w){
 if(w.results)return w.results;
 const p=w.profile,s=p.stats,a=w.tanks[0],list=order(w),place=list.indexOf(a)+1;
 const active=w.active>=3,base=active?400:0,bonus=active?([0,80,50,30][place]||0):0,gold=a.gold*250;
 let cash=base+a.kills*10+a.assists*5+bonus;
 p.credits+=cash;const m=p.medals[a.h*3+a.w];m.rounds++;s.rounds++;s.total+=a.kills;s.kills=Math.max(s.kills,a.kills);
 if(place===1&&active){s.wins++;s.consecutive++;p.xp+=300;m.wins++;challenge(p,'win');if(!a.h)challenge(p,'light')}
 else s.consecutive=0;
 s.chain=Math.max(s.chain,s.consecutive);
 if(p.medals.every(m=>medal(m)===3)&&!p.owned.paint.includes(7))p.owned.paint.push(7);
 for(let b of w.tanks.slice(1)){
  let rec=p.history[b.name]??={meet:0,for:0,against:0,wins:0};
  rec.meet++;rec.for+=a.frags[b.name]||0;rec.against+=b.frags[a.name]||0;
  rec.wins+=Number(list[0]===b);rec.latest=list.indexOf(b)>place-1?'You':b.name;
 }
 p.recent.push(place);if(p.recent.length>5)p.recent.shift();
 if(p.recent.length>=3&&active){
  let avg=p.recent.reduce((s,n)=>s+n)/p.recent.length;
  p.skill=TJ.clamp(p.skill+(avg<3?1:avg>5?-1:0),-2,2);
 }
 for(let k in p.rivalry)p.rivalry[k]*=.72;
 w.results={place,base,bonus,gold,cash:cash+gold,xp:p.xp-w.startXP,list,record:s.kills>w.oldBest};
 w.fx('finish',a);return w.results
}
return {paints,trims,ranks,xpSteps,rank,feats,tasks,products,fresh,readStore,buy,medal,challenge,order,finish}
})());
