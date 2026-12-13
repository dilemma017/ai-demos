// Inkstorm · All distances in brush space, 1600 × 900. Rasterization at delivery size.
const W=window.width, H=W*9/16, canvas=document.createElement('canvas')
canvas.width=W; canvas.height=H
const c=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
const {sin,cos,min,max,sqrt,PI,atan2,abs,pow,floor}=Math, tau=2*PI
const ink='#0b0c0f', bone='#fffbed', paper='#f3efdf', red='#d2221c', ash='#676762'
let seed=1,T=0
function r(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const mix=(x,y,s)=>x+(y-x)*s, sat=x=>min(1,max(0,x)), smooth=x=>(x=sat(x),x*x*(3-2*x)), S=(a,b,t=T)=>smooth((t-a)/(b-a)), pulse=(t,w)=>Math.exp(-((T-t)**2)/w**2)
function key(arr,t=T){
 let i=0;while(i<arr.length-2&&arr[i+1][0]<t)i++
 let [a,x]=arr[i],[b,y]=arr[i+1],f=sat((t-a)/(b-a))
 return mix(x,y,f)+f*(1-f)*((1-f)*((b-a)*(y-(arr[i-1]||arr[i])[1])/(b-(arr[i-1]||arr[i])[0])-(y-x))-f*((b-a)*((arr[i+2]||arr[i+1])[1]-x)/((arr[i+2]||arr[i+1])[0]-a)-(y-x)))
}
function local(x,y,a=0,w=1,h=w){c.save();c.translate(x,y);c.rotate(a);c.scale(w,h)}
function end(){c.restore()}
function path(p,f=ink,l=null,w=1){if(typeof p==='string')p=new Path2D(p)
 if(f){c.fillStyle=f;c.fill(p)} if(l){c.strokeStyle=l;c.lineWidth=w;c.stroke(p)}return p}
function poly(pts,f,l=null,w=1){let p=new Path2D();for(let i=0;i<pts.length;i++)p.lineTo(...pts[i]);p.closePath();return path(p,f,l,w)}
function e(x,y,a,b,f=ink,angle=0){if(a<=0||b<=0)return;c.beginPath();c.ellipse(x,y,a,b,angle,0,tau);c.fillStyle=f;c.fill()}
// pressure tapered ribbon along a quadratic bristle
function B(x,y,m,n,u,v,w,f=ink,q=.5){
 const a=atan2(v-y,u-x),dx=-sin(a)*w,dy=cos(a)*w
 c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(m+dx,n+dy,u,v);c.quadraticCurveTo(m-q*dx,n-q*dy,x,y);c.fillStyle=f;c.fill()
}
function grad(x,y,u,v,...cols){let g=c.createLinearGradient(x,y,u,v);cols.forEach((s,i)=>g.addColorStop(i/(cols.length-1),s));return g}
function surface(w,h){let a=document.createElement('canvas');a.width=w;a.height=h;return a}
const grain=surface(1024,1024),g=grain.getContext('2d'),im=g.createImageData(1024,1024)
for(let i=0;i<im.data.length;i+=4){let z=127+(r()+r()+r()-1.5)*82;im.data.set([z,z,z,255],i)}
g.putImageData(im,0,0)
for(let j=0;j<8000;j++){
 let x=r()*1024,y=r()*1024,a=r()*tau;g.strokeStyle=r()<.5?'#fff5':'#0004';g.lineWidth=r()*1.8
 g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+7*cos(a),y+9*sin(a),x+18*cos(a+.3),y+17*sin(a+.3));g.stroke()
}
const pat=c.createPattern(grain,'repeat')
function specks(x,y,w,h,count,col,size){
 for(let i=0;i<count;i++){let a=tau*r(),s=r()**1.5,d=(.16+r()**5)*size*(1.2-.8*s);e(x+cos(a)*w*s,y+sin(a)*h*s,d,d*(.46+.63*r()),col,a)}
}
function sun(x,y,radius,eye){
 local(x,y,0,radius/300)
 seed=744
 e(0,0,300,300,grad(-50,-300,70,260,'#bf1415','#e42d1f','#cc1814'))
 for(let i=0;i<1150;i++){let a=r()*tau,d=300+2*r();e(cos(a)*d,sin(a)*d,r()*3.4,.4+r()*2,'#ac100e79',a)}
 c.save();c.clip(new Path2D('M300 0 A300 300 0 1 1 -300 0 A300 300 0 1 1 300 0'))
 for(let j=0;j<1500;j++){let x=r()*600-300,y=r()*600-300;B(x,y,x+40,y-3,x+95*r(),y-2,r()*7,r()<.5?'#ffcd9312':'#5908040c')}
 if(eye>0){
   c.globalAlpha=eye
   for(let i=0;i<300;i++){let a=r()*tau;local(0,0,a);B(88,0,180,4,210+120*r(),0,r()*5,'#64000985');end()}
   local(0,0,0,.03+.97*eye,1);path('M0 -298 Q-160 -37 0 298 Q160 0 0 -298Z');end()
   e(70,-130,37,44,bone);e(115,-85,12,12,bone)
 }
 c.restore();end()
}
function ridge(x,y,w,h,col,sd){
 seed=sd;let arr=[]
 for(let i=0;i<=320;i++){let u=i/320;arr.push([x+w*(u-.5),y-h*(sin(PI*u)**1.4)*(.74+.19*cos(18*u+sd)+.09*sin(43*u)+.05*sin(152*u)+r()*.045)])}
 poly(arr,col)
}
function crag(x,y,w,h,sd,alpha=1){
 local(x,y,0,w/300,h/600);seed=sd;c.globalAlpha*=alpha
 const a=[[-204,656],[-133,485],[-118,393],[-80,319],[-81,188],[-58,134],[-27,22],[6,0],[22,44],[44,56],[57,169],[90,212],[88,245],[116,275],[111,354],[141,402],[153,532],[214,656]]
 let pts=[]
 for(let j=1;j<a.length;j++)for(let k=0;k<18;k++){let t=k/18;pts.push([mix(a[j-1][0],a[j][0],t)+r()*9,mix(a[j-1][1],a[j][1],t)+r()*13])}
 let mask=poly(pts,grad(0,0,0,650,'#0c0b0e','#18191b','#545451'))
 c.save();c.clip(mask)
 for(let j=0;j<135;j++){
   let x=r()*364-185,y=r()*730-110,d=34+r()*264,dx=-18+r()*64,sz=r()*48+2
   let f=x>0?'#fdfbe923':'#cccbbb0c'
   poly([[x,y],[x+sz,y+36],[x+dx+sz*.21,y+d*.75],[x+dx-10,y+d]],r()<.32?'#00000066':f)
   for(let i=0;i<8;i++){let xx=x+r()*sz;B(xx,y+12,xx+dx*.7-9,y+d*.4,xx+dx-15,y+d*r(),r()*5,r()<.65?'#08080a86':f)}
 }
 for(let i=0;i<1100;i++){let xx=r()*310-155,yy=r()*650;B(xx,yy,xx+5*r(),yy-12,xx+4,yy-46*r(),4*r(),r()<.45?'#0c0d0e85':'#fffce82a')}
 c.restore()
 for(let j=0;j<100;j++){let [xx,yy]=pts[floor(r()*pts.length)];B(xx,yy,xx-5,yy+22,xx-8,yy+110*r(),r()*6,'#1616178c');specks(xx,yy,19,23,6,'#161619ae',3)}
 // wind-swept pines with bent trunks
 for(let j=0;j<6;j++){
 let [xx,yy]=a[[3,5,7,10,12,14][j]];local(xx+4,yy+12,-.1,.55+r()*.65)
 path('M7 3 Q-17 -41 -4 -54 Q13 -72 -39 -95 Q-3 -83 -16 -53 Q-26 -34 -8 3Z')
 for(let i=0;i<8;i++){
   let u=-14-r()*55+(i%2)*61,v=-40-7*i
   B(-10,v+23,-8,v+9,u,v,6);specks(u,v,32,12,78,'#0e0e10',7)
 }
 end()}
 end()
}
function fog(x,y,w,h,sd,al){
 local(x+sin(T*.69+sd)*67,y+11*sin(T+sd),-.055,w/500,h/80);seed=sd;c.globalAlpha*=al
 for(let i=0;i<85;i++){
  let a=r()*720-360,b=sin(a*.01+sd)*15+r()*65-32
  B(a-110,b+6,a+73,b-14,a+390*r(),b-7,r()*55,'#fffdf12b')
 }
 end()
}
function sea(row){
 let base=[695,742,788,868][row],amp=[32,48,54,78][row],speed=1.5+row*.36
 function wave(x){
 let a=x*.014+T*speed+row*6.75
 return base+amp*(.58*sin(a)+.21*sin(2*a+1.6)+.28*sin(x*.023-T*2)+.32*sin(x*.008+row+T*1.6)+.075*sin(x*.11+T*3))
 }
 let pts=[]
 seed=35+row
 for(let x=-600;x<=3300;x+=3)pts.push([x,wave(x)+r()*7])
 poly([...pts,[3300,1500],[-600,1500]],['#686764','#313234','#17181b','#0a0a0d'][row])
 for(let i=0;i<740;i++){
  let x=r()*3860-580+30*sin(T*2+i),len=14+r()**2*170,y=r()**3*105
  let v=wave(x)+y
  B(x,v,x+len*.48,2*wave(x+len/2)-(wave(x)+wave(x+len))/2+y-5,x+len,wave(x+len)+y,r()*7,y<7?'#fffcedca':r()<.6?'#050608bb':'#faf8ed55')
 }
 for(let j=0;j<7;j++){
 let x=-415+j*540+122*sin(2.4*j+row*4.2)+58*sin(T*1.8+j),y=wave(x)
 local(x,y+21,-.19+.23*sin(T*2+j),.39+row*.175,.57+row*.15+.31*cos(T*2.7+j*3))
 path('M-257 65 C-93 15 -141 -132 -6 -127 Q76 -124 66 -45 Q52 -93 5 -67 Q-24 -49 13 55Z','#141518')
 for(let k=0;k<23;k++){
 let a=r()*60,b=r()*41
 path('M'+(-257+a)+' 61 C-94 24 '+(-138+a)+' '+(-145+b)+' -6 '+(-128+b)+' Q'+(66-a/3)+' '+(-127+b)+' 68 -49',null,k%2?'#fdfbea9a':'#434442',.8+3*r())
 B(-164+a,30,-98+a,-100,-16+a,-104+b,6*r(),bone)
 specks(-30+a,-128+b+15*sin(T*5+k),76,30,6,bone,6)
 }
 end()
 }
 for(let i=0;i<23;i++){
 let x=-460+i*162+55*sin(T*1.6+i*7.33+row)+66*sin(i*3.79+row*4.4),y=wave(x)+16+8*cos(T*3+i)
 local(x,y,.35*sin(T*2+i*4+row),(.46+row*.095+.19*sin(i+T*2))*(.86+.44*cos(i*3.5+row)),(.38+row*.07+.21*sin(i*2.7+T*2))*(.92+.71*sin(i*3.2+row*2.3)))
 for(let j=0;j<15;j++){
 let a=r()*71,b=r()*48,f=j<8?'#fbf8eb':'#18181b'
 B(-120-a,60,-a,-114-b,52-a,-34-b,r()*21+3,f)
 specks(51-a+15*sin(T*4+i),-34-b+24*cos(T*5+i),73,58,8,bone,6)
 }
 end()
 }
}

