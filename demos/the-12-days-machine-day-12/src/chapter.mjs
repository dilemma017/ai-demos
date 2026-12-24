import {T,V,P,TAU,rng,group,mesh,ball,box,cyl,rod,tube,star,slab,tor,disk,stud,paint,gold,pale,bronze,ruby,pine,cream,wood,jade,white,black,finish,metal,lathe} from './kit.mjs';
import {angle,world} from './dial.mjs';
import {smooth,mix,handHour,motion} from './score.mjs';
import {sparkle} from './window.mjs';
import {holly} from './garden.mjs';
const ink=paint(0x073338),green=paint(0x07503f),deep=paint(0x093533);
const enamel=finish(0xae0b1c,.43,.207,2),brass=metal(0xe6982c,.296);
const frost=finish(0xffdf96,.47,.287,2,.084);
function snowStar(p,x,y,z,r,material){
  const g=group(p,x,y,z);
  for(let i=0;i<6;i++){
    const a=group(g);a.rotation.y=TAU*i/6;
    rod(a,material,[0,0,0],[0,0,r],r*.026,r*.016,8);
    for(const d of [-1,1])for(const [v,u] of [[.357,.59],[.637,.809]])
      rod(a,material,[0,0,r*v],[d*.167*r,0,r*u],r*.028,r*.013,8);
    ball(a,material,0,0,r,.051*r,.041*r,.051*r,12);
  }
  ball(g,material,0,0,0,.117*r,.093*r,.117*r,16);
  return g;
}
function glassBall(p,x,z,r,c,turn){
  const a=group(p,x,r-.12,z);a.rotation.y=turn;
  ball(a,c,0,0,0,r,r,r,48);
  for(const s of [-1,1])for(const k of [.31,.38]){
    const band=tor(a,gold,s*k*r,0,0,r*Math.sqrt(1-k*k),.019*r,false,68);
    band.rotation.y=P/2;
  }
  for(let i=0;i<10;i++){
    const q=group(a);q.rotation.x=TAU*i/10;
    star(q,pale,0,0,r,.143*r,6,.29);
  }
  const cap=group(a,0,0,-r);
  cap.rotation.x=-P/2;
  cyl(cap,gold,0,.04*r,0,.24*r,.22*r,.209*r,28);
  tor(cap,pale,0,.235*r,0,.132*r,.021*r,false,32);
}
// A carved spruce border around a velvet mat, outside the moving dial.
// The branches lie flat on the counter, in front of the window glass.
function counter(scene){
  const g=group(scene,0,-1.689,0),rnd=rng(99122);
  box(g,paint(0x072037,.81),0,-.424,0,83,.78,38.38,.362);
  for(const r of [16.57,16.71,17.42])tor(g,r<17?brass:green,0,-.016,0,r,.047,true,224);
  const c=[paint(0x043a33),paint(0x104735),paint(0x095748),paint(0x17644a),paint(0x427759)];
  function sprig(x,z,dir,len){
    const b=group(g,x,.162+rnd()*.182,z);b.rotation.y=dir;
    rod(b,green,[0,0,0],[0,0,len],.069,.043,10);
    for(let i=0;i<12;i++){
      const u=i/12;
      for(const d of [-1,1]){
        const v=1.15*(1-.526*u)*(.81+.3*rnd()),m=c[Math.floor(rnd()*c.length)];
        const leaf=ball(b,m,d*v*.544,.102*i/12,len*u+v*.49,.14,.118,v,10);
        leaf.rotation.set(-.102,d*(.77-.242*u+.068*rnd()),.137);
      }
    }
  }
  const twinkle=[];
  for(const sign of [-1,1]){
    for(let j=0;j<21;j++){
      const z=1.59*j-15.9,x=sign*(26.35-.0337*z*z+.48*Math.cos(.53*z));
      const a=sign*(.619*Math.sin(.53*z));
      sprig(x,z,a-sign*1.042,3.54+rnd()*1.7);
      sprig(x,z,a+sign*1.108,3.86+rnd()*1.22);
      if(j%3===0){
        const spr=holly(g,x,1.103,z,2.52,0);
        spr.rotation.x=-P/2;spr.rotation.z=a+sign*j*1.13;
      }
    }
    const cord=[];
    for(let j=0;j<31;j++){
      const z=-16.93+j*1.117,x=sign*(23.89-.031*z*z+1.23*Math.sin(.689*z+sign)),y=1.043+.122*Math.sin(z*1.352);
      cord.push([x,y,z]);
      const light=finish(0xffce73,.04,.22,0,2.74).clone();
      ball(g,light,x,y,z,.135,.16,.135,14);
      const glow=sparkle(g,x,y+.069,z,1.473,0xffaa49,.515);
      twinkle.push({glow,light,offset:2*j+sign});
    }
    tube(g,brass,cord,.035,112,7);
    for(const [x,z,r,m,a] of [[20.78,-10.34,1.687,enamel,.735],[23.072,-8.351,1.064,brass,.162],
        [25.47,1.689,1.425,enamel,-.319],[21.21,10.407,1.672,brass,-.629],[23.43,8.527,1.071,enamel,.391]]){
      glassBall(g,sign*x,z+.37*sign,r,m,sign*a);
    }
    for(const [x,z,r] of [[18.951,-5.23,.647],[20.33,2.107,1.198],[17.107,8.867,.629],[15.382,13.497,1.091],[14.78,-12.151,.828]]){
      const a=snowStar(g,x*sign,.051,z,r,frost);a.rotation.y=sign*x;
    }
    for(let n=0;n<41;n++){
      const z=rnd()*31-15.5,x=22.491-rnd()*5.963-z*z*.028;
      if(Math.hypot(x,z)<17.461)continue;
      star(g,rnd()>.4?brass:frost,sign*x,.012,z,.088+rnd()*.161,4,.214).rotation.x=-P/2;
    }
  }
  return (f,strength)=>{
    for(const {glow,light,offset} of twinkle){
      const k=.487+.166*Math.sin(.068*f+offset)+.198*strength;
      glow.material.opacity=f<0?.515:k;light.emissiveIntensity=f<0?2.74:k*6.79;
    }
  };
}
function arc(q,mat,r,y,w,a=.218){
  const pts=[];
  for(const [sign,radius] of [[1,r+w/2],[-1,r-w/2]])for(let j=0;j<=32;j++){
    const t=sign*a*(j/16-1);
    pts.push([Math.sin(t)*radius,Math.cos(t)*radius-12]);
  }
  const b=slab(q,mat,pts,.024,.009);b.rotation.x=-P/2;b.position.y=y;
  return b;
}
export function chapter(scene,clock,s){
  const props=counter(scene);
  const g=clock.g;
  const hand=clock.hand;
  hand.children[0].scale.x=1.479;hand.children[1].scale.x=1.345;
  // A recessed midnight centre keeps the scarlet hand legible on a phone.
  cyl(g,ink,0,.323,0,4.841,.038,4.841,176);
  for(const r of [4.8,4.427,1.186])tor(g,gold,0,.345,0,r,.032,true,144);
  for(let n=0;n<24;n++){
    const p=group(g);p.rotation.y=-n*P/12;
    const r=n%2===0?3.835:3.37;
    const spr=star(p,n%2?brass:frost,0,.372,-r,n%2?.128:.197,4,.258);
    spr.rotation.x=-P/2;
    rod(p,green,[0,.36,-1.23],[0,.36,-r+.366],.036,.016,8);
    ball(p,brass,0,.36,-(n%2?3.95:2.764),.046,.026,.046,14);
  }
  const ring=[],badges=[];
  const light=new T.PointLight(0xffde9d,0,9,2);
  scene.add(light);
  for(let h=1;h<=12;h++){
    const q=clock.stations[h],hot=finish(0xfba234,.433,.28,2,.04).clone();
    const gems=finish(0xce4522,.114,.19,2,.147).clone();
    const floor=q.children[1],ivory=floor.material.clone();floor.material=ivory;
    ivory.emissive.set(0xff972d);
    arc(q,hot,8.56,.183,.273);
    arc(q,hot,15.032,.164,.266);
    for(const d of [-1,1]){
      const ray=t=>[d*Math.sin(.231)*t,.163,12-Math.cos(.231)*t];
      rod(q,hot,ray(8.622),ray(15.037),.048,.061,10);
    }
    const lamps=[];
    for(let n=-2;n<=2;n++){
      const a=n*P/30,x=15.642*Math.sin(a),z=12-15.642*Math.cos(a);
      const r=n===0?.266:.146;
      cyl(q,bronze,x,.108,z,r*1.168,.101,r*1.132,26);
      tor(q,gold,x,.16,z,r,.038,true,28);
      ball(q,gems,x,.152,z,r,r*.79,r,24);
      lamps.push(sparkle(q,x,.28,z,n?1.69:2.138,0xffbc41,0));
    }
    const signet=group(q,0,.184,5.697);
    const rim=tor(signet,gold,0,0,0,1.138,.061,true,64);
    const backing=cyl(signet,hot,0,-.021,0,1.124,.068,1.124,64);
    const canvas=document.createElement('canvas');canvas.width=canvas.height=320;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#ac1020';ctx.beginPath();ctx.arc(160,160,154,0,TAU);ctx.fill();
    ctx.fillStyle='#fff9db';ctx.font='bold 245px Georgia, serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(String(h),160,164,258);
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    const label=mesh(signet,new T.PlaneGeometry(2.228,2.228),new T.MeshStandardMaterial({map:tex,alphaTest:.5,roughness:.55}),0,.027,0);
    label.rotation.order='YXZ';label.rotation.x=-P/2;label.rotation.y=angle(h);
    label.castShadow=false;
    const hits=s.notes.filter(e=>e.voice===h);
    badges.push(signet);
    ring.push((f,pointer,union)=>{
      const pulse=motion(hits,f,3,14),attention=1-smooth(.084,.697,Math.abs(h-pointer));
      const live=smooth(236,319,f);
      const chosen=attention*live;
      const light=Math.max(chosen,union);
      const follow=light*(.70+.30*pulse);
      // Crossfade the lights, keep the numeral badge unambiguous in motion.
      signet.visible=chosen>.001&&h===Math.ceil(pointer-.5);
      rim.material=hot;
      signet.position.y=.158+.055*chosen;
      const k=follow*.77+.23*pulse;
      hot.emissiveIntensity=.093+2.611*k;
      gems.color.set(0x9b1925).lerp(new T.Color(0xffe6a1),light);
      gems.emissive.set(0xffb03f);gems.emissiveIntensity=.013+k*5.4;
      ivory.emissiveIntensity=.644*k;
      ivory.color.set(h%2?0x175e5a:0x124b50).lerp(new T.Color(0xfbad3c),light);
      for(const x of lamps){x.visible=k>.007;x.material.opacity=k*.904}
      return k;
    });
  }
  const unionAt=f=>Math.max(...s.tutti.map(o=>smooth(o-11,o,f)*(1-smooth(o+15,o+64,f))));
  return (f,room,borderFrame)=>{
    const union=unionAt(f);
    props(borderFrame,unionAt(borderFrame));
    const pointer=handHour(s,f);
    light.position.copy(world(pointer,0,6.67,0));
    light.intensity=room?31*smooth(245,317,f)*(1-union):0;
    const lamps=ring.map(fn=>+fn(f,pointer,union).toFixed(4));
    const visible=badges.flatMap((b,i)=>b.visible?[i+1]:[]);
    if(f>=336&&visible.length!==1)throw Error('Badge count at '+f);
    return {union,lamps,badge:visible[0]??null};
  };
}
