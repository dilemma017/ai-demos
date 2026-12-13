// Moonlit Regatta • all coordinates in carved plate units, time in seconds.
const C=document.createElement('canvas');C.width=W;C.height=W*9/16
const g=C.getContext('2d',{alpha:false,willReadFrequently:true})
const {sin,cos,sqrt,abs,pow,PI,min,max,atan2,exp}=Math, tau=2*PI
const navy='#061328',ink='#030e20',milk='#f9ebc1',sil='#a6d9db',gold='#ffbf59',rose='#ff4725'
let t,Z,X,Y,L,R,T,B,s=1
const rand=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
function st(a,b,x=t){let v=max(0,min(1,(x-a)/(b-a)));return v*v*(3-2*v)}
function push(x=0,y=0,k=1,a=0){g.save();g.translate(x,y);if(a)g.rotate(a);if(k!=1)g.scale(k,k)}
const pop=()=>g.restore()
function fade(a){g.globalAlpha*=a}
function stops(d,c){c.forEach((v,i)=>d.addColorStop(i/(c.length-1),v));return d}
function grad(y,z,...c){return stops(g.createLinearGradient(0,y,0,z),c)}
function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
function finish(c,d,w){if(c){g.fillStyle=c;g.fill()}if(d){g.strokeStyle=d;g.lineWidth=w;g.stroke()}}
function p(c,d,w,...a){
 g.beginPath();g.moveTo(a[0],a[1]);for(let i=2;i<a.length;){if(a[i]=='q'){g.quadraticCurveTo(...a.slice(i+1,i+5));i+=5}else if(a[i]=='c'){g.bezierCurveTo(...a.slice(i+1,i+7));i+=7}else{g.lineTo(a[i],a[i+1]);i+=2}}finish(c,d,w)
}
function l(d,w,...a){p(null,d,w,...a)}
function o(x,y,r,c,h=r,d,w){g.beginPath();g.ellipse(x,y,r,h,0,0,tau);finish(c,d,w)}
function glow(x,y,r,c){box(x-r,y-r,2*r,2*r,stops(g.createRadialGradient(x,y,0,x,y,r),[c+'bf',c+'45',c+'14',c+'00']))}
function gleam(x,y,r,c){p(c,null,0,x-r,y,x-r*.13,y-r*.14,x,y-r*1.6,x+r*.13,y-r*.14,x+r,y,x+r*.13,y+r*.14,x,y+r*1.6,x-r*.13,y+r*.14)}
function lamp(x,y,k,id){
 push(x,y,k,.22*sin(t*4.8+id))
 l(ink,.55,0,0,0,5);glow(0,8,19,'#ff760c');o(0,8,3.8,'#722017',5,ink,.5)
 o(0,8,3.25,'#ff851c',4.3);o(0,8,2.4,'#ffdf64',3.9);o(0,8,1.3,'#fffada',3.4)
 for(let j of [-3.6,-2,2,3.6])l('#6a2218',.36,-3+.08*j*j,8+j,3-.08*j*j,8+j)
 for(let j of [-1,1])l('#a32f13',.34,j*1.4,4,'q',j*3.5,8,j*1.4,12)
 box(-1.9,3,3.8,1,ink);box(-1.9,11.8,3.8,1,ink);l(gold,.6,0,13,0,15);p(rose,null,0,0,14,-1,18,1,18)
 pop()
}
function junk(k,id){
 const detail=k*Z, hero=id===0, m=sin(t*4.6+id),wind=sin(3*t+id)+1.2*sin(5*t+id),mx=-6+wind*1.6
 // A swallowtail pennant and a flexing mast
 for(let j=0;j<2;j++){
 let a=[];for(let i=0;i<17;i++)a.push(mx-i*2.9,-146+j*4+sin(i*.46+t*6+id)*i*.25-.08*i)
 for(let i=16;i>=0;i--)a.push(mx-i*2.9,-143+j*4+sin(i*.46+t*6+id)*i*.25-.19*i)
 p(j?gold:rose,null,0,...a)}
 l(ink,3.5,-4,-10,'q',-1,-85,mx,-149);l(gold,.7,-3,-12,'q',1,-85,mx+1,-149);o(mx,-149,1.7,gold)
 function rope(x,y,x1,y1,h,n=0){
  l(ink,.94,x,y,'q',(x+x1)/2+h,(y+y1)/2,x1,y1)
  if(detail>.93){l(sil,.23,x+.45,y,'q',(x+x1)/2+h+.45,(y+y1)/2,x1+.45,y1)
  for(let i=0;i<n;i++){let f=(i+.6)/n;let xx=x+(x1-x)*f+2*f*(1-f)*h,yy=y+(y1-y)*f;o(xx,yy,.22+.18*cos(i),milk,.49+.22*sin(i));if(!(i%5))gleam(xx,yy,.8+.5*sin(i+6*t),milk)}}
 }
 rope(mx,-142,92,-42,2+m,17);rope(mx,-144,-84,-33,-3,13)
 rope(mx,-144,-65,-24,-4);rope(mx,-136,68,-26,1)
 // convex, individually battened silk panels
 function sail(x,y,sc,lean,fan,mark){
 push(x,y,sc);g.transform(fan,0,lean,1,0,0)
 const u=i=>i/8, edge=i=>[-4-51*pow(u(i),.73)+sin(u(i)*PI)*6,-133+100*u(i)],front=i=>[1+43*sin(u(i)*2.22)+wind*1.6*u(i),-138+97*u(i)]
 for(let i=0;i<8;i++){
 let [a,b]=edge(i),[c,d]=front(i),[e,f]=edge(i+1),[h,j]=front(i+1)
 let color=stops(g.createLinearGradient(a,b,h,j),['#5d1021','#bc1513','#f13518','#ff5422','#ae1518'])
 p(color,ink,.76,a,b,'q',c*.5+a*.5,d-8,c,d,'q',c+6,d+5,h,j,'q',(h+e)*.5,j-8,e,f,'q',a-4,b+5,a,b)
 l('#ffaf55',.67,a,b+.8,'q',(a+c)*.5,d-7,c,d+.8)
 if(detail>1.5){
 for(let q=1;q<49;q++){
 let r=q/49,xx=a+(c-a)*r,yy=(1-r)**2*b+2*r*(1-r)*(d-8)+r*r*d,ww=e+(h-e)*r,zz=(1-r)**2*f+2*r*(1-r)*(j-8)+r*r*j
 l(q%5?'#ffcd6a38':'#4a091476',.16,xx,yy+.65,'q',(xx+ww)*.5+1.6,(yy+zz)*.5,ww,zz-.34)
 }
 }
 if(detail>.85)for(let q=1;q<=6;q++){
 let r=q*.13,xx=a+(e-a)*r,yy=b+(f-b)*r,rr=c+(h-c)*r,ry=d+(j-d)*r
 l(q<3?'#67102099':'#ffaf6055',.29,xx,yy,'q',(xx+rr)*.5,ry-8,rr,ry)
 }
 }
 let [x0,y0]=edge(8),[x1,y1]=front(8)
 l(ink,2.5,x0-4,y0+1,'q',0,y1-7,x1+5,y1);l(gold,.77,x0-4,y0,'q',0,y1-8,x1+5,y1-1)
 if(mark){
 push(2,-77,1,-.15)
 o(0,0,15,'#af1719',15,'#ffcb71',1.3);o(0,0,12,null,12,'#ffcb71',.5)
 for(let sign of [-1,1]){push();g.scale(sign,1);for(let n=0;n<3;n++)p('#ffdb8d',null,0,5,-2+n*3,26-n*4,-11+n*5,19-n*4,-5+n*5,5,1+n*3);pop()}
 box(-8,-5,16,11,'#ffe6a3');l('#ad1c15',1.1,-8,-5,0,1,8,-5);o(0,1,2.2,'#bf1b10')
 pop()}
 pop()
 }
 sail(mx,0,1,-.018*wind,1,true)
 sail(48,-6,.62,-.09,.86,false)
 rope(53,-95,96,-44,1,9);l(ink,2,56,-17,53,-97);l(milk,.5,57,-18,54,-97)
 rope(-60,-29,-56,-35,1);rope(mx-2,-131,-76,-28,3,11)
 // varnished cabin, railing, lamp brackets
 box(-57,-30,42,15,ink)
 for(let j=-54;j<-17;j+=6){box(j,-28,4,9,gold);box(j+1,-27,1,7,milk);box(j,-24,5,.65,'#8e4625')}
 p(ink,gold,.8,-64,-36,'q',-34,-31,-10,-35,-13,-29,-59,-29,-64,-36)
 for(let j=-57;j<-12;j+=4)l('#448297',.6,j,-33,j-2,-30)
 for(let j=0;j<9;j++){let x=-12+8*j;box(x,-22,1.4,9,ink);l(gold,.46,x,-22,x,-15)}
 l(ink,1.8,-13,-22,54,-22)
 for(let [x,y,a] of [[-67,-46,1.06],[-12,-37,.88],[52,-46,.95],[68,-47,.68]]){
 l(ink,1.7,x-4,-16,x-4,y-2,x+2,y);l(gold,.45,x-3.2,-19,x-3.2,y-2,x+2,y);lamp(x,y,a,x)}
 // carved bow and stern
 p(ink,ink,2,-88,-36,'c',-51,-10,42,-8,82,-34,'q',96,-43,92,-55,'c',105,-41,77,-3,54,4,-47,6,'q',-74,4,-88,-36)
 for(let i=0;i<8;i++)l([gold,'#d5391d','#832729','#75a9b0','#25485b','#487783','#1c3244','#dc3d23'][i],i==1?3:1.04,-88+i*2,-36+4*i,'c',-52,-10+2*i,92,-1+4*i,93,-52+i*2)
 for(let j=0;j<17;j++){let x=j*8-64,y=-10-x*x*.0025;o(x,y,1.18,gold);o(x,y,.61,ink)}
 p(ink,gold,.95,82,-34,'q',99,-48,86,-57,94,-54,101,-61,99,-53,111,-50,99,-47,94,-39,82,-34)
 o(95,-51,1.65,rose);o(96,-51,.74,milk)
 for(let j=0;j<6;j++)l(gold,.78,90-j,-42+j*1.2,'q',79-j*3,-43+j,76-j*4,-55+j*4)
 if(detail>1.25){
 for(let j=0;j<117;j++){let q=-63+j*1.14,y=-7-q*q*.0019;l('#6b98a46b',.26,q,y,q+2.6,y-2.1)}
 for(let j=0;j<67;j++){let q=-62+j*1.84,y=-6-q*q*.0019;l('#c9905488',.22,q,y,q+4,y+1.25)}
 }
 for(let j=0;j<12;j++){let q=-51+j*9;l('#81b4c1',.55,q,-3-q*q*.0019,q+4,-5-q*q*.0019,q+7,-4-q*q*.0019)}
}
// Celestial plate, layered headlands, banks of wind
function curl(x,y,r,c,width,flip=1){
 g.beginPath();for(let i=0;i<54;i++){let f=i/54,ang=f*8.9+PI*.5,rr=r*(1-f);g.lineTo(x+flip*rr*cos(ang),y+rr*sin(ang))}finish(null,c,width)
}
function cloud(x,y,k,col,hi){
 push(x,y,k)
 p(col,null,0,-230,15,'q',-194,3,-127,2,'q',-102,-40,-55,-22,'c',-28,-100,64,-84,85,-28,'q',129,-49,155,-6,263,7,'q',131,23,-230,15)
 for(let j=0;j<7;j++){
 let a=j*3;l(hi,1,-224+j*9,13-j,'q',-181,7,-126+j,-a*.1,'q',-101,-35+a,-54,-20+j*2,'c',-30,-98+a,61,-79+a,84,-24+j*2,'q',124,-45+a,151-j,-4+j*2,243-j*12,7+j)}
 for(let j=0;j<5;j++)l(hi,.82,-152+j*27,17+j*4,179+j*8,13+j*4)
 curl(21,-31,28,hi,2);curl(-75,-5,13,hi,1,-1);pop()
}
function sky(){
 box(L-1,T-1,R-L+2,B-T+2,grad(-100,765,'#02091e','#0f2c51','#196089','#7ca4a5','#f8c575'))
 s=44
 for(let j=0;j<445;j++){
 let x=rand()*2000-130,y=rand()*600-75,r=rand()**3*1.6+.32
 o(x,y,r,'#e3f5e488');if(j%13==0)gleam(x,y,r*(2+.7*sin(2*t+j)),milk)
 }
 const cx=914,cy=399,r=349
 push(cx,cy)
 glow(0,0,660,'#ffd164');for(let j=0;j<28;j++){let rr=r+4+j*3+j*j*.24;o(0,0,rr,null,rr,j%7?'#ffde8122':'#ffe19f79',j%7?.64:1.75)}
 for(let j=0;j<252;j++){let b=tau*j/252,r0=r+58+rand()*12,r1=r0+rand()**3*132;l('#ffd78648',.65,cos(b)*r0,sin(b)*r0,cos(b)*r1,sin(b)*r1)}
 o(0,0,r,grad(-r,r,'#fffacd','#ffe489','#ffbd4a','#f59231'),r,'#fff9c6',3)
 push();g.clip()
 for(let j=0;j<195;j++){let a=rand()*670-335,b=rand()*670-335,w=rand()**3*56+2;o(a,b,w,'#ec903118',w*.75);l('#fff2a747',1,a-w,b,'q',a,b+w*1.6,a+w,b)}
 for(let j=0;j<194;j++){let y=-r+j*3.5;l('#d976232d',.5+j*.005,-r,y,'q',40,y+sin(j*.21)*9,r,y)}
 pop();pop()
 for(let [x,y,k] of [[56,202,1.4],[332,81,.53],[448,305,1.15],[1544,303,.76],[840,283,.31],[1310,390,.54]])cloud(x-3*t,y,k,'#16385c','#769faa94')
 for(let a=0;a<3;a++){
 let h=555+a*54
 for(let j=-2;j<19;j++){
 let x=j*110-a*42-2*t*a,k=rand()*.76+.36
 let y=h+rand()*70,ht=(90+rand()*241)*k*(x>460&&x<1330?.52:1)
 if(x<L-280||x>R+280||y<T-90)continue
 push(x,y)
 p(['#397295','#185476','#0c304e'][a],null,0,-210,65,'q',-38,-25,-14,-ht,'q',12,-ht-72,49,-ht*.44,195,103,-210,103)
 for(let i=0;i<23;i++){let f=i/23;l(a==2?'#487b8c':'#82adb679',.8,-139+f*148,25,'q',-40+f*31,-ht*.46,-12+f*14,-ht+8*f)}
 pop()
 }}
 for(let j=0;j<9;j++)cloud(-200+256*j-6*t,621+sin(j*4.43)*58,.41+rand()*.84,'#103655','#578898')
 for(let j=0;j<126;j++){let y=655+j*.87,x=rand()*1690-90;l('#a6ced151',.51,x-58,y,'q',x,y+3,x+119,y-2)}
}
function pagoda(x,y,k,n){
 push(x,y,k)
 for(let i=0;i<n;i++){
 let w=33-3*i,b=-i*28
 box(-w*.74,b-23,w*1.48,24,ink)
 for(let j=-w*.62;j<w*.62;j+=6){box(j,b-17,3.8,12,gold);box(j+.6,b-15,1.3,8,milk)}
 box(-w*.84,b-6,w*1.68,1.6,'#a7643c')
 p(navy,gold,1.1,-w-9,b-26,'q',-w,b-12,0,b-40,'q',w,b-13,w+9,b-26,w,b-17,-w,b-17,-w-9,b-26)
 for(let j=-5;j<=5;j++)l('#3f7781',.84,0,b-37,j*w/5,b-19)
 for(let q of [-1,1]){o(q*w,b-16,2,rose);o(q*w,b-14,1.4,gold)}
 }
 l(ink,2.4,0,-n*28,0,-n*28-31);o(0,-n*28-24,3,gold);glow(0,-n*28-24,19,'#ff912a')
 pop()
}
function harbour(){
 s=288;push(1240,216)
 for(let j=0;j<26;j++){
 let x=-152+rand()*377,h=rand()*113*(1-abs(x-35)/254)+20
 p(navy,'#427e91',1,x-28,-3,x+3,h,x+25,-3);for(let n=0;n<6;n++)l('#225475',1,x-13+5*n,3,x+3,h-6)
 if(j%4==0){l(ink,1.9,x,0,x,h+40);lamp(x,h+33,1.3,j)}
 }
 for(let q of [-1,1]){let x=q*135; l(ink,2,x,0,'q',x+q*56,84,x+q*111,-6);for(let j=0;j<15;j++){let u=j/15;o(x+q*111*u,168*u*(1-u)-6*u*u,2.1,gold)}}
 box(-257,-12,534,16,ink);for(let j=-250;j<270;j+=13){box(j,-22,2,40,ink);box(j,-23,2,2,gold)}
 l(gold,1.6,-258,-11,275,-11);l(ink,2,-254,-19,275,-19)
 for(let j=-200;j<250;j+=38)pagoda(j,-13,.48+rand()*.39,1+Math.floor(rand()*3))
 pagoda(5,-16,1.05,5);pagoda(107,-15,.94,4);pagoda(-88,-15,.89,3);pagoda(210,-14,.66,3)
 for(let j=0;j<2;j++){let x=-235+j*43;box(x,-82,6,75,ink);box(x+1,-70,1.4,60,gold);lamp(x+10,-64,1.28,j)}
 p(ink,gold,1,-249,-86,'q',-210,-67,-175,-86,-183,-74,-241,-74,-249,-86)
 glow(-210,-50,20+92*st(11.9,12.58),'#ffbc4c');pop()
}
// Stream coordinates: along the race and across the turning sheet.
function track(d,v){
 let a=0,x,y,rr=300+v*88,flat=572+v*49,base=758+v*65,lip=132-34*v
 if(d<572){x=d+49*v;y=base}
 else if(d<1043){a=-(d-572)*PI/942;x=flat-rr*sin(a);y=base-rr*(1-cos(a))}
 else if(d<1150){a=-PI/2;x=flat+rr;y=base-rr-(d-1043)*(base-rr-223-lip-19*v)/107}
 else if(d<1357){a=(d-1357)*PI/414;x=flat+rr+lip*(1+sin(a));y=223+19*v+lip*(1-cos(a))}
 else{x=flat+rr+lip+d-1357;y=223+19*v}
 let f=d*.055-t*4.4+v*6,mag=(1-st(445,890,d))*(5.2+1.6*v)+1
 let offset=mag*(sin(f)+.38*sin(2*f+v*3)+.19*cos(f*3.48+v*7))
 return [x-sin(a)*offset,y+cos(a)*offset,a]
}
function ribbon(from,to,v,other,col,d,w,step=5){
 g.beginPath()
 function vertex(i,z){let [x,y]=track(i,z);g.lineTo(x,y)}
 for(let i=from;i<to;i+=step)vertex(i,v)
 vertex(to,v)
 if(other!=null){for(let i=to;i>from;i-=step)vertex(i,other);vertex(from,other)}
 finish(col,d,w)
}
function wave(x,y,k,id){
 if(x<L-98*k||x>R+98*k||y<T-45*k||y>B+50*k)return
 push(x,y,k)
 const q=sin(t*3+id)*3
 p('#0a2545',null,0,-94,8,'c',-28,6,-24,-48,12,-36,'q',30,-33,24+q,-20,'q',11,-33,6,-19,'q',9,0,85,12,-94,12)
 for(let j=0;j<14;j++){
 let n=j*2.35;l(j%4?'#428399':'#91c7c7',.88,-89+j*4,7+.21*n,'c',-36+j*2,9,-20,-42+n,6,-36+n)
 }
 for(let j=0;j<10;j++)l('#497c93',.79,4,-21+j*2,'q',-1,4+j*.44,76-j*4,10)
 for(let j=0;j<4;j++)l(j?'#9ad0ce':milk,1.3,-53+j*6,-4,'c',-18,-20+j*3,-15,-44+j*2,13,-37+j*1.6,'q',26,-34,24+q,-20+j*.5)
 curl(15+q,-26,8,sil,1.1,-1)
 for(let j=0;j<21;j++){
 let f=(j*.618+t*.89)%1
 o(12+f*(21+9*cos(j)), -36-43*f*(1-f)*sin(j*.8)+13*f,1.55*(1-f)+.1,j%3?sil:milk)
 }
 pop()
}
function sea(){
 box(-140,708,2050,390,grad(695,950,'#608c9d','#0d3c60','#03152b'))
 s=284
 for(let j=0;j<540;j++){
 let x=rand()*2000-210,y=701+rand()*243,dx=rand()*145
 l(j%3?'#7db8c03d':'#88c1cd93',rand()*1.7+.3,x+12*sin(2*t+j),y,'q',x+dx*.6,y+3*cos(t+j),x+dx,y)
 }
 for(let j=-2;j<17;j++)wave(j*110-t*15,713+6*sin(j*4+t),.6+.5*sin(j*7.7)**2,j)
 ribbon(-166,1550,-1.19,1.18,stops(g.createLinearGradient(679,0,1032,0),['#122e53','#6399a2','#ffcf69','#64abbb','#0b335b']),ink,2)
 for(let i=0;i<62;i++){
 let v=i/26-1.19
 ribbon(-164,1550,v,v+.031,i%7==0?'#d8fbdf60':i%4?'#0426504d':'#04245693',null,0,8)
 }
 for(let i=0;i<118;i++){
 let v=i/50-1.18
 g.setLineDash([6+rand()*65,5+rand()*54,rand()*12+.1,rand()*8+.1]);g.lineDashOffset=-t*(48+rand()*44)
 ribbon(-160,1550,v,null,null,i%3?(abs(v)<.39?'#fff5b9cb':'#caf2e6a8'):'#08274cb3',rand()*1.25+.25,6)
 }
 g.setLineDash([])
 for(let i=0;i<1250;i++){
 let v=rand()*2.38-1.19,d=((rand()*1680+t*83)%1680)-150
 let [x,y,a]=track(d,v)
 if(x<L-50||x>R+50||y<T-50||y>B+50)continue
 let r=1.1+sin(t*4+i)
 if(abs(v)<.42&&d>350){o(x,y,1+r*2.9,'#ffec93',.4+r*.35);if(i%8==0)gleam(x,y,r*2.55,milk)}
 else{o(x,y,r*.84,'#ddfff2c4')}
 }
 // Foam spilling off the two edges of the upward current.
 for(let j=0;j<154;j++){
 let v=j%2?1.17:-1.17,d=640+((j*91+66*t)%686),[x,y,a]=track(d,v),h=sin(t*3+j)
 push(x,y,1,a)
 let q=v*(6+4*h)
 p('#c8e7d9bb',null,0,-12,0,'q',-5,q*.6,2,q,'q',8,q+v*5,13,q*.46,'q',7,q,3,0)
 l(milk,.73,-9,0,'q',3,q*.89,9,q)
 o(12,q*1.6,.6+h*.48,milk);o(1,q*2.2,1.1+h*.83,sil)
 pop()
 }
 for(let j=0;j<135;j++){
 let v=j%2?1.18:-1.19,d=590+((j*91+62*t)%778),[x,y,a]=track(d,v),f=sin(j*3+t*2)
 o(x+sin(a)*v*f*9,y+v*cos(a)*f*11,2+1.6*f,sil)
 }
}
function wake(k,id){
 for(let q=0;q<7;q++){
 let x=-34+22*sin(t*4.3+q*2.7+id)
 l(q%3?sil:milk,1.04,-26,2+q,'q',-68-x*.3,-13+q*4,-110+x,6+q)
 }
 for(let j=0;j<105;j++){
 let f=(t*1.83+j*.6711+id)%1,x=j%4?75:-62
 let y=2-(42+44*sin(j*32.1))*f*(1-f)
 o(x+9*sin(j*5)-f*(54+23*cos(j)),y+7*f,(1-f)*1.6+.2,j%2?milk:sil)
 }
 l(milk,1.7,-65,2,'q',-47,-3,-12,2,'q',17,6,56,1,71,-6)
}
function flotilla(d){
 let list=[]
 for(let j=0;j<6;j++){
 let v=[-.98,-.66,-.32,.08,.51,.94][j]
 for(let i=0;i<12;i++){
 let id=j*19+i+1,delta=[-35,-104,-186,-279,-157,-112][j]-i*(122+4*j)+sin(id*2.1)*12
 let z=v+.035*sin(t*1.24+id)
 list.push([d+delta-91*max(0,v)*st(9.22,13.42)+7*sin(id+t*1.25),z,.206+.033*j+.044*cos(id),id])
 }}
 list.push([d,0,.607-.19*st(4.5,9),0])
 list.sort((a,b)=>a[1]-b[1])
 for(let [u,v,k,id] of list){
 if(u< -101||u>1544)continue
 let [x,y,a]=track(u,v)
 if(x<L-160*k||x>R+160*k||y<T-160*k||y>B+160*k)continue
 let pitch=.079*sin(u*.055-t*4.4+v*6+1.58)+.044*sin(t*4.81+id)
 push(x,y,k,a+pitch)
 junk(k,id);wake(k,id);pop()
 }
}
const stock=document.createElement('canvas');stock.width=stock.height=480
const pen=stock.getContext('2d'),im=pen.createImageData(480,480)
for(let i=0;i<im.data.length;i+=4){let z=rand()*255;im.data.set([z,z,z,22],i)}
pen.putImageData(im,0,0)
const grain=g.createPattern(stock,'repeat')
function celebration(){
 s=439
 for(let j=0;j<46;j++){
 let f=t-11.78-rand()*1.67,x=990+rand()*346,y=187-rand()*93,spd=44+rand()*68,k=.48+rand()*.78
 if(f<0)continue
 push(x+f*32+6*sin(3*f+j),y-f*spd,k*st(0,.35,f))
 glow(0,0,19,'#ffb22b');o(0,0,4.7,'#df421a',6,ink,.75);o(0,.1,3.8,'#ffbd42',5.3);o(0,1.6,2.1,milk,3.7)
 box(-2.2,5,4.4,1.2,ink);l(gold,.84,0,6,0,9);pop()
 }
}
window.draw=(time)=>{
 t=time
 const d=155+97*t-40*st(12,14),[x,y]=track(d,0)
 let widen=st(1.02,8.5),pan=st(4.38,8.91),end=st(9.2,14)
 Z=1+7.13*(1-widen)**2.1+end*.29
 X=(x+10+17*widen)*(1-pan)+pan*(794+175*end)
 Y=(716+2*sin(2*t)-81*widen)*(1-pan)+pan*(452-102*end)
 L=X-800/Z;R=X+800/Z;T=Y-450/Z;B=Y+450/Z
 g.setTransform(W/1600*Z,0,0,W/1600*Z,-L*W/1600*Z,-T*W/1600*Z)
 g.lineCap='round';g.lineJoin='round'
 sky();harbour();sea();flotilla(d);celebration()
 for(let j=-2;j<=14;j++)wave(j*137-t*13,851+18*sin(j*2.9+t),1.2+.67*cos(j)**2,j)
 for(let j=-2;j<14;j++)wave(j*174-t*24,930+9*sin(j*1.9+t),1.8+.84*sin(j)**2,j)
 g.setTransform(W/1600,0,0,W/1600,0,0)
 box(0,0,1600,900,stops(g.createRadialGradient(800,450,255,800,450,1030),['#01061800','#01061509','#00051b73']))
 g.setTransform(1,0,0,1,0,0)
 g.globalCompositeOperation='overlay';box(0,0,W,C.height,grain);g.globalCompositeOperation='source-over'
 return C.toDataURL('image/jpeg',.98)
}