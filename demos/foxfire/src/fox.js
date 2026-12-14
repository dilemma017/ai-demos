// Joint tracks are local to the moving rib cage. During stance the ground owns the toes.
function joints(q,rear) {
 let keys=rear?[
 [0,-15,47,-28,102,21,142],[.09,-40,48,-82,94,-31,142],[.19,-65,53,-122,102,-88,142],
 [.28,-94,60,-168,88,-156,125],[.41,-132,41,-202,64,-244,76],[.55,-144,20,-219,42,-269,57],[.7,-121,32,-184,40,-229,72],[.84,-53,47,-94,85,-80,127],[.94,-19,43,-30,87,20,126],[1,-15,47,-28,102,21,142]]:[
 [0,92,55,147,114,172,142],[.085,80,54,112,113,123,142],[.19,53,56,62,116,63,142],
 [.28,31,53,15,109,11,132],[.4,16,48,-28,92,-42,118],[.54,16,49,31,99,-2,110],[.66,52,45,110,87,89,108],[.78,94,34,168,60,195,81],[.88,111,39,185,69,212,87],[.96,100,47,165,89,186,128],[1,92,55,147,114,172,142]]
 let i=1;while(keys[i][0]<q)i++
 let a=keys[i-1],b=keys[i],u=(q-a[0])/(b[0]-a[0])
 return a.slice(1).map((v,k)=>lerp(v,b[k+1],u))
}
function limb(k,p,u,j,hip,shoulder,still){
 let rear=k<2,far=k%2===0,q=mod(p-paws[k],1)
 let [x,y,a,b,d,e]=joints(q,rear)
 let phase=ss(0,.23,u)*(1-ss(.73,1,u))
 let leap=rear?[-131,27,-191,47,-242,55]:[110,31,183,45,225,57]
 if(far)leap=rear?[-115,41,-173,73,-213,90]:[95,43,157,72,187,94]
 leap[3]+=sin(TAU*u+(far?1.5:0))*9
 leap[5]+=sin(TAU*u+(far?1.5:0))*14
 let pose=rear?(far?[-60,59,-89,108,-72,142]:[-84,57,-126,105,-120,142]):(far?[62,57,102,116,104,142]:[55,51,66,113,70,142])
 ;[x,y,a,b,d,e]=[x,y,a,b,d,e].map((v,i)=>lerp(lerp(v,leap[i],phase),pose[i],still))
 const [sx,sy]=rear?hip:shoulder
 let h=rear?37:30,ax=atan2(e-b,d-a)
 let top=far?'#ab321b':grad(0,0,hypot(x-sx,y-sy),0,'#ff760e','#fd6310','#ee470c','#9c2916'),boot=far?'#281627':grad(0,0,52,0,'#862418','#301524','#171426')
 // Tapered shapes overlap at the rotated joints, never detached.
 function seg(x1,y1,x2,y2,r,t,col){
 let len=hypot(x2-x1,y2-y1)
 save(x1,y1,1,1,atan2(y2-y1,x2-x1))
 trace([[0,-r],[len*.6,-r*.51,len,-t],[len+t*1.35,0,len,t],[len*.32,r*.76,0,r],[-r,0,0,-r]],col,1,true)
 back()
 }
 seg(a,b,d,e-6,9,6.7,far?'#211427':'#251527')
 seg(x,y,a,b,15,9,boot)
 dot(a,b,9,9,far?'#231429':'#251528')
 dot(x,y,15,15,far?'#661a21':'#7a231c')
 seg(sx,sy,x,y,h,14,top)
 let ang=still?0:(e>139?0:rear?-.31:(-.25+.9*sin(q*PI)*ss(.72,.49,q)))
 if(rear)ang=lerp(ang,-.5,ss(.31,.44,q)*ss(.77,.68,q))
 save(d,e-6,1,1,ang)
 path('M-7 0 Q-6 -9 5 -7 Q18 -6 18 2 Q17 7 11 6 L-2 6 Z','#1a1424')
 if(!far)path('M6 -5 Q15 -5 16 1 M10 -1 Q13 1 12 4',null,'#db7047',1.25)
 back()
 if(!far){
 trace([[a+4,b-1],[lerp(a,d,.7)+5,lerp(b,e-6,.7)]],'#f8995a',1.3)
 blade(x+8,y-7,(a-x)*.47,(b-y)*.47,3,'#ea5525')
 }
}
function tail(t,hx,hy,u,still){
 save(hx,hy,1,1,-.07+still*(-.32+.09*sin(t*3)))
 let wave=(r)=>sin(t*8-r*4)*r*16+sin(t*15-r*7)*r*4
 function T(r,o=0){
 let y=-43*sin(r*PI)-54*r*r+19*sin(PI*r*1.45)+wave(r)*(1-.72*still)
 y=lerp(y,87*sin(r*1.98)+23*r+sin(2*t-5*r)*9,still)
 return [-309*r,y+o*(18*(1-r)+45*pow(max(0,sin(PI*r)),.77))]
 }
 function fan(a,b,v,w,col){
 let arr=[]
 for(let i=0;i<=36;i++){let q=i/36;arr.push(T(lerp(a,b,q),lerp(v,w,q)-sin(q*PI)*.18))}
 for(let i=36;i>=0;i--){let q=i/36;arr.push(T(lerp(a,b,q),lerp(v,w,q)+sin(q*PI)*.38))}
 trace(arr,col,1,true)
 }
 let fur=[]
 for(let i=0;i<=80;i++)fur.push(T(i/80,-1))
 for(let i=80;i>=0;i--)fur.push(T(i/80,1))
 trace(fur,grad(-62,-60,-82,74,'#ffb42c','#ff7010','#f5410d','#ad151e'),1,true)
 fan(.1,.91,-.76,-.77,'#ff9420')
 fan(.01,.72,.74,.3,'#c42216')
 fan(.22,.96,-.38,.05,'#ff6311')
 fan(.08,.58,-.8,-1.34,'#ffb721')
 fan(.19,.79,.51,1.23,'#f3450f')
 let cream=[T(.57,-.8),T(.69,-.27),T(.54,-.27),T(.72,.18),T(.64,.42),T(.77,.54),T(.61,.8)]
 for(let i=61;i<=100;i++)cream.push(T(i/100,1))
 for(let i=100;i>=57;i--)cream.push(T(i/100,-1))
 trace(cream,grad(-190,10,-315,-93,'#ffb847','#ffef9a','#fffce6'),1,true)
 fan(.64,.965,-.59,-1.44,'#ffe584')
 fan(.73,1,.34,-.2,'#fffee6')
 seed=76
 for(let i=0;i<195;i++){
 let r=rand(.08,.93),v=rand(-1,1),p=T(r,v),a=T(min(.999,r+rand(.025,.19)),v*1.16+rand(-.18,.18))
 blade(...p,a[0]-p[0],a[1]-p[1],rand(.35,2.4),r>.68?'#fffee396':pick(['#ffd65880','#ffb526b0','#ab1c1738','#ffed9477']),rand(-2,2))
 }
 trace(Array.from({length:51},(_,i)=>T(i/50,-.99)),'#fff4a8',2.4)
 back()
}
function head(t,p,j,still){
 save(134,-31+2*sin(p*TAU)*(1-still),1,1,-.09*j+still*(-.12+.05*sin(3*t))+.025*sin(t*14))
 // Far ear, crown, near ear, pale inner tuft
 save(16,-23,1,1,.07*sin(8*t))
 path('M-24 -8 Q-12 -41 2 -68 Q12 -58 12 -19 L9 6Z','#421525','#ffbf4c',2)
 path('M-11 -22 L1 -55 L7 -13Z','#cd3415');back()
 path('M-67 -12 Q-24 -58 10 -53 Q42 -49 52 -22 L68 -6 L97 2 Q99 13 83 19 L48 31 Q18 53 -36 38 L-83 30 L-58 24 L-94 15 Z',grad(0,-54,5,39,'#ffcf47','#ff8313','#ff5e0b','#e3340d'))
 save(-24,-34,1,1,.095*sin(t*13+.4)+.24*j-.17*still)
 path('M-20 21 Q-35 2 -44 -55 Q-26 -51 12 -16 L23 -2',grad(-30,-41,-4,12,'#231528','#64191b','#ed430c','#ff8511'),'#ffd269',1.8)
 path('M-15 9 Q-29 -14 -34 -44 Q-12 -28 6 -8 L-3 -14 L4 1 L-10 -10Z','#ff9664')
 path('M-23 -22 L-5 -3 L-11 -15 L6 3 L-3 0 L-7 9Z','#fff2bc');back()
 path('M-90 13 L-43 20 L-59 8 Q-22 24 11 15 Q26 12 45 4 L62 1 L88 8 L96 5 Q94 15 83 19 L53 30 L30 47 L-3 56 L9 46 L-45 54 L-27 44 L-81 41 L-54 35Z',grad(0,7,0,58,'#fffbe0','#ffedb9','#ffa03d'))
 path('M38 18 Q61 18 90 9 Q75 18 47 20Z','#531e22')
 path('M84 0 Q93 -3 101 2 Q101 11 93 13 L87 9Z','#251524')
 dot(96,3,3,1.6,'#ffe6ac')
 path('M7 -29 Q30 -41 49 -20 Q29 -30 7 -29','#fff49b')
 path('M-1 -14 Q25 -24 47 -10 L55 -7 L46 -6 Q34 14 16 -1Z','#71211c')
 let blink=1-.97*max(ss(.055,0,abs(t-3.49)),ss(.076,0,abs(t-11.4)))
 save(32,-7,1,blink)
 path('M-23 -8 Q-3 -16 16 -2 Q6 11 -9 4Z','#261326')
 dot(3,-2,7.3,7.4,'#ffbd26');dot(6,-2,3.8,7.7,'#191328');dot(4,-6,2.6,2.6,'#fffdf3');dot(-2,1,1.5,1.3,'#fff8b6');back()
 path('M46 -29 Q69 -1 87 0',null,'#fff5b0',2.3)
 seed=9
 for(let i=0;i<64;i++){let x=rand(-45,17),y=rand(-19,33);blade(x,y,rand(-23,-4),rand(-6,4),rand(.4,1.34),y>14?'#fffbd66a':'#ffe07178')}
 for(let a=-1;a<=1;a++)trace([[68,10+a*3],[36,9+a*8,6,14+a*16]],'#fffcd0a6',.82)
 back()
}
function fox(t,p,u,j,still=0){
 let rise=(1-still)*(1-j)
 let hip=[-96+13*cos(TAU*(p-.03))*rise,16*cos(TAU*(p-.11))*rise+still*sin(t*3)*2],sh=[77-6*cos(p*TAU)*rise,15*cos(TAU*(p-.47))*rise-6*still+still*sin(t*3)*3]
 let [x,y]=hip,[a,b]=sh
 c.lineJoin='round';c.lineCap='round'
 limb(0,p,u,j,hip,sh,still);limb(2,p,u,j,hip,sh,still)
 tail(t-.98*(u-sin(TAU*u)/TAU),x,y,u,still)
 let body=new Path2D()
 body.moveTo(x-25,y-22);body.bezierCurveTo(x+2,y-64,-31,-42-22*cos(p*TAU)*rise,a-6,b-49)
 body.lineTo(140,-61);body.lineTo(158,7);body.quadraticCurveTo(131,60,79,b+49)
 body.bezierCurveTo(11,b+35,-18,11,x+6,y+38);body.quadraticCurveTo(x-55,y+20,x-25,y-22)
 path(body,grad(0,-54,0,45,'#ffca37','#ff8010','#ff5907','#cf2714'),'#fb6714',1.6)
 save();c.clip(body);seed=32
 for(let i=0;i<430;i++){
 let x=rand(-139,122),y=rand(-57,39)
 blade(x,y,rand(-31,-7),rand(-6,5)+sin(x*.029)*5,rand(.36,2.4),pick(['#ffec813b','#f650153b','#ffd62d68','#b2120a21']))
 }
 back()
 limb(1,p,u,j,hip,sh,still);limb(3,p,u,j,hip,sh,still)
 trace([[x-25,y-22],[x+2,y-64,-31,-42-22*cos(p*TAU)*rise,a-6,b-49],[118,-60]],'#fff490',3)
 for(let i=0;i<42;i++){let q=rand(0,1);blade(x+23*q,y-22+rand(0,40),rand(-26,-6),rand(-4,8),rand(.6,2),'#ffb52e82')}
 path('M66 -53 L25 -52 L54 -42 L33 -32 L73 -29 L56 -21 L87 -15 L69 1 L93 2 L75 15 L103 11 L89 29 L120 19 L133 -39Z','#ff7910')
 path('M141 3 Q120 26 70 27 L94 35 L65 43 L92 45 L80 55 Q136 47 161 10Z',grad(140,12,100,47,'#fff9c9','#ffb43e'))
 head(t,p,j,still)
}