// White locks with a split brush tip. The wave travels toward the free end.
function lock(x,y,len,fall,width,phase,col=bone){
 let flap=sin(phase-T*6)*len*.096, mid=cos(phase-T*6)*len*.08
 let p=new Path2D()
 p.moveTo(x,y);p.bezierCurveTo(x-len*.38,y-width+mid,x-len*.62,y+fall+flap+width*.48,x-len,y+fall+flap)
 p.bezierCurveTo(x-len*.51,y+fall+flap+width,x-len*.4,y+width+mid,x,y+width*.34)
 path(p,col,ink,2.1)
 B(x,y+3,x-len*.29,y+mid*.95,x-len*.59,y+fall*.69+flap*.6+width*.41,2.4,ink)
 B(x-len*.36,y+mid*.51+width*.19+fall*.39,x-len*.68,y+fall+flap+width*.64,x-len*1.14,y+fall+flap-4,1.3,ink)
}
function antler(){
 path('M7 5 C-9 -51 -70 -25 -95 -60 Q-108 -87 -110 -110 Q-116 -94 -110 -68 C-161 -65 -171 -88 -185 -106 Q-182 -83 -164 -72 Q-210 -76 -247 -117 Q-224 -78 -198 -71 Q-231 -78 -257 -65 Q-230 -72 -189 -58 Q-215 -53 -214 -35 Q-200 -55 -176 -48 C-112 -27 -59 -60 -27 13Z',ink,bone,3)
 B(-10,-5,-49,-49,-120,-50,5,bone);B(-84,-44,-164,-46,-191,-67,2.4,bone)
 for(let j=0;j<8;j++)B(-22-j*5,-12-j*3,-16-j*5,-19-j*3,-13-j*5,-27-j*3,1.8,bone)
}
function face(p,angle,roar){
 local(p.x,p.y,angle,p.z)
 seed=947
 let m=sin(T*5),jaw=.095+roar*.56+.029*m
 // far cheek, rear horn and ear
 local(-13,-40,.69,.97);antler();end()
 path('M-25 -14 C-81 -120 -131 -84 -165 -131 Q-144 -53 -100 -29Z',ink,bone,3)
 for(let i=0;i<24;i++){
 let u=i/23
 lock(-22+r()*26,-51+u*125,155+113*r()+44*sin(u*PI),-74+u*149+r()*42,25+r()*42,u*7+r(),i%4?bone:ash)
 }

 // interior and tongue
 let b=151*cos(jaw),d=151*sin(jaw)
 let ma=new Path2D()
 ma.moveTo(-44,28);ma.lineTo(159,12);ma.quadraticCurveTo(93,20, b-20,d+25);ma.lineTo(-16,55);ma.closePath()
 path(ma,'#370e15',ink,6)
 local(-6,31,jaw)
 path('M3 5 Q35 -27 105 -9 L144 -4 Q176 -8 181 1 Q152 -2 142 6 Q61 3 21 25Z','#aa1418',ink,3)
 path('M-6 7 Q82 -3 131 2 Q154 -5 167 -13 Q175 6 154 18 Q106 20 57 34 Q22 40 -21 29Z',bone,ink,6)
 path('M0 19 Q86 18 153 9 Q88 25 64 37 L25 32 L-4 46Z')
 for(let j=0;j<7;j++){let a=49+13*j;path('M'+(a-4)+' 6 l-4 -18 l11 17Z',bone,ink,1.3)}
 path('M136 0 Q133 -17 138 -26 Q139 -13 149 -3Z',bone,ink,2)
 for(let i=0;i<10;i++)lock(119+i*3,17,49+r()*73,22+r()*27,9+r()*12,i*.33)
 end()
 // tooth line and canines
 for(let j=0;j<9;j++){let a=36+j*13;local(a,15+4*sin(j));path('M0 -3 Q-2 12 -6 21 Q5 19 11 0Z',bone,ink,1.6);end()}
 path('M127 11 Q136 36 109 53 Q143 45 148 10Z',bone,ink,2.9)
 path('M45 15 Q47 36 30 49 Q61 36 61 12Z',bone,ink,2)
 // skull, projecting muzzle and nose
 path('M-121 13 Q-103 -1 -131 -39 L-84 -32 Q-77 -76 -37 -69 L-40 -83 L-3 -63 Q21 -67 41 -34 L55 -47 L51 -24 Q86 -9 117 -26 Q112 -40 131 -35 C137 -58 164 -52 175 -36 L185 -46 Q186 -24 171 -13 Q183 5 152 22 Q130 33 115 18 Q86 31 43 23 Q23 28 1 57 L-38 71 L-14 50 L-99 59 L-74 36 L-128 36Z',ink,bone,3.8)
 path('M-75 7 Q-36 43 16 16 Q44 -5 56 -10 Q92 5 120 -20 L113 -5 Q94 8 132 -2 Q142 11 168 1 Q143 28 125 15 Q104 7 87 18 Q44 12 20 28 L-13 51 L-3 32 L-64 44 L-45 32 L-100 31Z',bone)
 path('M128 -20 Q144 -49 171 -31 L153 -31 Q144 -16 132 -11Z',bone)
 path('M149 -18 Q157 -33 170 -25 Q167 -15 149 -18Z','#6e6b62')
 B(53,12,100,0,124,11,4);B(42,19,57,1,86,-1,3)
 for(let i=0;i<24;i++){let x=r()*60+57;e(x,7+sin(x)*3,1.7*r(),r()*1.5)}
 for(let i=0;i<10;i++)B(-91+i*4,32,-31+i*3,27,6+i*2,8,2+r()*3)
 path('M-19 -13 Q-64 -27 -90 -64 Q-66 -57 -23 -40 L2 -24Z',ink,bone,3)
 B(-81,-57,-60,-47,-30,-26,5,bone)
 local(-27,-52,.185,1.04);antler();end()
 // brow, incandescent iris, glint
 local(16,-9, .18,1,1-.87*pulse(2.07,.049))
 path('M-41 -11 Q-19 27 30 2 Q-2 -15 -41 -11Z',red,'#f64025',3)
 e(-1,1,13,11,'#ff4324');e(3,0,3,10,ink);e(8,-2,3.3,2.7,bone)
 end()
 path('M43 -9 Q28 -26 0 -41 Q-35 -49 -64 -84 Q-60 -61 -36 -46 L-60 -53 Q-38 -28 -1 -25 L23 -16 L9 -27Z',bone)
 B(-44,-65,-29,-48,32,-25,2.9,ink)
 B(18,9,37,8,49,-6,3,bone)
 for(let i=0;i<34;i++){
 let x=-53+r()*48,y=-17+30*r()
 B(x,y,x+12,y+5,x+18,y+3,r()*1.7,'#eeeada80')
}
for(let j=0;j<11;j++)lock(-27-j*3,29+j*3,85+65*r(),38*r()+19,20+r()*19,j*.27)
 for(let j=0;j<7;j++)lock(0-j*7,-44-j*2,101+73*r(),-47-21*r(),17+r()*11,j*.53)
 // long paired whiskers
 for(let j=0;j<2;j++){
 let q=sin(T*4+j),v=cos(T*3+j),sign=j?1:-1
 let a=new Path2D();a.moveTo(143,-1)
 a.bezierCurveTo(264,sign*34,165+q*60,sign*(157+v*37),13,sign*(141+q*24))
 a.bezierCurveTo(-131,sign*(109+q*31),-199,sign*(237+v*79),-335+v*45,sign*(179+q*55))
 path(a,null,ink,7);path(a,null,bone,3)
 B(-238,sign*(180+v*23),-318,sign*(208+v*38),-391,sign*(107+q*59),1.6)
 }
 end()
}
function claw(p,phase,far){
 let s=sin(phase+T*4)
 local(p.x,p.y,p.a+(far?-.36:.24)+.15*s,p.z*(far?.76:1))
 path('M-32 -6 Q-32 19 -6 44 Q-25 79 -53 98 L-32 94 L-68 126 Q-37 124 -4 104 L20 129 L48 96 Q38 83 16 75 Q64 24 24 -7Z',ink,bone,2)
 path('M-7 12 L13 41 L-17 84 L13 75 L-21 117 L-8 85 L-43 110 L4 42Z',bone)
 for(let k=0;k<6;k++)B(8,19+k*9,25-k,22+k*9,31-k*2,15+k*9,2.4,bone)
 local(22,95,-.75+s*.36)
 path('M-16 -23 Q17 -31 31 22 L19 62 Q0 81 -17 56Z',ink,bone,3)
 for(let j=-1;j<3;j++){
 local(7+j*12,43+12*cos(j*2),-.47*j+.12*s,.86)
 path('M-10 -4 Q-16 23 1 34 Q21 46 37 25 Q32 42 13 51 Q-25 46 -20 16Z',ink,bone,3)
 path('M19 48 Q43 36 36 7 Q49 23 35 42Z',bone,ink,2)
 end()}
 end();end()
}

