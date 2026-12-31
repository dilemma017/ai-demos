'use strict';
(()=> {
const T=TJ, $=q=>document.querySelector(q), stage=$('#stage'),surface=$('#view');
const key='tankjolt.profile.v1';
let storage;try{storage=localStorage}catch{}
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
const profile=T.readStore(storage,key);
try{if(touch&&!storage?.getItem(key))profile.opts.quality='Mobile'}catch{}
const app=window.arena={
 profile,touch,mode:'entry',world:null,notice:'',keys:{},joy:{gas:0,steer:0},pointers:new Map(),fire:false,zoom:false,angle:0,pitch:0,
 garage:{rotation:-.66,dist:11.35,swap:0},frames:[],lost:false,acc:0,now:0,
 save(){try{storage.setItem(key,JSON.stringify(profile))}catch{app.toast('No local storage • playing in memory')}},
 toast(line){$('#note').textContent=line;clearTimeout(this.timer);this.timer=setTimeout(()=>$('#note').textContent='',2500)},
 initRound(seed=Math.floor(Math.random()*2147483647)){
  this.world=T.match(profile,seed,T.roster?.(profile,seed)||[]);
  this.angle=this.world.player.aim;this.pitch=-.027;this.acc=0;
  this.ui.reset();this.view?.reset(this.world);this.world.observe=e=>{
   this.ui.event(e);this.audio?.event(e,this.world);
   if(e.k==='spawn'&&!e.id){this.angle=this.world.player.aim;this.pitch=-.025}
  }
 },
 unlock(){if(document.pointerLockElement)document.exitPointerLock()},
 lock(){if(touch||profile.opts.classic||document.pointerLockElement||this.mode!=='play')return;
   try{surface.requestPointerLock()?.catch(()=>{})}catch{}
 },
 start(){
   if(this.lost)return;
   if(this.mode==='garage'||this.mode==='results')this.initRound();
   this.mode='play';this.clear();this.ui.render();this.audio?.start();this.audio?.mode('play');this.lock();
 },
 modal(id){
  if(this.mode==='play')this.mode='pause';
  this.clear();this.unlock();this.ui.dialog=id;
  if(this.mode==='pause')this.audio?.mode('pause');this.ui.render()
 },
 clear(){
  this.keys={};this.joy={gas:0,steer:0};this.pointers.clear();this.zoom=this.fire=false;
  $('#stick i').style.transform='none';$('#trigger').classList.remove('on')
 },
 input(){
  const k=this.keys,p=this.world.player,classic=profile.opts.classic&&!touch;
  return {gas:this.joy.gas||(+!!k.KeyW-!!k.KeyS),steer:this.joy.steer||(+!!k.KeyD-!!k.KeyA),
    aim:this.angle,elev:this.pitch,classic,rotate:+!!k.ArrowRight-!!k.ArrowLeft,center:k.ArrowDown,
    fire:classic?!!k.Space:this.fire,rescue:k.KeyR};
 },
 update(u){
  const w=this.world;
  T.advance(w,u);if(u.classic){this.angle=w.player.aim;this.pitch=w.player.pitch}
  if(w.results){
   this.mode='results';this.unlock();this.clear();this.save();this.ui.render();this.audio?.mode('results')
  }
 },
 step(sec){
  if(this.lost)return;
  this.now+=sec;
  if(this.mode==='play'){
   this.acc+=Math.min(.2,sec);
   while(this.acc+1e-10>=T.dt&&this.mode==='play'){this.acc-=T.dt;this.update(this.input())}
  }
  this.garage.swap=Math.max(0,this.garage.swap-sec);
  this.view?.draw(this,T.clamp(this.acc/T.dt,0,1),sec);
  this.ui.draw();this.audio?.tick(this,sec)
 }
};
function look(dx,dy){
 const f=profile.opts.sensitivity*(touch?.005:.0023);
 app.angle=T.wrap(app.angle+dx*f);app.pitch=T.clamp(app.pitch-dy*f*.76,-.55,.56)
}
function handleKey(e){
 if(e.target.matches('input,select')||e.metaKey||e.ctrlKey||e.altKey||e.key==='Tab')return;
 if(e.code==='Escape'||e.code==='KeyP'&&app.mode==='play'){
  if(app.ui.dialog){app.ui.action('close');return}
  if(app.mode==='play')app.modal('settings');else if(app.mode==='pause')app.start();return
 }
 if(app.ui.dialog||e.repeat)return;
 const entering=app.mode==='entry'&&!e.target.matches('button');
 if(entering){
  app.start();if(e.code==='Space'){e.preventDefault();return}
 }
 if(app.mode!=='play')return;
 if(['Space','ArrowLeft','ArrowRight','ArrowDown'].includes(e.code))e.preventDefault();
 if(e.code==='KeyM'){profile.opts.map=!profile.opts.map;app.save()}
 if(e.code==='KeyC'){app.angle=app.world.player.a;app.pitch=0}
 app.keys[e.code]=1;
 // A short drive tap during loading must reach the tracks, even before the next animation frame.
 if(entering&&!app.detailFrame&&['KeyW','KeyS','KeyA','KeyD'].includes(e.code)){
  app.step(2*T.dt);last=performance.now();app.firstFrame??=last;app.firstDrive=last
 }
}
addEventListener('keydown',handleKey);addEventListener('keyup',e=>delete app.keys[e.code]);
addEventListener('blur',()=>{if(app.mode==='play')app.modal('settings');app.clear()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&app.mode==='play')app.modal('settings')});
let locked=false;
document.addEventListener('pointerlockchange',()=>{
 if(locked&&!document.pointerLockElement&&app.mode==='play')app.modal('settings');
 locked=!!document.pointerLockElement
});
stage.addEventListener('contextmenu',e=>e.preventDefault());
stage.addEventListener('pointerdown',e=>{
 const button=e.target.closest('button');
 if(button){
  if(button.dataset.act==='rescue')app.keys.KeyR=true;
  return
 }
 if(app.ui.dialog||e.target.closest('aside,.interactive'))return;
 if(app.mode==='entry'){app.start();return}
 if(!['play','garage'].includes(app.mode))return;
 let kind=app.mode==='garage'?'orbit':'look';
 if(e.target.closest('#stick'))kind='drive';
 if(e.target.closest('#trigger')||!touch&&e.button===0&&kind==='look'&&!profile.opts.classic){
  if(!touch)app.lock();app.fire=true;kind='fire';$('#trigger').classList.add('on')
 }
 if(!touch&&e.button===2&&app.mode==='play')app.zoom=true;
 app.pointers.set(e.pointerId,{kind,x:e.clientX,y:e.clientY});
 if(!document.pointerLockElement)try{stage.setPointerCapture(e.pointerId)}catch{}
 if(kind==='drive')stick(e)
});
function stick(e){
 const r=$('#stick').getBoundingClientRect(),x=(e.clientX-r.left)/r.width*2-1,y=(e.clientY-r.top)/r.height*2-1;
 const f=Math.max(.77,Math.hypot(x,y));
 app.joy.steer=Math.abs(x)>.12?x/f:0;app.joy.gas=Math.abs(y)>.12?-y/f:0;
 $('#stick i').style.transform='translate('+x/f*70+'%,'+y/f*70+'%)'
}
stage.addEventListener('pointermove',e=>{
 const o=app.pointers.get(e.pointerId);
 if(!touch&&app.mode==='play'&&!profile.opts.classic){look(e.movementX,e.movementY);return}
 if(!o)return;
 const dx=e.clientX-o.x,dy=e.clientY-o.y;
 if(o.kind==='orbit'){
  const other=[...app.pointers.values()].find(z=>o!==z&&z.kind==='orbit');
  if(other)app.garage.dist=T.clamp(app.garage.dist+(Math.hypot(o.x-other.x,o.y-other.y)-Math.hypot(e.clientX-other.x,e.clientY-other.y))*.025,6,14);
  else app.garage.rotation-=dx*.009
 }else if(o.kind==='drive')stick(e);else if(touch)look(dx,dy);
 o.x=e.clientX;o.y=e.clientY
});
function release(e){
 const o=app.pointers.get(e.pointerId);
 if(o?.kind==='drive'){app.joy.gas=app.joy.steer=0;$('#stick i').style.transform='none'}
 if(o?.kind==='fire'||!touch){app.fire=false;$('#trigger').classList.remove('on')}
 if(!touch)app.zoom=!!(e.buttons&2);
 app.pointers.delete(e.pointerId);delete app.keys.KeyR
}
addEventListener('pointerup',release);addEventListener('pointercancel',release);
addEventListener('mouseup',e=>{if(e.button===0)app.fire=false;if(e.button===2)app.zoom=false});
// A mouse gets only one pointerdown until its last button is released.
addEventListener('mousedown',e=>{
 if(touch||app.mode!=='play'||profile.opts.classic||(e.buttons&3)!==3)return;
 if(!document.pointerLockElement&&(!stage.contains(e.target)||e.target.closest('button,aside,.interactive')))return;
 if(e.button===0)app.fire=true;
 if(e.button===2)app.zoom=true
});
stage.addEventListener('wheel',e=>{if(app.mode==='garage'&&!e.target.closest('.interactive'))app.garage.dist=T.clamp(app.garage.dist+e.deltaY*.005,6,14)},{passive:true});
surface.addEventListener('webglcontextlost',e=>{e.preventDefault();app.lost=true;if(app.mode==='play')app.modal('settings');app.toast('Graphics paused • restoring')});
surface.addEventListener('webglcontextrestored',()=>{app.lost=false;app.view.reset(app.world)});
app.ui=T.panels(app);
try{app.audio=T.audio?.(app);app.view=T.view?.(surface,app)}catch(e){stage.innerHTML='<h2>WebGL 2 is required. Enable hardware acceleration and reopen TankJolt.</h2>';throw e}
app.initRound();app.ui.render();app.readyAt=performance.now();
let last=app.readyAt;
function loop(){
 const t=performance.now(),sec=Math.max(0,(t-last)/1000);last=t;
 const firstInput=app.mode==='play'&&!app.world.tick;
 app.step(firstInput?2*T.dt:Math.min(.25,sec));if(app.firstFrame==null)app.firstFrame=performance.now();
 requestAnimationFrame(loop)}
requestAnimationFrame(loop);
})();
