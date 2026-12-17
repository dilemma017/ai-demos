// The Peacock Vault | 60 fps, absolute-time, deterministic CPU canvas
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process');
const {createCanvas,Path2D}=require('@napi-rs/canvas');
const {PI,sin,cos,sqrt,exp,abs,pow,min,max,floor}=Math,TAU=2*PI;
const dir=__dirname, file=s=>path.join(dir,s),ff='ffmpeg';
const live=process.argv[2]==='export',W=live?3840:+process.argv[2],H=W*9/16,can=createCanvas(W,H),ctx=can.getContext('2d');
const duration=14,ink='#061424',gold='#ecb854',opal='#fff8c4',dark='#132037',jade='#09cbae';
let c=ctx,t=0,metal;
function rand(i){let a=sin(i*131.013+87.53)*54797;return a-floor(a)}
function clamp(x){return min(1,max(0,x))}
function mix(a,b,x){return a+(b-a)*x}
function s(a,b,x=t){x=clamp((x-a)/(b-a));return x*x*(3-2*x)}
function pulse(x,w){return exp(-x*x/(w*w))}
function save(x=0,y=0,r=0,k=1,l=k){c.save();c.translate(x,y);if(r)c.rotate(r);if(k!==1||l!==1)c.scale(k,l)}
function restore(){c.restore()}
function alpha(a){c.globalAlpha*=clamp(a)}
function stops(g,v){v.forEach((f,i)=>g.addColorStop(i/(v.length-1),f));return g}
function lin(x,y,u,v,...a){return stops(c.createLinearGradient(x,y,u,v),a)}
function rad(x,y,r,...a){return stops(c.createRadialGradient(x,y,0,x,y,r),a)}
function box(x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}
function paint(p,f,e,w=1){if(f){c.fillStyle=f;c.fill(p)}if(e){c.lineWidth=w;c.strokeStyle=e;c.stroke(p)}return p}
function draw(d,...a){return paint(typeof d==='string'?new Path2D(d):d,...a)}
function ell(x,y,r,h,...a){let p=new Path2D();p.ellipse(x,y,r,h,0,0,TAU);return paint(p,...a)}
function dot(x,y,r,...a){return ell(x,y,r,r,...a)}
function wire(d,f,w=2,m=metal){let p=draw(d,f,ink,w*2.35);paint(p,null,m,w*1.17);return p}
function foil(p,w=2){return wire(p,null,w)}
function bead(x,y,r,f=gold){dot(x,y,r,ink);dot(x,y,r*.84,f);dot(x-r*.28,y-r*.36,r*.29,opal)}
function glow(x,y,r,color='#ffb13e',a=.6){
 save(x,y); c.globalCompositeOperation='lighter';alpha(a);box(-r,-r,r*2,r*2,rad(0,0,r,color,color+'48',color+'00'));restore()
}
function star(x,y,r,a=1,col=opal){
 save(x,y,0,r);alpha(a);draw('M0 -1.32 Q.04 -.08 .88 0 Q.04 .08 0 1.32 Q-.04 .08 -.88 0 Q-.04 -.08 0 -1.32',col);restore()
}
function flash(x,y,r,a=1){
 if(a<.003)return; save(x,y);alpha(a);glow(0,0,r*2,'#ff912a',.49);save(0,0,-.08,4,.09);glow(0,0,r,'#ffd56d',.94);restore();star(0,0,r*.66);save(0,0,.78);star(0,0,r*.36);restore();dot(0,0,r*.105,'#ffffef');restore()
}
function alloy(x,y,u,v){return lin(x,y,u,v,'#91532a','#ffd477','#fff7be','#bf782e','#f7b95b','#ffefab','#9c5425','#ffe6a0')}
function clear(){
 c.resetTransform();c.globalAlpha=1;c.globalCompositeOperation='source-over';c.lineJoin='round';c.lineCap='round';c.scale(W/1920,W/1920);metal=alloy(-310,-610,230,30)
}
// Rolled cathedral glass. Periodic, domain-warped turbulence, pinpricks and caustic seams.
function glass(){
 let n=1024,q=createCanvas(n,n),cx=q.getContext('2d'),im=cx.createImageData(n,n),h=im.data;
 let tab=Float32Array.from({length:65536},(_,i)=>rand(i));
 function noise(x,y,m){
   x*=m;y*=m;let i=floor(x),j=floor(y),a=i&m-1,b=(i+1)&m-1,d=(j&m-1)*256,e=((j+1)&m-1)*256;
   return mix(mix(tab[a+d],tab[b+d],s(0,1,x-i)),mix(tab[a+e],tab[b+e],s(0,1,x-i)),s(0,1,y-j))
 }
 for(let i=0;i<n*n;i++){
   let x=i%n/n,y=floor(i/n)/n,j=i*4,u=x+.053*noise(x,y,8)+.016*noise(x,y,32),v=y+.08*noise(y,x,8)+.011*noise(y,x,64);
   let a=noise(u,v,8)*.48+noise(u,v,16)*.24+noise(u,v,32)*.14+noise(u,v,64)*.08+noise(u,v,128)*.04+noise(x,y,256)*.02;
   let b=137+330*(a-.5)+32*(tab[(i*71)&65535]-.5)+72*pulse(a-.52,.009)-45*pulse(a-.50,.009)+22*sin(a*82);
   h[j]=h[j+1]=h[j+2]=b; h[j+3]=255
 }
 cx.putImageData(im,0,0);return ctx.createPattern(q,'repeat')
}
const texture=glass();
function surface(x,y,scale,a){
 save(x,y,0,scale);c.globalCompositeOperation='overlay';alpha(a);box((-x-1)/scale,(-y-1)/scale,1922/scale,1082/scale,texture);restore()
}
function petal(x,y,w,h,r,f,st=1.5){
 save(x,y,r);let p=wire('M0 0 C'+[-w*.94,-h*.35,-w*.31,-h*.87,0,-h]+' C'+[w*.3,-h*.84,w*.94,-h*.35,0,0]+'Z',f,st);
 draw('M0 0 Q'+[w*.09,-h*.52,0,-h*.9],null,'#ffec9caa',st*.7);restore()
}
function lotus(x,y,size,r=0){
 save(x,y,r,size);for(let i=-3;i<=3;i++)petal(0,0,18,53-abs(i)*4,i*.423,lin(0,0,0,-52,'#57203f','#f66754','#ffe8a6'),1.8);
 bead(0,0,7);restore()
}
function vine(x,y,r,k){
 save(x,y,r,k);foil('M0 0 C-35 -112 101 -128 58 -219 C22 -287 -49 -222 -11 -181 C15 -153 45 -192 21 -205 Q6 -212 5 -194',3);
 for(let i=0;i<6;i++)petal(10+25*sin(i*.79-.64),-38-i*19,14,48,i%2?1.27:-.6,i%2?'#108979':'#225975',1.25);
 lotus(5,-194,.64,.31);restore()
}
function garden(z){
 box(0,0,1920,1080,rad(873,351,1130,'#ffeda1','#f29249','#7d394d','#182340','#050f22'));
 save(960+(z-1)*40,518+(z-1)*62,0,1+.12*z);
 let g=alloy(-500,-600,230,380);
 for(let i=0;i<48;i++){
   save(0,0,TAU*i/48);
   draw('M0 -170 Q-12 -344 0 -1200 L159 -1200 Q36 -410 23 -170Z',i%2?'#37264730':'#fff49616','#482140ac',2);
   draw('M0 -260 Q-80 -470 0 -682 Q80 -470 0 -260Z',i%2?'#03667570':'#36214e55',g,1.3);
   restore()
 }
 for(let i of [267,282,434,448,460,669,690])wire(dot(0,0,i),null,i===448?5:1.55,g);
 for(let i=0;i<24;i++){save(0,0,TAU*i/24);bead(0,-448,9);star(0,-332,12);restore()}
 for(let i=0;i<2;i++){save(0,0,0,i?1:-1,1);for(let j=0;j<4;j++)vine(525+j*101,470-j*137,.61-j*.29,2.4-j*.2);restore()}
 restore()
}

