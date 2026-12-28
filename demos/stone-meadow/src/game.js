"use strict";
// ---------- field, solver (pure logic, also used by the tests) ----------
const LEVELS=[
 {W:7,H:9,mines:11,minCost:4,maxCost:9,minWave:8,subset:0},
 {W:9,H:13,mines:23,minCost:6,maxCost:14,minWave:12,subset:1},
 {W:11,H:17,mines:39,minCost:8,maxCost:20,minWave:16,subset:2}];
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function neigh(W,H){const N=[];for(let r=0;r<H;r++)for(let c=0;c<W;c++){const l=[];for(let dr=-1;dr<2;dr++)for(let dc=-1;dc<2;dc++)if((dr||dc)&&c+dc>=0&&c+dc<W&&r+dr>=0&&r+dr<H)l.push((r+dr)*W+c+dc);N.push(l)}return N}
const _nc={};const nb=(W,H)=>_nc[W+'x'+H]||(_nc[W+'x'+H]=neigh(W,H));
function numbers(f){const N=nb(f.W,f.H);f.num=f.mine.map((m,i)=>m?-1:N[i].reduce((s,j)=>s+f.mine[j],0));return f}
function startCells(f){const m=f.W>>1;return[m-1,m,m+1]}
function endCells(f){const m=f.W>>1,b=(f.H-1)*f.W;return[b+m-1,b+m,b+m+1]}
// opens cell i in `open`; returns the list of [cell, distance] in the order the wave reaches them
function flood(f,open,i){const N=nb(f.W,f.H),out=[];if(open[i])return out;open[i]=1;let q=[[i,0]];
 while(q.length){const [k,d]=q.shift();out.push([k,d]);if(f.num[k]===0)for(const j of N[k])if(!open[j]){open[j]=1;q.push([j,d+1])}}return out}
// Human logic only: "this number is satisfied", "this number needs all of its slabs", and comparing two numbers.
// Never uses the total number of mines. Every deduction is logged so that a second, independent solver can check it.
function solve(f,opt={}){const {W,H}=f,N=nb(W,H),open=new Uint8Array(W*H),mark=new Uint8Array(W*H);// mark 1 safe, 2 mine
 const log=[];let subset=0;for(const i of startCells(f))mark[i]=1;
 const queue=startCells(f).slice();const E=endCells(f);let guard=0,steps=0;
 for(;;){let prog=false;
  while(queue.length){const i=queue.shift();if(!open[i]){if(f.mine[i])return{ok:false,bad:true};flood(f,open,i);steps++;prog=true}}
  const cons=[];
  for(let i=0;i<W*H;i++)if(open[i]&&f.num[i]>0){let n=f.num[i];const u=[];for(const j of N[i]){if(open[j])continue;if(mark[j]===2)n--;else if(mark[j]===0)u.push(j)}
   if(!u.length)continue;
   if(n===0){for(const j of u)if(!mark[j]){mark[j]=1;queue.push(j);log.push({cell:j,v:0,open:opt.log?open.slice():null});prog=true}}
   else if(n===u.length){for(const j of u)if(!mark[j]){mark[j]=2;log.push({cell:j,v:1,open:opt.log?open.slice():null});prog=true}}
   else cons.push({n,u})}
  if(prog)continue;
  outer:for(const a of cons)for(const b of cons){if(a===b||a.u.length>=b.u.length)continue;
    if(a.u.every(x=>b.u.includes(x))){const d=b.u.filter(x=>!a.u.includes(x)),k=b.n-a.n;
     if(k===0||k===d.length){for(const j of d){mark[j]=k?2:1;if(!k)queue.push(j);log.push({cell:j,v:k?1:0,sub:1,open:opt.log?open.slice():null})}subset++;prog=true;break outer}}}
  if(!prog)break;if(++guard>5000)break}
 return{ok:E.some(i=>open[i]),open,mark,subset,steps,log}}
// how many unopened slabs somebody has to put a foot on at the very least
function crossingCost(f){const {W,H}=f,N=nb(W,H),n=W*H,zone=new Int32Array(n).fill(-1);let z=0;
 for(let i=0;i<n;i++)if(f.num[i]===0&&zone[i]<0){const o=new Uint8Array(n);for(const [k] of flood(f,o,i))if(f.num[k]===0)zone[k]=z;z++}
 const D=new Float64Array(n).fill(1e9);const Q=[];for(const s of startCells(f)){D[s]=1;Q.push(s)}
 while(Q.length){Q.sort((a,b)=>D[a]-D[b]);const i=Q.shift();
  const rel=(j,c)=>{if(D[i]+c<D[j]){D[j]=D[i]+c;Q.push(j)}};
  if(zone[i]>=0){for(let k=0;k<n;k++)if(zone[k]===zone[i]){rel(k,0);for(const j of N[k])rel(j,0)}}
  for(const j of N[i])if(!f.mine[j])rel(j,1)}
 return Math.min(...endCells(f).map(i=>D[i]))}
