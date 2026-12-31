'use strict';
globalThis.TJ = (() => {
const {sin,cos,min,max,hypot,abs,atan2,PI}=Math, rad=PI/180, dt=1/120;
const clamp=(x,a,b)=>min(b,max(a,x)), wrap=a=>atan2(sin(a),cos(a)), lerp=(a,b,u)=>a+(b-a)*u;
const step=(x,y,k)=>x+clamp(y-x,-k,k), range=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const yaw=(a,b)=>atan2(b.x-a.x,a.z-b.z);
function random(seed){return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}}
const hulls=[
 {name:'Jackal',hp:800,speed:62,acc:2,pivot:1.4,mass:12,w:2.86,l:4.15,h:1.07,c:0xb4935c,price:500},
 {name:'Mastiff',hp:1200,speed:46,acc:3,pivot:2,mass:22,w:3.26,l:4.8,h:1.29,c:0x697349,price:0},
 {name:'Bastion',hp:1800,speed:32,acc:4.5,pivot:3,mass:38,w:3.77,l:5.54,h:1.53,c:0x494f51,price:750}];
const guns=[
 {name:'Hammerfall',turn:110,reload:1.65,damage:340,length:3.7,price:0},
 {name:'Cinder',turn:155,reload:2,damage:300,length:2.62,price:500},
 {name:'Longshot',turn:75,reload:2.6,damage:680,length:4.63,price:750}];
function tank(id,x,z,a,h=1,w=0){
 let H=hulls[h];
 return {id,x,z,a,h,w,y:0,tur:a,aim:a,pitch:0,elev:0,vx:0,vz:0,vy:0,spin:0,
 hp:H.hp,dead:false,m:H.mass+(w===2?2:0),r:H.w*.48,length:H.l,height:H.h+1.05,
 roll:0,bob:0,lean:0,vr:0,vl:0,vb:0,ground:true,flip:0,air:0,trackL:0,trackR:0,
 throttle:0,speed:0,reload:0,charge:0,heat:0,kick:0,fire:false,burn:0,
 kills:0,deaths:0,assists:0,streak:0,life:0,boost:{},hitBy:{},guard:0,dist:0};
}
function landscape(){
 const solids=[],pads=[],props=[];
 function box(k,x,z,w,d,y1,y2,extra={}){
  const b={k,x,z,w,d,x1:x-w/2,x2:x+w/2,z1:z-d/2,z2:z+d/2,y1,y2,...extra};
  (b.floor?pads:solids).push(b);return b
 }
 function pad(k,x,z,w,d,y=0,sx=0,sz=0,bottom=-6){
   return box(k,x,z,w,d,bottom,y,{floor:true,sx,sz})
 }
 function support(x,z,y=0){
  let top=-10,b=null;
  for(let i=0;i<pads.length;i++){
    const p=pads[i]; if(x<p.x1||x>p.x2||z<p.z1||z>p.z2||y<p.y1-.15)continue;
    const h=p.y2+(x-p.x)*p.sx+(z-p.z)*p.sz;
    if(h>top&&h<=y+.75){top=h;b=p}
  }
  return b
 }
 function level(x,z,y=0){const p=support(x,z,y);return p?p.y2+(x-p.x)*p.sx+(z-p.z)*p.sz:-5}
 return {solids,pads,props,box,pad,support,level}
}
// Parameter along a finite ray. A ramp's upper face is a plane in the local xz rectangle.
function slab(x,y,z,dx,dy,dz,b,limit){
 let lo=0,hi=limit,tx=1/dx,tz=1/dz;
 if(abs(dx)<1e-8){if(x<b.x1||x>b.x2)return limit}
 else{let p=(b.x1-x)*tx,q=(b.x2-x)*tx;lo=max(lo,min(p,q));hi=min(hi,max(p,q))}
 if(hi<lo)return limit;
 if(abs(dz)<1e-8){if(z<b.z1||z>b.z2)return limit}
 else{let p=(b.z1-z)*tz,q=(b.z2-z)*tz;lo=max(lo,min(p,q));hi=min(hi,max(p,q))}
 if(hi<lo)return limit;
 if(dy>0)lo=max(lo,(b.y1-y)/dy);else if(dy<0)hi=min(hi,(b.y1-y)/dy);else if(y<b.y1)return limit;
 let e=b.y2-y,v=dy;
 if(b.floor){e+=(x-b.x)*b.sx+(z-b.z)*b.sz;v-=dx*b.sx+dz*b.sz}
 if(v>1e-8)hi=min(hi,e/v);else if(v< -1e-8)lo=max(lo,e/v);else if(e<0)return limit;
 return lo<=hi?lo:limit
}
function ray(map,x,y,z,dx,dy,dz,limit,detail){
 let t=limit;
 const xend=x+dx*limit,zend=z+dz*limit;
 const left=min(x,xend)-1e-7,right=max(x,xend)+1e-7,top=min(z,zend)-1e-7,bottom=max(z,zend)+1e-7;
 for(let a of [map.solids,map.pads])for(let i=0;i<a.length;i++){
  const b=a[i];if(b.gone||b.x1>right||b.x2<left||b.z1>bottom||b.z2<top)continue;
  const hit=slab(x,y,z,dx,dy,dz,b,t);
  if(hit<t){t=hit;if(detail)detail.b=b}
 }
 return t;
}
function clear(map,a,b,ah=1.6,bh=1.45){
 return ray(map,a.x,a.y+ah,a.z,b.x-a.x,b.y+bh-a.y-ah,b.z-a.z,1)>=.999
}
function hitTank(t,x,y,z,dx,dy,dz,limit){
 let c=cos(t.a),s=sin(t.a),w=t.r*1.04,l=t.length*.49;
 return slab((x-t.x)*c+(z-t.z)*s,y-t.y,(z-t.z)*c-(x-t.x)*s,
 dx*c+dz*s,dy,dz*c-dx*s,{x1:-w,x2:w,z1:-l,z2:l,y1:0,y2:t.height},limit)
}
function kick(t,a,impulse,up=0){
 const f=impulse/t.m;
 t.vx+=sin(a)*f;t.vz-=cos(a)*f;t.vy+=up/t.m;
 t.vr+=sin(a-t.a)*f*.63;t.vl+=cos(a-t.a)*f*.39;
 t.vb-=min(1.7,f*.19);
}
function muzzle(t){
 const g=guns[t.w],u=t.elev,d=g.length,dx=sin(t.tur)*cos(u),dy=sin(u),dz=-cos(t.tur)*cos(u);
 const y=t.y+hulls[t.h].h+.55+t.bob;
 return {x:t.x+d*dx,y:y+d*dy,z:t.z+d*dz,dx,dy,dz,base:y}
}
function move(world,t,u){
 const map=world.map,H=hulls[t.h],g=guns[t.w],x=t.x,z=t.z,oldY=t.y,was=t.ground;
 const d=t.flip?0:u.gas||0,steer=t.flip?0:u.steer||0;
 t.life+=dt; t.guard=max(0,t.guard-dt);t.kick=max(0,t.kick-dt*3.7);
 t.reload=max(0,t.reload-dt);t.lastLand=(t.lastLand||0)+dt;
 if(t.flip){
  t.flip+=dt;
  if(u.rescue&&t.flip>=3){t.flip=0;t.roll=t.vr=0;t.vy=2;world.fx('recover',t)}
 }
 const scale=H.speed/3.6*(t.boost.speed>world.time?1.4:1);
 t.spin=step(t.spin,steer*PI/H.pivot*(was?1:.36),dt*10);
 t.a=wrap(t.a+t.spin*dt);
 if(u.classic)t.aim=u.center?t.a:wrap(t.aim+(u.rotate||0)*g.turn*rad*dt);
 else if(Number.isFinite(u.aim))t.aim=u.aim;
 t.tur=wrap(t.tur+clamp(wrap(t.aim-t.tur),-g.turn*rad*dt,g.turn*rad*dt));
 if(Number.isFinite(u.elev))t.pitch=clamp(u.elev,-.56,.64);
 t.elev=step(t.elev,t.pitch,dt*1.7);
 const s=sin(t.a),c=cos(t.a),v=t.vx*s-t.vz*c,side=t.vx*c+t.vz*s;
 const pad=map.support(x,z,t.y),sl=pad?s*pad.sx-c*pad.sz:0,tilt=pad?c*pad.sx+s*pad.sz:0;
 const acc=scale/H.acc*(t.w===2?.93:1);
 let dv=0,lat=side;
 if(was){
   dv=clamp(d*scale*(d<0?.72:1)-v,-1e3,1e3);
   const maxA=(d*v<0?14:!d?8.7:acc)*dt;
   dv=clamp(dv,-maxA,maxA)-sl*min(abs(v),4)*dt;
   lat=side*Math.exp(-dt*(t.flip?2:5.1));
   t.vx+=s*dv+c*(lat-side);t.vz+=-c*dv+s*(lat-side);
 }
 t.speed=v;t.throttle=d;t.trackL+=dt*(v+t.spin*t.r);t.trackR+=dt*(v-t.spin*t.r);
 t.x+=t.vx*dt;t.z+=t.vz*dt;
 let h=map.level(t.x,t.z,oldY);
 // Vertical steps at a dock edge are walls from below. Slide along the free axis.
 if(h< -4.5||h>oldY+.58){
   const alongX=map.level(t.x,z,oldY),alongZ=map.level(x,t.z,oldY);
   if(alongX>=-4.1&&alongX<=oldY+.58){t.z=z;t.vz=0;h=alongX}
   else if(alongZ>=-4.1&&alongZ<=oldY+.58){t.x=x;t.vx=0;h=alongZ}
   else{t.x=x;t.z=z;t.vx=t.vz=0;h=map.level(x,z,Math.max(oldY,-4))}
 }
 if(was&&pad){
  const rise=pad.sx*t.vx+pad.sz*t.vz;
  t.vy=rise;
  if(h<oldY-.14||rise>1&&h<oldY+rise*dt-.001){
    t.vy=max(0,rise)*(pad.launch?1.25:1);t.ground=false
  }
 }
 if(!was||!t.ground)t.vy-=16.8*dt;
 t.y+=t.vy*dt;
 if(h< -4.5||h>t.y+.58){t.x=x;t.z=z;t.vx*=.1;t.vz*=.1;h=map.level(x,z,oldY)}
 if(t.y<=h+.003&&t.vy<=.2||was&&t.ground&&abs(t.y-h)<.12){
   if(!was&&t.air>.07){
    t.vb=-min(4,abs(t.vy)*.38);t.jump=hypot(t.x-t.takeX,t.z-t.takeZ);t.lastLand=0;
    world.fx('land',t,{force:abs(t.vy),jump:t.jump});
   }
   t.y=h;t.ground=true;t.air=0;t.vy=0
 }else{
   if(was){t.takeX=x;t.takeZ=z}
   t.air+=dt;t.ground=false
 }
 t.dist+=hypot(t.x-x,t.z-z);
 let rollTarget=t.ground?Math.atan(tilt)-t.spin*v*.004:0;
 let pitchTarget=t.ground?Math.atan(sl)+dv*.6:clamp(t.vy*.031,-.38,.38);
 if(!t.flip&&abs(t.roll)>1.23){t.flip=.001;world.fx('flip',t)}
 if(t.flip)rollTarget=t.roll<0?-PI:PI;
 const k=t.ground?84:5,dam=t.ground?13:1.2;
 t.vr+=((rollTarget-t.roll)*k-dam*t.vr)*dt;
 t.vl+=((pitchTarget-t.lean)*k-dam*t.vl)*dt;
 t.vb+=(-148*t.bob-14*t.vb)*dt;
 t.bob=clamp(t.bob+t.vb*dt,-.22,.19);t.roll+=t.vr*dt;t.lean+=t.vl*dt;
 for(let i=0;i<map.solids.length;i++){
  const b=map.solids[i];
  if(b.gone||t.y>=b.y2-.08||t.y+t.height<=b.y1||abs(t.x-b.x)>b.w*.5+3||abs(t.z-b.z)>b.d*.5+3)continue;
  for(let off of [-1,1]){
   const px=t.x+off*s*(H.l*.5-t.r),pz=t.z-off*c*(H.l*.5-t.r);
   let nx=px-clamp(px,b.x1,b.x2),nz=pz-clamp(pz,b.z1,b.z2),r=hypot(nx,nz);
   if(r>=t.r)continue;
   if(b.fragile){b.gone=true;world.fx('break',b,{by:t.id});t.vx*=.96;t.vz*=.96;break}
   if(r<.0001){nx=0;nz=1;r=.001}else{nx/=r;nz/=r}
   t.x+=nx*(t.r-r);t.z+=nz*(t.r-r);
   const vn=min(0,t.vx*nx+t.vz*nz);
   if(vn< -4)world.fx('crash',t,{force:-vn});
   t.vx-=nx*vn*1.05;t.vz-=nz*vn*1.05;
  }
 }
}
function constrain(map,t){
 const floor=map.level(t.x,t.z,t.y);
 if(floor< -4.1&&t.prev){t.x=t.prev.x;t.z=t.prev.z;t.y=Math.max(-4,t.prev.y);t.vx=t.vz=t.vy=0}
 else if(t.y<floor-.08){t.y=floor;t.vy=Math.max(0,t.vy)}
}
function collide(world,a,b){
 if(abs(a.y-b.y)>2.1)return;
 let dx=a.x-b.x,dz=a.z-b.z,r=hypot(dx,dz)||.001;
 if(r>6)return;
 let nx=dx/r,nz=dz/r;
 const radius=t=>t.r+abs(sin(t.a)*nx-cos(t.a)*nz)*(t.length*.5-t.r);
 let overlap=radius(a)+radius(b)-r;
 if(overlap<=0)return;
 const m=a.m+b.m,am=b.m/m,bm=a.m/m;
 a.x+=nx*overlap*am;a.z+=nz*overlap*am;b.x-=nx*overlap*bm;b.z-=nz*overlap*bm;
 const v=-((a.vx-b.vx)*nx+(a.vz-b.vz)*nz);
 if(v<=0)return;
 let j=v*1.23*a.m*b.m/m;
 kick(a,atan2(nx,-nz),j);kick(b,atan2(-nx,nz),j);
 if(v>5.3){
  const key=a.id+'-'+b.id;
  if((world.rams[key]??-10)+.9>world.time)return;
  world.rams[key]=world.time;a.rammed=b.id;b.rammed=a.id;a.ramAt=b.ramAt=world.time;
  world.fx('ram',a,{victim:b.id,force:v});
  world.damage(b,a,(v-5)*22*bm,'ram');world.damage(a,b,(v-5)*22*am,'ram')
 }
}
return {rad,dt,clamp,step,wrap,lerp,range,yaw,random,hulls,guns,tank,landscape,slab,ray,hitTank,clear,kick,muzzle,move,collide,constrain};
})();
