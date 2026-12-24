import {T,V,P,TAU,group,mesh,ball,box,cyl,rod,tube,star,slab,tor,disk,stud,paint,gold,pale,bronze,ruby,pine,cream,wood,jade,white,black,finish,metal,lathe,gear,coil,link,iron} from './kit.mjs';
import {plume} from './birds.mjs';
import {sparkle} from './window.mjs';
import {smooth} from './score.mjs';
import {ringRoll,round} from './parts.mjs';

export const ink=paint(0x14293b),berry=paint(0x9d1832),saffron=paint(0xffa023),rouge=paint(0xe03027),lake=paint(0x137481);
const light=finish(0xfff9ea,.03,.19,0,1.9);
export function eyes(g,x,y,z,r,tilt=.34){
  const pair=[];
  for(const sign of [-1,1]){
    const q=group(g,x,y,z*sign);q.scale.z=sign;q.rotation.y=sign*tilt;
    const eye=group(q);pair.push(eye);eye.scale.setScalar(r);
    ball(eye,ink,0,0,0,1.08,1.139,.495);
    tor(eye,gold,0,0,.378,.948,.082,false,36);
    ball(eye,finish(0x60271a,.18,.18),0,0,.367,.9,.946,.46);
    ball(eye,black,.063,.029,.552,.764,.80,.417);
    ball(eye,light,.277,.341,.899,.225,.219,.069,18);
    ball(eye,cream,-.219,-.29,.908,.082,.08,.041,12);
  }
  return (f,c)=>{for(const e of pair)e.scale.y=r*(1-.944*smooth(4,0,Math.abs((f+200-c)%200-100)))};
}
export function wings(g,c1,c2,c3,x,y,z,scale,style=0){
  const pair=[];
  for(const sign of [-1,1]){
    const q=group(g,x,y,z*sign);
    q.scale.set(scale,scale,scale*sign);
    const w=group(q);pair.push(w);
    ball(w,c1,-.28,-.082,0,.52,.309,.139,36).rotation.z=.04;
    for(let i=0;i<5;i++){
      const m=[c2,c1,c2,c3,c1][i];
      const b=plume(w,m,-.163,.044-.062*i,.088,.769-i*.062,.088,.066,-.209+i*.092,true);
      ball(b,cream,-.585+i*.054,0,.043,.037,.028,.018,16);
    }
    for(let i=0;i<4;i++){
      const b=plume(w,i%2?c2:c3,.08,.071-.054*i,.151+i*.006,.589-i*.044,.102,.072,-.18+i*.231,false);
      ball(b,style?c1:cream,-.324+i*.025,0,.069,.074,.044,.017,20);
      ball(b,pale,-.317+i*.025,0,.083,.026,.024,.016,12);
    }
    disk(w,bronze,0,0,.214,.127,.067);
    tor(w,pale,0,0,.248,.111,.014,false,32);
    stud(w,0,0,.272,.059);
  }
  return angle=>{for(const w of pair)w.rotation.z=angle};
}
export function toes(g,x,y,z,size=1){
  for(const side of [-1,1]){
    const root=group(g,x,y,z+side*.142*size);root.scale.setScalar(size);
    cyl(root,bronze,0,.163,0,.042,.326);
    for(let k=-1;k<=1;k++){
      tube(root,gold,[[0,.054,0],[.064,.044,k*.052],[.133,.008,k*.094]],.016,10,7);
    }
  }
}
export function gleam(parent,notes,size=.28){
  const q=group(parent),a=sparkle(q,0,0,0,size*1.65,0xffbb39,0);
  const flash=star(q,pale,0,0,.016,size*.196,4,.236);
  return (f,x,y,z)=>{
    const t=ringRoll(notes,f),v=1-smooth(0,12,t);
    q.visible=v>.002;q.position.set(x,y,z);
    flash.rotation.z=t*.106;flash.scale.setScalar(v);a.material.opacity=.82*v;
  };
}
export function measure(f,notes,d,tilt){
  const strike=notes.some(n=>n.f===f);
  if(!Number.isFinite(d)||strike&&Math.abs(d)>1e-5||d<-.00001)throw Error('Mechanical clearance '+f+' '+d);
  return {strike,gap:round(d),travel:round(tilt)};
}
export function bellows(q,x,y,z){
  const body=group(q,x,y,z),bag=group(body);
  const skin=paint(0x87132a,.51),edge=paint(0xd63732),fold=paint(0x4c1021);
  for(let i=0;i<6;i++){
    const pleat=group(bag,0,.101+i*.182,0);
    for(const side of [-1,1]){
      const flank=box(pleat,side<0?skin:berry,0,side*.039,.018,1.59,.094,.657,.041);
      flank.rotation.x=side*-.187;
    }
    box(pleat,edge,0,0,.375,1.616,.034,.052,.016);
    for(const sign of [-1,1])box(pleat,gold,sign*.758,0,.382,.103,.057,.058,.019);
    box(pleat,fold,0,-.083,.35,1.51,.02,.036,.009);
  }
  const cap=group(body);
  for(const g of [body,cap]){
    box(g,bronze,0,0,0,1.839,.139,.928,.052);
    box(g,pine,0,.004,.064,1.772,.098,.84,.026);
    for(const i of [-1,1])stud(g,i*.813,0,.493,.045);
    for(let i=-2;i<=2;i++)star(g,pale,i*.268,0,.491,.039,4);
  }
  for(const i of [-1,1]){
    cyl(body,bronze,i*.976,.52,0,.045,1.244);ball(body,gold,i*.976,1.151,0,.078);
    cyl(cap,gold,i*.968,0,0,.084,.162);
  }
  return {body,draw(open){bag.scale.y=.365+.58*open;cap.position.y=1.091*bag.scale.y+.083}};
}