function biggestWave(f){let b=0;const o=new Uint8Array(f.W*f.H);for(let i=0;i<f.W*f.H;i++)if(f.num[i]===0&&!o[i])b=Math.max(b,flood(f,o,i).length);return b}
function randomField(L,r){const {W,H,mines}=L,n=W*H;const f={W,H,mines,mine:new Array(n).fill(0)};
 const ban=new Set(startCells(f)),pool=[];for(let i=0;i<n;i++)if(!ban.has(i))pool.push(i);
 for(let k=0;k<mines;k++){const j=k+Math.floor(r()*(pool.length-k));[pool[k],pool[j]]=[pool[j],pool[k]];f.mine[pool[k]]=1}
 return numbers(f)}
function makeField(level,seed){const L=LEVELS[level],r=rng(seed*7919+level*104729+17);let best=null;
 for(let t=0;t<6000;t++){const f=randomField(L,r);f.level=level;f.seed=seed;f.tries=t+1;
  if(biggestWave(f)<L.minWave)continue;
  const s=solve(f);if(!s.ok)continue;if(!best){best=f}
  if(s.subset<L.subset||(level===0&&s.subset>0))continue;const c=crossingCost(f);if(c<L.minCost||c>L.maxCost)continue;
  f.cost=c;return f}
 return best}


