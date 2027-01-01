// Unwrapped theatre interior on a cylinder. Coordinates use the actual camera ray,
// including its bounce from the black glass, so that parquet and boxes stay aligned.
const theatre=surface(6144,1536,(c,w,h)=>{
 c.fillStyle='#040911';c.fillRect(0,0,w,h)
 c.translate(w*.5,h);c.scale(1,-1)
 const rect=(x,y,a,b,color)=>{c.fillStyle=color;c.fillRect(x,y,a,b)}
 function grad(x,y,x2,y2,colors){const g=c.createLinearGradient(x,y,x2,y2);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
 function ellipse(x,y,rx,ry,col,spin=0){c.beginPath();c.ellipse(x,y,rx,ry,spin,0,TAU);c.fillStyle=col;c.fill()}
 function stroke(x,y,rx,ry,col,thick=1,start=0,end=TAU,rot=0){c.beginPath();c.ellipse(x,y,rx,ry,rot,start,end);c.strokeStyle=col;c.lineWidth=thick;c.stroke()}
 function dots(x,y,r,level){
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha=level
  let g=c.createRadialGradient(x,y,0,x,y,8*r)
  g.addColorStop(0,'#ffb448');g.addColorStop(.21,'#b7410d');g.addColorStop(.43,'#581b05');g.addColorStop(1,'#2d120000')
  ellipse(x,y,8*r,8*r,g);ellipse(x,y,r,r,'#fff0b2');ellipse(x,y,.62*r,.62*r,'#fff3db');c.restore()
 }
 function bead(x,y,r){
  ellipse(x,y,r,r,'#88522b');ellipse(x-r*.16,y+r*.25,r*.65,r*.45,'#d39b55')
  ellipse(x-r*.22,y+r*.39,r*.27,r*.23,'#f8dead')
 }
 function cornice(x,y,a,b){
  rect(x,y,a,b,grad(x,y,x,y+b,['#170e12','#744225','#2a140e','#966135','#d19751','#5a361e','#c58844','#351f14']))
  rect(x,y+b*.61,a,1.3,'#fec97b')
 }
 function pillar(x,y,hh,r){
  rect(x-r,y,r*2,hh,grad(x-r,y,x+r,y,['#341d16','#936131','#fac179','#855029','#382016','#522514']))
  for(let i=0;i<5;i++){rect(x-.76*r+i*.36*r,y,.1*r,hh,'#41201191')}
  for(let s of [0,1]){
   let z=y+s*hh
   cornice(x-1.42*r,z-6,2.84*r,12)
   for(let j=-1;j<2;j++)ellipse(x+j*.66*r,z-17*(2*s-1),r*.24,11,'#aa7231',-.28*j)
  }
 }
 function crest(x,y,k){
  c.save();c.translate(x,y);c.scale(k,k)
  for(let s of [-1,1]){
   c.save();c.scale(s,1)
   stroke(16,0,11,8,'#9b6036',2.2,-1.7,3)
   stroke(18,-2,7,5,'#db9247',.9,-1.7,3)
   for(let i=0;i<4;i++){ellipse(10+i*8,6+i*1.1,7,1.7,i%2?'#965128':'#db9654',.09+i*.28)}
   c.restore()
  }
  ellipse(0,0,6,9,'#b16d38');ellipse(0,1,4,6,'#321713');bead(0,3,2)
  c.restore()
 }
 function lamp(x,y,k){
  c.save();c.translate(x,y);c.scale(k,k)
  rect(-1,-18,2,24,'#c9924c')
  for(let i=-1;i<=1;i++){let a=i*11,b=6-abs(i)*6
   if(i)stroke(i*5.5,-2,5.5,6,'#eda451',1,PI,TAU)
   rect(a-1,b,2,8,'#d49762');dots(a,b+9,3.8,.96)
  }
  bead(0,-14,3);c.restore()
 }
 for(let sign of [-1,1]){
  c.save();c.scale(sign,1)
  for(let i=0;i<21;i++){
   let x=314+i*136
   for(let j=0;j<=5;j++){
    let y=24+201*j+3.4*i*i/3
    c.save();c.translate(x,y);c.transform(1,(i+.5)*.021,0,1,0,0)
    rect(0,-2,137,205,grad(0,0,0,197,['#0d080e','#200a0f','#321213','#161019','#100b16']))
    for(let s=0;s<14;s++){
     const a=10+s*8.6
     rect(a,28,8.7,149,grad(a,30,a+8.7,30,['#0e0710','#470e15','#280811']))
    }
    ellipse(68,79,49,81,'#060810')
    ellipse(68,114,42,35,'#0e0a12')
    for(let l=0;l<4;l++)stroke(68,95,52+l*3,63+l*3,l%2?'#99582b':'#3e2015',l%2?1.2:3,0,PI)
    for(let s of [-1,1]){
     for(let l=0;l<6;l++)stroke(68+s*42,157-l*3,42-l*2,27-l*2,l===0?'#ab632e':l%2?'#300811':'#591019',2,PI,TAU)
    }
    pillar(0,32,144,6.6)
    if(i%2===0)lamp(0,101,1.08)
    if(rnd()>.68)lamp(68,105,.72)
    rect(0,-4,137,44,'#341d19')
    cornice(0,-7,137,10);cornice(0,30,137,12)
    for(let k=0;k<=7;k++)bead(k*18,2,1.5)
    crest(68,16,1.3)
    for(let k=0;k<8;k++)ellipse(9+17*k,43,9,3,'#9c3220')
    for(let k=0;k<5;k++)if(rnd()>.1)dots(k*27.2+11,34,2.6,.41+rnd()*.54)
    c.restore()
   }
  }
  pillar(308,0,1020,18)
  pillar(279,0,1020,6)
  for(let y=42;y<1150;y+=202){cornice(271,y-23,57,15);lamp(302,y+56,1.58)}
  const shadow=grad(5,0,338,0,['#030818','#051223','#041121','#090d17','#130e14','#00000000'])
  rect(0,0,340,1260,shadow)
  for(let i=0;i<9;i++){
   const x=260-i*15
   rect(x,0,14.9,1100,grad(x,0,x+14.9,0,['#061420','#0a1a2a','#060e1a']))
  }
  c.restore()
 }
 for(let r=272;r<315;r+=16){stroke(0,326,r,r*1.3,'#835124',2,0,PI);for(let s of [-1,1])rect(s*r-1,8,2,318,'#593412')}
 crest(0,712,2.5)
})
theatre.wrapS=T.RepeatWrapping
theatre.minFilter=T.LinearMipmapLinearFilter;theatre.magFilter=T.LinearFilter
const key=add(scene,new T.DirectionalLight(0xffe6c6,1.85),-2.67,4.23,2.86)
key.target=add(scene,new T.Object3D(),0,.9,.13);key.castShadow=true
Object.assign(key.shadow.camera,{left:-1.08,right:1.08,top:1.08,bottom:-1.08,near:.1,far:10})
key.shadow.mapSize.set(MASTER?2048:1024,MASTER?2048:1024);key.shadow.normalBias=.0014;key.shadow.bias=-.00014
const rim=add(scene,new T.DirectionalLight(0x56deff,3.65),1.5,1.71,-2.61)
const kicker=add(scene,new T.DirectionalLight(0xff8a30,2.73),-2,.6,-1.6)
const fill=add(scene,new T.HemisphereLight(0xbedfff,0x985139,.314))
const hit=add(scene,new T.PointLight(0xff8a22,.07,.87),0,1,.62)
const back=add(scene,new T.PointLight(0x2267ff,.2,2.6),-.24,1.34,-.6)
const softbox=add(scene,new T.DirectionalLight(0xffddaa,.515),-.14,.052,3.1)
const bounce=add(scene,new T.PointLight(0x6abef1,.051,1.94),-.66,.49,.89)
