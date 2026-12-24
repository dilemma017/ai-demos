import {T,V,P,TAU,group,mesh,ball,box,cyl,rod,tube,star,slab,tor,disk,stud,paint,gold,pale,bronze,ruby,pine,cream,wood,jade,white,black,finish,metal,lathe,gear,coil,link,iron,amber} from './kit.mjs';
import {ink,berry,saffron,rouge,lake,eyes,wings,gleam,measure} from './carving.mjs';
import {smooth,mix,spring,motion} from './score.mjs';
import {line,ringRoll,round} from './parts.mjs';
import {blue,mint,wine} from './ballroom.mjs';
export const skin=[0xf2bc87,0xffd2a0,0xad6644,0xe29b6e,0xffc392,0xce8551,0x965139,0xf5c798,0xd78f66,0xeeb989].map(v=>paint(v));
const hair=[0x612818,0xb85b26,0x2a1817,0x442322,0xdf942f,0x23151b,0x492323,0x8c4122,0x351e1c,0x713017].map(v=>paint(v));
const lip=paint(0x802734),blush=paint(0xd86850,.42);
export const coats=[ruby,pine,blue,lake,wine,paint(0x195143),paint(0xd03932),paint(0x333967),paint(0xa32a54),paint(0x006a70)];
const glint=finish(0xfffaf0,0,.19,0,1.3);
export function ribbon(q,x,y,z,m,size=1){
  const bow=group(q,x,y,z);bow.scale.setScalar(size);
  for(const d of [-1,1]){
    ball(bow,m,d*.052,.009,0,.059,.041,.021,20).rotation.z=d*.34;
    ball(bow,m,d*.028,-.045,0,.023,.064,.016,16).rotation.z=d*.34;
  }
  ball(bow,pale,0,0,.018,.028,.027,.02,16);
  return bow;
}
export function face(q,i,color,kind){
  const h=group(q,0,1.195,0),m=skin[i],c=hair[i];
  h.userData.soloist=true;
  const eyes=[];
  ball(h,m,0,0,0,.223,.239,.207,44);
  ball(h,c,0,.031,-.072,.243,.242,.201);
  const surface=(x,y)=>.207*Math.sqrt(Math.max(0,1-(x/.223)**2-(y/.239)**2));
  function stroke(col,xy,r){
    tube(h,col,xy.map(([x,y])=>[x,y,surface(x,y)+.002]),r,14,7);
  }
  for(const d of [-1,1]){
    ball(h,m,.214*d,-.026,0,.038,.057,.042,20);
    const eye=group(h,.092*d,.004,surface(.092,0));
    eye.rotation.y=d*.39;eyes.push(eye);
    ball(eye,black,0,0,0,.027,.041,.016,26);
    ball(eye,glint,-.006,.013,.013,.008,.009,.005,12);
    stroke(c,[[.064*d,.071],[.09*d,.081],[.118*d,.074]],.006);
    const cheek=ball(h,blush,.129*d,-.062,surface(.129,-.062)-.003,.045,.023,.008,20);
    cheek.rotation.set(.27,d*.61,0,'YXZ');
    if(kind!=='lord'){
      ball(h,pale,d*.218,-.078,.024,.021,.027,.021,16);
      stroke(c,[[.109*d,.019],[.123*d,.021],[.132*d,.034]],.004);
    }
    const curl=group(h,.177*d,.102,.056);
    for(let n=0;n<3;n++)ball(curl,c,d*(.011+n*.012),.027-n*.046,.037-n*.024,.046,.069,.056,20);
  }
  ball(h,m,0,-.045,.202,.028,.026,.023,24);
  stroke(lip,[[-.054,-.098],[-.031,-.114],[0,-.119],[.031,-.114],[.054,-.094]],.007);
  for(let n=0;n<5;n++){
    const x=(n-2)*.072,y=.152+.019*Math.cos(n*1.22+i);
    ball(h,c,x,y,.113-Math.abs(x)*.31,.074,.054,.072,24).rotation.z=-.49+.107*n;
  }
  if(kind==='maid'){
    const cap=group(h,0,.182,-.056);
    cap.rotation.x=-.287;
    ball(cap,white,0,.02,-.007,.257,.142,.231);
    tor(cap,color,0,.009,0,.241,.021,true);
    for(let j=0;j<20;j++){
      const a=TAU*j/20;
      ball(cap,cream,.237*Math.sin(a),-.023,.228*Math.cos(a),.045,.029,.045,14);
    }
    for(const d of [-1,1]){
      const braid=group(h,d*.227,-.044,-.035);
      for(let j=0;j<6;j++)ball(braid,c,(j%2-.5)*.032,-j*.047,.01,.048,.052,.045,16);
      ribbon(braid,0,-.252,.043,color,.64);
    }
  }else if(kind==='lady'){
    ball(h,c,0,.227,-.173,.146,.126,.133);
    tor(h,pale,0,.188,-.142,.127,.018,true);
    const band=group(h,0,.175,-.006);band.rotation.x=-.15;
    tor(band,gold,0,0,0,.185,.021,true);
    for(let j=-2;j<=2;j++){
      const p=group(band);p.rotation.y=.382*j;
      const r=.052-.009*Math.abs(j);
      star(p,pale,0,r,.183,r,4,.53);ball(p,color,0,r,.191,r*.44,r*.52,.015,16);
    }
  }else{
    for(const d of [-1,1])for(let n=0;n<2;n++)
      ball(h,cream,d*.212,.042-n*.075,-.052,.065,.044,.094,22);
    if(i%3!==1)for(const d of [-1,1]){
      tube(h,c,[[0,-.072,.205],[d*.039,-.078,.193],[d*.08,-.075,.174],[d*.099,-.059,.168]],.013,12,8);
    }
  }
  return {h,pose(f,look,dip,tilt){
    const t=Math.abs((f+173+31*i)%177-87);
    for(const eye of eyes)eye.scale.y=.092+.908*smooth(.4,4,t);
    h.rotation.set(dip,look,tilt,'YXZ');
  }};
}
export function jacket(p,color,trim,kind){
  lathe(p,color,0,0,0,[[0,.54],[kind==='lady'?.11:.159,.544],[.134,.699],[.16,.842],[.149,.908],[.084,.942],[0,.94]],38);
  cyl(p,cream,0,.974,0,.078,.147);
  tor(p,trim,0,.632,0,.151,.018,true);
  tor(p,pale,0,.66,0,.144,.009,true);
  tor(p,white,0,.919,0,.12,.026,true);
  ribbon(p,0,.9,.122,trim,.837);
  for(const y of [.72,.769,.818])ball(p,pale,0,y,.154,.016,.016,.014,14);
  if(kind==='lord')for(const y of [.708,.779,.845]){
    const depth=y>.81?.167:y>.75?.156:.145;
    tube(p,pale,[[-.112,y,.111],[-.066,y-.008,depth-.011],[0,y-.012,depth],[.066,y-.008,depth-.011],[.112,y,.111]],.007,16,7);
    for(const d of [-1,1])ball(p,gold,d*.112,y,.111,.013,.012,.014,12);
  }
}
// Each wrist is driven by the grip, with the forearm and puffed sleeve
// attached to the same elbow. The thumb and four carved fingers wrap the wood.
export function arm(g,color,m,d,held=false){
  const upper=cyl(g,color,0,0,0,.079,1,.057,20);
  const puff=ball(g,color,0,0,0,.099,.103,.096,24);
  const elbow=ball(g,pale,0,0,0,.065,.065,.065,24);
  const lower=cyl(g,held?white:color,0,0,0,.056,1,.044,18);
  const cuff=ball(g,cream,0,0,0,.063,.056,.059,22);
  const palm=group(g);
  ball(palm,held?m:cream,0,0,0,.056,.054,.049,20);
  for(let j=0;j<4;j++)ball(palm,held?m:cream,(j-1.5)*.02,-.004,.035,.013,.038,.021,14);
  ball(palm,held?m:cream,-d*.044,.014,.021,.026,.025,.025,16);
  return (shoulder,bend,wrist,roll=0)=>{
    puff.position.copy(shoulder);elbow.position.copy(bend);
    link(upper,shoulder,bend);link(lower,bend,wrist);
    cuff.position.copy(bend).lerp(wrist,.767);
    palm.position.copy(wrist);palm.rotation.z=roll;
  };
}
export function shoe(g,d,m=ink){
  const boot=group(g);boot.rotation.y=d*.158;
  ball(boot,m,0,.054,.026,.069,.053,.122,26);
  ball(boot,m,0,.071,-.028,.065,.067,.068,20);
  box(boot,bronze,0,.014,.028,.129,.028,.204,.014);
  box(boot,pale,0,.094,.084,.06,.02,.031,.009);
  return boot;
}
// Sewn-in gores on a lathe, deformed radially. Gold thread follows the same
// folds as the silk, so a moving hem never slides away from the embroidery.
export function skirt(q,m,trim,r=.429){
  const g=group(q),N=12;
  const point=(u,t,extra=0)=>{
    const a=TAU*u,b=Math.sin(a*N);
    const rad=.128+(r-.128)*(.19*t+.81*t*t)+.021*b*t*t+extra;
    return [rad*Math.sin(a),.655-.369*t+.012*Math.cos(a*6)*t*t,rad*Math.cos(a)];
  };
  function bands(a,b,mat,extra,lo=0,hi=1,n=120){
    const v=[],idx=[];
    for(let j=0;j<=n;j++)for(let y=0;y<=10;y++){
      v.push(...point(mix(lo,hi,j/n),mix(a,b,y/10),extra));
      const k=j*11+y;if(j&&y)idx.push(k-12,k-1,k,k-12,k,k-11);
    }
    const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(v,3));
    geom.setIndex(idx);geom.computeVertexNormals();
    const col=mat.clone();col.side=T.DoubleSide;mesh(g,geom,col);
  }
  bands(0,1,m,0);
  for(let j=0;j<6;j++)bands(.063,.979,trim,.0035,(j+.161)/6,(j+.426)/6,7);
  for(const t of [.847,.975])tube(g,pale,Array.from({length:145},(_,j)=>point(j/144,t,.006)),.008,144,6);
  for(let j=0;j<12;j++){
    const a=group(g);a.rotation.y=TAU*(j+.25)/12;
    const pos=point((j+.25)/12,.733,.009);
    star(a,cream,0,pos[1],Math.hypot(pos[0],pos[2]),.031,4,.37).rotation.x=-.837;
  }
  tor(g,pale,0,.651,0,.137,.016,true);
  return g;
}
