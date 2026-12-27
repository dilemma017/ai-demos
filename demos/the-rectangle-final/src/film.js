// ---------- the film ----------
const PLAN=[-3.5,3.8,-4.4,4.6,7.5,-4.8,4.6,-7,4.9];
function rallyRun(t0){const m=new Match(3);m.base=21;const d=scripted(m,PLAN);m.serve(1,0,.1);return new Run(m,d).to(t0)}
const T0=1.55;
const SC=(l,r,o={})=>({p:[l,r],set:[6,6],serve:0,...o});
const shotRally=(a,b,fn)=>({name:'rally'+a,dur:b-a,init(){this.r=rallyRun(a)},draw(t){const r=this.r.to(a+t);fn.call(this,r,t)}});
let evFilm=[];
const FILM=[
 // 1 · in the middle of a rally
 shotRally(1.55,4.95,(r,t)=>{const m=r.m;setBoard(3,4,0);drawHud({score:SC(3,4)});render(sideS(m.t,m,{ballHist:r.hist(),dust:dustAt(m.ev,m.t)}))}),
 // 2 · low behind the baseline
 shotRally(4.95,6.80,(r,t)=>{const m=r.m;const h=hand(m.t,3,.02),b=m.b;setBoard(3,4,0);drawHud({score:SC(3,4)});const lz=m.p[0].z;
   const cam=camera([-17.9+h[0],1.55+h[1],1.0+lz*.10],[6,1.0+h[1]+b.y*.12,-.9+lerp(b.z,lz,.45)*.42+h[0]],39);
   render({t:m.t,p:m.p,b,kids:KIDS(),marks:m.marks,cam,ballHist:r.hist(),dust:dustAt(m.ev,m.t),foc:{d:7.5,s:26,m:7},fuzz:0})}),
 // 3 · side view, faster
 shotRally(6.80,8.30,(r,t)=>{const m=r.m;setBoard(3,4,0);const k=sst(.42,.62,t)*(1-sst(1.38,1.5,t));drawHud({score:SC(3,4)});render(sideS(m.t,m,{ballHist:r.hist(),dust:dustAt(m.ev,m.t),cam:sideCam(m.t,m.b.x,{fov:21.4,y:3.1})}))}),
 // 4 · at the net
 shotRally(8.30,9.34,(r,t)=>{const m=r.m,b=m.b;setBoard(3,4,0);const h=hand(m.t,5,.015);drawHud({score:SC(3,4)});
   const cam=camera([.55+h[0],1.30+h[1],4.1],[clamp(b.x,-3.2,3.2)*.62-1.0,1.28+h[1]*.6,-1.5],44);render({t:m.t,p:m.p,b,kids:KIDS(),marks:m.marks,cam,ballHist:r.hist(),dust:dustAt(m.ev,m.t),foc:{d:4.6,s:60,m:17,r:1.6},fuzz:1})}),
 // 5 · side view, fastest
 shotRally(9.34,10.98,(r,t)=>{const m=r.m;setBoard(3,4,0);drawHud({score:SC(3,4)});render(sideS(m.t,m,{ballHist:r.hist(),dust:dustAt(m.ev,m.t),cam:sideCam(m.t,m.b.x,{fov:lerp(22.4,20.6,t/1.64),y:3.2})}))}),
 // 6 · full stretch, super slow
 {name:'stretch',dur:2.75,init(){},draw(t){const u=t/2.75*.44;const S=stretchS(u);setBoard(3,4,0);drawHud({tag:{t:'SUPER SLOW',a:1}});render(S)}},
 // 7 · changeover
 {name:'towel',dur:2.6,init(){},draw(t){setBoard(4,4,0);const S=towelScene(t,-1);S.exp=.82;S.cam=towelCam(t,-1);S.foc={d:S.cam.pos[2]-BENZ-.1,s:150,m:17,r:.9};const k=sst(.12,.42,t);drawHud({low:{a:'CHANGEOVER',b:'L  4 – 4  R    FIFTH AND FINAL SET',k:+k.toFixed(3)}});render(S)}},
 {name:'sweat',dur:2.15,init(){},draw(t){setBoard(4,4,0);const S=towelScene(t+2.75,-1);S.kids=[];S.cam=closeCam(t,-1);S.exp=.74;S.foc={d:5.35,s:190,m:20,r:.9};drawHud({});render(S)}},
 // 8 · match point
 {name:'matchpoint',dur:2.6,init(){this.r=mpRun()},draw(t){const r=this.r.to(MP0+t),m=r.m;setBoard(4,4,0);const q=sst(1.7,2.7,t);drawHud({score:SC(4,4,{serve:1,tag:'MATCH POINT',tagK:+sst(.1,.35,t).toFixed(3)}),speed:{k:+(sst(.25,.5,t)*(1-sst(1.75,1.95,t))).toFixed(3),v:189}});const c1=sideCam(m.t,Math.min(m.b.x,12)*.8,{fov:lerp(22.6,20.2,sst(0,2.7,t)),x:lerp(0,1.3,sst(.9,2.6,t)),y:3.15});
   render(sideS(m.t,m,{ballHist:r.hist(),dust:dustAt(m.ev,m.t),cam:c1,tense:1}))}},
 // 9 · the review
 {name:'review',dur:3.6+46/60,init(){},draw(t){render(reviewS(Math.min(t,215/60),true))}},
 // 10 · the stadium explodes
 {name:'explode',dur:1.55,init(){this.r=mpRun();this.r.to(MP0+3.4)},draw(t){const m=this.r.m;setBoard(4,5,t*6%1<.5?0:2);m.p[1].th=.05*Math.sin(t*16)*Math.exp(-t*1.4);drawHud({score:SC(4,5,{serve:1})});m.b.vis=0;
   const kick=Math.exp(-t*3)*.05;const c=sideCam(t*1.6+9,6,{fov:20.4,x:1.4+kick*Math.sin(t*50),y:3.4+kick*Math.cos(t*43)});render(sideS(m.t+t,m,{cam:c,ballHist:lookAt(13,1.5,0,1),cheer:.93,cheerT:t+.30}))}},
 // 11 · winner falls
 {name:'topple',dur:2.75,init(){},draw(t){setBoard(4,5,0);drawHud({});render(toppleS(t,1))}},
 // 12 · the loser, still, one second too long
 {name:'loser',dur:2.6,init(){},draw(t){setBoard(4,5,0);drawHud({});render(loserS(t,1))}},
 // 13 · the handshake
 {name:'net',dur:4.15,init(){},draw(t){setBoard(4,5,0);drawHud({});render(netS(t))}}
];
function stretchS(u){ // u real seconds, 0...44 ; ball meets the top corner at .22
  const p=mkPlayer(1);const k=u/.44;const z0=1.35;p.z=z0-10.5*u+ (u>.24?7.5*(u-.24)*(u-.24)*1.0:0);const a=sst(.02,.215,u);p.th=-.60*a+ .10*sst(.27,.44,u);p.yaw=.07*a;p.ph=u>.22?.10*Math.sin((u-.22)*17)*Math.exp(-(u-.22)*5):-.05*a;
  const q=mkPlayer(1);q.z=z0-10.5*.22;q.th=-.60;q.yaw=.07;const c=mP(playerM(q),[-PT-BS,PH-.24,-PWH+.26]);
  const v=30,b={vis:1,R:mMul(mAxis([.2,.3,1],(u<.22?-26:19)*(u-.22)+.5),mAxis([1,.4,0],.5))};const d=u-.22;if(d<0){b.x=c[0]+v*d;b.y=c[1]-1.5*d*-1+ -4.9*d*d*3;b.z=c[2]+ -7*d*-1*-1*-1}else{b.x=c[0]-v*1.12*d;b.y=c[1]+2.2*d-4.9*d*d;b.z=c[2]+8.5*d}
  const ev=[];const dust=[];const r=rng(77);for(let i=0;i<150;i++){const st=r()*.44,e=u-st;const A=r(),B=r(),C=r(),D=r(),s=r();if(e<0)continue;const pz=z0-10.5*st-PWH,k=1-Math.exp(-e*6);dust.push([13+(A-.5)*.42+(B-.5)*.5*k,.03+(.10+.75*D*D)*k,pz-(.2+1.5*C)*k,(.035+.22*k)*(.5+s),.34*Math.pow(1-clamp(e/.5),1.2),0,0,s])}
  const cam=camera([5.4+k*.35,.95,-3.4+k*.25],[13,lerp(1.32,1.42,k),lerp(-1.15,-2.05,sst(0,.8,k))],33);
  return{t:20+u,p:[mkPlayer(-1),p],b,kids:KIDS(),marks:[],dust,cam,ballHist:lookAt(12.6,1.6,-2,1),foc:{d:7.7,s:150,m:19,r:1.4},fuzz:1,exp:.78}}
