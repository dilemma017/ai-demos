// The Longest Second. Coordinates in metres, Y up. Paint in half-resolution units.
const PI=Math.PI, TAU=2*PI,{sin,cos,abs,min,max,sqrt,pow,hypot,atan2,exp}=Math
let seed=81743
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const R=(l,h)=>l+(h-l)*rand(),pick=a=>a[Math.floor(rand()*a.length)],mix=(a,b,t)=>a+(b-a)*t,
cl=x=>max(0,min(1,x)),sm=x=>cl(x)**2*(3-2*cl(x)),ease=(x,a,b)=>sm((x-a)/(b-a)),bell=(x,c,w)=>exp(-(((x-c)/w)**2))
function key(t,...a){for(let i=2;i<a.length;i+=2)if(t<=a[i])return mix(a[i-1],a[i+1],ease(t,a[i-2],a[i]));return a.at(-1)}
let g,screen,sky,range,village,pines,grain,flake,dust
function paper(w,h,s=2){let c=document.createElement('canvas');c.width=w*s;c.height=h*s;g=c.getContext('2d',{alpha:true,willReadFrequently:true});g.scale(s,s);return c}
function shape(points,c,edge,width=1,closed=true){
 g.beginPath();for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);if(closed)g.closePath()
 if(c){g.fillStyle=c;g.fill()}if(edge){g.lineJoin='round';g.lineCap='round';g.strokeStyle=edge;g.lineWidth=width;g.stroke()}}
const line=(c,w,...p)=>shape(p,null,c,w,false),rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
function oval(c,x,y,rx,ry=rx,a=0){g.beginPath();g.ellipse(x,y,abs(rx),abs(ry),a,0,TAU);g.fillStyle=c;g.fill()}
function ramp(gr,s){s.forEach((v,i)=>gr.addColorStop(i/(s.length-1),v));return gr}
const grad=(x,y,X,Y,...s)=>ramp(g.createLinearGradient(x,y,X,Y),s),vert=(a,b,...s)=>grad(0,a,0,b,...s)
function glow(x,y,r,c,a=1,s=1){g.save();g.translate(x,y);g.scale(1,s);g.globalAlpha*=a;rect(ramp(g.createRadialGradient(0,0,0,0,0,r),[c+'cd',c+'41',c+'12',c+'00']),-r,-r,r*2,r*2);g.restore()}
function star(x,y,r,c){oval(c,x,y,r*.27);shape([x-r,y,x-r*.16,y-r*.14,x,y-r*1.35,x+r*.14,y-r*.14,x+r,y,x+r*.16,y+r*.14,x,y+r*1.35,x-r*.16,y+r*.14],c)}
function pine(x,y,h,tone,lit){let w=h*R(.12,.22)
 line(tone,h*.025,x,y,x,y-h)
 for(let j=0;j<13;j++){let v=j/14,yy=y-h+h*v,d=w*(v+.17)
 for(let i of [-1,1]){let dx=i*d*R(.7,1.3),b=yy+h*R(.045,.15)
 shape([x,yy-h*.045,x+dx*.42,yy,x+dx,b,x+dx*.73,b-h*.012,x+dx*.87,b+h*.025,x,b-h*.035],tone)
 if(lit&&rand()<.75)shape([x,yy-h*.04,x+dx*.48,yy,x+dx,b,x+dx*.4,yy+h*.035,x,yy+h*.022],i<0?'#84c4ef88':'#427ac588')
 }}}
