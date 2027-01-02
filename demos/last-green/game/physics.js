/* Last Green | metres, seconds. +x right, +y up, +z downrange. */
(function(G){
'use strict';
const STEP=1/240, BALL=.02135, CUP=.054, POLE=.0085, FLAG=155, TEE=60, SEA=0, RIM=12;
const {sin,cos,hypot,sqrt,max,min,exp,abs,atan2}=Math;
const clamp=(x,a=0,b=1)=>max(a,min(b,x)), mix=(a,b,t)=>a+(b-a)*t;
function smooth(a,b,v){let x=clamp((v-a)/(b-a));return x*x*(3-2*x)}
// The water, grass, flag and aerodynamic model share this slowly varying field.
function wind(t,x=0,z=0,y=0){
  const u=t+.0032*z+.005*x, gradient=.92+.08*clamp(y/60);
  // A slow offshore gust can move the ideal line beyond the silhouette.
  const gust=1+.48*smooth(.74,1,cos(.052*u+2.18));
  return {x:gradient*gust*(4.45*cos(.083*u-.49)+.75*sin(.47*u+.7)+.39*sin(1.13*u)),
          z:1.45*sin(.139*u+.25)+.43*cos(.47*u+.22)};
}
function height(x,z){
  const d=z-FLAG,r=hypot(x,d);
  return 2.45+.006*d-.004*x+.034*sin(.49*x+.23*d)*sin(.28*d)-.115*smooth(8,12,r)*(.56+.44*clamp(.19*x));
}
function gradient(x,z){
  const k=.008;return {x:(height(x+k,z)-height(x-k,z))/(2*k),z:(height(x,z+k)-height(x,z-k))/(2*k)}
}
function water(x,z,t){
  const clearance=hypot(x,z-FLAG)-RIM;
  return (.20*sin(x*.40+z*.31-1.6*t)+.104*cos(z*.84-x*.33-2.12*t)+.048*sin(1.21*x+.91*z-2.48*t))*mix(.5,1,smooth(0,20,clearance));
}
function range(x,z){return hypot(x,z-FLAG)}
// Match the windswept lobes around the cut green. Keep the exposed east shoulder.
function rim(x,z){
  const u=atan2(FLAG-z,x);
  return RIM-(1-smooth(.5,.8,cos(u)))*(.69+.40*sin(3*u+1.6)+.19*sin(7*u+.37)+.086*cos(13*u+.19));
}
function lie(b){return range(b.x,b.z)<=rim(b.x,b.z)}
function initial(){return {x:0,y:TEE+BALL+.017,z:0,vx:0,vy:0,vz:0,spin:0,tilt:0,rev:0}}
function launch({aim,draw,tempo,face}){
  // Standard stroke occupies the broad, fine-control part of the transfer curve.
  const length=clamp(draw,0,1.48), rate=clamp(tempo,0,2.4);
  const strength=.76*length+.24*rate;
  const speed=37.6*(.22+.78*clamp(strength/.82)**.72+.114*Math.tanh((strength-1)*2.8));
  const loft=(25.8-1.7*(rate-1))*Math.PI/180, angle=aim+.045*face, horizontal=speed*cos(loft);
  return {...initial(),vx:horizontal*sin(angle),vy:speed*sin(loft),vz:horizontal*cos(angle),
    spin:(245+155*length)*clamp(speed/40,.45,1.17),tilt:.16*face};
}
// Return a continuous input trace normalized to the shorter screen side. No pointer-lock.
class Stroke {
  constructor(){this.aim=0;this.cancel()}
  cancel(){this.active=false;this.draw=0;this.deep=0;this.face=0;this.samples=[];this.lock=false}
  start(x,y,t,scale,travel=scale){
    this.cancel();this.active=true;this.s=scale;this.travel=travel;this.ox=x;this.oy=y;this.base=this.aim;this.time=t;
    this.samples=[{u:0,t}];this.prev=0;this.armed=false;
  }
  move(x,y,t){
    if(!this.active)return;
    const dx=(x-this.ox)/this.s, u=(y-this.oy)/this.travel;
    if(!this.lock){
      this.aim=clamp(this.base+dx*.74,-.235,.235);
      this.axis=dx;
      if(u>.028)this.lock=true;
    }
    if(!this.lock)return;
    this.face=clamp((dx-this.axis)/.103,-1,1);
    this.deep=max(this.deep,u);this.draw=clamp(u/.208,0,1.48);
    if(u>.05)this.armed=true;
    const prev=this.samples.at(-1), now=max(t,prev.t+.0001);
    this.samples.push({u,t:now});
    while(this.samples.length>2 && this.samples[1].t<now-.16)this.samples.shift();
    if(this.armed && u<=0 && prev.u>0){
      const cross=mix(prev.t,now,prev.u/(prev.u-u));
      // Interpolate at exactly 100 ms before contact, including sparse pointer samples.
      const since=max(this.samples[0].t,cross-.1);
      while(this.samples.length>2 && this.samples[1].t<since)this.samples.shift();
      const first=this.samples[0], second=this.samples[1];
      const from=mix(first.u,second.u,clamp((since-first.t)/max(.0001,second.t-first.t)));
      // A sweep of 96.9% of the available screen travel per second is a stock strike.
      const tempo=clamp(from/max(.012,cross-since)/.969,.08,2.4);
      const stroke={aim:this.aim,draw:clamp(this.deep/.208,0,1.48),tempo,face:this.face};
      this.cancel();return stroke;
    }
  }
}
class Course {
  constructor(start=0){this.tick=Math.round(start/STEP);this.reset()}
  get time(){return this.tick*STEP}
  get age(){return (this.tick-this.start)*STEP}
  reset(){
    this.start=this.tick;this.state='tee';this.b=initial();this.prev={...this.b};this.events=[];
    this.distance=null;this.landing=null;this.bounces=0;this.finish=null;this.left=false;this.stroke=null;this.slide=0;this.entry=0;
  }
  hit(s){
    if(this.state!=='tee')return false;
    this.start=this.tick;this.stroke={...s};this.b=launch(s);this.prev={...this.b};this.state='air';
    this.cue('strike',1);return true;
  }
  cue(name,volume){let {x,y,z}=this.b;this.events.push({name,volume,at:this.time,x,y,z})}
  end(state){
    this.state=state;this.finish=this.time;this.b.vx=this.b.vy=this.b.vz=0;
    this.distance=state==='water'?Infinity:state==='hole'?0:range(this.b.x,this.b.z);
    if(state!=='rest')this.cue(state,1);
  }
  step(){
    this.tick++;
    let b=this.b;
    if(this.state==='tee'||this.finish!==null)return;
    Object.assign(this.prev,b);
    // Extra substeps near the flagstick prevent even a driven shot skipping the lip.
    let n=range(b.x,b.z)<.42?max(1,Math.ceil(hypot(b.vx,b.vy,b.vz)*STEP/.005)):1;
    for(let i=0;i<n&&!this.finish;i++){
      const dt=STEP/n;
      if(this.state==='air')this.fly(dt);
      else if(this.state==='roll')this.roll(dt);
      else if(this.state==='cup')this.drop(dt);
      if(!this.finish && b.y>=height(0,FLAG)-.11 && b.y<=height(0,FLAG)+2.4 && range(b.x,b.z)<BALL+POLE)this.pin();
    }
  }
  pin(){
    let b=this.b,r=range(b.x,b.z),nx=r?b.x/r:0,nz=r?(b.z-FLAG)/r:-1;
    const normal=b.vx*nx+b.vz*nz;
    b.x=nx*(BALL+POLE+.00001);b.z=FLAG+nz*(BALL+POLE+.00001);
    if(normal<0){
      b.vx-=1.32*normal*nx;b.vz-=1.32*normal*nz;
      if(-normal>.22)this.cue('pin',clamp(-normal*.37,.12,1));
    }
  }
  fly(dt){
    const b=this.b, w=wind(this.time,b.x,b.z,b.y),x=b.vx-w.x,z=b.vz-w.z, v=hypot(x,b.vy,z);
    const drag=.00445*v, lift=.00313*clamp(b.spin/400,0,1.12)*v;
    const oldY=b.y,oldX=b.x,oldZ=b.z;
    b.vx+=(-drag*x+lift*(b.tilt*z-b.vy*x/max(1,hypot(x,z))))*dt;
    b.vz+=(-drag*z-lift*(b.tilt*x+b.vy*z/max(1,hypot(x,z))))*dt;
    b.vy+=(-9.81-drag*b.vy+lift*hypot(x,z))*dt;
    b.spin*=exp(-.066*dt);b.rev+=b.spin*dt;
    b.x+=b.vx*dt;b.z+=b.vz*dt;b.y+=b.vy*dt;
    if(b.vy<0&&!this.left&&b.y<3.1){
      let next=b.y-height(b.x,b.z)-BALL,last=oldY-height(oldX,oldZ)-BALL;
      if(next<=0&&last>=-1e-6){
        const f=clamp(last/(last-next||1)),cx=mix(oldX,b.x,f),cz=mix(oldZ,b.z,f);
        if(range(cx,cz)<=rim(cx,cz)){
          b.x=cx;b.z=cz;b.y=height(cx,cz)+BALL;
          if(!this.landing)this.landing={x:cx,z:cz,time:this.time,velocity:b.vy};
          if(range(cx,cz)<CUP-BALL){this.state='cup';this.entry=0;return}
          this.bounce();return;
        }
      }
    }
    if(b.y<=water(b.x,b.z,this.time)+.007)this.end('water');
  }
  bounce(){
    const b=this.b, g=gradient(b.x,b.z),v=hypot(b.vx,b.vz), approach=max(0,-b.vy+g.x*b.vx+g.z*b.vz);
    const grip=clamp(b.spin/265), hard=clamp(approach/25);
    const up=approach*mix(.32,.107,hard)*mix(1,.89,grip);
    const contact=clamp(.74-.39*hard-.082*grip,.21,.81);
    const loss=contact*max(0,1-1.2*grip/max(v,1));
    b.vx=(b.vx-g.x*(approach+up))*loss;b.vz=(b.vz-g.z*(approach+up))*loss;
    b.vy=up+g.x*b.vx+g.z*b.vz;
    b.spin*=.22;this.bounces++;
    if(approach>.40)this.cue('bounce',clamp(.15+approach*.048,.1,1));
    if(up<.43||this.bounces>=3){this.state='roll';this.slide=.18;b.vy=0;this.cue('roll',clamp(hypot(b.vx,b.vz)/3,.14,.95))}
  }
  roll(dt){
    const b=this.b,g=gradient(b.x,b.z),v=hypot(b.vx,b.vz),r=range(b.x,b.z);
    if(r<CUP-BALL*.4){this.state='cup';this.entry=v;this.drop(dt);return}
    const brake=.77+this.slide*6+.34*smooth(10.3,11.9,r);
    this.slide=max(0,this.slide-dt);
    if(v<.014){this.end('rest');return}
    const k=max(0,1-dt*brake/v);
    b.vx=b.vx*k-7.0*g.x*dt;b.vz=b.vz*k-7.0*g.z*dt;
    b.x+=b.vx*dt;b.z+=b.vz*dt;b.y=height(b.x,b.z)+BALL;b.rev-=v*dt/BALL;
    if(!lie(b)){
      this.left=true;this.state='air';b.vy=b.vx*g.x+b.vz*g.z;b.spin=0;b.tilt=0;
    }
  }
  drop(dt){
    const b=this.b, base=height(0,FLAG);
    b.vy-=9.81*dt;b.y+=dt*b.vy;b.x+=dt*b.vx;b.z+=dt*b.vz;
    const r=range(b.x,b.z),v=hypot(b.vx,b.vz),outward=(b.x*b.vx+(b.z-FLAG)*b.vz)/max(r,.00001);
    if(r>CUP-BALL && outward>0){
      // A quick shallow pass can climb the far lip. Energy is lost to the rim.
      const rise=max(0,base+BALL-b.y);
      if(r>CUP-BALL*.4 && rise<.016 && v*v>19.62*rise+.25 && this.entry>0){
        const k=sqrt(1-(19.62*rise+.22)/(v*v))*.82;
        b.vx*=k;b.vz*=k;b.vy=0;b.y=height(b.x,b.z)+BALL;
        this.state='roll';this.cue('lip',.44);return;
      }
      if(b.y<base+.002||v<.51){
        const nx=b.x/r,nz=(b.z-FLAG)/r;
        b.x=nx*(CUP-BALL);b.z=FLAG+nz*(CUP-BALL);
        b.vx=(b.vx-1.24*nx*outward)*.54;b.vz=(b.vz-1.24*nz*outward)*.54;
      }
    }
    if(b.y<base-.105){b.y=base-.105;this.end('hole')}
  }
  sample(f=1){
    const b=this.b,p=this.prev;
    if(!this.stroke||this.finish!==null)return b;
    return {...b,x:mix(p.x,b.x,f),y:mix(p.y,b.y,f),z:mix(p.z,b.z,f),rev:mix(p.rev,b.rev,f)};
  }
}
Object.assign(G,{Course,Stroke,wind,height,water,range,gradient,launch,clamp,mix,smooth,rim,STEP,BALL,CUP,POLE,FLAG,TEE,RIM});
})(globalThis.Green=globalThis.Green||{});