// Cobalt and malachite body. Feather scales follow the turning neck.
const neck='M-121 165 C-239 3 -91 -95 -68 -180 C-40 -280 -103 -307 -77 -398 C-60 -438 1 -438 9 -403 C14 -340 -10 -334 47 -231 C87 -162 242 -8 134 165 Z'
function body(turn){
 let k=lin(-140,-240,111,-300,'#071935','#133576','#047097','#01d2bb','#126381','#102350','#081936');
 let p=wire(neck,k,4);
 save();c.clip(p);
 for(let j=0;j<21;j++){
   let f=j/20, yy=109-f*520, xx=-6+17*sin(f*6)-26*f*f,rr=166-121*s(.03,.72,f)+22*s(.76,1,f);
   for(let i=-6;i<=6;i++){
     let a=(i+(j%2)*.49)*.282+.16*turn+.13*sin(f*9),xx1=xx+rr*sin(a);
     let w=max(2,rr*.294*cos(a)),h=29+20*(1-f);
     let lit=pulse(a-.34,.63),b=pulse(yy+425-(t-.61)*333,46);
     save(xx1,yy,-a*.45-.1*sin(f*8),w/24,h/36);
     let d='M-14 -16 Q-20 1 0 25 Q20 3 14 -16Z';
     draw(d,lin(0,-12,0,23,'#061b43',lit>.63?'#008f98':'#084486',lit>.4?'#0deac0':'#008db9'),ink,1.5);
     draw('M-12 -7 Q-11 10 0 20 Q12 6 12 -7 Q3 9 0 11Z',lit>.55?'#82fbdc':'#25bbcf');
     draw('M-9 -10 Q-6 2 0 8 Q7 -1 9 -10 Q0 -3 -9 -10','#00547c');
     if(j%3===0)dot(0,14,1.8,gold);
     if(b>.003){alpha(b*.9);draw(d,'#ffb33f',opal,1.8);star(0,10,7)}
     restore()
   }
 }
 restore();foil(p,3);
 for(let side of [-1,1]){
  save(0,0,0,side,1);
  wire('M66 -182 C172 -159 256 -52 212 164 L89 202 C140 34 136 -95 66 -182Z',lin(90,-175,189,69,'#123150','#16b799','#102644'),4)
  for(let i=0;i<8;i++){
   save(94+i*8,-155+i*23,-.52+i*.047);
   wire('M0 0 Q98 57 53 187 Q54 108 0 0Z',lin(7,0,84,66,'#138b80','#003e54','#017986','#091b42'),1.8);
   draw('M22 30 Q66 71 59 144',null,'#86ddbb',2);restore()
  }restore()
 }
 let b=pulse(t-1.42,.51);if(b>.01)glow(-18,-425+(t-.61)*333,143,'#ffac34',b*.7)
}
function face(turn){
 let dip=sin(t*2.35)*4+11*pulse(t-1.1,.5),r=.145-.31*turn+.04*sin(t*3.2);
 save(-32-15*turn,-401+dip,r,.85+.15*turn,1);
 // filigree crown with independently trailing vanes
 for(let i=3;i>=-3;i--){
   let a=i*.225+.36+sin(t*3+i*.55)*.046+.115*sin(turn*PI);
   let h=121-abs(i)*7+cos(i*4)*4;
   save(13,-46,a);
   foil('M0 0 Q'+[10+sin(t*3)*6,-h*.5,0,-h],1.6);
   save(0,-h,.07*i);wire('M0 16 C-8 0 -29 -16 0 -35 C29 -19 9 3 0 16Z',lin(-11,-15,14,-10,'#075483','#11f9bd','#07748e'),2);
   ell(0,-15,8,11,'#08154c',gold,1.6);dot(-2,-18,3,opal);restore();restore()
 }
 // mandibles
 wire('M-47 -13 Q-99 4 -135 32 Q-106 25 -63 47 L-39 21Z',alloy(-91,-1,-83,51),2.6);
 wire('M-54 -30 Q-68 -21 -78 -20 Q-129 -11 -140 39 C-113 11 -74 32 -44 9Z',lin(-99,-22,-95,30,opal,'#ebb455','#80432a','#ffd16b'),2.4);
 draw('M-131 22 Q-118 -3 -83 -10',null,opal,2);
 ell(-90,0,8,2.4,'#532924');
 // cheek
 let head='M-78 -17 C-64 -72 -17 -87 28 -68 C83 -44 81 20 48 59 C41 69 44 79 48 94 Q12 83 -12 86 Q-63 63 -79 21 L-64 4Z';
 let p=draw(head,rad(-24,-62,142,'#abffe1','#0edeb6','#017c9d','#073875','#091f46'));
 foil('M-79 21 L-64 4 L-78 -17 C-64 -72 -17 -87 28 -68 C83 -44 81 20 48 59',2.9);
 save();c.clip(p);
 for(let j=0;j<6;j++)for(let i=0;i<10;i++){
   save(-60+i*15+(j%2)*7,-62+j*8+i*i*.26,.08*i);
   draw('M-6 -3 Q-4 4 9 6 L3 0 Q-3 0 -6 -3',j%2?'#00487699':'#bdfec689');restore()
 }
 for(let j=0;j<9;j++){
   save(-2+j*9,67-j*5,-1.2-.08*j);draw('M0 0 Q1 24 15 45 Q-4 24 0 0',j%2?'#47dbd4':'#00537c');restore()
 }
 restore();
 // cream orbital markings
 wire('M-68 -14 Q-26 -51 11 -33 Q37 -20 54 -31 Q39 -7 0 -8 L-55 2 Z',lin(-6,-39,-9,4,opal,'#ccfff0','#5dc9cf'),1.6);
 wire('M-62 7 Q-22 8 12 11 Q25 26 44 17 Q18 64 -30 38 Q-50 30 -62 7Z',lin(6,10,0,44,'#72bfb9',opal,'#e1ba7f'),1.6);
 draw('M-70 2 C-33 -39 -16 -18 44 -12 Q9 -4 1 14 Q-28 37 -70 2',ink);
 for(let i=0;i<7;i++)dot(-27+8*i,29+5*sin(i*.69),2+i%2,'#277775')
 // iris and blink
 let eyeX=-26-5*turn,eyeY=-1;
 save(eyeX,eyeY,.09);
 let lid=1-.99*(pulse(t-1.37,.074)+pulse(t-4.62,.08));
 c.clip(ell(0,0,25,24*lid));
 dot(0,0,20,'#040b1e',gold,1.4);
 dot(0,0,16,rad(-4,1,17,'#ffe792','#e68a13','#843822'));
 for(let i=0;i<29;i++){save(0,0,i*TAU/29);draw('M0 -10 L0 -15',null,i%2?'#ffc458':'#7b3d20',.8);restore()}
 dot(-2+3*sin(turn*PI),-1,10,'#03081b');dot(-6,-7,4.3,'#ffffff');dot(5,6,1.7,opal);
 restore();draw('M-63 -7 Q-38 -37 -5 -21 Q12 -13 27 -17',null,'#fff8d8',1.45);
 for(let i=0;i<5;i++){save(-37+i*16,50+11*sin(.75*i),-.3+.1*i);draw("M-12 0 Q0 32 9 35 Q17 17 10 0",lin(0,0,0,35,"#09215200","#075177","#0aada9"));restore()}flash(eyeX-50+80*t,-6,50,pulse(t-.59,.19));restore()
}
function bird(){
 let turn=s(-.3,1.91)+.122*sin(t*2.75)-.36*s(3.82,5.35);
 save(960,941,0,1+.012*sin(2*t),1+.011*sin(2*t+.25));body(turn);face(turn);restore()
}
// Distinct miniature night skies, mountain ridges and water in the eyespots
function landscape(id,focus){
 let palette=[['#141146','#5442ae','#ff855b'],['#151747','#1264ab','#fb5091'],['#072751','#08a5ad','#ffcd72'],['#221850','#a13074','#ffa264']][id%4];
 let x=focus?0:rand(id*2)*28-14,y=focus?-8:-7-9*rand(id+58);
 save();ell(0,0,35.35,40.35,ink);c.clip(ell(0,0,35,40));
 box(-37,-42,74,84,lin(0,-38,0,12,...palette));
 for(let j=0;j<20;j++)star(rand(id+j*23)*68-34,rand(j*4+id)*36-36,j%3?.55:1.55)
 let radius=focus?11:6+4*rand(id*13);
 glow(x,y,radius*2.35,'#ffb431',.65);
 dot(x,y,radius,rad(x,y,radius,opal,'#ffdfa1','#ffbc50'),opal,.55)
 if(!focus&&id%2)dot(x+3,y-2,radius*.92,palette[1]);
 for(let j=0;j<3;j++){
   let p=new Path2D();p.moveTo(-40,19);
   for(let i=-6;i<=6;i++){
     let h=rand(i*172+j*43+id*233)*14;
     p.lineTo(i*7,6+j*3-h*(.3+abs(i)*.21))
   } p.lineTo(42,19);p.closePath();paint(p,['#815690','#284581','#061735'][j],j===2?ink:'#ffb880',.51)
 }
 box(-40,12,80,30,lin(0,12,0,42,palette[1],'#054477',ink));
 for(let i=0;i<18;i++){
   let dx=rand(id+i)*10-5;box(x+dx-5+i*.14,12.4+i*1.41,12-i*.29,.38,i%2?'#ffcd79':'#ff9677')
 }
 for(let side of [-1,1]){
  save(0,0,0,side,1);
  draw('M4 35 L40 37 L40 1 Q30 12 23 14 L12 30Z',ink);
  for(let i=0;i<5;i++){
   let h=rand(i*83+id+side)*15+5; save(17+i*4,25-i*4,0,.8,h/16);
   draw('M0 -16 L4 -3 L2 -4 L6 1 L-6 1 L-2 -4 L-4 -3Z',ink);restore()
  }restore()
 }
 if(focus){
  for(let i=0;i<128;i++){let px=rand(i*3)*68-34,py=rand(i*45)*28+12;box(px,py,rand(i)*5,.10, i%2?"#22bede":"#132755")}
  for(let i=0;i<5;i++){let px=rand(i)*53-26,py=rand(i*9)*7-17;save(px,py,rand(i)*.83-.45,.45);draw("M-3 -1 Q-1 -1 0 0 Q2 -2 4 -1",null,ink,.31);restore()}
  for(let j=0;j<16;j++){save(0,-8,j*TAU/16);draw('M0 0 Q-3 -7 0 -11 Q3 -7 0 0','#fff2ac66','#ae6537',.18);restore()}
  dot(0,-8,3.8,opal);flash(0,-8,18,pulse(t-5.86,.39))
 }
 restore()
}
function quill(id,focus,bend,lit){
 let bodyG=lin(-90,0,94,0,'#1cc09a','#015668','#001f38','#00626a','#26ce8e');
 let rim=alloy(-67,-89,76,71);
 wire('M0 850 C0 461 -161 84 -73 -63 Q-40 -118 0 -137 Q44 -108 72 -68 C161 64 16 488 0 850Z',bodyG,2.4,rim)
 for(let side of [-1,1]){
   save(0,0,0,side,1);
   for(let j=0;j<30;j++){
     let y=110+j*18,h=y-126-36*sin(j*.13),w=91-65*(j/29)**1.37+3*cos(j*.4+id);
     let d='M0 '+y+' Q'+[w*.88,y-53,w,h]+' Q'+[w*.77,y-40,0,y+18]+'Z';
     draw(d,['#239577','#066b71','#009b91','#0d4765','#05787a'][j%5],ink,1.7)
     draw('M2 '+y+' Q'+[w*.7,y-42,w-1,h+6],null,j%4?'#72dfb3':'#ffd072',j%4?1.15:2.8)
   }
   for(let i=0;i<5;i++){
     let h=-108+i*13;draw('M53 98 Q'+[125+i*2,-25,i*9,h-34],null,i%2?'#9ae9ae':'#08283a',1.8)
   }restore()
 }
 wire('M0 831 Q-9 240 0 78 Q9 240 0 831Z',rim,1)
 save(0,0,bend);
 let e='M0 131 C-10 88 -86 64 -75 -15 C-63 -95 -10 -96 0 -117 C16 -96 72 -85 76 -14 C85 60 17 90 0 131Z';
 wire(e,lin(-9,-115,15,113,'#bb5a32','#ffdc7a','#aa5422','#ffe08d'),3,rim);
 save(0,0,0,.89);wire(e,lin(0,-104,0,109,'#14cca5','#66f9bf','#099b92','#08446b'),2,rim);restore();
 for(let i=0;i<24;i++){let a=TAU*i/24;draw('M'+[51*sin(a),66*cos(a)]+'L'+[62*sin(a),80*cos(a)],null,'#065969',1.9)}
 wire(ell(0,0,54,69),lin(-43,-30,42,33,'#48368b','#090f37','#0f3989'),3,rim)
 wire(ell(0,0,39,47),ink,1.9,rim)
 for(let i=0;i<20;i++){let a=TAU*i/20;dot(46*sin(a),57*cos(a),i%5?1.7:3.3,opal)}
 landscape(id,focus);bead(0,86,6);star(0,-89,10);
 if(lit>.005){glow(0,0,126,'#ffb33a',lit*.54);flash(34,-47,53,lit)}
 restore()
}
function poses(){
 let arr=[];
 for(let j=0;j<3;j++){
   let n=[21,16,11][j],R=[858,651,453][j];
   for(let i=0;i<n;i++){
     let id=j*40+i, u=i/(n-1)*2-1,side=u<0?-1:1,open=1.48+.38*j+.29*abs(u)+.085*rand(id);
     let f=s(open,open+2.01), age=t-open-1.99;
     let shake=sin(age*10)*exp(-max(0,age)*4)*s(-.45,0,age),a=u*1.593+(1-f)*side*(1.93-abs(u)*1.51)+side*shake*.057+.007*sin(t*4+id);
     let r=R*(.88+.12*f)+5*sin(t*3+id*4)+shake*24;
     let x=960+1.062*r*sin(a),y=1002-r*cos(a);
     let bend=.12*shake+.032*sin(t*5+id*7),k=[.811,.798,.77][j],l=r/843;
     let focus=j===0&&i===14;
     arr.push({x,y,a,k,l,id,focus,bend,lit:pulse(t-3.57-j*.38-u*.61,.135),j})
   }
 }return arr
}
function avian(){
 let arr=poses(),target=arr.find(q=>q.focus);
 let {x,y,a,l,k,bend}=target;
 let tx=x+8*(sin(a)*l*cos(bend)+cos(a)*k*sin(bend)),ty=y-8*(cos(a)*l*cos(bend)-sin(a)*k*sin(bend));
 let pull=1-s(.84,3.68),move=s(4.63,6.99),roll=-(a+bend)*s(4.91,7.33);
 let z=1+1.72*pull+.12*sin(t*1.6)*(1-s(.7,3));
 z*=exp(5.18*s(4.99,8.64));
 if(t>4.63)move=1-(1-move)/z;let cx=mix(960-92*(1-s(.65,3.5)),tx,move),cy=mix(540-9*pull,ty,move);
 if(z<24)garden(1+1.75*pull);else box(0,0,1920,1080,ink)
 save(960,540,roll,z);c.translate(-cx,-cy);
 for(let q of arr){
   if(z>24&&!q.focus)continue;
   if(t<1.46)break;
   if(t>5.9&&!q.focus){let dx=q.x-cx,dy=q.y-cy;let d=clamp((dx*sin(q.a)-dy*cos(q.a))/(q.l*840));if(Math.hypot(dx-840*d*q.l*sin(q.a),dy+840*d*q.l*cos(q.a))>1120/z+165)continue}
   save(q.x,q.y,q.a,q.k,q.l);quill(q.id,q.focus,q.bend,q.lit);restore()
 }
 if(z<8){
   glow(925,512,391,'#ffb04c',.12);
   bird()
 }
 restore()
 let g=1-s(6.32,7.7);
 if(g>0){save(960,540,roll,z*.665);c.translate(-cx/.665,-cy/.665);c.globalCompositeOperation="overlay";alpha(.65*g);box(cx/.665-1760/z,cy/.665-1760/z,3520/z,3520/z,texture);restore()}
 return {x:960+z*((tx-cx)*cos(roll)-(ty-cy)*sin(roll)),y:540+z*((tx-cx)*sin(roll)+(ty-cy)*cos(roll)),z,ratio:k/l}
}
// Spherical vault, outward normal given by inclination b, azimuth a.
// The camera changes height, attitude and lateral offset inside the shell.
function cathedral(){
 let fly=s(7.46,10.94),sweep=1-fly, roll=.84*sweep+.15*sin(t*1.35)*sweep-.042*(t-11),
   pitch=-.39*sweep,offset=-.25*sweep+.02*sin(2*t),
   focal=809+470*sweep,height=.68-.86*sweep;
 function P(a,b,r=1){
  let x=sin(a)*sin(b)*r-offset,y=-cos(a)*sin(b)*r,z=cos(b)*r+height;
  let yy=y*cos(pitch)-z*sin(pitch),d=max(.11,z*cos(pitch)+y*sin(pitch));
  return [960+focal*(x*cos(roll)-yy*sin(roll))/d,540+focal*(yy*cos(roll)+x*sin(roll))/d]
 }
 function poly(list){let p=new Path2D();list.forEach(([x,y],j)=>j?p.lineTo(x,y):p.moveTo(x,y));return p}
 function series(n,fn){return Array.from({length:n+1},(_,i)=>fn(i/n))}
 function ring(b,r=1){return poly(series(168,u=>P(u*TAU,b,r)))}
 const N=23,h=TAU/N, dawn=s(9.55,11.06), gather=s(10.49,12.76),[sx,sy]=P(0,0);
 let g=alloy(120,74,1640,900);
 box(0,0,1920,1080,rad(sx,sy,1402,'#ffd979','#ba6449','#63304b','#171639','#071429'));
 let colors=['#ffc265','#f78346','#be544f','#953868','#673075','#324c96','#186c92','#16808a','#087264','#153961','#10253c','#431d40'];
 for(let i=0;i<N;i++){
  let a=h*i;
  for(let j=0;j<12;j++){
   let b=.125+j*.135;
   let A=P(a,b),B=P(a+h,b+.135);
   let col=lin(...A,...B,colors[j],colors[min(j+2,11)],colors[j]);
   let p=poly([...series(5,u=>P(a+h*u,b)),...series(5,u=>P(a+h*(1-u),b+.135))]);p.closePath();
   paint(p,col,ink,3.8);
   let d=poly([P(a,b),P(a+h*.5,b+.135),P(a+h,b),P(a+h*.5,b+.066)]);
   paint(d,(i+j)%2?'#ffffff2c':'#10063147',ink,1.8)
  }
 }
 for(let b of [.126,.169,.397,.668,.708,1.069,1.203,1.474,1.52])wire(ring(b),null,2.1,g);
 for(let i=0;i<N;i++){
   let a=h*(i+.5);
   function leaf(b,extent,width,dye){
    let p=poly(series(44,u=>P(a+h*width*sin(TAU*u),b+extent*(1-cos(u*TAU))*.5)));
    wire(p,dye,1.95,g)
   }
   leaf(.174,.43,.276,lin(...P(a,.17),...P(a,.61),'#ffdf78','#ff9952','#a6395d'));
   leaf(.306,.221,.142,'#7c1644');
   leaf(.689,.764,.412,lin(...P(a,.689),...P(a,1.45),'#12183f','#024768','#0b907a','#062340'));
   for(let j of [-1,1]){
    let p=poly(series(32,u=>P(a+j*h*.34*sin(u*PI*1.8),.77+.64*u)));
    wire(p,null,2,g)
   }
   for(let j=0;j<8;j++){
    let b=.837+j*.077,k=j%2?1:-1;
    let p=poly(series(20,u=>P(a+h*k*(.16*(1-cos(u*TAU))+.09*sin(u*TAU)),b+.052*(1-cos(u*TAU))-.031*sin(TAU*u))));
    wire(p,j%2?'#159779':'#58ae81',1.25,g)
    wire(poly(series(8,u=>P(a+h*k*.32*u,b+.104*u))),null,1.26,g)
   }
   for(let j of [-1,1]){
    let p=poly(series(52,u=>P(a+j*h*(.13+.3*(1-u)*cos(u*TAU*1.52)),.768+.13*(1-u)*sin(u*TAU*1.52))));
    wire(p,null,2.1,g); bead(...P(a+j*h*.13,.768),5)
   }
   bead(...P(a,.688),7);star(...P(a,.413),10);
   let [x,y]=P(a,1.096,.95),[u,v]=P(a,1.17,.95);
   save(x,y,Math.atan2(y-v,x-u)+PI/2,min(3.2,Math.hypot(u-x,v-y)/64));
   lotus(0,0,1.41);restore()
 }
 for(let j=0;j<210;j++){
   let p=P(rand(j)*TAU,.2+rand(j*3)*1.3);
   star(...p,1.4+rand(j*6)*6,.53+.4*sin(j+3*t))
 }
 // Structural ribs float in front of the glazing
 for(let b of [1.32,1.36,1.49]){
   wire(ring(b,.81),null,6,g)
 }
 for(let i=0;i<N;i++){
   let a=h*i;
   wire(poly(series(35,u=>P(a,.15+u*1.59,.945))),null,5.25,g);
   let p=poly(series(36,u=>P(a+h*u,1.44-.275*pow(sin(PI*u),.6),.82)));
   wire(p,null,5,g);
   bead(...P(a+h*.5,1.165,.82),9)
 }
 dot(sx,sy,63+35*sweep,'#fffada');
 glow(sx,sy,555,'#ffb441',.77);
 for(let i=0;i<34;i++){
   let a=rand(i)*TAU+t*(.054+rand(i+9)*.08),w=.002+.047*rand(5*i+2);
   save(sx,sy,a);c.globalCompositeOperation='lighter';alpha((.025+.085*rand(i+8))*(1+dawn));
   draw('M-16 0 L'+[-1450*w,-1450,1450*w,-1450,16,0],lin(0,0,0,-1330,'#ffda88','#ffd48500'));restore()
 }
 // Dimming of the nave leaves the illuminated leads in relief.
 box(0,0,1920,1080,'rgba(2,9,32,'+(.805*gather)+')');
 let F=alloy(560,0,1450,822);
 for(let i=0;i<N;i++){
   let a=(i-(N-1)/2)*h, dest=(i-11)*.158;
   let m=s(10.42+.37*abs(i-11)/11,12.41+.34*abs(i-11)/11);
   let sway=sin(i*1.57+t*2)*.009;
   function trace(u,width,len,layer){
     let b=.172+1.32*len*u;
     let [x,y]=P(a+width*h*.378*sin(u*PI),b,.9);
     let aa=dest+sway+width*(.046+.041*u)*sin(u*PI)+.17*width*(1-u)**3;
     let radius=69+792*len*u;
     let X=960+1.083*sin(aa)*radius,Y=963-cos(aa)*radius;
     return [mix(x,X,m),mix(y,Y,m)-76*sin(PI*m)*sin(PI*u)]
   }
   for(let j=0;j<2;j++){
    let len=j?.769:1,k=j?.68:1;
    let p=poly([...series(42,u=>trace(u,k,len)),...series(42,u=>trace(1-u,-k,len))]);
    let col=lin(...trace(0,0,len),...trace(1,0,len),'#012950','#008883','#023e59','#03957a');
    if(m){save();alpha(.96*m);paint(p,col);restore()}
    wire(p,null,2+1.7*m,F);
    if(j===0)wire(poly(series(40,u=>trace(u,0,1))),null,1.6,F);
    let [x,y]=trace(.91,0,len),[x1,y1]=trace(.85,0,len);
    save(x,y,Math.atan2(y-y1,x-x1)+PI/2,k*(.61+.39*m));
    wire('M0 64 Q-76 -6 0 -68 Q76 -6 0 64Z',j?'#104965':'#291445',3,F);
    ell(0,-6,24,32,'#061331',gold,2.1);
    ell(0,-6,15,21,lin(-12,-16,13,13,'#fff6b8','#ffab49','#d66b27'));
    star(0,-6,12);
    if(m>0){
     alpha(m);for(let q=0;q<7;q++)for(let side of [-1,1]){
       let y=64+q*19;draw('M0 '+(y+59)+' Q'+[side*30,y+39,side*(36-q*1.85),y],null,gold,2)
     }
    }
    restore();flash(x,y,45,pulse(t-11.56-.076*i,.108));
   }
 }
 // The central gold reflection condenses into the same peacock profile.
 let awake=s(11.25,12.72);
 if(awake>0){
   save(960,931+80*(1-awake),0,.87+.13*awake);alpha(awake);
   glow(-38,-402,397,'#ff9b27',.89);
   let bodyPath='M-121 165 C-239 3 -91 -95 -68 -180 Q-39 -271 -105 -360 L-124 -386 L-177 -365 Q-158 -417 -121 -422 C-72 -523 53 -463 22 -381 C-8 -341 2 -307 47 -231 C87 -162 242 -8 134 165 Z';
   let p=wire(bodyPath,lin(-151,-160,99,-204,'#feab39','#fff7ad','#ffe18b','#ca7325','#ffda7c'),5,F);
   save();c.clip(p);
   for(let j=0;j<20;j++){
     let y=-321+j*23;
     draw('M-158 '+y+' Q-7 '+(y+221)+' 166 '+(y-12),null,'#83371780',2)
   }
   draw('M-130 -394 Q-56 -471 8 -419 Q-57 -430 -78 -366Z','#88401e')
   bead(-77,-412,16,ink);dot(-79,-416,4,opal);
   restore()
   for(let i=-3;i<=3;i++){
     save(-39,-450,.33+i*.213+.033*sin(t*3+i));foil('M0 0 Q11 -44 0 -110',3);
     petal(0,-90,26,47,0,opal,2.3);restore()
   }
   for(let j of [-1,1]){
    save(0,0,0,j,1);
    wire('M72 -179 Q260 -126 204 171 L95 187 Q166 29 72 -179Z','#0a2b47',5,F)
    for(let i=0;i<6;i++)petal(108+i*11,-137+i*34,29,148,2.68,'#b97d31',2);
    restore()
   }
   flash(-77,-412,121,pulse(t-13.07,.27));restore()
 }
 surface(-t*8,0,.745,.58)
}