function buildSky(){
 sky=paper(3880,2280);g.translate(1940,2060)
 rect(vert(-1920,70,'#020622','#07123b','#102961','#18346b','#4794ac'),-1940,-2060,3880,2280)
 glow(-360,-550,1250,'#00648c',.38,.75)
 for(let i=0;i<10500;i++){let x=R(-1940,1940),y=R(-2010,-90),r=R(.35,1.65)*(rand()**3+.31)
 oval(pick(['#e4faff97','#dcf5ff','#bdefff77','#b1d5ff']),x,y,r)
 if(i%96==0){glow(x,y,17,'#79daff',.7);star(x,y,R(3,8),'#efffff')}}
 // Striated auroral curtains
 g.globalCompositeOperation='lighter'
 for(let k=0;k<3;k++){
 for(let x=-2060;x<2170;x+=.52){
 let f=x+310*k,y=-274-241*k+126*sin(f*.003)+53*sin(f*.007+2)+12*sin(f*.016)+7*sin(f*.031)-.000027*x*x,
 h=310+150*sin(x*.006+k)+R(0,74),a=(.6+.24*sin(.025*x)+.12*sin(.062*x)+.09*sin(.24*x))*R(.33,1)*(.72+.26*cos(.007*x+k))
 let s=130*sin(.002*x)-95,dx=s*.9
 let c=grad(x,y+24,x+dx,y-h,k==1?'#47ffce00':'#75ffaf00',k==1?'#20ceba':'#20fe63','#02936cac','#4571d64a','#171ac100')
 g.globalAlpha=a*(k==0?.196:.10)
 shape([x,y+20,x+2.6,y+20,x+dx+2.6,y-h,x+dx,y-h],c)
 g.globalAlpha=a*.055;line('#34fa92',1.45,x,y-47,x+dx*.15,y-47-h*.15)
 }}
 g.globalAlpha=1;g.globalCompositeOperation='source-over'
}
function crag(a,b,rough,n){
 if(n==0)return [a]
 let mid=[mix(a[0],b[0],.5),mix(a[1],b[1],.5)+R(-rough,rough)]
 return [...crag(a,mid,rough*.54,n-1),...crag(mid,b,rough*.54,n-1)]}
