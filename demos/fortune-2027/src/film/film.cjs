// Window cards are typeset at output resolution; no temporal filtering.
const fs=require('node:fs'),path=require('node:path'),{performance:perf}=require('node:perf_hooks'),{spawn}=require('node:child_process')
process.chdir(__dirname)
const {createCanvas,loadImage,GlobalFonts,Path2D}=require('@napi-rs/canvas')
const ff=process.env.FFMPEG||'ffmpeg'
const {sin,cos,PI:pi}=Math,tau=2*pi
const deck=fs.readFileSync('deck.txt','utf8').trim().split(/\r?\n/).map(x=>x.split('|'))
const map=require('./deck-order.json').slots
if(new Set(deck.map(t=>t.join(' '))).size!=105 || map.some((v,i)=>v.start!==45+i*3||v.end!==47+i*3)||new Set(map.map(v=>v.id)).size!==105)throw Error('deck')
for (let [n,file] of Object.entries({Fortune:'georgiab.ttf',Roman:'ANTQUAB.TTF',Sign:'FRAMDCN.TTF'})){
 if(!GlobalFonts.registerFromPath(path.join(process.env.FORTUNE_FONTS||'C:/Windows/Fonts',file),n))throw Error(file)
}
const W=1920,H=1080,scale=W/1672
const cv=createCanvas(W,H), c=cv.getContext('2d')
const ease=x=>{x=Math.max(0,Math.min(x,1));return x*x*(3-2*x)}
let art,back,staticPlate,rig,dust=[],ref={}
function stop(g,colors){colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function gold(y,h){return stop(c.createLinearGradient(0,y,0,y+h),['#98501c','#ffdb81','#fff0ad','#b56a20','#f8c46d','#fff4ba','#c37c34'])}
function pathD(str,fill,stroke,w=1){let p=new Path2D(str);if(fill){c.fillStyle=fill;c.fill(p)}if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke(p)}}
function glow(x,y,r,col,a){
 c.save();c.globalCompositeOperation='screen';c.globalAlpha=a
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col+'00')
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore()
}
function orbit(x,y,r,col,w=1){c.beginPath();c.arc(x,y,r,0,tau);c.lineWidth=w;c.strokeStyle=col;c.stroke()}
function spark(x,y,r,col,t=0){
 c.save();c.translate(x,y);c.rotate(t);c.scale(r,r)
 pathD('M0 -1Q.07 -.08 .85 0Q.07 .09 0 1Q-.07 .09 -.85 0Q-.07 -.08 0 -1',col);c.restore()
}
function star(x,y,r,col,rot=0){
 c.save();c.translate(x,y);c.rotate(rot)
 for(let j=0;j<8;j++){
    const h=r*(j%2?.65:1)
    pathD('M0 0 L'+(-.134*r)+' '+(-.161*r)+' L0 '+(-h)+' L'+(.134*r)+' '+(-.161*r)+' Z',col)
    pathD('M0 0 L0 '+(-h)+' L'+(.134*r)+' '+(-.161*r)+' Z','#9c511b')
    c.rotate(pi/4)
 }
 c.restore()
}
function aperture(){
 let p=new Path2D('M183 145 L210 119 H1124 L1151 146 V430 L1126 456 H208 L183 431 Z')
 c.clip(p)
}
function composeBack(){
 c.save();aperture()
 let g=stop(c.createRadialGradient(667,262,34,667,286,530),['#0d4860','#09344f','#0a203d','#040e25'])
 c.fillStyle=g;c.fillRect(174,100,1000,390)
 // Guilloché lattice and brass print
 for(let j=-20;j<90;j++){
    c.strokeStyle='#c398621f';c.lineWidth=.9
    for(let d of [-1,1]){c.beginPath();c.moveTo(185+j*20,112);c.lineTo(185+j*20+342*d,454);c.stroke()}
 }
 for(let w of [0,5,14]){
    c.strokeStyle=w===5?'#b88547':'#f3c97c';c.lineWidth=w===0?2.8:1.2
    c.beginPath();c.roundRect(195+w,129+w,944-2*w,316-2*w,25);c.stroke()
 }
 for(let i=0;i<4;i++){
    c.save();c.translate(i%2?1121:213,i>1?427:147);c.scale(i%2?-1:1,i>1?-1:1)
    pathD('M0 101 Q37 75 13 40 Q18 66 40 51 C66 30 33 12 30 32 C27 47 43 41 39 34 M0 54 Q2 9 43 11 C83 11 76 41 107 3 M58 0 Q91 55 145 6',null,'#dca95e',2.8)
    star(15,13,16,gold(-5,31));star(72,40,9,'#ffec9a');c.restore()
 }
 for(let i=0;i<120;i++){
    let x=233+((i*97.37)%860),y=162+((i*319.8)%251)
    if(Math.abs(x-667)<220 && Math.abs(y-283)<92)continue
    spark(x,y,1+(i%6)*.8,'#f1cc86')
 }
 for(let side of [-1,1]){
    c.save();c.translate(667+side*318,287)
    for(let r of [57,62,81])orbit(0,0,r,'#c9974e',r==62?2:.9)
    for(let j=0;j<48;j++){
        c.rotate(tau/48)
        c.fillStyle='#edb962';c.fillRect(-.85,66,1.7,j%4?5:12)
    }
    if(side<0){
        pathD('M 23 -39 A 45 45 0 1 0 23 39 A 43 43 0 0 1 23 -39',gold(-41,83))
        star(22,-6,16,'#ffe9a1')
    }else{
        for(let j=0;j<16;j++){c.rotate(tau/16);pathD('M-3 27 L0 49 L3 27 Z','#e0a752')}
        orbit(0,0,24,'#edc576',2.8);star(0,0,22,'#fff2bd',pi/8)
    }
    c.restore()
 }
 for(let y of [187,393]){
   for(let d of [-1,1]){
      c.fillStyle=gold(y-1,4);c.fillRect(667+d*35,y,136*d,2);spark(667+d*182,y,7,'#f9d27f')
   }
   star(667,y,27,'#f8ce77')
 }
 c.font='bold 171px Roman';c.textAlign='center';c.textBaseline='alphabetic'
 c.shadowColor='#03081f';c.shadowBlur=6;c.shadowOffsetY=6;c.lineWidth=7;c.strokeStyle='#542813';c.strokeText('2027',667,347)
 c.shadowBlur=0;c.shadowOffsetY=0;c.strokeStyle='#ffeca3';c.lineWidth=2;c.strokeText('2027',667,347)
 c.fillStyle=gold(225,126);c.fillText('2027',667,347)
 c.restore()
}
let size,stretch
function measure(){
 c.font='bold 80px Fortune'
 const lines=deck.flat(),w=lines.map(t=>c.measureText(t).width),max=Math.max(...w)
 size=Math.floor(Math.min(81,80*889/max/.83));stretch=Math.min(1,889*80/max/size)
 console.log('Longest:',lines[w.indexOf(max)],size,stretch,'phone em',size*360/1672)
}
function print(id){
 const lines=deck[id-1]
 c.save();c.translate(667,268)
 c.scale(stretch,1);c.textAlign='center';c.textBaseline='alphabetic'
 c.font='bold '+size+'px Fortune';c.fillStyle='#29171a'
 let y= size*.322-(lines.length-1)*size*.602
 for(let l of lines){
   c.shadowColor='#fff7c0';c.shadowOffsetY=1.5;c.fillText(l,0,y);y+=size*1.204
 }
 c.restore()
}
function marquee(f){
 let v=ease((f-3)/8)*(1-ease((f-345)/14))
 c.save()
 c.font='55px Sign';c.textAlign='center';c.textBaseline='alphabetic'
 let str='PAUSE FOR YOUR 2027'
 let w=c.measureText(str).width
 c.translate(684,575);c.scale(490/w,1)
 c.fillStyle='#a9884b';c.fillText(str,0,0)
 if(v>0){c.globalAlpha=v;c.fillStyle='#ffefa6';c.shadowColor='#ffad45';c.shadowBlur=v*(12+v*3)
 c.fillText(str,0,0);c.shadowBlur=v*4;c.fillStyle='#fff7cc';c.fillText(str,0,0)}c.restore()
 glow(680,553,180,'#ffb05c',.075*v)
}
function cog(x,y,r,angle){
 c.save();c.translate(x,y)
 // A matched pair on a fixed backplate. Both gears have 2px pitch radius per tooth.
 let R=r===70?56:28,n=R/2,step=tau/n
 let steel=stop(c.createLinearGradient(-R,-R,R*.62,R),['#773608','#fee096','#d88d31','#ffe8a6','#a25411','#74320c','#fcae46','#9d4c07'])
 let shade=stop(c.createLinearGradient(0,-R,0,R),['#d38528','#8d4006','#592202','#bb7929','#49200a'])
 let back=stop(c.createRadialGradient(0,-20,1,0,0,r),['#6a310e','#2f1709','#160c07','#170c07'])
 function circle(radius,fill){c.beginPath();c.arc(0,0,radius,0,tau);c.fillStyle=fill;c.fill()}
 if(angle===null){
    circle(r+1,'#291508')
    circle(r-1,back)
    orbit(0,0,r-3,shade,2)
    for(let i=0;i<3;i++){c.fillStyle='#77461f55';c.fillRect(-r*.76,(-.53+i*.54)*r,1.58*r,3)}
    c.restore();return
 }
 let p=new Path2D()
 for(let j=0;j<n;j++){
   for(let [a,dr] of [[-.5,-3],[-.27,-3],[-.175,3],[.175,3],[.27,-3],[.5,-3]]){
     let t=step*(j+a)+angle
     let xx=(R+dr)*cos(t),yy=(R+dr)*sin(t)
     if(j===0&&a===-.5)p.moveTo(xx,yy);else p.lineTo(xx,yy)
   }
 }
 p.closePath()
 p.arc(0,0,R-9,0,tau,true)
 for(let depth of [6,4,0]){
   c.save();c.translate(0,depth);c.fillStyle=depth===0?steel:depth===4?shade:'#140b04'
   c.strokeStyle=depth?'#271202':'#f1bc64';c.lineWidth=.85;c.fill(p,'evenodd');c.stroke(p)
   for(let i=0;i<6;i++){
      c.save();c.rotate(angle+i*pi/3);c.beginPath();c.roundRect(0,-R*.072,R-7,R*.144,1)
      c.fill();c.strokeStyle=depth?'#271202':'#bd761b';c.stroke();c.restore()
   }
   c.restore()
 }
 orbit(0,0,R-7,'#ffec9e',1)
 circle(R*.36,shade);circle(R*.315,steel);orbit(0,0,R*.25,'#4e2002',2)
 circle(R*.2,shade);circle(R*.154,steel)
 c.rotate(angle);c.fillStyle='#371801';c.fillRect(-R*.112,-1.2,R*.22,2.4)
 c.restore()
}
// Physical ratchets at the two brass edges. Cam lift happens clear of the type.
function edge(f){
 const t=f/30
 const wrap=ease((f-90)/270)
 let drive=f<45?ease((f-39)/6)*.5:[.62,1,.25][f%3]
 drive*=1-ease((f-357)/3)
 for(const d of [-1,1]){
    c.save();c.translate(d<0?182:1152,281);c.scale(-d,1)
    c.translate(0,drive*7)
    // flexed stack shows a sweeping highlight in the feeder
    c.save();c.beginPath();c.rect(-12,-130,15,267);c.clip()
    for(let i=0;i<5;i++){
       let x=-6+2*i+drive*(2+i*.33),h=104-i*12
       let g=stop(c.createLinearGradient(x-1,0,x+3.1,0),['#502603','#efce8e','#fff4c4','#9c5e22'])
       pathD('M'+(x-1)+' -126 q'+(1+drive*i)+' 115 0 250h2 q'+(3+drive*i)+' -115 0 -250Z',g)
    }
    c.restore()
    for(let yy of [-91,96]){
       c.save();c.translate(-12,yy)
       c.rotate(d*(drive-.5)*.24)
       c.shadowColor='#220800aa';c.shadowBlur=5;c.shadowOffsetY=3
       pathD('M-7 -16 L9 -12 Q25 -6 22 3 Q23 10 5 14 L-9 12 Z',gold(-14,28),'#77420f',1)
       c.shadowBlur=0;c.shadowOffsetY=0
       orbit(1,0,6,'#70421b',3)
       orbit(1,0,4,'#ffe5ac',1)
       c.rotate(t*2+(8*pi-24)*wrap);c.fillStyle='#5b290c';c.fillRect(-2,-1,7,2)
       c.restore()
    }
    c.restore()
 }
}
let artistFrames,meta,props,swallows=new Map()
function velvetCurtain(){
 // Behind the actress only. The brass trim, the card edge, and the glass of
 // the original cabinet are still physical foreground occluders.
 const roi=new Path2D('M1215 -3H1607L1593 176L1592 482L1589 816L1468 816 Q1380 749 1290 729 Q1203 698 1114 686L1116 644Q1122 637 1124 629L1127 559Q1131 531 1149 510L1167 497Q1190 490 1194 458L1200 425L1209 380L1215 352L1220 313V211L1213 165L1213 114L1199 86L1176 66Z')
 c.save();c.clip(roi)
 c.fillStyle='#28060e';c.fillRect(1071,0,550,850)
 // The same fabric, between the legs of the original cabinet.
 for(let i=0;i<9;i++){
   c.save();c.translate(1101+i*64,280)
   if(i%2)c.scale(-1,1)
   for(let j=0;j<8;j++){
      c.save();c.translate(0,-242+j*89);c.scale(1,j%2?-1:1)
      c.drawImage(art,538,632,61,64,-32.2,-44.7,64.4,89.4);c.restore()
   }
   c.restore()
 }
 for(let i=0;i<11;i++){
   c.save();c.translate(1062+i*57,320);c.rotate(-.08*sin(i*1.14))
   c.fillStyle=stop(c.createLinearGradient(-40,0,40,0),['#23021100','#370313a1','#2707104c','#0c0611de','#090210ef','#10020800']);c.fillRect(-40,-400,80,900)
   c.restore()
 }
 c.fillStyle=stop(c.createLinearGradient(0,-10,0,824),['#1606107c','#2b060875','#12020a70','#14030a90'])
 c.fillRect(1030,-5,620,842)
 c.restore()
}
function cardTray(f){
 c.save();c.translate(934,760);c.rotate(.052)
 c.shadowColor='#210304e0';c.shadowBlur=6;c.shadowOffsetX=4;c.shadowOffsetY=6
 const rect=(x,y,w,h,r,col,stroke,lw=1)=>{
   c.beginPath();c.roundRect(x,y,w,h,r)
   if(col){c.fillStyle=col;c.fill()}
   if(stroke){c.lineWidth=lw;c.strokeStyle=stroke;c.stroke()}
 }
 rect(-68,-90,136,180,7,'#4c1a14','#75370d',1.8)
 c.shadowBlur=0;c.shadowOffsetX=c.shadowOffsetY=0
 rect(-67,-90,134,178,7,gold(-85,179),'#361306')
 rect(-62,-85,124,170,7,'#200919','#c9944d',1.8)
 rect(-57,-80,114,160,6,'#081220','#a4653c',1)
 for(let i=0;i<2;i++)for(let j of [-1,1]){
    let x=j*49,y=i?69:-69
    orbit(x,y,3,'#cf954a',2)
    c.fillStyle='#341808';c.fillRect(x-2,y-.5,4,.9)
 }
 const awake=ease((f-43)/13)*(1-ease((f-277)/12))
 c.save();c.rotate(f*tau/120)
 for(let j=0;j<24;j++){
    c.rotate(pi/12)
    pathD('M -1 -26 L 0 -'+(j%3===0?45:33)+' L1 -26Z','#f8c46d')
 }
 orbit(0,0,34,'#c98245',1.4);orbit(0,0,27,'#f1bd61',1)
 star(0,0,23,gold(-21,42))
 c.restore()
 const beat=.5+.5*sin(f*tau/36)
 glow(0,0,52,'#ffb63d',awake*(.63+.23*beat));spark(0,0,9,'#ffefb5')
 c.restore()
}
function glint(f){
 const hero=props[f]
 let x=hero.C[0],y=hero.C[1]
 const rise=Math.exp(-(((f-154)/7.6)**2)),wink=Math.exp(-(((f-181)/4)**2))
 if(rise>.003||wink>.003){
    glow(x,y,69,'#ffcf76',.65*rise+.29*wink)
    glow(x,y,30,'#ffd267',.61*rise+.31*wink)
    spark(x,y,rise*28+wink*17,'#ffffe8',.24+f/68)
 }
 const tap=Math.exp(-(((f-46)/3.2)**2))
 glow(933,761,125,'#ffc251',tap*.41)
}
async function acting(f){
 const cached=(f<90||f>=343)?f:69+(f-69)%21
 const birdFrame=f>=343?cached:Math.min(cached,89)
 if(!swallows.has(birdFrame)){
    const r=await loadImage((f>=343?'../return/rig':'../stage/rig')+String(birdFrame).padStart(3,'0')+'.png')
    let b=createCanvas(222,170)
    b.getContext('2d').drawImage(r,10,14,222,170,0,0,222,170)
    swallows.set(birdFrame,b)
 }
 c.save();c.shadowColor='#210a03a8';c.shadowBlur=7;c.shadowOffsetX=2;c.shadowOffsetY=7
 c.drawImage(swallows.get(birdFrame),208.333,491.667,185,141.667);c.restore()
 glow(300,563,65,'#ffc549',.085)
 c.save()
 const [x0,y0,x1,y1]=meta.roi
 const performer=await loadImage(artistFrames+'/lady'+String(f).padStart(3,'0')+'.png')
 c.clip(new Path2D('M782 -5H1608L1599 173 1594 243 1591 438 1591 819 1510 822 1460 856 923 858 899 850 881 835 855 835 820 848 790 854H780Z'))
 c.imageSmoothingQuality='high'
 if(!meta.deck)cardTray(f)
 c.shadowColor='#24060374';c.shadowBlur=13;c.shadowOffsetX=4;c.shadowOffsetY=10
 c.drawImage(performer,x0,y0,x1-x0,y1-y0)
 c.restore()
 // Thin brass lining between the dark curtain and the right column.
 c.save()
 const g=stop(c.createLinearGradient(1587,0,1599,0),['#3b1c0c','#956339','#f7bc6c','#713717','#3e1f15'])
 pathD('M1605 0L1610 0L1600 162L1596 355L1594 817L1588 817L1590 355L1596 162Z',g)
 c.restore()
 glint(f)
 glow(1628,239,125,'#ffbd73',.19+.075*cos(f*tau/90))
 glow(1625,473,150,'#ff9137',.18+.08*sin(f*tau/72))
}
function motion(f){
 let t=f/30
 let phase=f<45?f*.021+.214*ease((f-25)/20):45*.021+.214+Math.floor((f-45)/3)*.131+[0,.085,.12][(f-45)%3]
 // Advance the large wheel by 2.5 turns. Both wheels have half-turn symmetry.
 const wrap=ease((f-90)/270),outgoing=ease((f-339)/21)
 phase+=(5*pi-(45*.021+.214+105*.131))*wrap
 const rollers=phase*45+(708-5*pi*45)*wrap
 cog(258,710,70,null);cog(327,760,40,null)
 cog(258,710,70,-phase+.63)
 cog(327,760,40,2*phase+.63+pi/14)
 // drive rollers on either side advance a notch at each deal
 for(let x of [128,1205]){
    c.save();c.translate(x,296)
    c.beginPath();c.roundRect(-9,-47,18,94,5);c.clip()
    c.globalCompositeOperation='overlay'
    for(let i=-12;i<=12;i++){
      c.fillStyle='#fae1a3';c.fillRect(-10,i*6+(rollers%6),20,1.7)
      c.fillStyle='#25120c';c.fillRect(-10,i*6+(rollers%6)+2,20,1.4)
    }
    c.restore()
    glow(x,300,80,'#ffd978',f<45?.06:.06+.19*(1-(f%3)/2)*(1-outgoing))
 }
 for(let x of [41,1645]) for(let i=0;i<5;i++){
    let y=[28,174,322,478,631][i]
    let a=.095+.35*Math.pow(.5+.5*cos(t*5-i*1.2+(9*tau-60)*wrap),4)
    glow(x,y,124,'#ffab47',a)
    glow(x,y,65,'#fff6b8',a)
 }
 for(let [x,y,a] of [[426,465,.7],[860,102,.4],[1278,309,.6],[834,891,.9]]){
   let d=Math.pow(.5+.5*cos(t*3.4+x*.042+(6*tau-40.8)*wrap),14)*a
   glow(x,y,48,'#ffc061',d*.57)
   spark(x,y,22*d,'#fff7dd',t*.34+(pi-12*.34)*wrap)
 }
 // slow drift of dust in front of the side lights
 for(let i=0;i<85;i++){
    const dustClock=t-(f>=350?12:0), alpha=(1-ease((f-330)/20))+ease((f-350)/10)
    let x=83+((i*475.59)%1517)+4*sin(dustClock*1.7+i),y=910-((i*147.74 + dustClock*(5+i%13))%880)
    if(x>173&&x<1168&&y<625)continue
    c.fillStyle='rgba(255,230,167,'+(alpha*(.34+.28*cos(i+dustClock*2)))+')'
    c.beginPath();c.arc(x,y,.5+i%4*.28,0,tau);c.fill()
 }
}
async function render(f){
 if(!Number.isInteger(f)||f<0||f>359)throw Error('outside film')
 c.setTransform(1,0,0,1,0,0);c.drawImage(f<45?back:staticPlate,0,0)
 c.setTransform(scale,0,0,H/941,0,0)
 c.imageSmoothingQuality='medium'
 let t=f/30
 if(f<45){
    c.save();aperture()
    let x=100+1230*ease((f-1)/42)
    c.translate(x,295);c.rotate(.32)
    let g=stop(c.createLinearGradient(-131,0,131,0),['#ffefb500','#ffefb51d','#ffefb53d','#ffefb500'])
    c.fillStyle=g;c.fillRect(-131,-320,262,640);c.restore()
    for(let i=0;i<3;i++){
     let a=[314,740,1010][i],b=[246,348,288][i],q=Math.pow(.5+.5*cos(t*5-i*2.7),10)
     spark(a,b,21*q,'#ffffed',t*.35);glow(a,b,40,'#ffb33f',q*.51)
    }
 }else{
    print(map[Math.floor((f-45)/3)].id)
 }
 marquee(f);motion(f);edge(f);await acting(f)
 return cv.data()
}
async function encode(mode){
 let begin=perf.now()
 art=await loadImage('../cabinet.png')
 c.scale(scale,H/941)
 c.imageSmoothingQuality='high';c.drawImage(art,0,0,1672,941);velvetCurtain()
 staticPlate=createCanvas(W,H);staticPlate.getContext('2d').drawImage(cv,0,0)
 composeBack()
 back=createCanvas(W,H);back.getContext('2d').drawImage(cv,0,0)
 measure()
 const {execFileSync}=require('node:child_process')
 const run=(...args)=>execFileSync(ff,['-nostdin','-hide_banner','-loglevel','error','-y',...args],{windowsHide:true})
 const out='work'
 artistFrames='../figure/render'
 meta=JSON.parse(fs.readFileSync(artistFrames+'.json','utf8'))
 props=JSON.parse(fs.readFileSync(artistFrames+'/rig.json','utf8'))
 fs.mkdirSync(out,{recursive:true})
 if(mode==='test'){
   const frames=process.argv.length>4?process.argv.slice(4).map(Number):meta.frames
   if(!frames.length || frames.length>16)throw Error('Pick 1 to 16 stills')
   const sheet=createCanvas(1600,450*Math.ceil(frames.length/2)),ctx=sheet.getContext('2d')
   const ready=perf.now()
   for(let [i,f] of frames.entries()){
      await render(f)
      const x=800*(i%2),y=450*Math.floor(i/2)
      ctx.imageSmoothingQuality='high'
      ctx.drawImage(cv,x,y,800,450)
      fs.writeFileSync(out+'/full'+f+'.jpg',cv.toBuffer('image/jpeg',96))
   }
   console.log('Composite, jpeg samples, s/frame:',(perf.now()-ready)*.001/frames.length)
   const sampleName=frames.length===6 && frames[0]===0 ? 'test' : 'views-'+frames.join('-')
   fs.writeFileSync(out+'/'+sampleName+'.jpg',sheet.toBuffer('image/jpeg',95))
   return
 }
 if(mode==='covers'){
    const sheet=createCanvas(1600,1350),ctx=sheet.getContext('2d')
    for(let [i,f] of [12,16,20,25,29,38].entries()){
       await render(f)
       const x=800*(i%2),y=450*Math.floor(i/2)
       ctx.drawImage(cv,x,y,800,450)
       ctx.fillStyle='#061d2b';ctx.fillRect(x,y+418,52,32);ctx.fillStyle='#ffeeac';ctx.font='20px Sign';ctx.fillText('f '+f,x+8,y+441)
    }
    fs.writeFileSync(out+'/openings.jpg',sheet.toBuffer('image/jpeg',96))
    return
 }
 if(mode==='cover'){
    const f=Number(process.argv[4])
    if(!(f>=11&&f<45))throw Error('cover must come from the lit opening')
    await render(f)
    fs.writeFileSync('cover.png',cv.toBuffer('image/png'))
    fs.writeFileSync(out+'/cover.json',JSON.stringify({frame:f,t:f/30}))
    return
 }
 if(!['film','benchmark','first'].includes(mode))throw Error('Choose test, cover FRAME, benchmark, first or film')
 const preview=mode==='first',bench=mode==='benchmark'
 const filename=bench?out+'/trial.mp4':preview?'first.mp4':'fortune-2027.mp4'
 const frames=bench?[0,23,42,45,46,47,48,75,87,102,128,154,158,180,185,206,231,242,267,284,291,300,340,359]:Array.from({length:preview?90:360},(_,i)=>i)
 const args=['-nostdin','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','1920x1080','-r','30','-i','-','-i',(bench?'../figure/fortune-sfx.wav':'mix.wav'),'-map','0:v','-map','1:a','-c:a','aac','-b:a','320k','-c:v','libx264','-preset','slow','-crf','14','-threads','6','-pix_fmt','yuv420p','-bf','0','-g','30','-force_key_frames','expr:eq(mod(n,9),0)','-vf','scale=out_color_matrix=bt709:out_range=tv','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-movflags','+faststart','-t',String(frames.length/30),filename]
 const p=spawn(ff,args,{stdio:['pipe','ignore','inherit'],windowsHide:true})
 const done=new Promise((res,rej)=>p.once('close',code=>code===0?res():rej(Error(code))))
 const initialized=(perf.now()-begin)/1000, times=[],cost=[]
 for(let f of frames){
   let t=perf.now()
   const frame=await render(f);cost.push((perf.now()-t)/1000)
   await new Promise((res,rej)=>p.stdin.write(frame,e=>e?rej(e):res()))
   times.push((perf.now()-t)/1000)
   if(f%30===29)console.log(f,perf.now()-begin)
 }
 p.stdin.end();await done
 let record={frames:frames.length,ids:frames,initialized,cost,times,elapsed:(perf.now()-begin)/1000}
 fs.writeFileSync(out+'/'+mode+'-timing.json',JSON.stringify(record,null,1))
 console.log('Seconds including mux',record.elapsed)
}
if(require.main===module)encode(process.argv[2]).catch(e=>{console.error(e);process.exit(1)})