// Cubic centerline of the flight. Apparent size z and order with respect to the stone
// are independent so the loop can wrap around its far side.
const route=[
 [-650,75,1420,.69],[0,310,855,.85],[280,300,568,.97],[580,458,326,1.08],[840,706,301,1.24],[1200,1013,450,1.43],[1530,1344,482,1.13],
 [1800,1530,640,.87],[2010,1360,718,.69],[2420,960,648,.59],[2810,573,615,.65],[3030,360,567,.75],
 [3200,295,434,.78],[3410,437,321,.88],[3740,746,432,1.01],[4050,1044,474,1.02],[4360,1300,328,.94],
 [4690,1530,166,.78],[4950,1790,177,.76],[5210,2004,302,.84],[5520,2120,579,.93],[5880,2170,937,.83],[6550,2350,1500,.6],[9400,3400,3800,.4]]
const tracks=[1,2,3].map(i=>route.map(a=>[a[0],a[i]]))
function center(s){
 let z=key(tracks[2],s)
 return {x:key(tracks[0],s)+10*sin(s*.009-T*4),y:key(tracks[1],s)+23*sin(s*.012-T*5)*z,z}
}
function at(s){
 let p=center(s),u=center(s-4),v=center(s+4)
 p.a=atan2(v.y-u.y,v.x-u.x);return p
}
let lead
const tailLen=2270
function body(a,b){
 let sections=[],step=22
 for(let off=tailLen;off>=-30;off-=step){
 let s=lead-off,p=at(s)
 if(s<a-28||s>b+28||p.y>1130||s<0)continue
 p.rad=(70+7*sin(off*.009)+3*sin(off*.04-T*4))*p.z*(.06+.94*S(tailLen,tailLen-850,off))
 p.off=off
 p.point=(v,dx=0)=>[p.x-sin(p.a)*p.rad*v+dx*cos(p.a),p.y+cos(p.a)*p.rad*v+dx*sin(p.a)]
 sections.push(p)
 }
 if(!sections.length)return
 let rev=sections.slice().reverse()
 function band(u,v,f,l,w){poly(sections.map(p=>p.point(u)).concat(rev.map(p=>p.point(v))),f,l,w)}
 for(let j of [490,1520]){
 let s=lead-j-85;if(s>=a&&s<b&&s>40)claw(at(s),j,true)
 }
 for(let p of sections){
   let [x,y]=p.point(-.79)
   local(x,y,p.a,p.rad/70)
   const m=sin(p.off*.033+T*4)
   path('M17 0 Q-5 -18 -46 -45 Q-39 -25 -47 -10 L-78 -17 Q-55 8 -9 14Z',ink,bone,2)
   B(6,-1,-25,-14,-46,-46+12*m,6,bone);end()
 }
 band(-1,1,ink,bone,5)
 band(.57,.98,'#ede7d3',ink,2)
 band(-.82,-.5,'#363538')
 for(let p of sections){
   let w=p.rad/70
   local(p.x,p.y,p.a,w)
   path('M-16 38 Q-7 54 -21 69 Q-14 68 -7 67 Q4 45 -16 38Z')
   B(-23,48,-10,52,-3,58,2,ash)
   for(let j=-3;j<3;j++){
    let yy=[-59,-48,-32,-12,9,27][j+3],xx=(j%2)*9
    local(xx,yy,0,1,j===-3?.53:j===-2?.79:1)
    let f=['#88867e','#595951','#2b2c2d','#1b1b1d','#101114','#222326'][j+3]
    path('M15 -11 Q-6 -15 -19 0 Q-8 13 15 11 Q6 0 15 -11Z',f)
    B(-19,0,-13,-10,11,-11,2.4,bone)
    B(-19,0,-12,8,6,9,1.5,'#aaa697')
    B(-13,1,-7,-5,2,-3,1.6,'#a5a399')
    end()
   }
   end()
   if(p.off<570){
    let [x,y]=p.point(-.81)
    local(x,y,p.a,w)
    for(let i=0;i<3;i++)lock(6,i*8,67+123*(1-p.off/590)+25*sin(p.off+i),-16-28*cos(p.off*.023+i),14+14*(1-p.off/600),p.off*.023+i)
    end()
   }
   if(p.off>tailLen-30){
    local(p.x,p.y,p.a,p.z);for(let i=0;i<6;i++)lock(32,0,130+i*12,i*17-38,19,i,i%2?ink:bone);end()
   }
 }
 for(let j of [395,1475]){let s=lead-j;if(s>=a&&s<b&&s>0)claw(at(s),j,false)}
}
function spray(x,y,start,sd,col,scale=1){
 let t=T-start
 if(t<0||t>1.92)return
 local(x,y,0,scale);seed=sd
 for(let i=0;i<410;i++){
   let f=t-r()*.36,vx=(r()-.5)*1400,vy=-260-r()**1.5*1250,sz=(.6+r()**4*13),a=r()
   if(f<0)continue
   let x=vx*f,y=f*(vy+985*f),ang=atan2(vy+1970*f,vx)
   if(y>120)continue
   if(a<.165&&f<.53){
    let q=max(0,f-.34)
    B(q*vx,q*(vy+985*q),vx*(q+f)/2,(q+f)*vy/2+985*f*q,x,y,sz*3*(1-S(.12,.53,f)),col)
   }
   e(x,y,sz*(1+.8*a),sz,col,ang)
   e(x+sz*3,y-sz*2,sz*.31,sz*.28,col)
 }
 end()
}
function brush(){
 let t=S(-.26,.62),x=t*1890-160
 local(0,0);seed=65
 const y=u=>448+u*.14-112*sin(u*.0039)-40*sin(u*.008)
 for(let i=0;i<175;i++){
 let xx=x-230*r()**3,base=(r()-.5),l=base*112
 let p=new Path2D()
 for(let u=-80;u<xx;u+=10)p.lineTo(u,y(u)+l*(.9+.43*sin(u*.007)+.34*sin(u*.016))+.024*u*base+r()*3)
 path(p,null,i%5?'#0c0b0ef4':'#31302f88',.8+8*r()**3)
 }
 specks(x-43,y(x),125,177,200,ink,12)
 for(let i=0;i<190;i++){let u=r()*1600,a=r(),b=r();if(u<x)e(u,y(u)+(a-.5)*460,b**5*8+1,1+b**6*4,ink,u*.01)}
 end()
}
function draw(t){
 T=t;seed=40
 c.setTransform(W/1600,0,0,W/1600,0,0);c.lineJoin='round';c.lineCap='round'
 c.fillStyle=grad(0,0,230,900,'#e1ddcd','#fbf7e9','#eee9db','#c9c7bc');c.fillRect(0,0,1600,900)
 let wide=T>=3.8
 lead=wide?key([[3.8,3230],[4.42,3460],[5.7,3930],[6.5,4250],[7.35,4610],[8.18,4950],[8.85,5330],[9.36,5830],[10.23,6930],[11.3,8340],[12,9230]]):key([[0,-340],[.54,-136],[.97,230],[1.56,555],[2.29,790],[2.99,1020],[3.8,1560]])
 let p=at(lead),roar=.13+.87*pulse(2.78,.44)+.65*pulse(5.62,.45)+.78*pulse(8.42,.43)
 let zoom=wide?key([[3.8,1.01],[5.33,.92],[6.68,.98],[7.8,1.04],[9.4,.93],[11.1,1],[12,1.09]]):key([[0,1],[.8,1.04],[1.8,1.24],[2.9,1.55],[3.8,1.96]])
 let cx=wide?key([[3.8,750],[5.6,809],[6.65,937],[7.8,1500],[8.85,1830],[10.6,1890],[12,1910]]):key([[0,783],[1,651],[1.85,649],[2.8,875],[3.8,1240]])
 let cy=wide?key([[3.8,436],[5.6,435],[7.6,323],[8.4,341],[9.32,466],[11.8,417]]):key([[0,450],[1,487],[1.8,372],[2.65,364],[3.8,455]])
 let shake=(pulse(.94,.24)+pulse(3.43,.17)+pulse(9.23,.19))*10
 local(800+shake*sin(T*86),450+shake*cos(T*69),0,zoom)
 c.translate(-cx,-cy)
 let sky=S(.34,.72),eye=S(10.98,11.26)
 c.save();c.globalAlpha=sky
 let sx=wide?1190+.68*(cx-750):1050+(cx-785)*.66,sy=wide?327+80*S(8.3,11.5):271
 sun(sx,sy,wide?217+113*S(6.6,8.75):204,eye)
 for(let i=0;i<14;i++){
   let x=-650+i*268+cx*.29;ridge(x,745,530+95*cos(i),239+130*sin(i*8),'#797a783b',i*564)
 }
 fog(320,372,640,130,6,.83);fog(1265,516,670,85,12,.87);fog(2130,529,700,110,24,.75)
 crag(-155+cx*.19,253,278,524,88,.58);crag(1350+cx*.21,433,201,323,66,.67)
 crag(2430+cx*.13,173,387,623,101,.57)
 sea(0)
 if(wide)body(1850,3125)
 if(wide){
  crag(626,372,246,397,82);crag(826,130,307,633,235);crag(937,291,190,490,123)
  fog(711,552,624,65,21,.78)
 }else crag(1270,319,246,496,126,.7)
 sea(1)
 if(wide)body(0,1850)
 body(wide?3125:0,9500)
 if(p.y<1250){
 let angle=wide?p.a*.74:p.a*.59
 face(p,angle+.045*sin(T*8)-.115*roar,roar)
 }
 spray(318,791,.56,22,ink);spray(356,765,.63,58,bone,.78)
 spray(2160,765,9.038,69,ink,1.19);spray(2176,765,9.08,23,bone)
 sea(2);sea(3)
 spray(338,970,.77,72,ink,1.54);spray(2100,954,9.23,553,ink,1.45)
 c.restore();end()
 if(T<.82){c.save();c.globalAlpha=1-S(.38,.82);brush();c.restore()}
 if(eye>0){
   let a=800+(sx-cx)*zoom,b=450+(sy-cy)*zoom
   local(a,b,0,zoom);c.globalAlpha=eye
   for(let j of [-1,1]){
    local(0,0,0,1,j)
    let h=308-258*pulse(11.23,.063)+12*sin(T*10)
    path('M-1060 -620 L1080 -650 L1080 46 Q650 70 508 5 Q110 -'+(h*1.83)+' -486 -10 Q-760 75 -1060 117Z',ink)
    seed=320
    for(let i=0;i<150;i++){let v=r()*165+19*cos(i*.3)
     B(-960,-v*3-95,-233,-v-430,-94+r()*300,-v-301,r()**2*9,'#ebe5d7a3')
     B(942,-v*3-160,418,-v-222,-136+r()*300,-v-319,r()**2*6,'#ebe5d791')
    }
    end()
   }end()
 }
 c.save();c.resetTransform();c.globalCompositeOperation='source-over';c.globalAlpha=.087;c.fillStyle=pat;c.fillRect(0,0,W,H);c.restore()
}
window.paint=(t,q)=>{draw(t);return canvas.toDataURL('image/jpeg',q).split(',')[1]}
