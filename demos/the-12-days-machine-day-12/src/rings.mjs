import {T,V,P,TAU,group,ball,box,cyl,rod,tube,star,slab,tor,disk,stud,paint,gold,pale,bronze,ruby,pine,cream,wood,jade,white,black,finish,metal,lathe,gear,coil,link} from './kit.mjs';
import {holly,plinth,post,leaf} from './garden.mjs';
import {ink,berry,saffron,rouge,lake,eyes,wings,toes,gleam,measure} from './carving.mjs';
import {smooth,mix,spring,motion} from './score.mjs';
import {line,ringRoll,round} from './parts.mjs';
import {sparkle} from './window.mjs';
const enamel=[ruby,pine,berry,pine,ruby],wire=.094,tip=.081,arm=.482;
const yellow=metal(0xffbf39,.193),sun=metal(0xffd66a,.196);
function crown(g,i,r){
  const q=group(g,0,2*r+.003,0);
  const jewel=finish(i===2?0xa60929:i%2?0x018262:0xb11c28,.33,.15,2,.079);
  disk(q,bronze,0,.033,0,.124,.198);
  tor(q,pale,0,.033,.098,.112,.017);
  ball(q,jewel,0,.033,.109,.094,.094,.05);
  star(q,pale,0,.033,.158,.057,4,.26);
  for(const sign of [-1,1]){
    const b=group(q);b.scale.x=sign;
    ball(b,enamel[i],.14,.095,0,.127,.046,.048).rotation.z=.554;
    tube(b,sun,[[.068,.058,.031],[.176,.121,.043],[.268,.163,.027]],.013,16,8);
    ball(b,pale,.28,.164,.024,.024);
  }
  ball(q,gold,0,.184,0,.055,.091,.052);
  if(i===2)star(q,pale,0,.308,0,.142,8,.35);
}
function hoop(q,i,s){
  const x=(i-2)*.995,z=(i-2)*.377,y=[1.918,2.52,2.781,2.52,1.918][i];
  const r=[.714,.711,.758,.711,.714][i],bh=y-r;
  const foot=group(q,x,.525,z),notes=line(s,5,i);
  const h=bh-.525;
  const pedestal=group(foot);
  lathe(pedestal,bronze,0,0,0,[[.242,0],[.252,.059],[.174,.133],[.117,.20],[.071,h*.57],[.11,h-.118],[.128,h-.056]],40);
  cyl(pedestal,enamel[i],0,h*.491,0,.107,.52*h,.121);
  for(const [dy,w] of [[.055,.231],[h*.229,.123],[h*.75,.132],[h-.085,.126]])tor(foot,sun,0,dy,0,w,.021,true,40);
  const spindle=group(q,x,bh,z);
  cyl(spindle,gold,0,-.116,0,.131,.077);
  const chime=group(spindle);
  chime.userData.soloist=[0,r,0];
  const band=tor(chime,yellow,0,r,0,r,wire,false,112);
  // Fine, raised lips on both sides of the spun gold. No polygon seams
  // at the strike point. More radial segments for the macro shot.
  band.geometry=new T.TorusGeometry(r,wire,32,144);
  for(const sign of [-1,1])for(const a of [-1,1])tor(chime,a===1?sun:gold,0,r,sign*.057,r+a*.071,.009,false,112);
  for(let n=0;n<40;n++){
    if(n===0||n===20)continue;
    const a=TAU*n/40,o=group(chime,Math.sin(a)*r,r*(1+Math.cos(a)),.093);
    o.rotation.z=-a;
    if(n%4===0)star(o,n%8?enamel[i]:bronze,0,0,.001,.038,4,.365);
    else ball(o,sun,0,0,0,.014,.014,.008,12);
  }
  crown(chime,i,r);
  const swing=group(spindle,0,-arm,wire+tip);
  disk(spindle,bronze,0,-arm,.096,.092,.225);
  disk(swing,bronze,0,0,0,.114,.08);stud(swing,0,0,.063,.071);
  rod(swing,gold,[0,.019,0],[0,arm,0],.033,.022);
  cyl(swing,enamel[i],0,.209,0,.051,.172,.037);
  tor(swing,pale,0,.29,0,.039,.011,true,26);
  const head=ball(swing,cream,0,arm,0,tip);
  tor(swing,bronze,0,arm,.003,.078,.01);
  const shine=gleam(spindle,notes,.372);
  const trace=sparkle(chime,0,0,.108,.738,0xffcf56,0);
  const flare=star(chime,pale,0,0,.12,.074,4,.248);
  // Guide circles sampled for swept clearance, including the strike recoil.
  const path=Array.from({length:96},(_,k)=>V(r*Math.sin(k*TAU/96),r*(1+Math.cos(k*TAU/96)),0));
  const points=path.map(v=>v.clone());
  return {points,tick(f){
    const age=ringRoll(notes,f),k=motion(notes,f,9,10);
    const yaw=.127+(s.day===5?1.263*(1-smooth(-5+i*4,111+i*4,f)):0);
    const bow=smooth(s.last+17+i*4,s.last+57+i*4,f)*(1-smooth(s.last+81,s.last+110,f));
    const damp=.048*Math.sin(.411*age)*Math.exp(-age/15);
    spindle.rotation.y=yaw+.043*Math.sin(.032*f+i*.34);
    chime.rotation.x=damp+.163*bow;
    swing.rotation.x=.866*(1-k);
    const local=chime.worldToLocal(head.getWorldPosition(V()));
    const gap=Math.hypot(Math.hypot(local.x,local.y-r)-r,local.z)-wire-tip;
    shine(f,0,.053,.099);
    const t=smooth(0,49,age),a=P-TAU*t;
    const speed=Math.sin(t*P),offset=r*Math.sin(a);
    trace.position.set(offset,r*(1+Math.cos(a)),.122);
    trace.material.opacity=speed*.731;flare.position.copy(trace.position);flare.scale.setScalar(speed);flare.rotation.z=age*.069;
    points.forEach((v,j)=>v.copy(path[j]).applyMatrix4(chime.matrixWorld));
    return {...measure(f,notes,gap,swing.rotation.x),yaw:round(spindle.rotation.y),...s.day===12&&{nod:round(chime.rotation.x)}};
  }};
}
export function rings(q,s){
  plinth(q,berry);
  // A common cradle under all five pivots. It rotates about the line of
  // feet; the clearance between rims and the striker guides is preserved.
  let incline;
  if(s.day===12){
    const phi=Math.atan2(.377,.995);
    const bed=group(q,0,.565,0);bed.rotation.y=-phi;
    incline=group(bed);
    q=group(incline,0,-.565,0);q.rotation.y=phi;
  }
  const foot=group(q);foot.rotation.y=-Math.atan2(.377,.995);
  box(foot,wood,0,.568,0,4.846,.144,.579,.071);
  box(foot,pine,0,.59,.276,4.794,.108,.079,.031);
  for(let i=-8;i<=8;i++)star(foot,pale,0+i*.263,.598,.321,.043,4);
  for(const sign of [-1,1]){
    const b=group(foot);b.scale.x=sign;
    tube(b,gold,[[.055,1.11,0],[.478,.733,0],[1.026,1.122,0],[1.581,.739,0],[2.114,.911,0]],.045);
    holly(b,1.423,.661,.366,.366,2.86);holly(b,.31,.662,.369,.34,.281);
  }
  const wheels=[0,1,2,3,4].map(i=>hoop(q,i,s));
  return {tick(f){
    if(incline)incline.rotation.x=-.689*smooth(247,331,f);
    const state=wheels.map(w=>w.tick(f));
    for(let i=1;i<5;i++){
      let nearest=Infinity;
      for(const a of wheels[i-1].points)for(const b of wheels[i].points)nearest=Math.min(nearest,a.distanceToSquared(b));
      const d=Math.sqrt(nearest)-2*wire-2*.758*P/96;
      if(d<0)throw Error('Hoops '+i+' '+f+' '+d);
      state[i].rimClear=round(d);
    }
    return state;
  }};
}
