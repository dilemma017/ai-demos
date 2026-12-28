// ---------- page: input, loop, memory of this device ----------
(function(){
const cv=document.getElementById('c'),hud=document.getElementById('n'),veil=document.getElementById('w'),mudEl=document.getElementById('m'),hint=document.getElementById('h');
const Q=new URLSearchParams(location.search),film=Q.has('film');
let mem={};try{mem=JSON.parse(localStorage.getItem('walk-garden')||'{}')}catch(e){}
const g=window.G=new Game({seed:+Q.get('seed')||(film?1:(Date.now()/1000|0)%1000003),level:clamp(+Q.get('field')-1||0,0,2),flights:mem.flights||0,best:mem.best||[0,0,0]});
g.onsave=()=>{try{localStorage.setItem('walk-garden',JSON.stringify({flights:g.flights,best:g.best}))}catch(e){}};
const snd=window.S=typeof Sound!=='undefined'?new Sound():null;
let gfx;try{gfx=window.R=new Gfx(cv,Q)}catch(e){document.body.classList.add('fail');hint.textContent='This garden needs WebGL 2.';console.error(e);window.ERR=String(e);return}
const size=()=>{const d=Math.min(devicePixelRatio||1,2)*(gfx.scale||1);cv.width=Math.round(innerWidth*d);cv.height=Math.round(innerHeight*d);gfx.resize&&gfx.resize()};
if(!film){size();addEventListener('resize',size)}
let started=film;const start=()=>{if(!started){started=true;document.body.classList.add('on')}snd&&snd.start()};
// ---- mouse and keyboard ----
let keys={},drag=false,locked=()=>document.pointerLockElement===cv;
const SENS=.0023;
cv.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')return;e.preventDefault();start();if(!locked()&&cv.requestPointerLock&&!Q.has('nolock')){try{const p=cv.requestPointerLock();p&&p.catch&&p.catch(()=>{})}catch(_){}if(!cv._seen){cv._seen=1;if(e.button===0)return}}
 drag=true;if(e.button===2||e.ctrlKey){g.putFlag();return}if(e.button===0)g.press(null,g.lookRay())});
