// ---------- the match ----------
const FX=13,PH=1.25,PT=.2,PWH=.75,BS=.18,CX=FX-PT-BS,FZ=5.28,VMAX=14.5,MAXA=.78,G=9.8;
const refl=(z)=>{let p=4*FZ,q=((z+FZ)%p+p)%p;return q<2*FZ?q-FZ:3*FZ-q};
function mkPlayer(side){return{side,x:side*FX,y:0,z:0,vz:0,th:0,thv:0,ph:0,phv:0,yaw:0,yv:0,a:0,skid:0,floor:0}}
function playerM(p){let M=mMul(mT(p.x,p.y||0,p.z),mRy(p.yaw||0));
  if(p.th)M=mMul(M,mMul(mT(0,0,Math.sign(p.th)*PWH),mMul(mRx(p.th),mT(0,0,-Math.sign(p.th)*PWH))));
  if(p.ph)M=mMul(M,mMul(mT(Math.sign(p.ph)*PT,0,0),mMul(mRz(-p.ph),mT(-Math.sign(p.ph)*PT,0,0))));
  return mMul(M,mT(0,PH,0))}
class Match{
  constructor(seed=1){this.r=rng(seed);this.p=[mkPlayer(-1),mkPlayer(1)];this.b={x:0,y:1,z:0,vis:1,R:mI(),ax:[0,0,1],w:0};this.t=0;this.ev=[];this.f=null;this.rally=0;this.free=null;this.marks=[];this.base=19;this.pts=[0,0];this.tz=[0,0];this.tv=[0,0]}
  emit(type,o={}){this.ev.push({t:this.t,type,x:this.b.x,y:this.b.y,z:this.b.z,...o})}
  // dir +1 flies to the right. planned path in (x,z) with cosmetic height that touches the ground where the old game would bounce
  launch(dir,y0,z0,v,ang,o={}){const x0=this.b.x,xe=dir*CX,vz=v*Math.tan(ang);const T=Math.abs(xe-x0)/v;const t0=this.t;
    const cs=[];let zz=z0;let tt=0,vv=vz;for(let k=0;k<4&&vv;k++){const d=(vv>0?FZ-zz:FZ+zz)/Math.abs(vv);tt+=d;if(tt>=T-.02)break;cs.push({t:tt,wall:1});zz=vv>0?FZ:-FZ;vv=-vv}
    if(o.land!=null)cs.push({t:Math.abs(o.land*dir-x0)/v});else if(!cs.length||cs[cs.length-1].t<T*.5)cs.push({t:T*(.74+.07*this.r())});cs.sort((a,b)=>a.t-b.t);
    const ye=1.0+.45*this.r();const S=[];let a=0,ya=y0;const tn=Math.abs(x0)/v;for(const c of[...cs,{t:T,end:1}]){const yb=c.end?ye:BS;const dt=c.t-a;let H=Math.min(1.25,.62*G*dt*dt/8);if(tn>a&&tn<c.t){const s=(tn-a)/dt,need=(1.42-lerp(ya,yb,s))/(4*s*(1-s));H=Math.max(H,need)}S.push({a,b:c.t,ya,yb,H,hit:!c.end,wall:c.wall});a=c.t;ya=yb;if(o.land!=null&&!c.wall&&!c.end){break}}
    this.f={dir,t0,T,x0,z0,v,vz,S,i:0,ang,land:o.land,ze:refl(z0+vz*T),kmh:Math.round(v*3.6*2.4)};
    this.b.ax=vnorm([vz*.4,.0+(this.r()-.5)*.5,-dir*1]);this.b.w=(9+v*.35)*(this.r()<.5?-1:1);return this.f}
  serve(dir,z0=0,ang=0,v){this.free=null;this.rally=0;this.b.x=-dir*CX;this.b.z=z0;this.b.y=1.3;this.launch(dir,1.3,z0,v||this.base,ang);this.emit('hit',{side:-dir,v:this.f.v,serve:1})}
  predict(side){const f=this.f;if(!f||f.dir!==side)return null;return f.ze}
  tryHit(){const f=this.f,s=f.dir,p=this.p[s>0?1:0];const off=(this.b.z-p.z)/(PWH+BS);
    if(Math.abs(off)>1.10||f.land!=null)return false;
    this.rally++;const v=Math.min(this.base*Math.pow(1.055,this.rally),46);const o=clamp(off,-1,1);let ang=o*MAXA+(-f.ang*.0);if(p.wantAng!=null){ang=p.wantAng;p.wantAng=null}
    this.b.x=s*CX;this.launch(-s,this.b.y,this.b.z,v,ang);this.emit('hit',{side:s,v,off:o,dive:Math.abs(off)>.85});
    p.phv+=-s*(2.1+v*.035);p.yv+=o*s*2.2;p.thv+=o*2.6;return true}
  step(dt){this.t+=dt;const b=this.b;
    if(this.f){const f=this.f,t=this.t-f.t0;b.x=f.x0+f.dir*f.v*t;b.z=refl(f.z0+f.vz*t);while(f.i<f.S.length-1&&t>f.S[f.i].b){const s=f.S[f.i];b.y=BS;this.bounce(f.dir,s.wall);f.i++}
      const s=f.S[f.i],q=clamp((t-s.a)/(s.b-s.a));b.y=lerp(s.ya,s.yb,q)+4*s.H*q*(1-q);
      if(f.land!=null&&!s.wall&&t>=s.b){b.x=f.land*f.dir;b.y=BS;this.bounce(f.dir,0,1);this.free={vx:f.dir*f.v*.72,vy:f.v*.13+1.2,vz:f.vz*.75};this.f=null;this.dead=this.t}
      else if(t>=f.T){if(!this.tryHit()){const v=(4*s.H*(1-2*q)+(s.yb-s.ya))/(s.b-s.a);this.free={vx:f.dir*f.v*.95,vy:v,vz:Math.cos((f.z0+f.vz*t)*0)*this.zdir(f,t)*Math.abs(f.vz)*.9};this.f=null;this.dead=this.t;this.emit('miss',{side:f.dir})}}}
    else if(this.free){const q=this.free;q.vy-=G*dt;b.x+=q.vx*dt;b.y+=q.vy*dt;b.z+=q.vz*dt;if(b.y<BS&&q.vy<0){b.y=BS;const h=-q.vy;q.vy=h*.55;q.vx*=.78;q.vz*=.78;b.w*=.6;if(h>.9)this.bounce(0,0);if(q.vy<.5)q.vy=0}
      if(Math.abs(b.x)>RX-BS-.02){b.x=Math.sign(b.x)*(RX-BS-.02);if(Math.abs(q.vx)>2)this.emit('wall',{v:Math.abs(q.vx)});q.vx*=-.35;b.w*=-.5}if(Math.abs(b.z)>RZ-BS){b.z=Math.sign(b.z)*(RZ-BS);q.vz*=-.4}
      if(q.vy===0){const k=Math.exp(-dt*2.2);q.vx*=k;q.vz*=k;b.w*=k}}
    b.R=mMul(mAxis(b.ax,b.w*dt),b.R);
    for(let i=0;i<2;i++)this.move(this.p[i],this.tz[i],this.tv[i],dt)}
  zdir(f,t){const e=1e-3;return Math.sign(refl(f.z0+f.vz*(t+e))-refl(f.z0+f.vz*t))||0}
  bounce(dir,wall,out){this.marks.push([this.b.x,this.b.z,wall?0:(this.r()-.5)*(out?0:.5),1]);if(this.marks.length>12)this.marks.shift();this.emit('bounce',{wall,out});this.b.w=-this.b.w*.8;this.b.ax=vnorm([this.r()-.5,.2,this.r()>.5?1:-1])}
  move(p,tz,vmaxScale,dt){ // tz target position
    const vm=VMAX*(vmaxScale||1),A=95;const d=clamp(tz,-FZ-.35,FZ+.35)-p.z;let want=Math.sign(d)*Math.min(vm,Math.sqrt(2*A*.72*Math.abs(d)));if(Math.abs(d)<.004)want=0;
    const dv=clamp(want-p.vz,-A*dt,A*dt);const a=dv/dt;p.a+= (a-p.a)*Math.min(1,dt*30);p.vz+=dv;p.z+=p.vz*dt;
    const brake=p.vz*a<0?Math.abs(a)*Math.min(1,Math.abs(p.vz)/6):0;p.skid=brake;
    if(brake>45&&Math.abs(p.vz)>5&&!(p.sk>this.t)){p.sk=this.t+.28;this.emit('squeak',{side:p.side,x:p.x,z:p.z,y:0,v:Math.abs(p.vz),dz:Math.sign(p.vz)})}
    // springy rigid body : leans into the run, tips over when braking
    const tt=p.vz*.0125+p.a*.0026;p.thv+=((tt-p.th)*230-p.thv*11)*dt;p.th+=p.thv*dt;p.th=clamp(p.th,-.62,.62);
    p.phv+=(-p.ph*210-p.phv*12)*dt;p.ph+=p.phv*dt;p.yv+=(-p.yaw*170-p.yv*13)*dt;p.yaw+=p.yv*dt}
}
// computer player
function aiStep(m,i,dt,skill,mem){const s=i?1:-1,f=m.f,p=m.p[i];
  if(f&&f.dir===s&&mem.f!==f){mem.f=f;const er=(m.r()+m.r()-1)*skill.err*(1+m.rally*.05);mem.aim=(m.r()*2-1)*.62;mem.at=m.t+skill.react*(.6+.8*m.r());mem.z=f.ze+er}
  if(f&&f.dir===s&&m.t>=mem.at){m.tz[i]=clamp(mem.z-mem.aim*(PWH+BS),-FZ,FZ);m.tv[i]=skill.speed}
  else if(!f||f.dir!==s){m.tz[i]=lerp(m.tz[i],0,dt*1.6);m.tv[i]=.45}}
// scripted rally (film) : list of the z where every next shot should arrive, may lie beyond the side line (bounces off it)
function scripted(m,plan){let k=0;const mem=[{},{}];return dt=>{const f=m.f;if(f){const i=f.dir>0?1:0,p=m.p[i],o=1-i;
      if(mem.f!==f){mem.f=f;const nx=plan[k++%plan.length];const v=Math.min(m.base*Math.pow(1.055,m.rally+1),46);const T=2*CX/v;const a=Math.atan((nx-f.ze)/T/v);p.wantAng=a;const off=clamp(a/MAXA,-.8,.8);mem.z=clamp(f.ze-off*(PWH+BS)*.8,-5.0,5.0);const D=Math.abs(mem.z-p.z);mem.at=f.t0+f.T-(D/(VMAX)+.26)}
      if(m.t>=mem.at){m.tz[i]=mem.z;m.tv[i]=1}
      if(m.t>f.t0+.22){m.tz[o]=lerp(m.tz[o],m.tz[o]>0?.9:-.9,dt*3);m.tv[o]=.5}}}}