// match point rally : R serves, L goes for the line, R lets it go
const MP0=.52;
function mpRun(){const m=new Match(8);m.base=22;m.serve(-1,-2.6,.02);m.p[1].z=-2.7;m.p[0].z=1.6;m.tz=[-1.9,-2.7];m.tv=[.62,.4];
  m.p[0].wantAng=Math.atan2(REV.z+3.15,24.4);let done=0;const d=dt=>{const f=m.f;if(f&&f.dir<0){m.tz[0]=f.ze-.1;m.tv[0]=.8;m.tz[1]=-2.2;m.tv[1]=.3}
      else if(f&&f.dir>0){if(!done){done=1;const x0=-CX,v=f.v;m.f=null;m.b.x=x0;const a=Math.atan2(REV.z-m.b.z,REV.x-x0);m.launch(1,m.b.y,m.b.z,v*.92,a,{land:REV.x})}m.tz[1]=-1.75;m.tv[1]=.35;m.tz[0]=-1.6;m.tv[0]=.3;if(f.T-(m.t-f.t0)<.35)m.p[1].thv+=dt*9}
      else if(m.free){m.tz[1]=m.p[1].z;m.tz[0]=m.p[0].z}};
  return new Run(m,d)}
let fStart=[];{let a=0;for(const s of FILM){fStart.push(a);a+=Math.round(s.dur*60)}FILM.total=a}
let curShot=-1;
function filmFrame(i){let k=FILM.length-1;while(k>0&&i<fStart[k])k--;const s=FILM[k];if(curShot!==k||i<FILM.last){s.init();curShot=k}FILM.last=i;s.draw((i-fStart[k])/60)}
window.filmFrame=filmFrame;window.filmInfo=()=>({total:FILM.total,shots:FILM.map((s,i)=>[s.name,fStart[i],Math.round(s.dur*60)])});