addEventListener('pointerup',e=>{if(e.pointerType==='touch')return;drag=false;if(e.button===0)g.release()});
addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;if(locked()||drag)g.turnBy(clamp(e.movementX,-150,150)*SENS,-clamp(e.movementY,-150,150)*SENS*(g.state==='lift'?1.6:1))});
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{if(e.repeat)return;start();const k=e.code;keys[k]=1;if(k==='KeyW'||k==='ArrowUp'||k==='Space'){e.preventDefault();g.press()}if(k==='KeyF'||k==='KeyE')g.putFlag();if(k==='KeyM'&&snd)snd.toggle()});
addEventListener('keyup',e=>{keys[e.code]=0;if((e.code==='KeyW'||e.code==='ArrowUp'||e.code==='Space')&&!keys.KeyW&&!keys.ArrowUp&&!keys.Space)g.release()});
addEventListener('blur',()=>{keys={};if(g.state==='lift')g.pull=-1;g.release()});
// ---- touch: drag looks, a short tap plants a flag or walks, hold lifts the foot ----
const T={};const ray=(x,y)=>{const a=cv.clientWidth/cv.clientHeight,t=Math.tan(g.fov/2),nx=(x/cv.clientWidth*2-1)*t*a,ny=(1-y/cv.clientHeight*2)*t,v=M4.view(0,0,0,g.camYaw,g.camP,0);const d=[0,1,2].map(i=>v.f[i]+v.r[i]*nx+v.u[i]*ny);if(d[1]>-.02)return null;const l=g.camY/-d[1];return[g.camX+d[0]*l,g.camZ+d[2]*l]};window.RAY=ray;
cv.addEventListener('touchstart',e=>{e.preventDefault();start();for(const t of e.changedTouches){if(T.id!==undefined)continue;T.id=t.identifier;T.x=T.sx=t.clientX;T.y=T.sy=t.clientY;T.t=e.timeStamp;T.mode='?';T.timer=setTimeout(()=>{if(T.mode==='?'){T.mode='foot';const h=ray(T.sx,T.sy);if(h&&!g.isNear(h)){const k=g.cellAt(h[0],h[1]);if(k&&g.isOpen(k.c,k.r)){g.press(null,h);return}}g.press(h);}},170)}},{passive:false});
cv.addEventListener('touchmove',e=>{e.preventDefault();for(const t of e.changedTouches){if(t.identifier!==T.id)continue;const dx=t.clientX-T.x,dy=t.clientY-T.y;if(T.mode==='?'&&Math.hypot(t.clientX-T.sx,t.clientY-T.sy)>9){T.mode='look';clearTimeout(T.timer)}if(T.mode==='look')g.turnBy(-dx*.0052,dy*.0042);else if(T.mode==='foot')g.turnBy(dx*.0030,-dy*.0062);T.x=t.clientX;T.y=t.clientY}},{passive:false});
const tend=e=>{e.preventDefault();for(const t of e.changedTouches){if(t.identifier!==T.id)continue;clearTimeout(T.timer);if(T.mode==='foot'&&e.type==='touchend'&&e.timeStamp-T.t<170){T.mode='?';g.pull=-1;g.release()}if(T.mode==='foot')g.release();else if(T.mode==='?'&&e.type==='touchend'){const h=ray(T.sx,T.sy);if(g.state==='fly')g.press();else if(h){const k=g.cellAt(h[0],h[1]);if(k&&g.isOpen(k.c,k.r)){g.press(g.isNear(h)?h:null,h);g.release()}else if(k)g.putFlag(h)}}T.id=undefined}};
cv.addEventListener('touchend',tend,{passive:false});cv.addEventListener('touchcancel',tend,{passive:false});
// ---- loop ----
let last=0,acc=0,evI=0,told=0;const mmss=t=>(t/60|0)+':'+String(Math.floor(t%60)).padStart(2,'0'),line=document.getElementById('t');
function ui(){for(const e of g.ev)if(e.type==='gate'&&e.t>told){told=e.t;line.innerHTML=mmss(e.time)+(g.best[e.level]<e.time?'<br>best '+mmss(g.best[e.level]):'')+(g.flights?'<br>'+g.flights+(g.flights===1?' flight':' flights'):'')}const left=g.f.mines-g.placed;const s=String(left);if(hud.textContent!==s)hud.textContent=s;veil.style.opacity=g.white.toFixed(3);mudEl.style.opacity=(g.mud||0).toFixed(3);hud.parentNode.style.opacity=g.state==='fly'||g.state==='land'?0:1;if(hint&&started&&!hint._gone&&(g.time>0)){hint._gone=1;hint.style.opacity=0}}
window.TICK=n=>{for(let i=0;i<n;i++)g.step();ui()};window.DRAW=()=>{gfx.draw(g);ui()};
function frame(t){requestAnimationFrame(frame);let dt=Math.min(.1,(t-last)/1000);last=t;if(document.hidden)return;
 const k=2.1*dt;if(keys.KeyA||keys.ArrowLeft)g.turnBy(-k,0);if(keys.KeyD||keys.ArrowRight)g.turnBy(k,0);if(keys.KeyS||keys.ArrowDown)g.turnBy(0,-(g.state==='lift'?2.2:.9)*dt);else if(g.state==='lift'&&g.pull<0&&(keys.KeyW||keys.ArrowUp||keys.Space))g.turnBy(0,1.4*dt);
 acc+=dt;let n=0;while(acc>=DT&&n++<16){g.step();acc-=DT}if(n>=16)acc=0;
 if(snd){snd.update(g,g.ev,evI);}evI=g.ev.length;if(evI>400){g.ev.splice(0,evI);evI=0}
 gfx.draw(g);gfx.adapt&&gfx.adapt(dt);ui()}
for(let i=0;i<2;i++)g.step();if(!film)requestAnimationFrame(t=>{last=t;frame(t)});else ui();
})();
