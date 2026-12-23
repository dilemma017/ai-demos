import {T,V,P,TAU,group,ball,box,cyl,rod,tube,star,tor,disk,stud,paint,gold,pale,bronze,ruby,pine,cream,wood,jade,white,black,finish,metal,lathe,link,amber} from './kit.mjs';
import {ink,berry,saffron,lake,gleam,measure,bellows} from './carving.mjs';
import {smooth,mix,spring,motion} from './score.mjs';
import {line,ringRoll,round} from './parts.mjs';
import {base,blue,silver,mint,wine,ensemble} from './ballroom.mjs';
import {skin,coats,face,jacket,ribbon,shoe} from './figures.mjs';
import {sparkle} from './window.mjs';

const colors=[pine,berry,blue,lake,ruby,wine,blue,pine,ruby,lake,berry];
const reed=paint(0x144436),pipeGold=metal(0xffcb6b,.29);
const high=[false,false,false,false,false,true,true,true,true,true,true];
const station=i=>high[i]?[(i-7.5)*1.125,2.659,-1.544]:[(i-2)*1.073,1.343,.393];
function bonnet(head,i,c){
  const g=group(head,0,.191,-.012);
  g.rotation.z=.099*(i%3-1);
  cyl(g,ink,0,.013,0,.234,.079,.261,36);
  ball(g,c,.016,.079,-.027,.294,.105,.268);
  tor(g,pale,0,-.021,0,.234,.009,true,44);
  for(let k=0;k<22;k++){
    const d=group(g);d.rotation.y=k*TAU/22;
    box(d,k%2?cream:ruby,0,.016,.246,.05,.05,.012,.005).rotation.z=P/4;
  }
  const pl=group(g,(i%2?1:-1)*.178,.127,.144);
  pl.rotation.z=(i%2?-1:1)*(.32+.074*(i%4));
  for(let n=0;n<3;n++)ball(pl,n===1?cream:i%3===0?ruby:saffron,(n-1)*.031,.066+.024*(1-Math.abs(n-1)),0,.029,.103,.021,18).rotation.z=(1-n)*.187;
  disk(pl,gold,0,0,.02,.055,.028,24);
  star(pl,ink,0,0,.041,.039,6);
  ball(g,i%2?cream:ruby,.022,.18,-.034,.061,.061,.061,22);
  return pl;
}
function kilt(g,c){
  cyl(g,c,0,.505,0,.219,.225,.142,40);
  for(let i=0;i<16;i++){
    const a=group(g);a.rotation.y=TAU*i/16;
    const seam=box(a,i%2?ink:c,0,.491,.191,.054,.209,.017,.007);
    seam.rotation.x=-.324;
    if(i%2===0)box(a,cream,0,.488,.2,.009,.21,.005).rotation.x=-.324;
  }
  for(const [y,r,m] of [[.423,.215,pale],[.459,.204,ruby],[.54,.176,ink]])tor(g,m,0,y,0,r,.009,true,40);
  for(const d of [-1,1]){
    cyl(g,cream,d*.089,.262,0,.05,.358,.054,20);
    for(const y of [.308,.347])tor(g,c,d*.089,y,0,.052,.009,true,24);
    shoe(g,d).position.x=d*.089;
  }
}
// A key is stopped against a real metal ring, along the local outward
// normal of the recorder. Each distal knuckle follows its own pad.
function hand(body,flute,i,d,c,m,hits){
  const shoulder=V(d*.161,.872,0),elbow=V(d*.283,d<0?.73:.582,.23);
  ball(body,c,...shoulder.toArray(),.099,.108,.103,24);
  rod(body,c,shoulder.toArray(),elbow.toArray(),.079,.062);
  ball(body,gold,...elbow.toArray(),.067,.067,.067,20);
  const mid=d<0?-.221:-.431;
  const wrist=V(d*.089,mid,.014);
  const w=body.worldToLocal(flute.localToWorld(wrist.clone()));
  rod(body,c,elbow.toArray(),w.toArray(),.058,.044);
  rod(body,cream,elbow.clone().lerp(w,.678).toArray(),elbow.clone().lerp(w,.84).toArray(),.062,.056);
  ball(flute,m,...wrist.toArray(),.047,.098,.043,26);
  ball(flute,m,d*.05,mid+.043,-.042,.057,.024,.021,18);
  const fingers=[];
  for(let n=0;n<3;n++){
    const y=mid+.056*(1-n);
    disk(flute,bronze,0,y,.051,.023,.012,28);
    disk(flute,black,0,y,.058,.016,.004,22);
    tor(flute,pale,0,y,.06,.02,.003,false,24);
    const pin=group(flute,0,y,.063);
    const pad=ball(flute,m,0,y,.099,.026,.021,.015,22);
    const a=V(d*.091,y+.006,.039),b=V();
    const link1=cyl(flute,m,0,0,0,.019,1,.019,16),link2=cyl(flute,m,0,0,0,.019,1,.016,16);
    const knuckle=ball(flute,m,0,0,0,.021,.021,.021,16);
    fingers.push({pin,pad,a,b,knuckle,link1,link2});
  }
  ball(flute,m,d*.071,mid-.086,.034,.032,.016,.034,18).rotation.x=-.18;
  return (f,lift,pitch)=>{
    let gap;
    for(const [n,{pin,pad,a,b,knuckle,link1,link2}] of fingers.entries()){
      const gate=d<0&&n===0;
      const isClosed=(d<0?n:n+3)<(7-(pitch-67)%7);
      const open=gate?1-lift:(isClosed?1-lift:.76+.2*Math.cos(.15*f+i+n));
      pad.position.z=.078+.055*open;
      pad.position.x=d*.022*open;
      b.set(d*(.053+.008*open),a.y+.007,.084+.039*open);
      link(link1,a,b);link(link2,b,pad.position);knuckle.position.copy(b);
      if(gate)gap=flute.worldToLocal(pad.getWorldPosition(V())).z-.015-pin.position.z;
    }
    return gap;
  };
}
function piper(q,s,i){
  const hits=line(s,11,i),c=colors[i],m=skin[(i*3+1)%10];
  const g=group(q,...station(i)),stand=group(g,0,.083,0);
  const joint=group(stand,0,.559,0),body=group(joint,0,-.559,0);
  cyl(g,bronze,0,.03,0,.376,.064,.378,40);
  tor(g,pale,0,.057,0,.361,.017,true,40);
  const disc=finish(0xf48529,.35,.22,0,.15).clone();
  cyl(g,disc,0,.072,0,.333,.022,.332,40);
  kilt(stand,c);
  jacket(body,c,i%2?cream:gold,'lord');
  const head=face(body,(i*3+1)%10,c,i%3===1?'lord':'piper');
  const pl=bonnet(head.h,i,c);
  const flute=group(body,0,1.077,.177);
  flute.rotation.x=-.637;
  cyl(flute,wood,0,-.045,0,.049,.097,.024);
  cyl(flute,i%3===1?berry:reed,0,-.322,0,.053,.5,.049);
  for(const y of [-.088,-.124,-.325,-.53])tor(flute,pale,0,y,0,.053,.008,true,30);
  const length=.62+.02*(i%4);
  lathe(flute,gold,0,-length,0,[[.088,0],[.086,.026],[.058,.075],[.052,length-.53],[.037,length-.53],[.054,.031],[.082,0]],32);
  tor(flute,pale,0,-length,0,.087,.009,true,36);
  cyl(flute,ink,0,-length+.012,0,.077,.009,.072);
  const hands=[-1,1].map(d=>hand(body,flute,i,d,c,m,hits));
  const shine=gleam(flute,hits,.247);
  const keyLight=sparkle(flute,0,-length-.032,.065,.51,0xffdb76,0);
  const breath=group(stand,0,.914,-.153);
  for(const d of [-1,1])ball(breath,pale,d*.071,0,0,.028);
  return {g,draw(f){
    const note=hits.findLast(e=>e.f<=f+9),age=note?f-note.f:999;
    const k=motion(hits,f,8,11),recoil=spring(hits,f,.39,11);
    const hold=note&&age>0?1-smooth(note.d*.55,note.d+1,age):0;
    const open=Math.max(k,hold),sway=.017*Math.sin(.071*f+i);
    const bow=motion([{f:s.last+66+(i%3)*3}],f,29,44);
    const ready=s.day===11?1-smooth(41,76,f):0;
    const dip=.061+ready*.366-open*.159+bow*.452+sway;
    joint.rotation.x=dip; joint.rotation.z=.024*Math.sin(i+f*.039)+recoil*.024;
    head.pose(f,0,0,0);
    pl.rotation.x=.066*Math.cos(.099*f+i)+recoil*.34;
    const gap=hands[0](f,k,note?.m??67);hands[1](f,open,note?.m??67);
    shine(f,0,-length,.089);
    disc.emissiveIntensity=.1+1.79*open;
    keyLight.material.opacity=.82*open;
    return {...measure(f,hits,gap,k),dip:round(dip),air:round(open)};
  }};
}
export function pipers(q,s){
  const hits=line(s,11);
  base(q,1.343,.393,5.39,.936,pine);
  base(q,2.659,-1.544,6.574,1.083,wine);
  box(q,wood,0,.66,.225,4.914,.865,.61,.087);
  box(q,blue,0,1.2945,-1.605,6.04,2.295,.778,.081);
  base(q,.416,1.833,3.376,1.21,wine);
  const air=bellows(q,0,.503,1.852);
  air.body.scale.set(1.34,1.004,1.049);
  // Two common supply tubes and eleven bent branches. A warm glint travels
  // from the chest to the valve just before the matching fingers descend.
  for(const sign of [-1,1]){
    const side=group(q);side.scale.x=sign;
    tube(side,pipeGold,[[1.166,.537,1.789],[1.624,.576,1.673],[1.769,.844,1.432],[1.807,.943,1.12],[1.816,.953,1.003]],.086);
    ball(side,bronze,1.769,.844,1.432,.113);stud(side,1.769,.844,1.53,.048);
    tube(side,bronze,[[1.769,.844,1.432],[2.228,.725,.873],[2.342,.935,-.434],[2.341,1.876,-.717],[2.395,2.269,-.934]],.063);
  }
  const paths=[];
  for(let i=0;i<11;i++){
    const [x,y,z]=station(i),up=high[i],dist=up?2.395:1.817;
    const d=x>=0?1:-1;
    const y0=y-.39,z0=z+.61;
    if(i===2||i===7){const end=up?2.82:2.156;rod(q,gold,[-end,y0,z0],[end,y0,z0],.064);}
    const path=[[x,y0,z0],[x,y0+.096,z0],[x,y-.191,z0-.077],[x,y-.144,z+.329]];
    tube(q,gold,path,.041,20);
    disk(q,bronze,x,y0,z0+.053,.084,.093);
    const lit=finish(0xffb120,.18,.27,0,.1).clone();
    ball(q,lit,x,y0,z0+.095,.063,.063,.028,20);
    const flow=sparkle(q,0,0,0,.533,0xffae35,0);
    const curves=new T.CatmullRomCurve3([
      V(d*1.231,.543,1.887),V(d*1.606,.637,1.685),
      ...(up?[V(d*2.35,.86,.021),V(d*2.388,1.756,-.615)]:[V(d*1.77,.895,1.402)]),
      V(d*dist,y0,z0+.094),V(x,y0,z0+.101),V(x,y-.176,z0+.024)]);
    const notes=line(s,11,i);
    paths.push(f=>{
      const e=notes.find(n=>n.f>=f),u=e?(f-e.f+15)/15:2;
      flow.visible=u>0&&u<=1;
      if(flow.visible){
        flow.position.copy(curves.getPoint(u));
        flow.material.opacity=.89*smooth(0,.29,u);
      }
      lit.emissiveIntensity=.052+motion(notes,f+2,6,12)*4.12;
    });
  }
  const row=ensemble(q,Array.from({length:11},(_,i)=>piper(q,s,i)));
  return {tick(f){
    const intake=s.day===11&&f<99?smooth(8,43,f)*(1-smooth(47,76,f)):0;
    const pump=motion(hits,f-4,9,16);
    const opening=mix(.704+.147*Math.cos(.049*f)-.486*pump,.995,intake);
    air.draw(opening);
    paths.forEach(fn=>fn(f));
    const data=row.tick(f);data[0].bellows=round(opening);return data;
  }};
}
