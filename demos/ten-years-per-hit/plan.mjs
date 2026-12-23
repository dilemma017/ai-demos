import fs from 'fs';const src=['hud','world'].map(f=>fs.readFileSync(`src/${f}.js`,'utf8')).join('\n').replace('draw(e,W,H,g)','draw(e,W,H,g)');
const M=new Function(src+';return{Game,rng,CARS,ERAS,clamp,EDGE}')();const{Game,rng,CARS,ERAS,clamp}=M;
const clone=g=>{const o=Object.create(Game.prototype);Object.assign(o,g);o.p={...g.p};o.cars=g.cars.map(c=>({...c}));o.next=g.next.slice();o.bits=[];o.ev=[];o.trans=g.trans?{...g.trans}:null;o.R=rng(1);o.R.s=g.R.s;return o};
const drive=(g,pl,t)=>{let x=pl[0][1];for(const[a,b]of pl)if(t>=a)x=b;return Math.round(clamp((x-g.p.x)*.42-g.p.vx*.045,-1,1)*50)/50};
function roll(g0,pl,T,rec){const g=clone(g0);let t=0;const E=[];while(t<T){const s=drive(g,pl,t);rec&&rec.push(s);for(let k=0;k<2;k++){g.step(1/120,{steer:s});for(const e of g.ev)E.push({...e,rt:g.rt});g.ev.length=0}t+=1/60;if(!rec&&E.some(e=>e.type=='era'||e.type=='over'))break;if(rec&&rec.stop&&E.some(e=>e.type=='era'))break}return{g,E}}
const goals=[['down',4.0],['down',7.3],['down',10.5],['down',13.6],['down',16.6],['down',19.2],['up',21.7],['up',23.2],['up',24.6],['up',26.0],['up',27.3],['up',28.7]];
let best=null;const S0=+process.argv[2]||1,S1=+process.argv[3]||24;
for(let seed=S0;seed<=S1;seed++){let g=new Game(seed);g.ev.length=0;const R=rng(seed*77+5);let rec=[],cost=0,ok=1,log=[];
  for(const[dir,at]of goals){let bs=null;const xs=[-6.4,-5.2,-3.5,-1.8,0,1.8,3.5,5.2,6.4];const n=dir=='down'?340:900;
    for(let i=0;i<n;i++){const rem=Math.max(0,at-g.rt);const pl=[[0,g.p.x*(R()<.5?1:0)+(R()<.5?xs[R()*9|0]:0)]];const near=g.cars.filter(c=>!c.hit&&c.z>g.p.z&&c.z<g.p.z+260);let ta=R()*Math.max(.3,rem);if(R()<.6)pl.push([ta*.5,xs[R()*9|0]+R()-.5]);const c=near[R()*near.length|0];if(c){const off=(CARS[c.type].w+1.94)/2;pl.push([ta,dir=='down'?c.x+(R()-.5)*1.2:c.x+(R()<.5?-1:1)*(off+.25+R()*.5)])}pl.forEach(q=>q[1]=clamp(q[1],-7.1,7.1));pl.sort((a,b)=>a[0]-b[0]);
      const r=roll(g,pl,rem+1.6);const e=r.E.find(e=>e.type=='era');if(!e||(dir=='up')!=!!e.up||r.g.era!==g.era+(dir=='up'?-1:1)||r.E.filter(q=>q.type=='era').length>1)continue;const t=e.rt;if(dir=='down'&&t<at-.7)continue;const cr=r.E.find(e=>e.type=='crash');let sc=Math.abs(t-at)*(t>at?1.5:.9);if(dir=='down'){if(cr.car<0)sc+=.9;if(cr.rel>70)sc+=.12;if(at==4)sc+=Math.abs(r.g.p.x)*.05+(cr.rel>70?.8:0)}sc+=pl.reduce((q,w,i)=>q+(i?Math.abs(w[1]-pl[i-1][1])*.018:0),0);
      if(!bs||sc<bs.sc)bs={sc,pl,t}}
    if(!bs||bs.sc>1.6||best&&cost+bs.sc>best.cost){ok=0;break}const q=[];q.stop=1;const r=roll(g,bs.pl,99,q);rec.push(...q);g=clone(r.g);cost+=bs.sc;log.push(ERAS[g.era]+'@'+bs.t.toFixed(2)+(dir=='down'?'':'+'))}
  if(!ok)continue;// glory lap in 2026
  let fin=null;for(let i=0;i<500;i++){const pl=[[0,g.p.x],[.2+R()*.8,R()*13-6.5],[1.3+R()*.9,R()*13-6.5],[2.6+R()*.8,R()*13-6.5]];const r=roll(g,pl,4.2);if(r.E.some(e=>e.type=='crash'))continue;const m=r.E.filter(e=>e.type=='miss').length,sc=-m*.4+pl.reduce((q,w,i)=>q+(i?Math.abs(w[1]-pl[i-1][1])*.05:0),0)+(Math.abs(r.g.p.x)>4?.3:0);if(!fin||sc<fin.sc)fin={sc,pl,m}}
  if(!fin)continue;const q=[];const r=roll(g,fin.pl,3.9,q);rec.push(...q);cost+=fin.sc*.3;log.push('end '+(rec.length/60).toFixed(2)+' year '+r.g.year.toFixed(1)+' miss '+fin.m);
  if(!best||cost<best.cost){best={seed,cost,rec,log};console.log(seed,cost.toFixed(2),log.join(' '))}}
if(best){const f=`run_${S0}.json`;fs.writeFileSync(f,JSON.stringify({seed:best.seed,steer:best.rec}));console.log('saved',f,best.rec.length)}