function mountains(){
 range=paper(3900,1140);g.translate(1950,680)
 for(let k=0;k<3;k++){
 let outline=[],last=[-2100,0]
 for(let x=-1970;x<2300;){
 let h=R(115,370)*(1-k*.13)+80*sin(.008*x+2*k),y=-h+k*82
 let peak=[x,y],right=[x+R(110,265),R(-70,35)+k*62]
 let points=[...crag(last,peak,30,6),...crag(peak,right,35,6)]
 outline.push(...points);last=right;x=right[0]+R(90,250)}
 let base=['#456da0','#254278','#111f4f'][k],low=['#82c4d2','#4876a5','#244578'][k]
 shape([...outline.flat(),2400,500,-2300,500],vert(-300,280,base,low));g.save();g.clip()
 for(let j=0;j<outline.length-1;j++){
 let [x,y]=outline[j],[X,Y]=outline[j+1],light=outline[max(0,j-6)][1]>outline[min(outline.length-1,j+6)][1],
 len=R(25,190),dx=len*(.52*sin(x*.024)-.45),w=R(6,36),
 c=(light?['#bde6f8','#96ceee','#61a3da']:['#7aafdb','#4076ae','#29528e'])[k]
 shape([x,y,X+w,Y+8,x+dx*.46+w*.35,y+len*.5,x+dx,y+len,x+dx*.48-w*.29,y+len*.32],grad(x,y,x+dx,y+len,c+'cc',c+'00'))
 if(rand()<.7)shape([x,y-2,X+8,Y-3,x+dx*.22,y+len*.23,x+dx*.13,y+len*.07,x+dx*.26-7,y+len*.24,x-5,y+5],light?'#caf1ff99':'#63a2d677')
 if(j%3==0)line(base+'63',R(.8,3),x,y+12,x+dx*.35,y+len*.36,x+dx*.6,y+len*.9)}
 rect(vert(-170,240,'#5180cd00','#5789cc6a','#8ed8ebae'),-1950,-170,3900,610)
 g.restore()}
 for(let i=0;i<2500;i++){let x=R(-1950,1950),y=120+51*sin(.004*x)+R(-15,92);pine(x,y,R(9,43),'#193864',false)}
}
function cabin(x,y,w,church=false){
 let h=w*(church?2.45:R(.44,.9)),l=w*.63,b=y-h,r=w*.36
 let wall=pick(['#3b3557','#26305b','#542e50','#192756'])
 rect(wall,x-l,b,w,h);rect('#0c1942',x,b,w-l,h)
 shape([x-w*.72,b+1,x-.45*w,b-r,x+w*.22,b-r,x,b+1],vert(b-r,b,'#c7e9fd','#5284bb'))
 shape([x-.05*w,b,x+.18*w,b-r,x+.41*w,b], '#162246')
 line('#c4f7ff',w*.04,x-.72*w,b,x-.45*w,b-r,x+.2*w,b-r,x+.4*w,b)
 if(church){
 shape([x-.45*w,b,x-.24*w,b-w*1.37,x+.02*w,b],'#091b44')
 line('#a2daef',2,x-.46*w,b,x-.24*w,b-w*1.37)
 star(x-.24*w,b-w*1.37,4,'#fffaac')
 oval('#ffe098',x-.28*w,b+.26*w,.126*w)}
 for(let j=0;j<3;j++)for(let m=0;m<Math.floor(h/(.27*w));m++){
 if(rand()<.3)continue;let X=x+w*(-.53+j*.185),Y=y-w*(.1+.26*m)
 rect(pick(['#ffb34e','#fff3ba','#ff8045']),X,Y-.14*w,.085*w,.14*w)
 glow(X,Y,w*.24,'#ff8923',.48)}
}
function valley(){
 village=paper(3900,1800);g.translate(1950,-20)
 let edge=x=>182+39*sin(x*.006)+48*sin(x*.002+1)
 let p=[];for(let x=-1950;x<=1950;x+=5)p.push(x,edge(x))
 shape([...p,1950,1820,-1950,1820],vert(90,1040,'#375586','#172957','#071432','#06122b'))
 for(let i=0;i<11000;i++){
 let x=R(-1950,1950),y=edge(x)+R(-18,370),w=R(.45,2.4)
 if(sin(x*.018+y*.021)+sin(y*.074-x*.011)<-.3)continue
 oval(pick(['#ffdc7f','#ffae62','#fa9941','#ffc85a','#fff8c0']),x,y,w*1.4,w)
 if(i%5==1)glow(x,y,18,'#ff8342',.74)}
 for(let j=0;j<5;j++){
 let offset=-1730+j*785
 for(let v=0;v<1;v+=.003){
 let x=offset+370*v+150*sin(v*9+j)+83*sin(13*v),y=edge(x)+42+620*v
 glow(x,y,21,'#fd7525',.34);oval('#ffefa7',x,y,1+v*2)}
 }
 for(let y=300;y<1070;y+=25){
 for(let x=-1940;x<1930;){
 let w=R(7,24)*y/320,X=x+R(-10,10),Y=y+R(-14,14)
 if(sin(x*.009+y*.012)+sin(x*.004-y*.009)>.14&&rand()<.84){
 cabin(X,Y,w);if(rand()<.13)glow(X,Y,w*1.75,'#ff8b38',.42)
 }else pine(X,Y,w*R(.7,2.8),pick(['#12214a','#0d2044','#0a193b']),true)
 x+=w*R(1,1.7)}
 if(y==625){cabin(-492,642,66,true);cabin(660,642,62,true)}}
 rect(vert(650,1140,'#0e214000','#081632'),-1950,650,3900,1170)
 for(let i=0;i<490;i++)pine(R(-1950,1950),R(990,1540),R(130,415),'#071530',true)
}
function init(w){
 buildSky();mountains();valley()
 grain=paper(512,512,1);let a=g.createImageData(512,512)
 for(let i=0;i<a.data.length;i+=4){a.data[i]=a.data[i+1]=a.data[i+2]=rand()<.5?255:0;a.data[i+3]=R(0,12)}g.putImageData(a,0,0)
 screen=paper(1920,1080,w/1920)
}

let t,u,flight,roll,yaw,pitch,focal,dist,ox,oy,angle,X,Y,H,pose
const plus=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,f)=>a.map(v=>v*f),lerp=(a,b,f)=>plus(a,mul(sub(b,a),f))
function clock(t){
 let k=[[0,-1.25,1],[1.56,0,.62],[3.75,.65,.115],[6,.83,.069],[8,1.02,.15],[9.85,1.55,.61],[12,3.54,1]]
 for(let i=1;i<k.length;i++)if(t<=k[i][0]){
 let [a,b,v]=k[i-1],[c,d,w]=k[i],p=(t-a)/(c-a)
 return mix(b,d,sm(p))+(c-a)*p*(1-p)*(v*(1-p)-w*p)}
}
const land=15.5
function terrain(x){return x<0?.53*x+.038*x*x/(1+abs(x)*.09):x<=7?0:-3.569- .77*(x-land)+.009*(x-land)**2}
function slope(x){return atan2(terrain(x+.01)-terrain(x-.01),.02)}
function project([x,y,z]){
 let h=x*cos(yaw)-z*sin(yaw),d=x*sin(yaw)+z*cos(yaw),v=y*cos(pitch)-d*sin(pitch),p=focal/max(.08,dist-d*cos(pitch)-y*sin(pitch))
 return [ox+p*h,oy-p*v,p]}