// ---------- the game itself: fixed 120 Hz steps, no drawing, no clock, no randomness outside its own seed ----------
const P=2.3,HALF=0.96,EYE=1.62,DT=1/120,TAU=Math.PI*2;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t);return t*t*(3-2*t)},angd=(a,b)=>{let d=(a-b)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return d};
const damp=(a,b,k,dt)=>lerp(b,a,Math.exp(-k*dt));
class Game{
 constructor(o={}){this.t=0;this.ev=[];this.flights=o.flights||0;this.best=o.best||[0,0,0];this.seed=o.seed||1;this.hold=false;this.white=1;this.level=o.level||0;
  this.yaw=0;this.pitch=-0.3;this.vy=0;this.autoP=0;this.load(this.level,this.seed,true)}
 emit(type,o={}){this.ev.push(Object.assign({t:this.t,type},o))}
 // ---- field ----
 load(level,seed,fresh){this.level=level;this.seed=seed;const f=this.f=makeField(level,seed);this.W=f.W;this.H=f.H;this.mid=f.W>>1;const n=f.W*f.H;
  this.open=new Uint8Array(n);this.flag=new Uint8Array(n);this.flagT=new Float32Array(n);this.slab=[];
  for(let i=0;i<n;i++)this.slab.push({st:0,at:0,ang:0,axis:0,dir:1,y:0,vy:0,sink:0,pit:0,crater:0});
  this.placed=0;this.rand=rng(seed*31+level*7+5);this.time=0;this.timing=false;this.over=null;this.revealT=-1;
  if(fresh){this.toStart();this.state='idle';this.stT=0}this.sheepInit();this.emit('field',{level})}
 toStart(){this.cur={c:this.mid,r:-1};this.x=0;this.z=0;this.y=0;this.yaw=0;this.pitch=-0.3;this.autoP=0;this.reach=0;this.pull=0;this.tgt=null;this.path=[];this.v=0;this.roll=0;this.mud=0;this.look=null;this.placeFeet()}
 pos(c,r){return[(c-this.mid)*P,-(r+1)*P]}
 valid(c,r){return(r>=0&&r<this.H&&c>=0&&c<this.W)||(c===this.mid&&(r===-1||r===this.H))}
 idx(c,r){return r<0||r>=this.H?-1:r*this.W+c}
 near(c,r){const o=[];for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if((a||b)&&this.valid(c+a,r+b))o.push({c:c+a,r:r+b});return o}
 isOpen(c,r){const i=this.idx(c,r);return i<0||this.slab[i].st===2}
 isSafe(c,r){const i=this.idx(c,r);return i<0||!this.f.mine[i]}
 isNear(h){const k=this.cellAt(h[0],h[1]);return!!k&&Math.max(Math.abs(k.c-this.cur.c),Math.abs(k.r-this.cur.r))===1}
 cellAt(x,z){const c=Math.round(x/P)+this.mid,r=Math.round(-z/P)-1;return this.valid(c,r)?{c,r}:null}
 top(c,r){const i=this.idx(c,r);if(i<0)return .05;const s=this.slab[i];return(s.st===2?.044:.07)-s.sink}
 // ---- player ----
 placeFeet(){const s=Math.sin(this.yaw),k=Math.cos(this.yaw);this.feet=[-1,1].map(q=>{const f=q<0?.02:.16;return{x:this.x+k*.115*q+s*f,z:this.z+s*.115*q-k*f,y:.05,yaw:this.yaw+q*.09,toe:0,q,plant:null}});this.swing=1;this.bob=0;this.lean=0;this.stride=0}
 dirTo(t){const [x,z]=this.pos(t.c,t.r),[a,b]=this.pos(this.cur.c,this.cur.r),l=Math.hypot(x-a,z-b);return[(x-a)/l,(z-b)/l,l]}
 edge(d){return HALF/Math.max(Math.abs(d[0]),Math.abs(d[1]))}
 lookRay(){const p=this.camP??this.pitch;if(p>-0.03)return null;const l=EYE/Math.tan(-p);return[this.x+Math.sin(this.yaw)*l,this.z-Math.cos(this.yaw)*l]}
 pick(hit){// which neighbour is meant: the slab that is looked at (or touched), otherwise the nearest direction
  const h=hit||this.lookRay();if(h){const k=this.cellAt(h[0],h[1]);if(k&&Math.max(Math.abs(k.c-this.cur.c),Math.abs(k.r-this.cur.r))===1)return k}
  const yaw=hit?Math.atan2(hit[0]-this.x,-(hit[1]-this.z)):this.yaw;let b=null,bd=.95;for(const k of this.near(this.cur.c,this.cur.r)){const d=this.dirTo(k),a=Math.abs(angd(Math.atan2(d[0],-d[1]),yaw));if(a<bd){bd=a;b=k}}return b}
 turnBy(dy,dp){if(this.state==='fly'||this.state==='land')return;this.yaw+=dy;if(this.state==='lift'){this.pull=clamp(this.pull+dp*1.9,-1,0)}else this.pitch=clamp(this.pitch+dp,-1.25,.75);this.look=null}
 press(hit,far){// button, key or finger goes down
  if(this.state==='fly'){this.hurry=true;return}
  this.hold=true;if(this.state!=='idle'){this.want=[hit,far];return}this.begin(hit,far)}
 begin(hit,far){this.want=null;
  if(far){const k=this.cellAt(far[0],far[1]);if(k&&this.isOpen(k.c,k.r)&&!(k.c===this.cur.c&&k.r===this.cur.r)){const p=this.route(this.cur,k);if(p){this.path=p;this.go();return}}}
  const t=this.pick(hit);if(!t)return;const i=this.idx(t.c,t.r);
  if(this.sheepOn(t))this.sheepShoo();
  if(this.isOpen(t.c,t.r)){if(this.sheepOn(t))return;this.path=[t];this.go();return}
  if(this.slab[i].st===1)return;
  this.tgt=t;this.state='lift';this.stT=0;this.pull=0;this.reach=0;this.vx=this.vz=0;if(!this.timing&&!this.time)this.timing=true;
  const d=this.dirTo(t),s=Math.sin(this.yaw),k=Math.cos(this.yaw);this.swing=(d[0]*k+d[1]*s)>.25?1:(d[0]*k+d[1]*s)<-.25?0:this.swing;this.rest=null;this.emit('lift',{x:this.x,z:this.z})}
 release(){this.hold=false;this.want=null;if(this.state==='lift'){const i=this.idx(this.tgt.c,this.tgt.r);
   if(this.reach>.62&&i>=0&&!this.flag[i]&&this.slab[i].st!==1&&!this.sheepOn(this.tgt)){this.state='press';this.stT=0;this.fy=this.feet[this.swing].y}
   else{this.state='back';this.stT=0;this.emit('back',{x:this.x,z:this.z})}}}
 putFlag(hit){if(this.state==='fly'||this.state==='land'||this.state==='click')return;const h=hit||this.lookRay();let k=h&&this.cellAt(h[0],h[1]);if(!k||this.isOpen(k.c,k.r)||Math.max(Math.abs(k.c-this.cur.c),Math.abs(k.r-this.cur.r))>3)k=hit?null:this.state==='lift'?this.tgt:this.pick();if(!k)return;
  const i=this.idx(k.c,k.r);if(i<0||this.slab[i].st!==0||this.open[i])return;this.flag[i]^=1;this.flagT[i]=this.t;this.placed+=this.flag[i]?1:-1;const[x,z]=this.pos(k.c,k.r);this.emit(this.flag[i]?'flag':'unflag',{x,z,i})}
 route(a,b){const key=k=>k.c+','+k.r,Q=[a],from={[key(a)]:null};while(Q.length){const k=Q.shift();if(k.c===b.c&&k.r===b.r){const p=[];let q=k;while(from[key(q)]){p.unshift(q);q=from[key(q)]}return p}
   for(const m of this.near(k.c,k.r).sort((u,v)=>Math.abs(u.c-k.c)+Math.abs(u.r-k.r)-Math.abs(v.c-k.c)-Math.abs(v.r-k.r)))if(!(key(m)in from)&&this.isOpen(m.c,m.r)&&!this.sheepOn(m)){from[key(m)]=k;Q.push(m)}}return null}
 go(){this.state='walk';this.stT=0}
 openFrom(i){// the stepped slab and, if it is a zero, the whole wave
  const [ox,oz]=[(i%this.W-this.mid)*P,-(Math.floor(i/this.W)+1)*P];const L=flood(this.f,this.open,i);let mx=0;
  for(const [k,d] of L){const s=this.slab[k],c=k%this.W,r=(k-c)/this.W,x=(c-this.mid)*P-(k===i?this.x:ox),z=-(r+1)*P-(k===i?this.z:oz);
   s.st=1;const w=Math.hypot(c-i%this.W,r-Math.floor(i/this.W));s.at=this.t+(k===i?0:.3+w*.24+this.rand()*.05);s.axis=Math.abs(x)>Math.abs(z)?1:0;s.dir=s.axis?(x>0?-1:1):(z<0?-1:1);s.ang=0;s.d=w;s.snd=0;mx=Math.max(mx,w);
   if(this.flag[k]){this.flag[k]=0;this.placed--}}
  if(L.length>1)this.emit('wave',{n:L.length,far:mx,x:ox,z:oz});return L.length}
 // ---- one step of 1/120 s ----
 step(){const dt=DT;this.t+=dt;this.stT+=dt;if(this.timing)this.time+=dt;this.white=damp(this.white,this.state==='gate'?1:0,this.state==='gate'?2.6:2.2,dt);
  this.slabs(dt);this.sheepStep(dt);this['_'+this.state](dt);
  const hold=this.state==='lift'||this.state==='press'||this.state==='wait'?1:this.state==='click'?1.75:this.state==='turn'?.35:0;this.autoP=damp(this.autoP,hold,this.state==='click'?5:4.5,dt);
  this.camP=this.autoP<=1?lerp(this.pitch,Math.min(this.pitch,this.autoMin||-.56),this.autoP*.94):lerp((this.autoMin||-.56)*.94+this.pitch*.06,-1.0,(this.autoP-1)/.75);
  this.camY=EYE-.02*Math.abs(Math.sin(this.stride*Math.PI))*(this.v>.1?1:0)-.05*this.lean;this.camX=this.x;this.camZ=this.z;this.camYaw=this.yaw;
  if(this.state!=='fly'&&this.state!=='land')this.camRoll=damp(this.camRoll||0,this.state==='lift'?(this.swing?.012:-.012):0,3,dt);else this.flightCam();
  if(this.state!=='fly'&&this.state!=='land'){const l=this.lean*.16;this.camX+=Math.sin(this.leanYaw||0)*l;this.camZ-=Math.cos(this.leanYaw||0)*l}}
 slabs(dt){for(let i=0;i<this.slab.length;i++){const s=this.slab[i];if(s.st===1){if(this.t<s.at)continue;
    if(s.ang===0){const c=i%this.W,r=(i-c)/this.W;if(this.sheepBlocks(c,r)){s.at=this.t+.1;continue}}
    if(!s.snd){s.snd=1;const c=i%this.W,r=(i-c)/this.W,[x,z]=this.pos(c,r);this.emit('turn',{x,z,d:s.d,i})}
    const u=(this.t-s.at)/TURN;if(u>=1){s.st=2;s.ang=Math.PI;s.sink=0;const c=i%this.W,r=(i-c)/this.W,[x,z]=this.pos(c,r);this.emit('settle',{x,z,d:s.d,i,num:this.f.num[i]})}
    else{const e=u<.12?.05*(u/.12)**2:u<.86?.05+.97*(v=>v*v*v*(v*(v*6-15)+10))((u-.12)/.74):1.02-.02*smooth((u-.86)/.14);s.ang=Math.PI*e}}
   if(this.revealT>=0&&this.f.mine[i]&&s.st!==3){const c=i%this.W,r=(i-c)/this.W,[x,z]=this.pos(c,r),d=Math.hypot(x-this.ox,z-this.oz);if(this.t>this.revealT+d*.018){s.st=3;s.at=this.t}}
   if(s.st===3)s.pit=smooth((this.t-s.at)/.35)}}
 handFeet(){return this.feet[this.swing]}
 stance(t){const d=this.dirTo(t),[a,b]=this.pos(this.cur.c,this.cur.r),e=this.edge(d);return{x:a+d[0]*(e-.2),z:b+d[1]*(e-.2),d,lx:a+d[0]*(d[2]-e+.40),lz:b+d[1]*(d[2]-e+.40)}}
 setSupport(d,k){// keep the standing foot under the body
  const o=this.feet[1-this.swing],q=o.q,yaw=Math.atan2(d[0],-d[1]),s=Math.sin(yaw),c=Math.cos(yaw);o.x=damp(o.x,this.x+c*.11*q+s*.02,k,DT);o.z=damp(o.z,this.z+s*.11*q-c*.02,k,DT);o.yaw=o.yaw+angd(yaw+q*.09,o.yaw)*(1-Math.exp(-k*DT));o.y=damp(o.y,.05,k,DT);o.toe=damp(o.toe,0,k,DT)}
 _idle(dt){if(this.want&&this.hold){this.begin(...this.want);return}this.v=0;this.lean=damp(this.lean,0,5,dt);for(const f of this.feet){f.y=damp(f.y,this.top(this.cur.c,this.cur.r)+.02,14,dt);f.toe=damp(f.toe,0,10,dt)}
  const yaw=this.yaw,a=angd(yaw,(this.feet[0].yaw+this.feet[1].yaw)/2);if(Math.abs(a)>.7||this.shuf){this.shuf=true;const s=Math.sin(yaw),k=Math.cos(yaw);for(const f of this.feet){const o=f.q<0?.02:.16;f.x=damp(f.x,this.x+k*.115*f.q+s*o,9,dt);f.z=damp(f.z,this.z+s*.115*f.q-k*o,9,dt);f.yaw+=angd(yaw+f.q*.09,f.yaw)*(1-Math.exp(-9*dt))}if(Math.abs(a)<.04)this.shuf=false}
 }
 _lift(dt){// the heart of the game
  const t=this.pick();if(t&&(t.c!==this.tgt.c||t.r!==this.tgt.r)){this.tgt=t;this.emit('sweep',{})}
  const s=this.stance(this.tgt);const kb=7;this.vx+=(kb*kb*(s.x-this.x)-2*kb*this.vx)*dt;this.vz+=(kb*kb*(s.z-this.z)-2*kb*this.vz)*dt;this.x+=this.vx*dt;this.z+=this.vz*dt;this.lean=damp(this.lean,.4+.6*this.reach,5,dt);this.leanYaw=(this.leanYaw??this.yaw)+angd(Math.atan2(s.d[0],-s.d[1]),this.leanYaw??this.yaw)*(1-Math.exp(-7*dt));
  this.setSupport(s.d,9);const want=clamp(1+this.pull*1.5)*smooth((this.stT-.08)/.3);const was=this.reach;this.reach=damp(this.reach,want,8.5,dt);if(was>.35&&this.reach<=.35)this.emit('retract',{});
  const f=this.feet[this.swing],yaw=Math.atan2(s.d[0],-s.d[1]),q=f.q,n=Math.min(1,this.stT/2.5),w=this.t;
  const wob=.004+.010*n,sx=(Math.sin(w*5.1)+.6*Math.sin(w*8.7+1))*wob,sz=(Math.sin(w*4.3+2)+.5*Math.sin(w*9.9))*wob;
  const r=this.reach,tx=lerp(this.x+Math.cos(yaw)*.12*q+Math.sin(yaw)*.12,s.lx+Math.cos(yaw)*.07*q,r)+sx,tz=lerp(this.z+Math.sin(yaw)*.12*q-Math.cos(yaw)*.12,s.lz+Math.sin(yaw)*.07*q,r)+sz;
  const ty=.07+.10*smooth(this.stT/.2)+.10*Math.sin(Math.PI*clamp(r)*.75)+(Math.sin(w*3.1)*.5+Math.sin(w*7.3)*.3)*wob*1.4;const k=17;f.x=damp(f.x,tx,k,dt);f.z=damp(f.z,tz,k,dt);f.y=damp(f.y,ty,k,dt);f.yaw+=angd(yaw+q*.05,f.yaw)*(1-Math.exp(-10*dt));f.toe=damp(f.toe,.10-.30*r+.03*Math.sin(w*2.3),8,dt);
  if(!this.hold)this.release()}
 _back(dt){const s=this.stance(this.tgt),f=this.feet[this.swing],yaw=Math.atan2(s.d[0],-s.d[1]);const u=clamp(this.stT/.34);this.reach=damp(this.reach,0,12,dt);this.lean=damp(this.lean,0,7,dt);
  const hx=this.x+Math.cos(yaw)*.115*f.q+Math.sin(yaw)*.12,hz=this.z+Math.sin(yaw)*.115*f.q-Math.cos(yaw)*.12;f.x=damp(f.x,hx,14,dt);f.z=damp(f.z,hz,14,dt);f.y=damp(f.y,u<.45?.16:.05,u<.45?10:18,dt);f.toe=damp(f.toe,0,12,dt);if(u>=1){this.emit('step',{x:f.x,z:f.z,surf:'stone',soft:1});this.swing=1-this.swing;this.state='idle';this.stT=0}}
 _press(dt){// the foot comes down slowly enough to regret it
  const D=.30,s=this.stance(this.tgt),f=this.feet[this.swing],yaw=Math.atan2(s.d[0],-s.d[1]),u=clamp(this.stT/D),e=u*u*(2-u);const top=this.top(this.tgt.c,this.tgt.r);f.x=damp(f.x,s.lx+Math.cos(yaw)*.07*f.q,14,dt);f.z=damp(f.z,s.lz+Math.sin(yaw)*.07*f.q,14,dt);f.y=lerp(this.fy,top,e);f.toe=damp(f.toe,-.04*(1-u),10,dt);this.x=damp(this.x,s.x,5,dt);this.z=damp(this.z,s.z,5,dt);
  if(u>=1){f.toe=0;this.state='wait';this.stT=0;this.emit('touch',{x:f.x,z:f.z})}}
 _wait(dt){const s=this.stance(this.tgt),f=this.feet[this.swing];this.x=damp(this.x,s.x+s.d[0]*.10,3,dt);this.z=damp(this.z,s.z+s.d[1]*.10,3,dt);
  if(this.stT>=WAIT){const i=this.idx(this.tgt.c,this.tgt.r);if(this.f.mine[i]){this.state='click';this.stT=0;this.timing=false;this.slab[i].sink=.014;f.y-=.014;this.over=i;this.emit('click',{x:f.x,z:f.z,i})}
   else{this.state='turn';this.stT=0;this.tq=0;this.emit('sink',{x:f.x,z:f.z})}}}
 _turn(dt){const i=this.idx(this.tgt.c,this.tgt.r),sl=this.slab[i],f=this.feet[this.swing],s=this.stance(this.tgt),yaw=Math.atan2(s.d[0],-s.d[1]);const u=this.stT;
  if(!this.tq){sl.sink=.045*smooth(u/.16);f.y=this.top(this.tgt.c,this.tgt.r);if(u>.24){this.tq=1;this.emit('safe',{});this.openFrom(i)}}
  else{const r=.18;const tx=this.x+Math.cos(yaw)*.13*f.q+Math.sin(yaw)*r,tz=this.z+Math.sin(yaw)*.13*f.q-Math.cos(yaw)*r;f.x=damp(f.x,tx,11,dt);f.z=damp(f.z,tz,11,dt);f.y=damp(f.y,u<.5?.24:.05,10,dt);f.toe=damp(f.toe,u<.5?.25:0,9,dt);this.reach=damp(this.reach,0,8,dt);this.lean=damp(this.lean,.0,5,dt);this.x=damp(this.x,s.x-s.d[0]*.06,5,dt);this.z=damp(this.z,s.z-s.d[1]*.06,5,dt);
   if(sl.st===2){this.path=[this.tgt];this.go();this.swing=1-this.swing}}}
 _walk(dt){if(!this.path.length){this.state='idle';this.stT=0;return}
  if(this.sheepOn(this.path[0])&&Math.hypot(this.x-this.sheep.x,this.z-this.sheep.z)<P*1.15){const g=this.path[this.path.length-1],p=this.sheepOn(g)?null:this.route(this.cur,g);this.sheepShoo();if(p)this.path=p;else{const[x,z]=this.pos(this.cur.c,this.cur.r);if(Math.hypot(x-this.x,z-this.z)<.05){this.path=[];this.state='idle';this.v=0;return}this.path=[this.cur]}}
  const k=this.path[0],[x,z]=this.pos(k.c,k.r),dx=x-this.x,dz=z-this.z,l=Math.hypot(dx,dz);
  if(this.path.length===1&&this.hold&&l<.35){const save=this.cur;this.cur=k;const n=this.pick();if(n&&(n.c!==k.c||n.r!==k.r)&&this.isOpen(n.c,n.r)&&!this.sheepOn(n)&&k.r!==this.H){this.path.push(n)}else this.cur=save}
  const last=this.path.length===1,vm=last?Math.min(2.7,.35+l*4.2):2.9;this.v=damp(this.v,vm,7,dt);const st=Math.min(l,this.v*dt);
  if(l>1e-5){this.x+=dx/l*st;this.z+=dz/l*st}this.gait(l>.01?Math.atan2(dx,-dz):this.yaw,st,dt);this.lean=damp(this.lean,0,4,dt);
  if(l<(last?.03:.22)){this.cur=k;this.path.shift();if(!this.path.length){this.v=0;this.settleFeet=1;this.state=k.r===this.H?'gate':'idle';this.stT=0;if(this.state==='gate'){this.timing=false;this.pass()}}}}
 gait(yaw,st,dt){const S=.66;this.stride+=st/S;const f=this.feet[this.swing],o=this.feet[1-this.swing];const s=Math.sin(yaw),c=Math.cos(yaw),u=this.stride;
  if(!f.from)f.from=[f.x,f.y,f.z];const e=smooth(u),tx=this.x+s*(.30+S*.5*(1-u))+c*.1*f.q,tz=this.z-c*(.30+S*.5*(1-u))+s*.1*f.q;f.x=lerp(f.from[0],tx,e);f.z=lerp(f.from[2],tz,e);f.y=.05+.11*Math.sin(Math.PI*clamp(u));f.toe=.25*Math.cos(Math.PI*clamp(u))*(u<.5?1.2:.6)*-1;f.yaw+=angd(yaw+f.q*.07,f.yaw)*(1-Math.exp(-12*dt));o.y=damp(o.y,.05,20,dt);o.toe=damp(o.toe,u>.6?-.3*(u-.6):0,16,dt);
  if(u>=1){this.stride=0;f.from=null;f.y=.05;f.toe=0;this.swing=1-this.swing;this.feet[this.swing].from=null;const lx=Math.abs(((f.x/P+100.5)%1)-.5)*P,lz=Math.abs(((f.z/P+100.5)%1)-.5)*P;this.emit('step',{x:f.x,z:f.z,surf:lx<HALF&&lz<HALF?'stone':'grass'})}}
 _click(dt){// one full second in which you know it
  const f=this.feet[this.swing];this.lean=damp(this.lean,.5,3,dt);if(this.stT>=1){this.launch()}}
 pass(){const b=this.best[this.level];if(!b||this.time<b)this.best[this.level]=this.time;this.emit('gate',{level:this.level,time:this.time});this.onsave&&this.onsave()}
 _gate(dt){const v=1.25;this.z-=v*dt;this.v=v;this.gait(0,v*dt,dt);if(this.stT>1.9&&!this.nogate){this.load((this.level+1)%LEVELS.length,this.seed+1,true)}}
 // ---- the flight ----
 launch(){this.state='fly';this.stT=0;this.hurry=false;this.flights++;this.ox=this.x;this.oz=this.z;this.oyaw=this.yaw;this.op=this.camP;this.revealT=this.t;const s=this.slab[this.over];s.crater=1;const[x,z]=this.pos(this.over%this.W,Math.floor(this.over/this.W));this.emit('launch',{x,z});this.onsave&&this.onsave();
  const asp=this.aspect||1.78,L=(this.H+1.2)*P,S=(this.W+.6)*P,tv=Math.tan((this.fovBase||(asp>1?1.10:1.32))/2);this.turned=asp>1;this.ay=this.turned?Math.max(L/2/(tv*asp),S/2/tv):Math.max(S/2/(tv*asp),L/2/tv);this.ay=this.ay*1.04;this.ax=0;this.az=-(this.H+1)*P/2}
 flightCam(){const T=FLY,t=this.stT;
  if(this.state==='fly'){const u=t/T,h=1-(2*u-1)**2,hh=Math.pow(clamp(h),.46);const y=EYE*(1-smooth(u*3))+hh*this.ay*smooth(u/.09)+(u>.6?.25*smooth((u-.6)/.4):0);
   const a=smooth(u/.32),b=smooth((u-.66)/.34);this.camX=lerp(lerp(this.ox,this.ax,a),0,b);this.camZ=lerp(lerp(this.oz,this.az,a),MUDZ,b);this.camY=Math.max(.38,y);
   const target=this.turned?Math.PI/2*(angd(this.oyaw,0)>=0?1:-1):0;const sp=smooth(u/.27);this.camYaw=lerp(this.oyaw,target,sp)+(u-.42)*.35*(1-b)*(u>.0?1:0)*sp;
   // one head-over-heels turn on the way up, then the long look down, then the ground again
   const tumble=smooth(u/.25);this.camP=lerp(lerp(this.op,-Math.PI/2+.0001-TAU,tumble)+TAU*(tumble>=1?1:0),-.55,smooth((u-.72)/.28));if(tumble<1)this.camP=lerp(this.op,-Math.PI/2-TAU,tumble);
   this.camRoll=Math.sin(u*9)*.10*(1-smooth(u/.4))+Math.sin(u*5)*.05*b*(1-u);if(u>.72)this.camYaw=lerp(this.camYaw,0,smooth((u-.72)/.28))}
  else{const u=t/LAND,k=smooth((u-.22)/.78);const hit=Math.exp(-t*9)*Math.cos(t*30)*.04;this.camX=0;this.camZ=lerp(MUDZ,0,k);this.camY=lerp(.38,EYE,k)+hit*(1-k);this.camP=lerp(-.55,-.3,k)+.25*Math.exp(-t*7)*Math.sin(t*20)*(1-k);this.camYaw=0;this.camRoll=.16*(1-k)*Math.cos(t*2)}}
 _fly(dt){if(this.hurry)this.stT+=dt*1.2;const f=this.feet;const s=Math.sin(this.camYaw),c=Math.cos(this.camYaw);if(this.stT>=FLY){this.state='land';this.stT=0;this.emit('mud',{x:0,z:MUDZ});this.mud=1;this.load(this.level,this.seed+1,false);this.state='land';this.stT=0}}
 _land(dt){this.mud=Math.max(0,1-this.stT/2.6);if(this.stT>=LAND){this.toStart();this.mud=.45;this.state='idle';this.stT=0;this.emit('ready',{})}}
 // ---- the sheep: goes where it likes, but only over slabs that hold ----
 sheepInit(){const f=this.f,ok=[];for(let r=2;r<this.H-1;r++)for(let c=0;c<this.W;c++)if(!f.mine[r*this.W+c]&&Math.abs(r-this.H*.38)<2.2&&(c!==this.mid))ok.push({c,r});const k=ok[Math.floor(this.rand()*ok.length)]||{c:this.mid,r:1};const[x,z]=this.pos(k.c,k.r);
  this.sheep={c:k.c,r:k.r,x,z,yaw:this.rand()*TAU,st:'graze',until:this.t+3+this.rand()*4,path:[],v:0,ph:0,head:1,hy:0,hp:0,next:null,out:false,look:0,chew:0,ear:0}}
 sheepOn(k){const s=this.sheep;return(s.c===k.c&&s.r===k.r)||(s.next&&s.next.c===k.c&&s.next.r===k.r)}
 sheepBlocks(c,r){return this.sheepOn({c,r})}
 sheepRoute(b){const s=this.sheep,key=k=>k.c+','+k.r,a={c:s.c,r:s.r},Q=[a],from={[key(a)]:null};const me=this.cur,tg=this.tgt;
  while(Q.length){const k=Q.shift();if(k.c===b.c&&k.r===b.r){const p=[];let q=k;while(from[key(q)]){p.unshift(q);q=from[key(q)]}return p}
   for(const m of this.near(k.c,k.r)){if(key(m)in from||m.r<0||(m.r===this.H&&b.r!==this.H)||!this.isSafe(m.c,m.r))continue;const i=this.idx(m.c,m.r);if(i>=0&&(this.flag[i]||this.slab[i].st===1))continue;if((m.c===me.c&&m.r===me.r)||(this.state!=='idle'&&tg&&m.c===tg.c&&m.r===tg.r))continue;from[key(m)]=k;Q.push(m)}}return null}
 sheepGo(b){const p=this.sheepRoute(b);if(p&&p.length){this.sheep.path=p;this.sheep.st='walk';return true}return false}
 sheepStep(dt){const s=this.sheep;if(!s)return;const px=this.x-s.x,pz=this.z-s.z,dist=Math.hypot(px,pz);
  const thinking=(this.state==='lift'||this.state==='press'||this.state==='wait'||this.state==='click'||this.state==='fly')&&dist<20;
  const i=this.idx(s.c,s.r);if(i>=0&&this.slab[i].st===1&&s.st!=='walk'){s.until=0}
  if(s.st==='walk'){if(!s.next&&s.path.length){const n=s.path[0],j=this.idx(n.c,n.r);const blocked=(j>=0&&(this.slab[j].st===1&&this.slab[j].ang>0||this.flag[j]))||(n.c===this.cur.c&&n.r===this.cur.r&&this.state!=='fly')||(this.tgt&&this.state!=='idle'&&this.state!=='walk'&&n.c===this.tgt.c&&n.r===this.tgt.r);if(blocked){const g=s.path[s.path.length-1];s.path=[];if(!this.sheepGo(g)){s.st='look';s.until=this.t+1.2}}else s.next=s.path.shift()}
   if(s.next){const[x,z]=this.pos(s.next.c,s.next.r);let tx=x,tz=z;const dx=tx-s.x,dz=tz-s.z,l=Math.hypot(dx,dz),want=Math.atan2(dx,-dz),a=angd(want,s.yaw);s.yaw+=clamp(a,-1.9*dt,1.9*dt);const sp=(s.fast||.85)*clamp(1-Math.abs(a)*1.1,.12,1);s.v=damp(s.v,sp,5,dt);const m=s.v*dt;if(l>1e-6){s.x+=dx/l*Math.min(m,l);s.z+=dz/l*Math.min(m,l)}s.ph+=m/1.02;if(l<.12){s.c=s.next.c;s.r=s.next.r;s.next=null;if(!s.path.length){s.st=s.goal==='gate'?'out':'look';s.until=this.t+1.2+this.rand()*2}}}
   s.head=damp(s.head,.12,3,dt)}
  else{s.v=damp(s.v,0,6,dt);s.ph+=s.v*dt/1.02;
   if(s.st==='out'){// through the gate, a few steps on, then it turns its head
    if(s.outT===undefined){s.outT=0;s.oy=s.yaw}s.outT+=dt;if(s.outT<2.9){s.yaw+=angd(-.0,s.yaw)*(1-Math.exp(-3*dt));s.z-=.85*dt;s.v=.85;s.ph+=.85*dt/1.02;s.head=damp(s.head,.1,3,dt)}else{s.yaw+=angd(1.35,s.yaw)*(1-Math.exp(-2.6*dt));s.head=damp(s.head,-.15,2.5,dt);s.stare=1}
    if(s.outT>16&&!this.film){s.outT=undefined;s.goal=null;s.stare=0;s.c=this.mid;s.r=this.H;this.sheepWander()}}
   else if(s.st==='graze'){s.head=damp(s.head,thinking?0:1,thinking?3.2:2,dt);if(this.t>s.until&&!thinking){if(this.rand()<.3){s.st='look';s.until=this.t+1.5+this.rand()*2}else this.sheepWander()}}
   else{s.head=damp(s.head,0,3,dt);if(this.t>s.until&&!thinking){if(this.rand()<.5){s.st='graze';s.until=this.t+3+this.rand()*6}else this.sheepWander()}}}
  if(s.v>.2){const o=[0,.5,.75,.25];for(let k=0;k<4;k++){const a=Math.floor(s.ph+o[k]);if(s.hf&&a>s.hf[k])this.emit('hoof',{x:s.x,z:s.z});(s.hf=s.hf||[0,0,0,0])[k]=a}}
  // it looks at you while you think
  const wantLook=(thinking||s.stare||s.st==='look')?1:0;s.look=damp(s.look,wantLook,3,dt);const a=clamp(angd(Math.atan2(px,-pz),s.yaw),-1.9,1.9);const up=this.state==='fly'?clamp(Math.atan2(this.camY-1,dist),0,1.1):0;s.hy=damp(s.hy,a*s.look,4,dt);s.hp=damp(s.hp,up,4,dt);s.chew=this.t}
 sheepShoo(){const s=this.sheep;if(s.st!=='walk'){s.fast=1.25;this.sheepWander()}}
 sheepWander(){const s=this.sheep;for(let n=0;n<12;n++){const c=clamp(s.c+Math.round((this.rand()-.5)*6),0,this.W-1),r=clamp(s.r+Math.round((this.rand()-.5)*6),0,this.H-1);if((c!==s.c||r!==s.r)&&this.isSafe(c,r)&&this.sheepGo({c,r}))return;}s.st='graze';s.until=this.t+2}
}
const TURN=.72,WAIT=.34,FLY=3.5,LAND=.95,MUDZ=2.6;