function frame(sec){
 t=sec;clear();
 if(t<8.19){
  let p=avian();
  if(t>7.23){
   let r=p.z*10.1*s(7.23,7.99);
   save();c.clip(ell(p.x,p.y,r*.811,r));cathedral();restore();
   ell(p.x,p.y,r*.811,r,null,opal,1+11*s(7.23,7.76))
  }
 }else cathedral()
 for(let j=0;j<105;j++){
  let a=rand(17*j),b=rand(51*j),x=(a*2112+t*(j%3-1)*21+1911)%2112-96,y=(b*1296-t*(14+38*a)+1296)%1296-108;
  let f=pulse(sin(t*1.14+j),.27);
  if(f>.06)star(x,y,(2+b*7)*f,f*.9)
 }
 box(0,0,1920,1080,rad(960,533,1190,'#00031a00','#00031a00','#00031960'))
}
async function render(){
 const {once}=require('events');
 let filename=file('The-Peacock-Vault.mp4')
 if(fs.existsSync(filename))throw new Error('Output already exists');
 let encoder=spawn(ff,['-hide_banner','-loglevel','error','-nostdin','-filter_threads','1','-f','rawvideo','-pix_fmt','rgba','-video_size',W+'x'+H,'-framerate','60','-i','pipe:0','-f','s16le','-ar','48000','-ac','2','-i',file('score.s16'),'-vf','scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv','-c:v','libx264','-preset','veryfast','-threads:v','3','-crf','16','-maxrate','78M','-bufsize','90M','-g','120','-af','volume=-17.2dB','-c:a','aac','-b:a','192k','-movflags','+faststart',filename],{stdio:['pipe','ignore','inherit'],windowsHide:true})
 let done=once(encoder,'close'), start=Date.now();
 for(let i=0;i<60*duration;i++){
   frame(i/60);
   if(!encoder.stdin.write(can.data()))await once(encoder.stdin,'drain')
   if(i%30===0)console.log(i+1,'/',60*duration,Math.round((Date.now()-start)/1000),'seconds');
 }
 encoder.stdin.end();let [code]=await done;if(code)throw new Error('ffmpeg '+code)
 console.log('Finished',filename)
}
if(live)render().catch(e=>{console.error(e);process.exitCode=1});
else for(let a of process.argv.slice(3)){console.time(a);frame(+a);fs.writeFileSync(file('p'+a+'.jpg'),can.encodeSync('jpeg',94));console.timeEnd(a)}