function ground(x,z,dh=0){return project([x-X,terrain(x)+dh-Y,z])}
function xy(a){return a.slice(0,2)}
function scene(t0){
 t=t0;u=clock(t);X=u*10;flight=cl(u/1.55)
 roll=TAU*(.5*ease(t,1.84,4.81)+.5*ease(t,6.65,9.78))
 yaw=key(t,0,.31,1.4,-.17,3.84,-.51,6.1,.12,8.35,.67,9.9,.15,12,-.57)
 pitch=key(t,0,.18,2,-.11,4.2,-.15,6,.086,8,.06,9.8,.13,12,.26)
 focal=1510
 dist=key(t,0,3.05,1.32,3.99,2.65,4.85,4.65,3.94,6.12,2.79,7.88,3.43,9.2,4.65,10,4.37,10.8,3.68,12,6.5)
 ox=key(t,0,798,2,866,4,960,8,960,10,791,12,1090)
 oy=key(t,0,537,1.6,483,3.35,534,6,523,8,541,10,481,12,548)
 oy+=15*bell(t,9.948,.058)-9*bell(t,10.05,.08)
 let tuck=ease(u,.08,.63)*(1-ease(u,1.04,1.51)),compression=.5*(1-ease(u,-.28,-.04))+1.07*bell(u,1.711,.145)+.35*ease(u,1.8,2.25)
 let tilt=atan2(.53,1),end=atan2(-.77,1)
 angle=u<=0?slope(X-.02):u>=1.55?TAU+slope(X):mix(tilt,TAU+end,.55*flight+.45*sm(flight))
 pose=tuck
 let alpha=.25+.68*tuck+.44*compression,beta=.23+1.12*tuck+.94*compression
 H=.15+.418*cos(alpha)+.454*cos(beta)
 let height=H*cos(angle),dx=H*sin(angle)
 Y=(u<=0||u>=1.55)?terrain(X):5.3*u-4.905*u*u
 // Blend from snow contact to a ballistic pelvis trajectory
 let free=ease(u,0,.32)*(1-ease(u,1.29,1.55))
 let dy=mix(height,.945-.17*flight,free)
 Y+=dy
 let shift=-dx*(1-free)
 function body([x,y,z]){return [shift+x*cos(angle)-y*sin(angle),x*sin(angle)+y*cos(angle),z]}
 let lean=.31+.55*tuck+.36*compression+.23*sin(angle)-.38*ease(u,-.25,.04)*(1-ease(u,.04,.48))
 lean+=.29*ease(u,1.15,1.5)
 let shoulder=[.525*sin(lean),.525*cos(lean),0]
 let legs=[],arms=[]
 for(let s of [-1,1]){
 let hip=[0,0,s*.105],knee=plus(hip,[.454*sin(beta+s*.085*tuck),-.454*cos(beta+s*.085*tuck),s*(.035+.084*tuck)])
 let ankle=plus(knee,[-.418*sin(alpha+s*(.13*tuck+.083)),-.418*cos(alpha+s*.13*tuck),s*(.049+.04*tuck)])
 let tip=.069*s*tuck+.074*tuck
 let base=plus(ankle,[0,-.15,0])
 legs.push({hip,knee,ankle,base,tip,s})
 let arm0=plus(shoulder,[0,0,.199*s])
 let a=key(u,-1.25,-1.43,-.25,-.98,0,-1.88,.27,-2.14,.6,s>0?.05:-1.9,1.02,s>0?.2:-1.7,1.41,s>0?-1.51:1.04,1.7,-.87,2.6,-1.38,3.6,-1.13)
 let b=key(u,-1.25,-1.05,-.3,.26,.04,-1.42,.28,-1.98,.61,s>0?.55:-2.42,1.04,s>0?.57:-1.69,1.48,s>0?-.63:1.61,1.73,.42,2.4,-.94,3.6,-.65)
 let spread=(.25+.46*sin(PI*flight)**2)*(s>0?1-.89*tuck:1)
 let elbow=plus(arm0,[.314*sin(a)*cos(spread),-.314*cos(a)*cos(spread),s*.314*sin(spread)])
 let wrist=plus(elbow,[.3*sin(b)*cos(spread*.68),-.3*cos(b)*cos(spread*.68),s*.3*sin(spread*.68)])
 arms.push({arm0,elbow,wrist,s})}
 return {P:p=>project(body(p)),legs,arms,shoulder,lean,compression}
}
const ink='#100e2e',light='#ddffff',rose='#ff2054',sun='#ffac59'
function frame(a,b,cb){
 let dx=b[0]-a[0],dy=b[1]-a[1],z=(a[2]+b[2])/2000
 g.save();g.translate(...xy(a));g.rotate(atan2(dy,dx));g.scale(z,z);cb(hypot(dx,dy)/z);g.restore()}
