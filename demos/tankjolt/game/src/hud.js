'use strict';
TJ.hud=(()=>{
 const cv=document.getElementById('hud'),g=cv.getContext('2d');
 const white='#f9f6eb',gold='#ffd374',orange='#ff9f45',panel='#111b21dc',fade='#bfcacc';
 const {PI,abs,min,max,sin,cos,ceil,floor,round}=Math;
 function text(s,x,y,size,color=white,align='left',bold=740){
  g.font=bold+' '+size+'px Plate,Arial,sans-serif';g.textAlign=align;g.fillStyle=color;
  g.fillText(s,x,y)
 }
 function bar(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function arc(x,y,r,f,c,w=2,start=-PI/2){
  g.beginPath();g.strokeStyle=c;g.lineWidth=w;g.arc(x,y,r,start,start+f*PI*2);g.stroke()
 }
 function wedge(x,y,w,h,c,cut=9){
  g.fillStyle=c;g.beginPath();g.moveTo(x,y);g.lineTo(x+w,y);g.lineTo(x+w,y+h-cut);
  g.lineTo(x+w-cut,y+h);g.lineTo(x,y+h);g.closePath();g.fill()
 }
 function target(k,a,x,y){
  const u=k===1?1-a.heat/3:k===2&&a.charge?min(1,a.charge/1.2):1-a.reload/TJ.guns[k].reload;
  let c=k===1&&u<.22?'#ff6640':k===2&&a.charge>=1.2?gold:white;
  g.save();g.shadowColor='#080c11';g.shadowBlur=3;
  const r=(k===2?14:20)+6*a.kick;
  if(k===1){
   for(let j of [-1,1])arc(x,y,36,.173,c,2,PI*(j<0?.827:-.173));
   bar(x-20,y+27,40,4,panel);bar(x-20,y+27,40*(1-u),orange)
  }else{
   arc(x,y,r,1,'#0e111979',3);arc(x,y,r,u,c,1.9);
   for(let n=0;n<4;n++){g.translate(x,y);g.rotate(PI*.5);g.translate(-x,-y);bar(x+r-5,y-1,12,2,c)}
   if(k===2&&a.charge>=1.2)arc(x,y,r+5,max(0,(4.2-a.charge)/3),gold,2)
  }
  bar(x-1.6,y-1.6,3.2,3.2,c);g.restore()
 }
 return (A,news,marks)=>{
  let w=A.world,t=w.player,time=w.time,view=A.view,W=innerWidth,H=innerHeight;
  const ratio=min(2,devicePixelRatio);
  if(cv.width!==round(W*ratio)||cv.height!==round(H*ratio)){cv.width=round(W*ratio);cv.height=round(H*ratio)}
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);if(A.mode!=='play')return;
  const compact=A.touch||W<810||H<554,s=compact?min(1,max(.7,W/1100)):max(.78,min(W/1536,H/830)*1.13);
  g.setTransform(ratio*s,0,0,ratio*s,0,0);W/=s;H/=s;
  const L=compact?19:31,B=H-(compact?55:92),cx=W/2,cy=H/2;
  const q=A.aimPoint,gun=TJ.guns[t.w],hp=TJ.hulls[t.h].hp,n=ceil(240-time),pos=TJ.order(w).indexOf(t)+1;
  let visible=[];
  for(let b of w.tanks){
    if(b===t||TJ.range(t,b)>95)continue;
    const point=view.project(b.x,b.y+b.height+.94,b.z);
    const origin=view.camera.position;
    if(!point.seen||!TJ.clear(w.map,origin,b,0,b.height*.65)||!TJ.clear(w.map,t,b,TJ.hulls[t.h].h+.55,b.height*.65))continue;
    visible.push(b);
    let x=point.x/s,y=point.y/s;
    if(y<75||y>B||x<44||x>W-50)continue;
    const color=b.guard?'#96deee':'#ff935b';
    wedge(x-42,y-23,84,25,panel,5);text(b.name.toUpperCase(),x,y-6,13,white,'center');
    bar(x-40,y,80,3,'#25323a');bar(x-40,y,80*b.hp/TJ.hulls[b.h].hp,3,color);
    if(b.charge>0)bar(x-40,y+4,80*min(1,b.charge/1.2),2,gold)
  }
  wedge(L,L,206,49,panel);bar(L,L,4,49,orange);
  text('#'+pos,L+14,L+34,28);text('/ 7',L+55,L+32,16,fade);bar(L+96,L+9,1,31,'#798488');
  text(t.kills,L+111,L+33,24,white);text('KILLS',L+143,L+31,13,fade);
  wedge(cx-67,L,134,48,panel);
  text(String(floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0'),cx,L+34,29,n<=20?orange:white,'center');
  bar(cx-65,L+45,130*max(0,1-time/240),3,orange);
  let u=0;
  for(let e of news){
   if(time-e.at>5)continue;
   const x=W-L-(A.touch?48:0),y=L+(u++)*30;
   wedge(x-206,y,206,26,panel,4);text(e.killer,x-118,y+18,14,e.by?white:orange,'right');
   text('››',x-104,y+18,16,orange,'center');text(e.victim,x-88,y+18,14,e.id?fade:'#ffa477')
  }
  if(A.profile.opts.map){
   const size=compact?103:153,scale=size/144,x=L+size/2,y=compact?L+116:B-size*.389-20;
   g.save();g.translate(x,y);wedge(-size*.5,-size*.39,size,size*.78,'#131d23c7');
   g.scale(scale,scale);bar(-15,-46,30,92,'#18262b');bar(-15,-6,30,12,'#858a82');
   for(let b of w.map.solids)if(!b.fragile&&b.k!=='edge'&&b.k!=='support')bar(b.x1,b.z1,b.w,b.d,'#889191a6');
   for(let b of visible)bar(b.x-2.6,b.z-2.6,5.2,5.2,'#ff8158');
   for(let c of w.crates){let col=c.kind==='gold'?gold:'#aeefb3';arc(c.x,c.z,4,1,col,2)}
   g.translate(t.x,t.z);g.rotate(A.angle);g.fillStyle=white;g.beginPath();g.moveTo(0,-8);g.lineTo(5,5);g.lineTo(0,3);g.lineTo(-5,5);g.closePath();g.fill();g.restore()
  }
  let y=compact?H-48:B,h=compact?36:62;
  wedge(L,y,232,h,panel);text(ceil(t.hp),L+12,y+25,22,t.hp/hp<.28?'#ff9364':white);
  text('/ '+hp,L+75,y+23,15,fade);text(Math.round(Math.abs(t.speed)*3.6)+' KM/H',L+218,y+23,14,white,'right');
  let hpColor=t.guard?'#9ae5ec':t.hp/hp<.27?'#fa6b43':'#b8d687';
  for(let j=0;j<20;j++)bar(L+12+j*10.4,y+(compact?29:38),8.6,compact?4:9,j<ceil(20*t.hp/hp)?hpColor:'#485053');
  const x=W-L-232,hot=t.w===1,f=hot?t.heat/3:t.charge?min(t.charge/1.2,1):1-t.reload/gun.reload;
  wedge(x,y,232,h,panel);text(gun.name.toUpperCase(),x+13,y+24,17);
  let status=t.reload?t.reload.toFixed(1)+' s':hot?round(f*100)+'%':t.charge>=1.2?'FIRE':t.charge?'CHG':'RDY';
  text(status,x+216,y+24,16,orange,'right');bar(x+13,y+(compact?29:38),203,compact?4:9,'#41494d');bar(x+13,y+(compact?29:38),203*f,compact?4:9,orange);
  let active=[];
  for(let k in t.boost)if(t.boost[k]>time)active.push(k.toUpperCase()+' '+ceil(t.boost[k]-time));
  if(t.guard)active.push('GUARD '+ceil(t.guard));
  if(active.length){wedge(cx-145,H-46,290,31,panel);text(active.join('   /   '),cx,H-24,15,gold,'center')}
  target(t.w,t,cx,cy);
  if(q?.seen){g.shadowColor='#111';g.shadowBlur=3;arc(q.x/s,q.y/s,4.2,1,orange,2.4);g.shadowBlur=0}
  let msg=false;
  for(let j=marks.length-1;j>=0;j--){
   const e=marks[j],age=time-e.at;if(age>4)break;
   if(e.k==='damage'&&age<.5){
    if(e.id===0){arc(cx,cy,81,.13,'rgba(255,87,41,'+(1-2*age)+')',4,e.dir-A.angle-PI*.63)}
    else if(e.by===0&&age<.29){
     g.save();g.translate(cx,cy);g.rotate(.7854);
     for(let q=0;q<4;q++){g.rotate(PI/2);bar(9,-1.3,9,2.6,e.rear?gold:white)}g.restore()
    }
   }
   if(!msg&&age<2.2){
    let label=e.k==='gold'?'GOLD INBOUND   /   250 CR':e.k==='double'?'DOUBLE ELIMINATION   +200 XP':e.k==='kill'&&e.by===0?'DESTROYED   /   '+w.tanks[e.id].name.toUpperCase()+'    +100 XP':e.k==='collect'&&!e.id?(e.what==='gold'?'GOLD   +250 CR':e.what.toUpperCase()+' ACQUIRED'):e.k==='assist'?'ASSIST    +40 XP':e.k==='quest'?'CHALLENGE    +100 XP':e.k==='feat'?'MASTERY FEAT':'';
    if(label){wedge(cx-157,cy-117,314,35,panel);text(label,cx,cy-93,17,gold,'center');msg=true}
   }
  }
  if(t.flip){wedge(cx-137,cy+56,274,40,panel);text(t.flip<3?'OVERTURNED  '+ceil(3-t.flip):A.touch?'TAP RIGHT TANK':'PRESS R TO RECOVER',cx,cy+83,18,white,'center')}
 }
})();
