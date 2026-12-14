// The bamboo is painted in repeatable strips with independent depth velocities.
function spray(x,y,s,col) {
 save(x,y,s,abs(s),rand(-.45,.45))
 let dy=rand(-55,15)
 trace([[0,0],[90,dy-37,206,dy]],col,2.1)
 for(let i=0;i<13;i++){
 let u=rand(.1,1),x=200*u,y=2*u*(1-u)*(dy-37)+u*u*dy
 let sy=pick([1,-1]),l=rand(41,98)
 blade(x,y,l*rand(.26,1),l*sy*rand(.22,.96),l*rand(.09,.2),col,rand(-2.2,2.2))
 }
 back()
}
function bamboo(x,y,r,tilt,colors,n){
 save(x,y,1,1,tilt)
 let [dark,mid,edge]=colors
 let z=0
 while(z>-1150){
 let h=rand(3.8,7.6)*r+55
 let p=grad(-r,0,r,0,dark,dark,mid,mid,edge)
 trace([[-r,z],[-r*.87,z-h*.6,-r,z-h],[r,z-h],[r*.83,z-h*.5,r,z]],p,1,true)
 for(let i=0;i<r*1.6;i++){
 let x=rand(-.95,.95)*r
 blade(x,z-rand(.05,.4)*h,rand(-1,1),-rand(.2,.6)*h,rand(.3,1.9),pick(['#070b3029','#87d9f018','#5bdce015','#10183638']))
 }
 dot(0,z,r*1.1,r*.14+1,dark)
 trace([[-r*1.11,z-2],[0,z+2,r*1.05,z-2]],edge,max(1,r*.085))
 if(n&&rand()<.64){let dir=pick([1,-1])
 blade(dir*r*.8,z,dir*r,-r*1.3,4,dark)
 spray(dir*r*1.8,z-r*1.3,dir*rand(.29,.72),mid)}
 z-=h
 }
 back()
}
const tile=1960
function woods(n){
 let colors=[['#274777','#315783','#407ca0'],['#182d5c','#233f73','#34769a'],['#101734','#172750','#28517b']][n]
 let count=[72,29,12][n]
 return art(tile,1110,()=>{
 seed=423+96*n
 for(let i=0;i<count;i++){
 let x=rand(0,tile),r=rand(.45,1)*[14,27,51][n],rot=rand(-.18,.18),state=seed
 for(let shift of [-tile,0,tile]){seed=state;bamboo(x+shift,rand(757,855),r,rot,colors,n>0)}
 }
 for(let i=0;i<120;i++){let x=rand(0,tile),y=rand(660,794);spray(x,y,rand(-1.12,1.12),pick(colors))}
 for(let i=0;i<110;i++)spray(rand(0,tile),rand(7,270),pick([-1,1])*rand(.53,1.42),pick(colors))
 if(n===0)box(0,0,tile,865,grad(0,0,0,830,'#0e144d80','#689ddd37','#70e7eeaf'))
 if(n===1)box(0,0,tile,865,grad(0,0,0,810,'#1d196400','#2a76ac4f','#52c6d88c'))
 if(n===2)box(0,0,tile,865,grad(0,235,0,780,'#21205200','#13337538','#163d6980'))
 texture(tile,850,10200,['#b1daff14','#7dbeff0c','#0c104810'],7)
 })
}
function repeat(a,offset,y,w=tile,h=1110){
 let base=mod(offset,w)
 for(let i=-1;i<=1;i++){let x=i*w-base;if(x+w> -550&&x<2200){show(a,x,y,w+.15,h)}}
}
function groundPaint(){
 return art(tile,490,()=>{
 seed=213
 for(let i=0;i<270;i++){let x=rand(0,tile),y=rand(93,150);dot(x,y,rand(12,104),rand(8,38),pick(['#0b2141','#101933','#143659','#1b4964']))
 for(let j=0;j<20;j++)blade(x+rand(-32,32),y,rand(-39,24),rand(-71,-18),rand(1,7),pick(['#143456','#286378','#0c2343','#25818b']))}
 box(0,113,tile,380,grad(0,113,0,385,'#256082','#193059','#0a1333','#0a0c27'))
 for(let i=0;i<600;i++){
 let x=rand(0,tile),y=rand(119,276),w=rand(9,113),h=rand(.4,7)
 blade(x,y,w,rand(-5,3),h,pick(['#276783','#214268','#0f2146','#40809b','#0e193e','#162547']),.4)
 }
 for(let i=0;i<131;i++){
 let x=rand(0,tile),y=rand(210,361),s=rand(.31,1.56)
 dot(x,y,rand(18,76)*s,rand(6,30)*s,'#0b1431')
 for(let j=0;j<22;j++)blade(x+rand(-18,18),y,rand(-61,55)*s,rand(-73,-6)*s,rand(2,9)*s,pick(['#0e1939','#172c54','#1b4966','#091332']))
 }
 box(0,397,tile,93,"#0a0c27");texture(tile,345,12700,['#8bcbfa23','#050b353a','#27648536'],9)
 })
}
function lilyPaint(k){
 return art(178,171,()=>{
 seed=41+k;save(89,101)
 glow(0,-6,89,70,'#ff1114',.63)
 for(let i=0;i<7;i++){
 let q=TAU*i/7,x=cos(q)*24,y=sin(q)*9
 trace([[0,21],[x*.5,-4,x,y]],'#ff6032',2)
 save(x,y,1,1,q*.31-.9)
 for(let j=0;j<6;j++){
 let a=j*TAU/6,l=rand(19,34)
 save(0,0,1,.78,a)
 let p=grad(0,0,l,8,'#ffec70','#ff5a17','#fc0617','#f20c26')
 trace([[0,0],[l*.72,-13,l*1.33,-12,l,4],[l*.82,12,l*.59,8,l*.65,7],[l*.94,9,l*.96,-6,l*.78,-4],[l*.42,0,6,5,0,0]],p,1,true)
 trace([[0,0],[l*.74,-10,l*1.25,-8,l,3]],'#ff9870',.85)
 back()
 }
 back()
 for(let j=0;j<6;j++){
 let dx=rand(-35,35),dy=rand(-59,-12)
 trace([[x,y],[x+dx*.7,y-42,x+dx*1.1,y+dy-10,x+dx,y+dy]],pick(['#ffd77c','#ff6942','#ff4125']),rand(.58,1.1))
 dot(x+dx,y+dy,2.2,1.05,'#fff291',rand(-1,1))
 }
 dot(x,y,2,2,'#fffed3')
 }
 back()
 },max(1.6,U))
}
function blossom(x,y,s,t,k,lit=1){
 let growth=ss(-.02,.29,t),open=ss(.045,.31,t)
 if(t<0)return
 save(x,y,s,s)
 let dx=13*sin(t*4+k*6),dy=-108*growth+8*sin(k+t*7)
 if(lit)light(0,-2,157,31,'#ff3217',.92*min(1.2,max(.25,1.4-t*.66)))
 if(lit)light(dx,dy,147,114,'#ff0f17',.57)
 trace([[0,0],[dx*.7-13,dy*.48,dx,dy]],grad(0,0,0,dy,'#d22a25','#f37539','#ff2517'),3)
 for(let i=0;i<4;i++)blade(0,0,(i%2?1:-1)*growth*(24+8*i),-growth*(48-i*5),4,'#ed381e',-1)
 save(dx,dy,open+.04,open+.04,.09*sin(t*6+k))
 show(lilies[k%3],-89,-121,178,171)
 back()
 for(let a=0;a<15;a++){
 let life=mod(t+a*.037,1.17),x=sin(a*43)*93*life,y=-life*(71+mod(97*a,157))
 dust(x,y,2.2*(1-life/1.17),a%2?'#ff8b38':'#ffed7f')
 }
 back()
}
function petals(t,dist,count,front){
 seed=front?195:281
 for(let i=0;i<count;i++){
 let vx=rand(23,165),z=rand(.56,1.23)*(front?1.7:.6),q=t*rand(1,3)+rand(0,23)
 let x=mod(rand(0,2390)-dist*z-t*vx+22*sin(q),2390)-395
 let y=mod(rand(0,1410)+t*rand(47,127)+35*cos(q),1410)-290
 let sz=rand(.5,2.7)*z,leaf=rand()<.35
 if(leaf){save(x,y,sz,sz,.54*sin(q)+.32);blade(0,0,rand(9,22),0,3.8*cos(q*2),i%4?'#61c5ce8a':'#ffa648da',1.8);back()}
 else {if(sz>2.6)glow(x,y,sz*5,sz*5,'#ff8427',.43);dot(x,y,sz*1.52,sz,'#ffe390e3')}
 }
}
function forestInit(){
 window.sky=art(1600,900,()=>{
 box(0,0,1600,900,grad(0,0,0,900,'#10103a','#255688','#68ced6','#12294f'))
 glow(944,346,900,649,'#8fecf5',.9)
 })
 window.layers=[0,1,2].map(woods)
 window.ground=groundPaint()
 window.lilies=[0,1,2].map(lilyPaint)
 window.fore=art(tile,970,()=>{
 seed=42
 for(let i=0;i<87;i++){spray(rand(0,tile),rand(0,153),pick([-1,1])*rand(.4,1.68),'#090f2e');spray(rand(0,tile),rand(831,977),rand(-1.7,1.7),'#060c25')}
 })
}
function river(t,dist,x0,x1){
 const top=609,left=max(-425,x0),right=min(2025,x1)
 if(left>=right)return
 save();c.beginPath();c.rect(left,top,right-left,620);c.clip()
 box(left,top,right-left,620,grad(0,top,0,970,'#4395af','#286185','#0b1b42'))
 // Copy in narrow horizontal ribbons. The reflection belongs to this same instant.
 let m=c.getTransform(),px=m.e,py=m.f+top*m.d
 c.globalAlpha=.78
 if(!window.mirror)window.mirror=surface(W,H)
 mirror.getContext('2d').drawImage(canvas,0,0)
 for(let y=0;y<440;y+=1.75){
 let h=1.75,dx=(1+y*.032)*(sin(y*.19+t*6)+.61*sin(y*.41-t*5)+.46*cos(y*1.7+t))
 let src=py-(y+h)*m.d/.57
 if(src<0)break
 c.drawImage(mirror,0,src,W,m.d*(h+.2)/.57,-px/m.a+dx,top+y,W/m.a,h+.3)
 }
 c.globalAlpha=1
 box(left,top,right-left,440,grad(0,top,0,940,'#4187a65a','#14224e38','#070f31a9'))
 seed=307
 for(let i=0;i<470;i++){
 let x=rand(-15,gap)-dist+800+18*sin(t*3+i),y=rand(0,448)
 let w=rand(2,88)*(.8+.24*sin(t*4+i))
 blade(x,y+top,w,.3,rand(.6,2.4),pick(['#71cbda9e','#faf1bc7d','#5790c69e','#1830665a','#162f577e']))
 }
 for(let i=0;i<13;i++){
 let s=mod(t*.64+i*.37,1),x=rand(0,gap)-dist+800,y=rand(659,902)
 c.globalAlpha=sin(s*PI)*.57
 c.beginPath();c.ellipse(x,y,86*s,10*s,0,0,TAU);c.strokeStyle='#baf9ff';c.lineWidth=1.36;c.stroke()
 }
 back()
}
function run(t){
 let {p,j,u,dist}=motion(t), drift=33*sin(t*1.4)
 let jump=ss(take-.65,take+.82,t)*ss(land+.68,land-.86,t)
 let z=1.05+.47*(1-ss(.21,2.4,t))-.17*jump+.26*ss(7,8.52,t)
 let x=829+drift+lerp(-123,123,u)*jump+101*ss(7.23,8.63,t)
 show(sky,0,0,1600,900)
 save(800,457,z);c.translate(-800,-443+13*sin(t*1.2)-25*jump)
 for(let n=0;n<3;n++){
 c.globalAlpha=[.86,.89,.98][n]-(n===2?.86*jump:.33*jump)
 repeat(layers[n],dist*[.104,.263,.576][n],-143)
 c.globalAlpha=1
 if(n===1){
 light(740+110*sin(t),294,670,493,'#60dafa',.42+.4*jump)
 for(let i=0;i<19;i++){let b=mod(i*277.3-dist*.29,2420)-270
 let w=19+108*(.55+.45*sin(i*25))
 trace([[b,-218],[b+w,-218],[b-401,675],[b-w-505,670]],grad(0,-144,0,669,'#74f9ff05','#81e3ff2b','#abe7ff00'),1,true)}
 }
 }
 box(-450,-240,2500,870,grad(0,0,0,640,'#05093175','#15378300','#1a5d944b'))
 light(908,380,689,278,'#3885ad',.32)
 petals(t,dist,242,false)
 let x0=x-dist-24,x1=x0+gap+95
 save()
 c.beginPath();c.rect(-450,320,clip(x0+450,0,2520),839);c.rect(clip(x1,-450,2050),320,clip(2050-x1,0,2500),839);c.clip()
 box(-450,833,2550,313,'#0a0c27');repeat(ground,dist-x+477,456,tile,490)
 back()
 let yy=468-174*j
 if(j<.85){glow(x,612,251,26,'#050923',.99*(1-j));light(x,607,263,18,'#ff440e',.38*(1-j))}
 for(let event of events){
 let {k,i,x:origin,t:start}=event,dt=t-start,bx=origin-dist+x
 if(dt<0||bx< -470||bx>2050)continue
 blossom(bx,610-k%2*4,.79+.21*sin(k*54+i*4),dt,mod(i*4+k,3))
 }
 light(x-122,yy,402,191,'#ff4210',.26)
 light(x-281,yy-43,245,96,'#ff661b',.37)
 seed=771
 for(let i=0;i<108;i++){
 let q=mod(t*1.74+rand(),1),a=x-275-q*590,b=yy-56+q*rand(-111,137)+sin(t*9-q*7)*22
 let h=rand(.8,3.8)*(1-q)
 blade(a,b,-rand(6,58),sin(q*19)*8,h,pick(['#ffdf67','#fd7433','#ffd89d','#ff5028']))
 }
 save(x,yy,1,1,(-.24*cos(PI*u))*ss(0,.14,u)*ss(1,.9,u))
 fox(t,p,u,j);back()
 if(t>take-1.25&&t<land+1.25){
 river(t,dist,x0-24,x1+24)
 for(let side of [0,1]){
 let sx=side?x1:x0
 if(sx< -550||sx>2130)continue
 save(sx,611,side?-1:1,1)
 seed=726+side
 for(let a=0;a<63;a++)blade(rand(-74,1),rand(-15,15),rand(1,60),rand(-93,-16),rand(1,6),pick(["#1a415f","#225577","#173554"]))
 path("M-61 -17 L57 32 L90 189 L155 469 L-61 512Z","#0b1533")
 for(let i=0;i<53;i++){
 let h=i*8,x=rand(-16,29)+h*.19,w=rand(53,128),r=rand(.35,.91)
 save(x,h,w/80,r*w/80)
 path('M-80 -12 L-37 -56 L23 -61 L67 -31 L85 19 L46 53 L-53 42Z',grad(0,-65,0,47,'#24577b','#0c1e41','#0a1533'))
 path('M-80 -12 L-37 -56 L23 -61 L67 -31 L16 -21 L-11 -7Z',i<16?'#36788b':'#1e395e')
 path('M-48 -29 L-8 -44 L45 -39 L-16 -31Z','#5da9b594')
 path('M15 -20 L66 -31 L85 19 L39 -8Z','#37678c83')
 back()
 }
 for(let i=0;i<43;i++)blade(rand(-80,55),rand(1,46),rand(-52,49),rand(-82,-19),rand(2,7),pick(['#408da1','#1b486c','#173954','#23667c']))
 for(let i=0;i<21;i++)blade(rand(36,196),rand(630,785)-611,rand(24,93),0,1.6,'#a4effc83')
 back()
 }
 }
 petals(t,dist,94,true)
 back()
 let q=dist*1.3
 if(jump<1){
 c.globalAlpha=(1-jump)*.94
 // Keep the eye visible for the leap and break up the track with three passes.
 save()
 repeat(fore,q,-34,tile,970);back()
 for(let at of [1.32,2.87,7.52]){
 let ax=820-(dist-motion(at).dist)*1.97
 if(ax> -450&&ax<2200){
 save(ax,900,1,1,-.15)
 box(-48,-1100,95,1150,grad(-48,0,47,0,'#0a1032b5','#060c28f2','#07102cdb'))
 box(39,-1100,6,1150,'#133453');back()
 }}
 c.globalAlpha=1
 }
}
