'use strict';
TJ.vehicle=function(M,loadout,fine=true){
 const T=THREE,{Pack,hulls,guns,paints,decal,clamp}=TJ,{PI,cos,sin,abs}=Math;
 const {h,w,trim=0,paint=0}=loadout,H=hulls[h],W=H.w,L=H.l,Y=H.h,metal=0x5c5952,black=0x242527,tar=0x181a1b;
 const c=paints[paint][2]||H.c,C=new T.Color(c),light=C.clone().multiplyScalar(1.38),dark=C.clone().multiplyScalar(.62);
 const brass=paint===7?0xcf8247:0x9a8b6a,r=TJ.random(9301801+h*37+w);
 const root=new T.Group(),body=new T.Group(),turret=new T.Group(),gunPivot=new T.Group();
 root.add(body);body.add(turret);turret.add(gunPivot);
 const base=new Pack(M),running=new Pack(M),top=new Pack(M),barrel=new Pack(M);
 const tw=.58+h*.1,axle=W/2-tw/2-.06,clr=.43+h*.046,span=L/2-clr-.05;
 // Armored belly, sloping glacis, inset engine deck and replaceable side skirts.
 base.plate(0,0,0,[[.27,W-1.11,L-.9,.24],[Y*.68,W-.75,L-.12,.31],[Y-.12,W-.33,L-.25,.29],[Y,W-.62,L-.64,.28,.05]],dark)
  .plate(0,Y-.34,0,[[0,W-.16,L-.15,.23],[.10,W-.03,L-.14,.24],[.34,W-.41,L-.72,.25,.13],[.38,W-.48,L-.79,.27,.15]],c)
  .box(0,Y+.058,L*.32,W-.97,.08,L*.25,black)
  .box(0,Y+.06,-L*.337,W-.95,.072,.46,dark);
 for(let i=0;i<13;i++)base.box(0,Y+.12,L*.223+i*L*.017,W-1.04,.061,.041,i%3?dark:metal,'steel',.12);
 const bolt=(b,x,y,z,axis='y',sz=.037)=>b.cyl(x,y,z,sz,.037,metal,'alloy',axis,6);
 for(let k of [-1,1]){
  const X=k*axle;
  base.box(X,clr,0,tw*.59,clr*1.14,span*2,tar)
   .box(X,Y-.126,0,tw+.09,.112,L-.04,light)
   .box(k*(W/2-.018),Y-.177,.01,.084,.144,L-.34,dark)
   .box(X,Y-.37,L*.483,tw,.56,.14,black,'steel',-.2);
  if(h>0)for(let i=0;i<6;i++){
   let z=L*(i-2.5)*.148;
   base.box(k*(W/2+.009),Y-.352,z,.088,.399+h*.066,L*.142,i===2?dark:c,'steel',0,0,k*.08);
   if(fine){bolt(base,k*(W/2+.065),Y-.23,z-.2,'x');bolt(base,k*(W/2+.065),Y-.23,z+.2,'x')}
   if(h===2)base.box(k*(W/2+.097),Y-.44,z,.128,.39,L*.133,i%2?dark:c,'steel',0,.002,k*.18)
  }
  for(let i=0;i<=h+4;i++){
   const z=span*(i*2/(h+4)-1),y=clr+(i===0||i===h+4?.055:0),rr=clr*.8;
   running.cyl(X,y,z,rr,tw*.82,black,'steel','x',fine?18:10)
    .cyl(X+k*tw*.402,y,z,rr*.77,.057,dark,'steel','x',12)
    .cyl(X+k*tw*.46,y,z,rr*.34,.09,light,'steel','x',10)
    .rod([X,y,z],[X-k*.34,Y-.31,z+.19],.073,metal);
   if(fine)for(let j=0;j<6;j++)bolt(running,X+k*tw*.47,y+.165*sin(j*PI/3),z+.165*cos(j*PI/3),'x',.024);
   if(fine||!h)for(let j=0;j<4;j++)running.cyl(X,y+.14+j*.074,z,.09,.04,metal,'alloy')
  }
  base.box(X,Y+.067,L*.337,tw*.83,.23,L*.22,c)
   .box(X,Y+.2,L*.337,tw*.87,.052,L*.224,light)
   .box(X,Y+.02,-L*.411,.29,.232,.21,black)
   .cyl(X,Y+.03,-L*.411-.124,.086,.055,0xffe7a7,'lit','z')
   .box(X,Y-.18,L*.502,.26,.136,.065,0xe04428,'lit')
   .cyl(k*(axle-.41),Y-.36,L*.483,.148,.334,metal,'alloy','z')
   .cyl(k*(axle-.41),Y-.36,L*.519,.102,.045,tar,'steel','z');
  for(let j of [-1,1])base.box(X,Y+.23,L*(.337+j*.055),tw*.885,.022,.053,metal);
  for(let n=0;n<3;n++)base.cyl(X,Y+.09,-.9-n*.19,.07,tw*.71,dark,'steel','x');
  base.rod([X*.8,Y*.7,L*.497],[X*.63,Y*.42,L*.514],.05,brass);
  base.box(X,Y-.44,L*.499,tw*.62,.082,.035,0x897868);
  if(fine)for(let i=0;i<12;i++)bolt(base,k*(W/2-.115),Y-.06,(i/11-.5)*(L-.33));
 }
 base.box(0,Y*.62,L*.491,W-1.64,.42,.16,dark).box(0,Y*.62,L*.51,W-1.81,.27,.06,tar);
 for(let k of [-1,1])base.cyl(k*(W/2-.79),Y*.62,L*.516,.075,.05,brass,'steel','z');
 if(fine)for(let j=0;j<19;j++){
  const t=j/18,x=(t-.5)*(W-1.2),dx=(W-1.2)/18;
  base.rod([x,Y-.34-.36*sin(t*PI),L*.53],[x+dx,Y-.34-.36*sin((t+.0556)*PI),L*.53],.035,0x88735b,'alloy')
 }
 base.cyl(0,Y+.084,0,.98,.17,black,'steel','y',28).cyl(0,Y+.145,0,.94,.085,metal,'alloy','y',28);
 // Spall, worn edges, retaining clips and caked earth. Upper faces catch the sun.
 const road=0x594431,edge=paint===7?0xc68851:0xad9f7d;
 for(let k of [-1,1]){
  const X=k*axle;
  base.box(X,Y-.07,0,.026,.057,L-.19,edge).box(X,Y+.252,L*.34,tw*.49,.04,.055,black);
  for(let i=0;i<5;i++){
   const Z=L*(i-2)*.184;
   base.box(k*(W*.5+.022),Y-.115,Z,.084,.173,.123,metal);
   if(h===2)base.box(X,Y+.11,Z*.5,.575,.104,.176,0x353330)
  }
  if(fine){
   for(let j=0;j<74;j++){
    const Z=(r()-.5)*(L-.29),radius=r()*.11+.022,low=r()>.4;
    base.box(k*(W*.5+(h===2?.163:h===1?.06:.025)),Y-(low&&h?.41+r()*.126:.17+r()*.045),Z,
     .014+r()*.023,.009+r()*.048,radius,j%6===0?edge:low?road:0x443930,'steel',r()*.62-.31,0,0);
    if(j<28)base.box(k*(W/2-.31)+r()*.104-.052,Y+.046,L*(.216-r()*.536),.014+r()*.035,.02,radius, j%4===0?edge:dark,'steel',0,.75*r())
   }
   for(let j=0;j<=h+4;j++){
    let Z=span*(j*2/(h+4)-1);
    base.rod([X+k*tw*.35,clr,Z],[X+k*tw*.31,clr+.28,Z+.215],.041,metal);
   }
   for(let j=0;j<9;j++)base.box(X+tw*(r()-.5)*.81,Y+.234,L*(.335+(r()-.5)*.19),.019,.009,.08+r()*.068,r()>.36?dark:edge,'steel',0,r()*.31);
   // Secured pry bar and shovel on the fenders.
   base.rod([X,Y+.134,-1.47],[X,Y+.134,-.16],.038,k>0?0x796545:metal);
   for(let Z of [-1.33,-.46])base.box(X,Y+.14,Z,.19,.111,.044,metal);
   if(k>0)base.box(X,Y+.126,-.17,.238,.055,.34,0x4c4940)
  }
 }
 const bt=base.bake(body),suspension=running.bake(root);
 // Each shoe travels on the same closed path as the moving track.
 const run=4*span+2*PI*clr,N=fine?Math.ceil(run/.225):Math.ceil(run/.32),shoe=new Pack(M);
 shoe.box(0,0,0,tw+.06,.106,run/N*.94,0x302a22).box(0,.062,0,tw*.87,.045,run/N*.58,0x766751);
 if(fine)for(let k of [-1,1])shoe.box(k*(tw*.5+.036),.023,.022,.059,.146,.114,0x8c7c63);
 const sample=shoe.bake().children[0],links=new T.InstancedMesh(sample.geometry,sample.material,2*N);
 links.frustumCulled=false;links.receiveShadow=true;links.castShadow=fine;root.add(links);
 const dummy=new T.Object3D();
 const hub=new Pack(M);
 for(let j=0;j<(fine?6:3);j++){
   let a=j*PI/(fine?3:1.5);
   hub.box(0,.184*cos(a),.184*sin(a),.041,.079,.098,0x292a25,'steel',a)
 }
 hub.box(.017,0,.077,.034,.033,.116,0xb5a481);
 const rotor=hub.bake().children[0],wheels=new T.InstancedMesh(rotor.geometry,rotor.material,2*(h+5));
 wheels.frustumCulled=false;wheels.receiveShadow=true;root.add(wheels);
 function tracks(left,right,droop=0){
  suspension.position.y=wheels.position.y=-droop*.53;
  for(let side of [-1,1]){
   const off=side<0?left:right;
   for(let i=0;i<h+5;i++){
    const z=span*(i*2/(h+4)-1),y=clr+(i===0||i===h+4?.055:0);
    dummy.position.set(side*(axle+tw*.48+.013),y,z);dummy.rotation.set(off/(clr*.8),side>0?0:PI,0);dummy.updateMatrix();wheels.setMatrixAt(i+(side>0?h+5:0),dummy.matrix)
   }
   for(let j=0;j<N;j++){
    let u=((j*run/N-off)%run+run)%run,phi=0,z,y;
    if(u<2*span){z=-span+u;y=clr*2}
    else if((u-=2*span)<PI*clr){phi=u/clr;z=span+clr*sin(phi);y=clr*(1+cos(phi))}
    else if((u-=PI*clr)<2*span){z=span-u;y=.01-droop*(1-(z/span)**2);phi=PI+Math.atan(2*droop*z/(span*span))}
    else{phi=PI+(u-2*span)/clr;z=-span+clr*sin(phi);y=clr*(1+cos(phi))}
    dummy.position.set(side*axle,y+.055,z);dummy.rotation.set(phi,0,0);dummy.updateMatrix();links.setMatrixAt(j+(side===1?N:0),dummy.matrix)
   }
  }
  links.instanceMatrix.needsUpdate=true;wheels.instanceMatrix.needsUpdate=true
 }
 tracks(0,0);
 const width=[2.19,1.97,2.25][w],len=[2.33,2.05,2.95][w];
 top.plate(0,0,.1,[[.12,width*.8,len*.83,.27],[.26,width,len,.34],[.5,width,len,.25],[.89,width*.82,len*.85,.35,.19],[.94,width*.74,len*.76,.32,.2]],c)
 .box(0,.52,-.934,1.01,.71,.62,dark).cyl(0,.55,-1.092,.33,.32,0x404039,'steel','z',16)
 .box(0,.54,len*.51+.1,1.38,.422,.32,dark)
 .box(0,.78,len*.51+.1,1.42,.068,.36,light);
 for(let k of [-1,1]){
  top.box(k*(width*.47),.51,.19,.23,.49,len*.52,dark,'steel',0,k*.025,k*.19);
  for(let j=0;j<3;j++)top.cyl(k*(.87+.09*j),.61,-.632+j*.126,.081,.29,black,'steel','z');
  top.box(k*.53,.947,.13,.43,.143,.33,black).box(k*.53,1.02,-.05,.34,.072,.048,0x73a0aa,'glass');
  top.box(k*.62,.537,len*.51+.281,.058,.4,.052,brass);
  if(fine){
   for(let j=0;j<6;j++)bolt(top,k*width*.535,.52,(j-2.5)*.164,'x');
   top.rod([k*.67,.85,.77],[k*.82,.97,.87],.021,metal).rod([k*.82,.97,.87],[k*.82,.97,.51],.021,metal)
  }
 }
 top.cyl(-.28,.97,.46,.39,.11,black,'steel','y',20).cyl(-.28,1.05,.46,.36,.078,light,'steel','y',20)
  .box(-.28,1.108,.46,.28,.088,.064,metal)
  .cyl(.55,1.03,.61,.087,.24,black).rod([.55,1.13,.61],[.64,2.35,.8],.011,black)
  .box(0,.514,len*.51+.29,.48,.087,.027,0xffaf54,'lit');
 if(h===2||w===2)for(let k of [-1,1])for(let i=0;i<3;i++)
  top.box(k*(width*.48),.62,.49-i*.426,.273,.51,.404,i===1?light:c,'steel',0,0,k*.3);
 if(w===1){
  for(let k of [-1,1]){
   top.cyl(k*.79,.79,.53,.224,1.5,0xa84825,'steel','z').cyl(k*.79,.79,1.31,.174,.095,metal,'alloy','z');
   for(let j=0;j<2;j++)top.cyl(k*.79,.79,.21+j*.66,.23,.098,black,'steel','z');
   barrel.cyl(k*.198,0,-1.74,.19,1.47,metal,'steel','z').cyl(k*.198,0,-2.36,.213,.48,black,'alloy','z')
    .cyl(k*.198,0,-2.61,.135,.05,0xf47d28,'lit','z')
  }
 }else{
  const d=guns[w].length;
  barrel.cyl(0,0,-(d+1)/2,w===2?.121:.155,d-1,metal,'alloy','z',20)
   .cyl(0,0,-1.61,.261,1.31,dark,'steel','z',18).cyl(0,0,-2.02,.274,.14,black,'steel','z')
   .cyl(0,0,-d+.24,.226,.48,black,'alloy','z',16).cyl(0,0,-d,.159,.05,tar,'steel','z');
  for(let i=0;i<3;i++)barrel.cyl(0,0,-d+.12+i*.138,.23,.041,metal,'steel','z',18);
  if(w===2)for(let k of [-1,1]){
   barrel.box(k*.22,.01,-2.8,.151,.33,3.54,dark)
    .box(k*.22,.19,-2.87,.123,.039,3.31,light);
   for(let i=0;i<9;i++)barrel.box(k*.252,0,-2.04-i*.208,.176,.43,.104,i%3===0?0xc37840:metal)
  }
 }
 for(let k of [-1,1]){
   const X=k*width*.51;
   top.box(X,.788,.18,.069,.037,len*.45,edge).box(k*.53,.99,.3,.28,.044,.038,metal);
   if(fine){
    for(let i=0;i<28;i++){
     top.box(X+k*.074,.68+r()*.096,.71-r()*1.04,.015,.01+r()*.018,.042+r()*.07,r()>.6?edge:metal,'steel',r()*.29,0,k*.16)
    }
    for(let j=0;j<4;j++)top.rod([k*.64,.993,.67+j*.068],[k*.89,.84,.82+j*.068],.018,black)
   }
  }
 if(fine){
  for(let j=0;j<10;j++)bolt(top,-.28+.32*cos(j*.628),1.097,.46+.32*sin(j*.628),'y',.021);
  for(let j=0;j<5;j++)top.box(-.5+j*.25,.484,len*.51+.27,.158,.183,.068,0x414537)
 }
 const cap=top.bake(turret),bar=barrel.bake(gunPivot);
 const carriage=new Pack(M);
 if(w===2)for(const k of [-1,1]){
  carriage.box(k*.284,.07,-3.84,.175,.42,.49,0x875531).box(k*.284,.293,-3.84,.179,.046,.362,0xad8153);
  carriage.cyl(k*.284,.135,-3.34,.048,.73,0xdeccaf,'alloy','z')
 }
 const lock=carriage.bake(bar),nozzle=bar.children.find(o=>o.material===M.lit);
 let heat=-1;
 const serial=trim===1?'07':trim===2?'« TJ »':trim===3?'IIII / III':trim===4?'41':String(12+h*11+w*7+(loadout.id||0));
 for(let k of [-1,1])decal(M,turret,serial,k*(width*.48+(h===2||w===2?.206:.147)),.565,.25,.64,.34,k*PI*.5);
 decal(M,body,'TJ   /   '+serial,0,Y*.62,L*.519,.98,.235);
 for(const side of [-1,1])decal(M,turret,'lift-mark',side*.424,.529,len*.51+.311,.291,.196);
 const cover=new Pack(M).box(-W*.31,Y-.047,L*.332,.37,.075,.64,c).bake(body);
 const marks=new Pack(M);for(let i=0;i<22;i++)marks.box((r()-.5)*1.15,.42+r()*.24,len*.51+.3,.01+r()*.1,.024,.016,0x29221e);
 let scars=marks.bake(turret);scars.visible=false;
 const q0=new T.Quaternion(),q1=new T.Quaternion(),euler=new T.Euler();
 let lastL=Infinity,lastR=Infinity,sag=-1;
 function pose(t,u=1,now=0){
  const prev=t.prev||t,blend=k=>prev[k]+(t[k]-prev[k])*u;
  const a=prev.a+TJ.wrap(t.a-prev.a)*u,b=prev.tur+TJ.wrap(t.tur-prev.tur)*u;
  root.position.set(blend('x'),blend('y')+(t.flip?2.36:0),blend('z'));
  root.rotation.set(t.lean,-a,t.roll,'YXZ');body.position.y=t.bob;
  turret.position.y=Y;gunPivot.position.y=.55;
  q0.setFromEuler(euler.set(0,-b,0,'YXZ'));q1.copy(root.quaternion).invert().multiply(q0);
  turret.quaternion.copy(q1);if(t.flip)turret.rotation.set(0,a-b,0);
  gunPivot.rotation.x=t.elev;bar.position.z=t.kick*(w===2?.64:.44);
  turret.position.z=0;
  lock.position.z=w===2?Math.min(1,t.charge/1.2)*.92:0;
  if(nozzle&&w===1){
   const heatLevel=Math.round(24*Math.min(1,t.heat/3+(t.fire?.36:0)));
   if(heatLevel!==heat){
    heat=heatLevel;
    const attr=nozzle.geometry.attributes.color,f=heat/24;
    for(let i=0;i<attr.count;i++)attr.setXYZ(i,.16+f*.84,.025+.31*f*f,.006+.027*f);
    attr.needsUpdate=true
   }
  }
  const slack=t.ground?0:Math.min(1,t.air*9)*(.167-.022*h);
  if(abs(t.trackL-lastL)+abs(t.trackR-lastR)+abs(slack-sag)>.001){
   tracks(t.trackL,t.trackR,slack);lastL=t.trackL;lastR=t.trackR;sag=slack
  }
  const hp=t.hp/H.hp;scars.visible=hp<.75;cover.rotation.z=hp<.5?.22:0;cover.visible=hp>.25;bt.scale.y=hp<.25?.94:1
 }
 pose(TJ.tank(0,0,0,0,h,w));
 return {root,body,turret,gunPivot,barrel:bar,pose,tracks,Y}
};
