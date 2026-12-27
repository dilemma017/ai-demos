// ---------- the playable match ----------
const TO=5;let G_=null;
const snd={ctx:null,b:{},last:{}};
async function audioOn(){if(snd.ctx||!Object.keys(SND).length)return;const C=window.AudioContext||window.webkitAudioContext;if(!C)return;snd.ctx=new C();snd.out=snd.ctx.createGain();snd.out.gain.value=.8;snd.out.connect(snd.ctx.destination);
  for(const k in SND)snd.b[k]=await Promise.all(SND[k].map(async s=>snd.ctx.decodeAudioData(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer)))}
function play(k,vol=1,pan=0,rate=1){const L=snd.b[k];if(!snd.ctx||!L||!L.length)return;let i=Math.floor(Math.random()*L.length);if(L.length>1&&i===snd.last[k])i=(i+1)%L.length;snd.last[k]=i;const s=snd.ctx.createBufferSource(),g=snd.ctx.createGain(),p=snd.ctx.createStereoPanner();s.buffer=L[i];s.playbackRate.value=rate*(.9+.2*Math.random());g.gain.value=vol*(.8+.3*Math.random());p.pan.value=clamp(pan,-.8,.8);s.connect(g).connect(p).connect(snd.out);s.start()}
function newMatch(){const seed=(Math.random()*1e9)|0;return{pts:[0,0],state:'play',serveTo:-1,m:null,t:0,mem:{},snap:[],tv:0,seed,n:0,speedT:-9,kmh:0,hint:1}}
function serve(){const g=G_;const m=new Match(g.seed+g.n*17);m.base=17.5+g.n*.35;if(g.m){m.p=g.m.p;m.marks=g.m.marks}m.p.forEach(p=>{p.wantAng=null});const d=g.serveTo;m.p[d>0?0:1].z=clamp(m.p[d>0?0:1].z,-3,3);const z=m.p[d>0?0:1].z;m.tz=[m.p[0].z,m.p[1].z];m.serve(d,z,(m.r()-.5)*.5,m.base);g.run=new Run(m,dt=>{aiStep(m,1,dt,{err:.92,react:.17,speed:.66},g.mem);player(m,dt)});m.emit('hit',{side:-d,v:m.base});g.m=m;g.state='play';g.t=0;g.snap=[];g.evN=0;g.n++;g.speedT=0;g.kmh=m.f.kmh+Math.round(m.r()*14)}
const inp={up:0,dn:0,y:null,mode:'key'};
function player(m,dt){const p=m.p[0];if(inp.up||inp.dn){inp.mode='key';inp.y=null;const d=(inp.dn?1:0)-(inp.up?1:0);m.tz[0]=clamp(p.z+d*1.9,-FZ,FZ);m.tv[0]=1}else if(inp.y!=null){m.tz[0]=clamp(inp.y,-FZ,FZ);m.tv[0]=1.35}else if(inp.mode==='key'){m.tz[0]=clamp(p.z+p.vz*Math.abs(p.vz)/(2*95),-FZ,FZ)}}
function pointer(e){const c=document.getElementById('c'),r=c.getBoundingClientRect();if(!G_||!G_.m)return;const y=(e.clientY-r.top)/r.height;const cam=sideCam(G_.m.t,0);const a=proj(cam,[-FX,1.0,-FZ])[1],b=proj(cam,[-FX,1.0,FZ])[1];inp.y=lerp(-FZ,FZ,clamp((y-a)/(b-a),-.1,1.1));inp.mode='ptr'}
const LIVE=t=>({score:{p:G_.pts,set:[6,6],serve:G_.serveTo>0?0:1,...((G_.pts[0]===TO-1||G_.pts[1]===TO-1)&&G_.state!=='tv'?{tag:'MATCH POINT'}:{})}});
function tv(kind){const g=G_;g.state='tv';g.kind=kind;g.t=0;g.evN2=0}
const TVD={replay:2.7,towel:2.75,sweat:2.2,review:3.6,explode:1.6,topple:2.75,loser:2.65,net:4.1,end:1e9};
function nextTv(){const g=G_;const o=['review','explode','topple','loser','net','end'];const i=o.indexOf(g.kind);if(i>=0&&i<5){tv(o[i+1]);return}if(g.kind==='towel'){tv('sweat');return}serve()}
function drawTv(){const g=G_,t=g.t,w=g.win;const k=g.kind;
  if(k==='replay'){const n=g.snap.length;const u=clamp(n-92+t/2.7*88,0,n-1.001),i=u|0,a=g.snap[i],b=g.snap[Math.min(i+1,n-1)],f=u-i;const mix=(p,q)=>{const o={...p};for(const z of['z','th','ph','yaw'])o[z]=lerp(p[z],q[z],f);return o};const s=g.lost;const bb={vis:1,x:lerp(a.b.x,b.b.x,f),y:lerp(a.b.y,b.b.y,f),z:lerp(a.b.z,b.b.z,f),R:a.b.R};const pl=[mix(a.p[0],b.p[0]),mix(a.p[1],b.p[1])];const pz=pl[s>0?1:0].z;const h=hand(t,3,.01);
    const cam=camera([s*4.6+h[0],1.35+h[1],pz*.35+3.2],[s*13,1.25,lerp(pz,bb.z,.4)],41);drawHud({...LIVE(),tag:{t:'REPLAY'}});return render({t:a.t,p:pl,b:bb,kids:KIDS(),marks:a.marks,cam,ballHist:lookAt(bb.x,bb.y,bb.z,1),dust:dustAt(g.ev,a.t),foc:{d:9,s:90,m:12,r:1.5},fuzz:1,exp:.82})}
  if(k==='towel'||k==='sweat'){const side=g.lost;const S=towelScene(k==='sweat'?t+2.75:t,side);S.exp=k==='sweat'?.74:.82;if(k==='sweat'){S.kids=[];S.cam=closeCam(t,side);S.foc={d:5.35,s:190,m:20,r:.9};drawHud({})}else{S.cam=towelCam(t,side);S.foc={d:S.cam.pos[2]-BENZ-.1,s:150,m:17,r:.9};drawHud({low:{x:side>0?84:1240,a:'CHANGEOVER',b:`L  ${g.pts[0]} – ${g.pts[1]}  R    FIFTH AND FINAL SET`,k:+sst(.12,.42,t).toFixed(3)}})}return render(S)}
  if(k==='review')return render(reviewS(t,false));
  if(k==='explode'){drawHud(LIVE());return render(sideS(g.m.t+t,g.m,{b:NOB,cam:sideCam(t*1.6+9,w*6,{fov:20.4,x:w*1.4,y:3.4}),ballHist:lookAt(w*13,1.5,0,1),cheer:.93,cheerT:t+.3}))}
  if(k==='topple'){drawHud({});return render(toppleS(t,w))}
  if(k==='loser'){drawHud({});return render(loserS(t,w))}
  if(k==='net'||k==='end'){const tt=k==='end'?4.1+Math.min(t,40):t;drawHud(k==='end'?{big:{a:+sst(0,.4,t).toFixed(2),a1:(w<0?'L':'R')+' WINS THE FINAL',a2:matchMedia('(pointer:coarse)').matches?'TAP TO PLAY AGAIN':'PRESS R TO PLAY AGAIN',y:850,w:640}}:{});return render(netS(tt))}
}
function tick(dt){const g=G_;g.t+=dt;
  if(g.state==='play'||g.state==='dead'){const m=g.m;g.run.to(m.t+dt);while(g.evN<m.ev.length){const e=m.ev[g.evN++],pan=e.x/16;if(e.type==='hit'){g.speedT=e.serve?m.t:g.speedT;play('hit',.5+Math.min(e.v,45)/90,pan)}else if(e.type==='bounce')play('bounce',.4,pan);else if(e.type==='squeak')play('slide',.30,pan,1.1);else if(e.type==='wall')play('wall',.45,pan)}
    g.snap.push({t:m.t,b:{x:m.b.x,y:m.b.y,z:m.b.z,R:m.b.R},p:m.p.map(p=>({...p})),marks:m.marks.slice()});if(g.snap.length>300)g.snap.shift();
    if(g.state==='play'&&m.dead){g.state='dead';g.t=0;const s=Math.sign(m.b.x);g.lost=s;g.pts[s<0?1:0]++;g.serveTo=s}
    if(g.state==='dead'&&g.t>.75){g.ev=m.ev;m.emit&&0;const mx=Math.max(...g.pts);if(mx>=TO){g.win=g.pts[0]>g.pts[1]?-1:1;tv('review')}else tv(['replay','towel','replay'][(g.pts[0]+g.pts[1]-1)%3])}}
  else if(g.state==='tv'){if(g.kind==='net'&&g.t>=TOUCH_T&&!g.bl){g.bl=1;play('blip',.8)}if(g.kind==='topple'&&g.t>=.28+TOPPLE_T&&!g.th){g.th=1;play('thud',1)}if(g.t>=TVD[g.kind])nextTv()}}