function suit(a,b,w,W,k,detail=0){
 frame(a,b,L=>{
 let pal=[['#ff7081','#ff1248','#af0048','#4d1047'],['#6389bd','#263562','#151737','#090e2b'],['#b33a70','#ae0442','#770434','#370c33'],['#425588','#1b2b50','#121439','#0b0c25']][k]
 let pts=[-w*.72,-w*.44,-w*.3,-w*.94,.25*L,-w,.53*L,-.96*w,.6*L,-w*1.03,.82*L,-W*.92,.94*L,-W*1.04,L+W*.36,-.82*W,L+W*.53,W*.45,L,W,.79*L,1.12*W,.72*L,W,.53*L,w*1.02,.34*L,w,.27*L,w*.92,-w*.36,w*.93,-w*.83,w*.42]
 shape(pts,vert(-w,w,...pal),ink,8)
 g.save();g.clip()
 shape([-w,-w,.31*L,-w,.76*L,.58*W,.2*L,.76*w,-w,1.1*w],pal[1])
 shape([L,-W,.54*L,-w*.42,.68*L,-.17*w,.4*L,-.41*w,.04*L,.75*w,.72*L,.29*W,.51*L,.67*w,L+.45*W,W],pal[2])
 shape([.05*L,-w,.6*L,-w,.29*L,-.59*w,.53*L,-.67*w,.24*L,-w*.26],pal[0]+'99')
 for(let j=0;j<21;j++){
 let x=R(0,L),y=R(-w,w)
 line(j%2?'#ffffff14':'#06082910',R(1,5),x,y,x+R(3,L*.25),y-R(3,14))}
 if(detail==1){
 shape([.23*L,-w,.45*L,-w,.55*L,w,.33*L,w],vert(-w,w,'#fffbea','#ffecb4','#ef5e65'))
 line('#ffb95a',10,.51*L,-w,.61*L,w)}
 if(detail==2){
 line('#7098bf',5,L*.16,-w*.62,L*.33,w*.21,L*.62,w*.14)
 line('#080f2b',13,L*.16,-w*.54,L*.36,w*.18)}
 if(detail==3){line(ink,28,L*.07,-w,L*.09,w);line('#d4f1ff',6,L*.07,-w,L*.09,w)}
 line(pal[0],11,-w,-w*.76,.16*L,-w*.91,.38*L,-w*.86,.57*L,-w*.93)
 line(pal[3],12,.81*L,W*.75,.58*L,W*.55,.76*L,W*.64,L,.24*W)
 g.restore()})
}
function skier({P,legs,arms,shoulder,lean}){
 seed=95421
 function ski({base,tip,s}){
 function pt(x,y,z){return P(plus(base,[x*cos(tip)-y*sin(tip),x*sin(tip)+y*cos(tip),z+x*.055*s]))}
 let profile=[[-834,87],[-807,48],[-749,21],[-680,13],[-331,14],[0,21],[426,14],[734,16],[829,33],[896,70],[936,111]]
 function band(a,b,y,d,c,ed){
 let points=(z,h)=>profile.flatMap(([x,v])=>xy(pt(x*.001,(v+h)*.001,z*.001)))
 let p=points(a,y),q=points(b,d)
 let paired=[];for(let i=q.length-2;i>=0;i-=2)paired.push(q[i],q[i+1])
 shape([...p,...paired],c,ed,2)}
 band(-59,59,-16,-16,ink,ink);band(-59,59,0,0,s>0?'#ff4666':'#11bccd',ink)
 band(59,59,0,-20,'#041536',ink)
 band(60,60,-11,-16,light)
 for(let [x,v] of [[-.67,-.44],[.48,.65],[.67,.73],[.746,.779]])line(s>0?'#ffd66c':'#a2ffff',.012*P(base)[2],...xy(pt(x,.018,.062)),...xy(pt(v,.019,.062)))
 }
 function leg(l){
 let {hip,knee,ankle,base,s}=l
 let A=P(hip),B=P(knee),C=P(ankle)
 suit(A,B,132,108,s<0?3:1,2);suit(B,C,107,82,s<0?3:1,3)
 frame(P(base),P(plus(base,[1,0,0])),()=>{
 shape([-162,-19,-159,-68,-88,-72,-102,-205,72,-220,89,-125,127,-92,180,-72,191,-23],vert(-211,-15,'#dafcff','#79a6c8','#274579'),ink,9)
 shape([-128,-42,-93,-135,74,-137,88,-90,182,-66,183,-26],ink)
 line('#fe8761',15,-95,-166,67,-177)
 line('#fce9a3',13,-44,-110,74,-116,105,-78)
 line('#bdeafa',12,-124,-36,173,-36)
 rect(ink,-192,-63,68,42);rect('#78afce',-187,-61,47,10);rect(ink,151,-57,59,33)})}
 function arm({arm0,elbow,wrist,s}){
 let a=P(arm0),b=P(elbow),c=P(wrist)
 suit(a,b,103,87,s<0?2:0,1);suit(b,c,89,69,s<0?2:0)
 frame(b,c,L=>{g.translate(L,0)
 shape([-25,-63,85,-72,146,-42,158,17,112,65,21,65,-32,45],vert(-61,65,'#52729e','#0f193b','#0a0a23'),ink,8)
 line('#c5f8ff',7,19,-61,83,-64,118,-44)
 line('#ffad56',12,4,-56,2,45)
 oval(ink,62,47,46,26,-.4)
 line('#4c668a',6,42,38,86,26)})}
 ski(legs[0]);leg(legs[0]);arm(arms[0])
 let hip=P([0,0,0]),neck=P(shoulder)
 suit(hip,neck,185,173,0)
 frame(hip,neck,L=>{
 shape([-98,-140,12,-198,134,-166,253,-101,118,-75,18,-32,-86,43], '#800734')
 line('#ff5164',12,-73,-136,51,-167,136,-151)
 line('#351038',17,12,128,L-98,132,L,99)
 line('#ffa875',5,0,132,L-90,138,L,100)
 line('#57083a',15,45,-166,92,-76,147,-53)
 line('#ff6875',7,48,-170,95,-81)
 shape([L-120,-127,L-63,-222,L+75,-232,L+128,-165,L+51,80,L-27,120,L-46,-90],vert(-230,80,'#ff7670','#eb0b49','#6c103a'),ink,9)
 line('#ffbd96',10,L-72,-204,L+38,-217,L+71,-205)})
 leg(legs[1]);ski(legs[1])
 // helmet and mirrored amber goggles
 let head=plus(shoulder,[.204*sin(lean*.53+.24)+.036*pose,.204*cos(lean*.53+.24)+.031*pose,0])
 let C=P(head)
 let ang=atan2(neck[0]-C[0],C[1]-neck[1])
 g.save();g.translate(...xy(C));g.scale(C[2]*.001,C[2]*.001);g.rotate(-ang*.0+atan2(C[1]-neck[1],C[0]-neck[0])+PI/2-.16+.12*pose)
 oval(ink,1,16,144,157)
 shape([-137,51,-162,4,-153,-65,-118,-121,-62,-157,20,-167,106,-140,151,-93,177,-54,140,-35,96,-12,71,57,20,99,-76,99],vert(-160,85,'#fffcec','#b5deef','#486495'),ink,9)
 shape([-149,-59,-91,-67,-12,-145,42,-153,-33,-53,-126,-18,-157,-21],'#f4234f')
 line('#ffffff',8,-124,-102,-66,-143,10,-157,71,-144)
 for(let j=0;j<3;j++)line(ink,9,38+j*22,-99,47+j*22,-115)
 line(ink,47,-147,18,-13,4,98,-16)
 line('#f25849',11,-147,13,22,0)
 oval(ink,-51,65,55,61);oval('#3f5980',-52,57,38,45)
 shape([48,-24,115,-55,164,-51,179,-22,175,29,157,48,127,42,104,69,63,59,41,12],grad(90,-53,138,63,'#fffde0','#ffda50','#fc6023','#bb1247','#5c0d61'),ink,11)
 shape([53,-13,125,-47,160,-44,131,-21,87,-8,64,23],'#fff9b8')
 line('#fff',5,72,-11,110,-32,151,-41)
 shape([72,77,120,56,151,64,133,118,86,148,-12,132],'#172349')
 line('#7797b0',6,74,89,115,74,142,76)
 g.restore();arm(arms[1])
 let shine=bell(t,1.51,.13)+bell(t,5.87,.28)+bell(t,9.92,.17)
 if(shine>.001){
 g.save();g.globalCompositeOperation='lighter';g.globalAlpha=shine*.78
 let face=atan2(C[1]-neck[1],C[0]-neck[0])+PI/2-.16+.12*pose
 let x=C[0]+.125*C[2]*cos(face),y=C[1]+.125*C[2]*sin(face)
 glow(x,y,93,'#ff9348',.8);glow(x,y,164,'#ffcc6f',.92,.038);star(x,y,17,'#ffffce')
 g.restore()}
}

