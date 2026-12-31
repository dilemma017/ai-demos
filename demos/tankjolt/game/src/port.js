'use strict';
Object.assign(TJ,(()=>{
const T=THREE,{PI,sin,cos,min,max,abs}=Math;
const {Pack,decal,shade,texture}=TJ;
const iron=0x465059,rail=0x525552,black=0x272d2c,silver=0xafa99a,cement=0xaaa79c,safety=0xf29a39,oxide=0xb45532,white=0xe6e1d3;
function sky(scene,M){
 const c=texture(1536,768,(g,w,h)=>{
  const grad=g.createLinearGradient(0,0,0,h);
  for(let [f,k] of [[0,'#4279a1'],[.27,'#70a4bf'],[.43,'#cbd4ce'],[.506,'#ffdea6'],[.63,'#a69b83'],[1,'#686d68']])grad.addColorStop(f,k);
  g.fillStyle=grad;g.fillRect(0,0,w,h);
  const r=TJ.random(8811);
  function puff(x,y,W,H,col){
   x=(x+w)%w;
   for(const shift of [0,x<W?w:x+W>w?-w:null]){
   if(shift===null)continue;
   g.save();g.translate(x+shift,y);g.scale(W,H);
   let a=g.createRadialGradient(0,0,.1,0,0,1);a.addColorStop(0,col);a.addColorStop(1,'#ffefdf00');g.fillStyle=a;g.fillRect(-1,-1,2,2);g.restore()
   }
  }
  for(let j=0;j<37;j++){
   let x=r()*w,y=133+r()*232;
   for(let i=0;i<19;i++)puff(x+r()*132,y+r()*17,14+r()*48,4+r()*22,i<6?'#726d7131':'#fff6e553')
  }
  puff(w*.145,h*.382,188,144,'#ffdb98ec');puff(w*.145,h*.382,42,37,'#fff5bce6');
 },false);
 c.mapping=T.EquirectangularReflectionMapping;scene.background=c;scene.environment=c;scene.backgroundIntensity=1.05;
 scene.fog=new T.FogExp2(0xecd2ac,.0063);
 const amb=new T.HemisphereLight(0xebf4ff,0x735f4a,.95);scene.add(amb);
 const sun=new T.DirectionalLight(0xffe0b0,4.32);sun.castShadow=true;scene.add(sun,sun.target);
 M.steel.envMapIntensity=.48;M.stone.envMapIntensity=.44;M.brick.envMapIntensity=.5;M.wet.envMapIntensity=.52;
 const cam=sun.shadow.camera;Object.assign(cam,{left:-52,right:52,top:52,bottom:-52,near:.5,far:240});cam.updateProjectionMatrix();
 sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00019;sun.shadow.normalBias=.027;sun.shadow.radius=2;
 sun.position.set(-61,65,-73);
 return sun
}
function crane(b,x,z,h=24,span=9,color=safety,s=1){
 const f=(X,Y,Z)=>[x+X*s,Y,z+Z];
 for(let i of [-1,1])for(let j of [-1,1]){
  const X=x+i*span*.5,Z=z+j*span*.5;
  b.box(X,h*.37,Z,1.32,h*.74,1.32,color).box(X,1.6,Z,1.53,3.2,1.53,iron)
   .box(X,h*.69,Z,1.68,1.6,1.68,black)
   .rod([X,h*.31,Z],[x-i*span*.5,h*.65,Z],.19,color)
   .rod([X,h*.31,Z],[X,h*.65,z-j*span*.5],.15,color)
 }
 b.box(x,h*.735,z,span+4,1.35,span+4,iron).box(x,h*.79,z,span+2,1.7,span+2,color);
 b.box(x-2*s,h*.87,z+2,4.7,2.4,4.4,white).box(x-2*s,h*.9,z+2,4.9,1.05,4.5,0x394954,'glass');
 const Y=h*.96;
 for(let d of [-1,1]){
  b.rod(f(-4,h*.82,d*2.7),f(0,h*1.35,d*1.32),.25,color).rod(f(5,h*.8,d*2.7),f(0,h*1.35,d*1.32),.24,color);
  for(let k of [-12,13,22])b.rod(f(0,h*1.35,d*1.32),f(k,Y+1.6,d*1.45),.061,black);
  for(let l of [0,1])b.box(x+s*7,Y+l*1.85,z+d*1.64,42,.35,.32,color);
  for(let k=0;k<20;k++){
   let X=k*2.1-14;b.rod(f(X,Y+(k%2)*1.85,d*1.64),f(X+2.1,Y+((k+1)%2)*1.85,d*1.64),.134,color)
  }
  b.rod(f(20,Y,d*.7),f(20,h*.38,d*.54),.05,black)
 }
 b.box(x+20*s,h*.38,z,.96,1.2,1.38,iron).box(x+20*s,h*.38-.44,z,1.18,.27,1.46,safety)
 .box(x-11*s,Y-.5,z,4,3.9,4.5,color).box(x-11*s,Y-.7,z,4.1,.69,4.55,iron)
}
function shed(b,x,y,z,w,h,d){
 b.box(x,y+h/2,z,w,h,d,0xffffff,'brick');
 b.box(x,y+h,z,w+.45,.34,d+.6,iron).box(x,y+.55,z,w+.24,1.1,d+.25,cement,'stone');
 for(let k of [-1,1]){
  const Z=z+k*(d/2+.065);
  b.box(x,y+h*.68,Z,w-.26,h*.29,.14,0x445661,'glass');
  for(let i=0,n=Math.ceil(w/2);i<=n;i++){
   const X=x-w/2+w*i/n;
   if(i%3===0||i===n)b.box(X,y+h*.5,Z,.32,h,.36,0x80776b,'stone');
   else b.box(X,y+h*.68,Z,.081,h*.29,.24,iron)
  }
  for(let a of [-1,0,1])b.box(x,y+h*(.68+a*.143),Z,w,.11,.29,silver)
 }
}
function cargo(b,x,y,z,w,d,col){
 const along=w>d,size=max(w,d),h=2.86;
 const panel=(a,v,q,W,H,D,c)=>b.box(x+(along?a:q),y+v,z+(along?q:a),along?W:D,H,along?D:W,c);
 panel(0,h*.5,0,size,h,min(w,d)-.12,col);
 for(let k of [-1,1]){
  const edge=(min(w,d)-.02)*.5*k;
  for(let i=-size/2+.31;i<size/2;i+=.43)panel(i,h*.5,edge,.205,h-.35,.11,col);
  for(let t of [.09,h-.09])panel(0,t,edge,size,.14,.15,col);
  for(let f of [-1,1]){
   panel(k*size/2,h*.5,edge*f,.139,h,.2,rail);
   for(let n of [.44,1.16])panel(k*(size/2+.046),h*.5,n*f,.087,h-.15,.058,silver)
  }
 }
}
function port(M,m,scene){
 const root=new T.Group();scene.add(root);
 const r=TJ.random(9871),b=new Pack(M),city=new Pack(M),deck=new Pack(M),items=[];
 for(let p of m.pads){
  let x=p.x,z=p.z,y=p.y2,w=p.w,d=p.d;
  const rx=-Math.atan(p.sz),rz=Math.atan(p.sx);
  deck.box(x,y-.07,z,w*Math.hypot(1,p.sx),.14,d*Math.hypot(1,p.sz),p.k==='bridge'?0x696b68:p.k==='dock'?0x847b6f:0x9b958c,'wet',rx,0,rz);
  if(p.k==='bridge'){
   b.box(0,-.32,0,30,.4,12,iron);
   for(let i of [-1,1]){
    for(let j=0;j<37;j++)b.box(-14.6+j*.804,.021,5.6*i,.39,.022,.7,j%2?black:safety,'steel',0,.23);
    b.box(0,-.28,5.98*i,30,.43,.24,oxide);b.box(0,.015,4.77*i,30,.018,.105,white);
    for(let j=0;j<6;j++)b.box(-13+5*j,.014,i*.12,2.97,.016,.095,safety)
   }
   for(let j=-14;j<=14;j+=2)b.box(j,-.006,0,.045,.02,11.91,black)
  }
  if(Math.abs(p.sx)+Math.abs(p.sz)>0)for(let k of [-1,1]){
   const X=p.sx?x:x+k*(w/2-.28),Z=p.sx?z+k*(d/2-.35):z;
   b.box(X,y+.021,Z,p.sx?w*Math.hypot(1,p.sx):.21,.025,p.sz?d*Math.hypot(1,p.sz):.21,safety,'steel',rx,0,rz)
  }
  if(p.k==='jump'||p.k==='tilt'){
   const tall=p.k==='jump'?2.29:2.39;
   for(let k of [-1,1])for(let i=0;i<8;i++){
    let H=tall*(i+.35)/8;
    b.box(x+k*(w*.5-.13),H*.5,z+(p.sz>0?1:-1)*d*(i-3.5)/8,.22,H,d/8,oxide)
   }
   b.box(x,tall/2,z+(p.sz>0?1:-1)*(d/2-.16),w,tall,.29,iron);
   for(let j=0;j<3;j++)for(let k of [-1,1]){
    const Z=z+(j-1)*1.13;
    b.box(x+k*.815,y+(Z-z)*p.sz+.051,Z,1.94,.04,.32,0xffcb63,'steel',rx,k*-.48)
   }
  }
  if(p.k==='pit'){
   // Retaining faces bridge the shallow deck skin and the lower trench floor.
   for(const s of [-1,1]){
    b.box(x,-.34,z+s*(d/2+.065),w+.18,.56,.154,0x776b5b,'stone');
    b.box(x+s*(w/2+.065),-.34,z,.154,.56,d+.07,0x776b5b,'stone');
    b.box(x,-.095,z+s*(d/2+.006),w+.08,.176,.102,iron);
    b.box(x+s*(w/2+.006),-.095,z,.102,.176,d+.08,iron);
    for(let i=0;i<11;i++){
     const px=x+(i-5)*1.59,pz=z+s*(d/2-.038);
     b.box(px,-.324,pz,.085,.455,.072,0x574439);
     b.cyl(px,-.129,pz-s*.049,.03,.044,0xbfb5a5,'steel','z',6)
    }
    b.box(x,y+.008,z+s*(d/2-.105),w-.06,.012,.166,0x3c3934)
   }
  }
  if(p.k==='step')b.box(x,1.15,z,w,2.3,d,0x977154,'stone')
 }
 const ground=deck.bake(root,false);
 for(let j of [-1,1]){
  for(let q of [-1,1]){
   b.box(15.05*j,-2,q*37,.15,4,20,0x807566,'stone');
   for(let i=0;i<11;i++){let z=q*(3+i*4);b.box(15.38*j,.028,z,.31,.05,2.38,safety)}
   for(let i=0;i<7;i++)b.box(15.3*j,-2,q*(2+i*4.08),.5,4,.37,iron)
  }
  b.box(0,-.32,.99*j,3,.44,.63,iron)
 }
 for(let q of m.solids){
  let {x,z,w,d,k,y1:y}=q,h=q.y2-y;
  if(q.fragile){
   const f=new Pack(M);
   if(k==='fence'){
    for(let j of [-1,1])f.box(j*.88,.55,0,.121,1.1,.16,0x6b5132);
    f.box(0,.61,0,w,.169,.08,white).box(0,.94,0,w,.19,.09,oxide);
    for(let j=-3;j<=3;j+=2)f.box(.233*j,.94,.055,.23,.19,.024,white,'steel',0,0,-.28)
   }else if(k==='wood'){
    f.box(0,.69,0,1.38,1.38,1.38,0x987045);
    for(let j of [-1,1]){
     f.box(0,.7,j*.702,1.75,.14,.084,0xd3a969,'steel',0,0,.716);
     for(let l of [-1,1])f.box(j*.677,.73,l*.688,.12,1.46,.12,0xcfa571).box(0,.7+.637*j,.696*l,1.47,.15,.13,0xcca163)
    }
   }else{
    f.cyl(0,.601,0,.45,1.2,oxide);for(let t of [.036,.4,.827,1.18])f.cyl(0,t,0,.473,.06,iron)
   }
   const ob=f.bake(root);ob.position.set(x,y,z);items.push([q,ob]);continue
  }
  if(k==='cargo'){
   let color=[0xb55739,0x446674,0x496a5b,0x995239,0xaf8438,0x3e5964][Math.floor(r()*6)];
   cargo(b,x,y,z,w,d,color);if(h>4)cargo(b,x,2.94,z,w,d,r()>.46?0xb4804f:0x435768);
   if(w>d){
    for(let k of [-1,1])decal(M,root,'D / '+(13+Math.floor(r()*74)),x+2*k,1.72,z+k*(d/2+.07),2.52,.72,k>0?0:PI,'','#e9d7bd')
   }
   shade(M,root,x,y+.026,z,w+5,d+4)
  }else if(k==='brick'){
   shed(b,x,y,z,w,h,d);
   for(let k of [-1,1])decal(M,root,'WAREHOUSE   '+(x===-54?'04':'07'),x,3.04,z+k*.65,9.3,1.43,k>0?0:PI,'#263033')
  }else if(k==='roof'){
   b.box(x,y+h/2,z,w,h,d,iron);
   for(let j of [-1,1]){
    b.box(x+j*w/2,y-.46,z,.37,.79,d,black);decal(M,root,'DRYDOCK  01',x+j*(w/2+.2),y-.47,z,6,.68,j*PI/2,'#af552d')
   }
   for(let s of [-1,1])b.box(x+s*4.8,4.14,z,11.67,2.38,.043,white,'shaft',0,.23,-.52);
   for(let j=-3;j<=3;j++)b.box(x+j*2.5,y-.23,z,.19,.42,d,rail)
  }else if(k==='wall'){
   b.box(x,y+h/2,z,w,h,d,0x928775,'stone');
   let X=w>d;for(let i=-Math.floor(max(w,d)/12);i<=Math.floor(max(w,d)/12);i++){
    b.box(x+(X?i*6:0),2,z+(X?0:i*6),X?.38:1.55,4.45,X?1.55:.38,0xb0a697,'stone');
    b.box(x+(X?i*6:0),4.77,z+(X?0:i*6),.104,1.84,.104,iron)
   }
   for(let j=0;j<4;j++)b.box(x,4.33+j*.396,z,X?w:.038,.035,X?.038:d,black)
  }else if(k!=='crane'){
   b.box(x,y+h/2,z,w,h,d,k==='rail'?0xc69548:cement,'stone');
   if(['block','rail'].includes(k)){
    b.box(x,y+h-.14,z,w+.06,.167,d+.05,k==='block'?0xe2ddd1:black);
    shade(M,root,x,y+.023,z,w+3,d+3);
    const side=w>d;
    for(let j=0;j<4;j++)b.box(x+(side?1:0)*(.31*j-.48),q.y2-.3,z+(side?0:1)*(.31*j-.48),
     side?.18:w+.09,.49,side?d+.09:.18,j%2?black:safety,'steel',side?0:.26,0,side?.26:0)
   }
  }
 }

 // Seams, faded route stripes, crane rails and scattered ballast.
 for(let X of [-1,1]){
  for(let i=0;i<8;i++){
   const x=X*(17+7*i);
   if(x<-20&&x>-32)continue;
   b.box(x,.005,0,.026,.008,110,0x645f55,'steel')
  }
  for(let n=-8;n<=8;n++){
    b.box(X*43,.006,n*6.6,55,.008,.022,0x60594d);
    b.box(X*19,.012,n*6.6,.096,.018,3,0xe3cd8c)
  }
  for(let k of [-1,1]){
    let x=43+X*3.1+k*.89;
    b.box(x,.014,32,.134,.039,46,iron);
    for(let i=0;i<46;i++)b.box(x,.014,10+i,.24,.048,.22,0x56493a)
  }
 }
 for(let i=0;i<950;i++){
   let x=(r()-.5)*140,z=(r()-.5)*107,y=m.level(x,z);
   if(abs(x)<16||y<0)continue;
   const sc=r()*.12+.026;b.box(x,.026,z,sc,.021+sc*.3,sc*.92,r()<.5?0x695a48:0x9c937b,'stone',.13,r()*4,.16)
 }
 for(let n=0;n<150;n++){
   let x=46+r()*18,z=40+r()*5;let h=r()*.7;
   b.box(x,h*.22,z,h+.26,h*.55+.08,.28+h,0x8e8070,'stone',r(),r()*2,r()*.67)
 }
 // Steel gantries, brick skyline, mooring hardware and an old freighter.
 crane(b,50,-31,23,8,0xda8129,-1);
 crane(city,-54,-71,26,13,0xc7672b,1);crane(city,38,81,35,16,iron,-1);
 crane(city,-92,30,31,12,oxide,1);crane(city,97,5,27,17,safety,-1);
 for(let i=0;i<32;i++){
  const side=i%4,dir=(side%2?1:-1),x=side>1?dir*(87+r()*24):r()*184-92,z=side>1?r()*170-85:dir*(72+r()*22);
  if(i%3===0){
   const H=16+23*r();city.cyl(x,H*.5,z,2.1,H,0x945942,'steel','y',16,.61);
   for(let j=0;j<3;j++)city.cyl(x,H-1-j*3,z,1.44+.061*j,1.57,white)
  }else if(i%3===1){
   const H=10+12*r();city.cyl(x,H/2,z,5.2,H,0xa99d87,'steel','y',24);
   for(let j=0;j<7;j++)city.cyl(x,H*(j+1)/7,z,5.27,.14,iron,'steel','y',24)
  }else shed(city,x,-1,z,14+r()*18,8+r()*10,10)
 }
 shed(city,-17,0,-66,46,15,12);decal(M,root,'DRYDOCK  01',-17,6.12,-59.76,21,3.8,0,'#444a46');
 shed(city,-2,0,65,41,12,10);decal(M,root,'PORT   /   01',-2,5.4,59.72,17,3.3,PI,'#924421');
 city.plate(91,-2,16,[[0,16,52,5],[11,22,73,9],[13,22,73,9]],0x303e48)
  .box(91,13.3,28,15,6.5,15,white).box(91,15.2,28,15.2,.97,15.2,iron);
 for(let i of [-1,1])for(let j of [-1,1]){
  const X=i*69,Z=j*38;
  b.cyl(X,7,Z,.18,14,rail).box(X,13.4,Z,3.2,1.26,.34,black);
  for(let l=-2;l<=2;l++)b.box(X+l*.61,13.4,Z-j*.24,.49,.95,.083,0xffe6b5,'lit');
  for(let n=0;n<10;n++)b.rod([X,13.85-4.1*sin(n*PI/10),j*(38-n*7.6)],[X,13.85-4.1*sin((n+1)*PI/10),j*(38-(n+1)*7.6)],.024,iron)
 }
 b.bake(root);city.bake(root,false);
 return {root,ground,items}
}
function bay(M,scene){
 let root=new T.Group();scene.add(root);
 const b=new Pack(M);
 b.box(0,-.17,0,38,.32,35,0x969184,'wet');
 for(let s of [-1,1]){
  shed(b,0,0,s*11.3,37,11,1);
  for(let j=-4;j<=4;j++){
   let x=j*4;
   b.box(x,5.5,s*10.4,.42,11,.48,iron).box(x,1.14,s*10.4,.45,2.28,.53,safety);
   b.box(x,8.48,0,.22,.37,22,rail);
   b.rod([x,8.49,-11],[x,11.8,0],.14,iron);
   b.rod([x,8.49,11],[x,11.8,0],.14,iron)
  }
  b.box(15.7*s,4,0,.59,8,23,0x505c5b);
  for(let j=-2;j<=2;j++)b.box(15*s,5.1,j*4,.44,2.7,3.5,0xffeac3,'lit');
  b.box(s*3.77,.013,0,.15,.021,15,safety);
  b.box(0,.012,s*4.12,7.64,.027,.136,safety);
  for(let i=-6;i<=6;i++)b.box(i*.52,.012,s*4.54,.21,.023,.55,0xd98b2f,'steel',0,.46);
  b.box(0,6.99,4*s,29,.46,.34,iron);
  b.box(9*s,1.43,-8,3.67,2.86,2.7,0x804632);
  for(let i=0;i<6;i++)b.box(9*s,2.46-i*.39,-6.6,3.48,.29,.12,rail);
  for(let i=0;i<4;i++)b.cyl(s*7.5,.4+i*.52,6,1.15,.49,black,'steel','y',20);
  for(let q=0;q<4;q++){
   let x=s*(4.4+q*.5);
   b.cyl(x,1,-9,.21,2,q%2?oxide:iron);b.cyl(x,2.08,-9,.073,.22,metalColor())
  }
 }
 // Trolley rails, overhead chains and a tool wall. Leave the repair pad clear for orbit.
 const rng=TJ.random(15811),chains=[];
 for(let side of [-1,1]){
  let x=side*9.02;
  b.box(x,3.54,-8.56,3.45,1.77,.165,0x444642,'steel');
  b.box(x,2.93,-7.95,3.9,.129,2.86,0x625448);
  for(let n=0;n<10;n++){
   const X=x-1.42+n*.32,H=.31+rng()*.49;
   b.cyl(X,3.76,-8.43,.063,H,silver,'alloy');
   b.cyl(X,3.76+H*.5,-8.43,.12,.17,iron,'alloy','z')
  }
  for(let row=0;row<6;row++){
   b.box(x,2.55-row*.39,-6.47,2.41,.054,.17,silver,'alloy');
   b.box(x+1.4,2.59-row*.39,-6.52,.32,.11,.08,0xddc392,'steel')
  }
  for(let a of [-1,1]){
    const b=new Pack(M),cx=side*5.38,cz=a*5.38;
    b.box(cx,6.6,cz,.49,.38,.7,safety);b.cyl(cx,6.03,cz,.19,.25,iron,'alloy','z');
    for(let i=0;i<32;i++){
     const alt=i%2,y=5.92-i*.145;
     b.box(cx,y,cz,alt?.065:.119,.199,alt?.11:.055,i%4?black:rail,'alloy');
     b.box(cx-.18,y+.31,cz,alt?.117:.056,.172,alt?.054:.097,black,'steel')
    }
    b.box(cx,1.21,cz,.24,.31,.25,safety);b.box(cx,.99,cz,.13,.28,.14,iron);
    chains.push([b.bake(root),cx,cz])
  }
  for(let j=0;j<4;j++){
    const xp=side*(11.2+j*.81);b.cyl(xp,.68,-7,.39,1.36,j%2?iron:oxide,'steel','y',20);
    for(let h of [.07,.4,.92,1.31])b.cyl(xp,h,-7,.407,.04,silver,'steel','y',20)
  }
  b.box(side*10,3.9,10,9,.16,.68,iron).box(side*10,3.83,9.86,6.18,.1,.48,0xffe6be,'lit');
  for(let i=0;i<5;i++){
   let Z=i*4-8;
   for(let j=-1;j<2;j++)b.box(side*14.93,5.08,Z+j*1.03,.21,2.9,.09,rail);
   b.box(side*14.9,4.98,Z,.23,.095,3.54,rail);
   b.box(side*14.9,3.64,Z,.48,.175,3.63,black)
  }
  for(let k=0;k<4;k++){
   const Z=-5.4+k*3.53;
   b.box(side*4.44,.012,Z,.64,.029,3.51,black);
   for(let j=0;j<29;j++)b.box(side*4.44,.038,Z-1.652+j*.12,.612,.027,.049,rail,'alloy')
  }
 }
 for(let n=0;n<2;n++){
  let S=n?1:-1;
  for(let i=0;i<9;i++){
   const f=i/9,x1=S*(6.61+1.14*sin(f*6.283)),x2=S*(6.61+1.14*sin((f+1/9)*6.283));
   b.rod([x1,.043,-4.4+.88*cos(f*6.283)],[x2,.043,-4.4+.88*cos((f+1/9)*6.283)],.054,black)
  }
  b.rod([S*6.61,.043,-3.52],[S*6.54,.06,-7.5],.054,black)
 }
 for(let side of [-1,1])decal(M,root,'lift-mark',side*9,2.38,-6.351,.79,.53);
 decal(M,root,'PIT   01',9,1.67,-6.351,2.2,.62,0,'#2c3437');
 decal(M,root,'BAY   3',-9,1.67,-6.351,2.2,.62,0,'#2c3437');
 shade(M,root,8.52,.055,-7.6,7.77,5.6);shade(M,root,-8.52,.055,-7.6,7.77,5.6);
 // Translucent air in the light from west-facing shop windows.
 const ribbons=new Pack(M);
 for(let i=0;i<6;i++)ribbons.box(-8.7,3.5,-8.45+i*3.45,15.2,2.8,.036,white,'shaft',0,.23,-.484);
 ribbons.bake(root,false);
 function metalColor(){return 0x7d776d}
 b.box(0,6.6,0,1.47,.62,9.3,safety).box(0,6.04,0,1.84,.77,1.82,safety).box(0,5.67,0,1.89,.16,1.87,black);
 b.box(0,3,-10.07,8,4,.34,0x343d43);
 decal(M,root,'TANK',-1.6,3.52,-9.873,3.98,1.44);
 decal(M,root,'JOLT',1.72,3.52,-9.873,3.66,1.44,0,'','#f28b32');
 decal(M,root,'MIND THE RECOIL.',0,2.25,-9.86,5.31,.86,0,'#e39838','#242320');
 decal(M,root,'SERVICE     01',0,3.37,10.38,8.55,1.5,PI,'#263033');
 for(let n=-3;n<=3;n++)b.box(n*2.35,.007,0,.028,.013,20,black);
 b.bake(root,false);
 const hoist=new Pack(M).box(0,0,0,1.29,.34,.64,safety).cyl(0,-.29,0,.192,.33,iron);
 for(let j=-3;j<=3;j++)hoist.box(j*.165,0,.33,.083,.32,.025,black,'steel',0,0,-.37);
 for(let j of [-1,1]){
  hoist.cyl(j*.535,0,0,.202,.77,iron,'steel','z',14);
  hoist.cyl(j*.535,0,.394,.118,.041,silver,'alloy','z',14);
  hoist.rod([j*.42,-.071,0],[j*.63,-.5,.04],.029,metalColor(),'alloy')
 }
 const lift=hoist.bake(root);
 const wire=new Pack(M);
 for(let q of [-1,1]){
  wire.cyl(.42*q,.51,0,.034,1.01,iron);
  for(let j=0;j<13;j++)wire.box(.42*q,j/13,0,.076,.056,.073,iron)
 }
 const cords=wire.bake(root,false);
 shade(M,root,0,.038,0,6.6,7.92);
 root.visible=false;
 return {root,lift,cords,chains}
}
return {sky,port,bay}
})());
