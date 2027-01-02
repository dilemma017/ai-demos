/* Normal browser controls. Game time advances independently from drawing. */
(function(G){
'use strict';
class Round {
  constructor(canvas,view,hud,sound){
    this.canvas=canvas;this.view=view;this.hud=hud;this.sound=sound;
    this.world=new G.Course();this.stroke=new G.Stroke();
    this.remain=0;this.last=null;this.pointer=null;this.event=0;this.best=Infinity;this.won=false;
    try{const x=localStorage.getItem('lastgreen.best.v1');if(x!==null && +x>=0 && +x<=12)this.best=+x}catch{}
    this.bind();this.resize();
  }
  retry(){
    this.abort();this.stroke.aim=0;this.world.reset();this.won=false;this.event=0;this.sound?.reset();
    this.hud.retry?.();
  }
  abort(){
    const id=this.pointer;this.pointer=null;
    if(id!==null&&this.canvas.hasPointerCapture(id))this.canvas.releasePointerCapture(id);
    this.stroke.cancel();
  }
  size(){return Math.min(innerWidth,innerHeight)}
  resize(){this.abort();this.view.resize(innerWidth,innerHeight);this.hud.resize?.(innerWidth,innerHeight)}
  bind(){
    const el=this.canvas;
    const listen=(target,type,fn)=>target.addEventListener(type,fn);
    document.addEventListener('pointerdown',e=>{if(!e.isPrimary&&this.pointer!==null)this.abort()},{capture:true});
    listen(el,'pointerdown',e=>{
      if(!e.isPrimary||this.pointer!==null){this.abort();return}
      if(e.button!==0)return;
      this.sound?.open();
      if(this.world.state!=='tee'){this.retry();return}
      this.pointer=e.pointerId;el.setPointerCapture(e.pointerId);
      const scale=this.size();
      // Leave enough swing room even when a thumb starts on the club at the foot of the screen.
      const travel=G.clamp((innerHeight-e.clientY-10)/.265,scale*.38,scale);
      this.stroke.start(e.clientX,e.clientY,e.timeStamp*.001,scale,travel);
    });
    const move=e=>{
      if(e.pointerId!==this.pointer||this.world.state!=='tee')return;
      const s=this.stroke.move(e.clientX,e.clientY,e.timeStamp*.001);
      if(s){
        this.abort();
        if(this.world.hit(s)){this.won=false;this.hud.strike?.();this.processAudio()}
      }
    };
    listen(el,'pointermove',move);
    listen(el,'pointerup',e=>{if(e.pointerId===this.pointer){move(e);this.abort()}});
    for(const type of ['pointercancel','lostpointercapture'])listen(el,type,e=>{if(e.pointerId===this.pointer)this.abort()});
    listen(window,'blur',()=>this.abort());
    listen(window,'resize',()=>this.resize());
    listen(document,'visibilitychange',()=>{
      this.abort();this.last=null;this.sound?.pause(document.hidden);
    });
    listen(window,'keydown',e=>{
      if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
      if(e.key.toLowerCase()==='r'){this.retry();return}
      if(e.key.toLowerCase()==='m'){this.hud.toggleMute?.();return}
      if(e.key==='Escape')this.abort();
      if(this.world.state==='tee'&&this.pointer===null){
        const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
        if(d){e.preventDefault();this.stroke.aim=G.clamp(this.stroke.aim+d*.004,-.235,.235)}
      }
    });
    listen(document.getElementById('again'),'click',()=>this.retry());
    listen(el,'contextmenu',e=>e.preventDefault());
  }
  processAudio(){
    while(this.event<this.world.events.length){const e=this.world.events[this.event++];this.sound?.event(e)}
  }
  advance(delta){
    const c=this.world;
    this.remain+=Math.max(0,delta);
    while(this.remain>=G.STEP-1e-10){c.step();this.remain-=G.STEP}
    if(c.finish!==null && c.distance<this.best){
      this.best=c.distance;this.won=true;
      try{localStorage.setItem('lastgreen.best.v1',String(this.best))}catch{}
    }
    this.processAudio();
  }
  draw(){
    const b=this.world.sample(G.clamp(this.remain/G.STEP));
    this.view.draw(this.world,this.stroke,b);
    this.hud.draw(this.world,this.stroke,b,this.best,this.won);
    this.sound?.move(this.world,b,this.stroke);
  }
  frame(now){
    if(!document.hidden){if(this.last!==null)this.advance(Math.min(.25,(now-this.last)*.001));this.last=now;this.draw()}
    requestAnimationFrame(t=>this.frame(t));
  }
}
G.Round=Round;
})(Green);
const game=(()=>{
  try{
    const c=document.getElementById('play'),view=Green.createView(c),sound=Green.createSound?.();
    const hud=Green.createHud(sound);
    const g=new Green.Round(c,view,hud,sound);
    g.draw();
    c.addEventListener('webglcontextlost',e=>{e.preventDefault();document.getElementById('problem').hidden=false});
    c.addEventListener('webglcontextrestored',()=>location.reload());
    requestAnimationFrame(t=>g.frame(t));return g;
  }catch(error){document.getElementById('problem').hidden=false;throw error}
})();