function backdrop(){
 let h=key(t,0,466,2.5,755,4.52,575,5.92,463,7.44,672,9,605,10.6,492,12,466),pan=832*yaw-960
 g.drawImage(sky,-1940-pan,h-2060,3880,2280)
 for(let i=0;i<36;i++){let x=sin(31*i)*1320+950-pan,y=h-545-421*cos(7*i)
 star(x,y,3.8+3*sin(t*3+i*53),'#ceffff')}
 g.drawImage(range,-1950-pan-X*3,h-680,3900,1140)
 g.drawImage(village,-1950-pan-X*6,h+20,3900,1800)
}
function piste(){
 seed=193
 for(let side of [-1,1]){
 let a=side==-1?max(-27,X-17):max(12,X-15),b=side==-1?min(0,X+15):min(56,X+19)
 if(a>=b)continue
 let width=side<0?2.16:3.85
 function path(z,y=0){let l=[];for(let i=0;i<=105;i++)l.push(...xy(ground(mix(a,b,i/105),z,y)));return l}
 function strip(z,h,c){let p=path(z,h);shape([...p,40000,40000,-40000,40000],c)}
 for(let i=Math.ceil(a/2);i<=b/2;i++){
 seed=4821+i*721;let x=i*2,[px,py,s]=ground(x,-width-.14)
 if(x<12&&x>-1)continue; if(s>1100||abs(px-960)>1650)continue
 pine(px,py+s*.42,s*R(.87,3.44),'#10204a',true)}
 for(let x=Math.ceil((a+1)/6)*6-1;x<b;x+=6){let [px,py,s]=ground(x,-width+.04)
 if(s>960)continue
 line('#10234d',.026*s,px,py,px,py-1.6*s)
 shape([px,py-1.6*s,px-.37*s,py-1.53*s,px-.35*s,py-.76*s,px,py-.86*s],'#fa274e')
 line('#ffdd98',s*.06,px,py-1.4*s,px-.36*s,py-1.23*s)
 glow(px,py-s*1.6,s*.23,'#ffb34a');oval('#fff8bb',px,py-s*1.6,s*.028)}
 // Tessellate the runway, retaining the break at the takeoff
 let near=min(width,(dist-.24)/cos(yaw))
 let far=path(-width),front=path(near)
 function rev(l){let r=[];for(let i=l.length-2;i>=0;i-=2)r.push(l[i],l[i+1]);return r}
 if(side<0 && X>-3){
 let edge=ground(0,-width)
 shape([...xy(ground(0,near)),...xy(ground(0,near,-7)),...xy(ground(0,-width,-7)),...xy(edge)],vert(edge[1],edge[1]+790,'#4e8eca','#163063','#0a1542'))
 for(let i=0;i<56;i++){
 seed=i*714133;let z=R(-width,near)
 shape([...xy(ground(0,z)),...xy(ground(0,z+.19,-.09)),...xy(ground(0,z+.1,-R(.11,1.53)))],'#95ddff52')}}
 let ref=ground(max(a,min(b,X)),0)
 shape([...far,...rev(front)],grad(ref[0]-sin(slope(max(a,min(b,X))-.01))*850,ref[1]-cos(slope(max(a,min(b,X))-.01))*850,ref[0]+sin(slope(max(a,min(b,X))-.01))*450,ref[1]+cos(slope(max(a,min(b,X))-.01))*450,'#4d8acb','#9cdbfc','#e4fbff','#82baec'))
 g.save();g.clip()
 for(let j=0;j<1750;j++){
 seed=j*98171;let x=R(-25,58),z=R(-width,width),l=R(.02,1.15)
 if(z>near||x<a||x>b)continue
 let p=ground(x,z);if(abs(p[0]-960)>1650||abs(p[1]-540)>1650)continue
 line(pick(['#3a83c936','#4976c535','#eeffffda','#f7ffffa0']),R(.002,.026)*p[2],...xy(p),...xy(ground(min(b,x+l),z+.009)))}
 for(let z of [-width+.2,-width+.23,-width+.47]){
 let p=path(z)
 line('#356dcd91',z==-width+.47?11:3,...p)}
 if(X>a-.06&&X<b+.06){
 let [x,y,s]=ground(X,0)
 g.save();g.translate(x,y);g.rotate(-slope(X));glow(0,0,s*1.6,'#35428b',.86,.139)
 oval('#2c458a98',0,1,.78*s,.053*s);g.restore()}
 g.restore()
 line('#e1feff',4,...far)
 }
}
function snow(front){
 seed=front?378:9811
 for(let i=0;i<(front?87:430);i++){
 let f=R(.12,1)*(front?1.86:.63)
 let x=((R(0,3200)-u*340*f+5000)%3200)-640,y=((R(0,3000)+u*181*f+3600)%3000)-950
 let r=R(.6,3.42)*f
 oval('#edffffaa',x,y,r,r*.75)
 if(front&&r>3.7){glow(x,y,r*3.1,'#e0faff',.42);star(x,y,r*(1.44+.51*cos(i+3*t)),'#dbffffb0')}}
}
function spray(front){
 seed=front?71237:912
 for(let j=Math.floor((u-.92)*2180);j<u*2180;j++){
 seed=Math.imul(j,896723)+(front?71237:912);rand()
 let emit=j/2180,age=u-emit
 if(emit>0&&emit<1.55)continue
 let impact=bell(emit,1.674,.155),speed=R(.68,2.81)+impact*R(2.5,8.2)
 let x=10*emit-R(.12,.77)+age*(R(4,9.95)-speed*.22),z=(front?1:-1)*(.18+age*R(.21,1.42))
 let p=project([x-X,terrain(10*emit)-Y+age*(speed+min(0,6*sin(slope(10*emit))))-5.3*age*age+R(.015,.092),z])
 if(abs(p[0]-960)>1560||abs(p[1]-540)>1120)continue
 let r=R(.002,.014)*p[2]*(1+1.55*impact)
 g.globalAlpha=cl(1-age*1.4)
 if(j%5==0)glow(p[0],p[1],r*14,'#ebffff',.76)
 else oval(pick(['#efffff','#d9faff','#a3e1ff']),p[0],p[1],r*1.5,r,.31)}
 g.globalAlpha=1
 if(u>1.55&&u<2.52) {
 seed=front?719:491
 for(let j=0;j<320;j++){
 let age=u-1.55-R(0,.14),z=R(0,1.46)*(front?1:-1),x=land+R(-.68,.78)+age*R(2,8.4)
 let [px,py,s]=project([x-X,terrain(x)-Y+age*R(1.7,7.8)-age*age*8,z])
 let r=R(.021,.123)*s*min(1,age*8)
 if(age<0||age>.76||abs(px-960)>1400||abs(py-540)>975)continue
 g.globalAlpha=cl((.76-age)*1.8)
 if(j%3==0)glow(px,py,r*3.1,'#e1fbff',.91)
 else {oval('#f6ffffaa',px,py,r*.53,r*.35,.7);if(j%13==0)star(px,py,r*.99,'#ffffff')}
 }
 g.globalAlpha=1}
}
function draw(time){
 let sk=scene(time)
 rect('#111b46',0,0,1920,1080)
 g.save();g.translate(960,540);g.rotate(roll);g.translate(-960,-540)
 backdrop();snow(false);piste();spray(false);skier(sk);spray(true);snow(true);g.restore()
 rect(ramp(g.createRadialGradient(960,488,325,960,500,1180),['#01081800','#03051a11','#06022665']),0,0,1920,1080)
 g.save();g.resetTransform();rect(g.createPattern(grain,'repeat'),0,0,screen.width,screen.height);g.restore()
}