// event times for the sound, straight from the simulation
window.filmEvents=()=>{const out=[];const add=(k,t,o)=>{if(t>=0&&t<FILM[k].dur-.01)out.push({shot:FILM[k].name,t:+(fStart[k]/60+t).toFixed(4),...o})};
  const starts=[1.55,4.95,6.80,8.30,9.34];const r=rallyRun(11.2);starts.forEach((a,k)=>r.m.ev.forEach(e=>add(k,e.t-a,{type:e.type,x:e.x,v:e.v||0,side:e.side||0,wall:e.wall||0})));
  add(5,2.75*.22/.44,{type:'slowhit',x:4});add(5,.05,{type:'slowslide',x:3});
  add(6,.95,{type:'kidstop',x:-6});add(6,.05,{type:'kidslide',x:-8});add(6,1.62,{type:'bottle',x:-4});add(6,1.75,{type:'kidslide',x:-8});
  const m=mpRun();m.to(MP0+3.4);m.m.ev.forEach(e=>add(8,e.t-MP0,{type:e.type,x:e.x,v:e.v||0,side:e.side||0,out:e.out?1:0}));
  add(9,.95,{type:'revbounce',x:0});add(9,1.2,{type:'dive',x:0});add(9,2.38,{type:'bracket',x:0});add(9,2.62,{type:'verdict',x:0});add(10,.0,{type:'explode',x:0});
  add(11,.28,{type:'tip',x:3});add(11,.28+TOPPLE_T,{type:'thud',x:4});add(11,.28+TOPPLE_T+.26,{type:'thud2',x:4});add(12,0,{type:'loser',x:0});add(13,.0,{type:'glide',x:0});add(13,TOUCH_T,{type:'touch',x:0});
  return{ev:out,shots:FILM.map((s,i)=>[s.name,fStart[i]/60,s.dur]),total:FILM.total/60}};