function drawLive(){const g=G_;setBoard(Math.min(9,g.pts[0]),Math.min(9,g.pts[1]),0);if(g.state==='tv')return drawTv();const m=g.m;const mp=g.pts[0]===TO-1||g.pts[1]===TO-1;const h=LIVE();const sv=m.t;const k=sst(.15,.4,sv)*(1-sst(1.7,1.95,sv));if(k>0)h.speed={k:+k.toFixed(2),v:g.kmh};
  if(g.n===1&&g.hint>0){h.hint={a:+(1-sst(5,6,m.t)).toFixed(2),t:matchMedia('(pointer:coarse)').matches?'YOU ARE L   ·   SLIDE A FINGER UP AND DOWN':'YOU ARE L   ·   ↑ ↓  OR THE MOUSE'};if(m.t>6)g.hint=0}
  render(sideS(m.t,m,{ballHist:g.run.hist(),dust:dustAt(m.ev.slice(-40),m.t),tense:mp?1:0,app:g.state==='dead'?.55:0,cheer:g.state==='dead'?.35:0,cheerT:g.state==='dead'?g.t:0}))}
function start(){G_=newMatch();serve()}
function skip(){if(G_&&G_.state==='tv'&&G_.kind!=='end'&&G_.t>.25)nextTv()}
window.boot=(async()=>{const film=location.hash==='#film';
  try{await document.fonts.load('700 40px "Barlow Condensed"');await document.fonts.load('500 40px "Barlow Condensed"');await initGL(document.getElementById('c'))}catch(e){const d=document.getElementById('err');d.style.display='grid';d.textContent='This match needs WebGL2. Please try a current Chrome, Edge, Firefox or Safari.';throw e}
  const c=document.getElementById('c');if(film){resize(1920,1080);return}
  const lite=matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<900;let q=0;const Q=lite?[[1280,720,.75,14],[960,540,.5,10],[768,432,.35,8]]:[[1920,1080,1,30],[1600,900,1,20],[1280,720,.8,14],[960,540,.5,10]];
  const setQ=i=>{q=i;const[w,h,k,n]=Q[i];c.width=w;c.height=h;opts.crowd=k;opts.dofTaps=n;CROWD.key=null;resize(w,h)};setQ(0);start();
  addEventListener('keydown',e=>{audioOn();if(e.code==='ArrowUp'||e.code==='KeyW')inp.up=1;else if(e.code==='ArrowDown'||e.code==='KeyS')inp.dn=1;if(e.code==='KeyR'){start();return}if(/^Arrow|Space/.test(e.code))e.preventDefault();if(!e.repeat)skip()});
  addEventListener('keyup',e=>{if(e.code==='ArrowUp'||e.code==='KeyW')inp.up=0;if(e.code==='ArrowDown'||e.code==='KeyS')inp.dn=0});addEventListener('blur',()=>{inp.up=inp.dn=0});
  addEventListener('pointermove',e=>pointer(e));addEventListener('pointerdown',e=>{audioOn();pointer(e);if(G_&&G_.state==='tv'){if(G_.kind==='end'&&G_.t>.6)start();else skip()}});
  let last=performance.now(),acc=0,n=0;const loop=now=>{let dt=Math.min(.05,(now-last)/1000);last=now;acc+=dt;n++;if(n===90){const f=acc/n;acc=0;n=0;if(f>.0215&&q<Q.length-1&&document.visibilityState==='visible')setQ(q+1)}tick(dt);drawLive();requestAnimationFrame(loop)};window.noLoop||requestAnimationFrame(loop)
})();
