import {T,V,P,TAU,group,mesh,ball,box,cyl,rod,tube,star,slab,tor,disk,stud,paint,gold,pale,bronze,ruby,pine,cream,wood,jade,white,black,finish,metal,lathe,gear,coil,link,iron,amber} from './kit.mjs';
import {ink,berry,saffron,rouge,lake,eyes,wings,gleam,measure} from './carving.mjs';
import {smooth,mix,spring,motion} from './score.mjs';
import {line,ringRoll,round} from './parts.mjs';
import {base,blue,silver,mint,ensemble,churn} from './ballroom.mjs';
import {skin,coats,face,jacket,ribbon,arm,shoe,skirt} from './figures.mjs';
const offset=(i)=>i<4?(i-1.5)*1.24:(i-5.5)*1.388+.133;
function dairy(q,s,i){
  const high=i>=4,d=high?-1:1,top=high?1.69:.737;
  const g=group(q,offset(i),top,high?-.971:.441);g.scale.x=d;
  const hits=line(s,8,i),c=coats[i];
  const body=group(g),head=face(body,i,c,'maid');
  jacket(body,c,berry,'maid');
  lathe(body,c,0,0,0,[[0,.278],[.245,.278],[.265,.312],[.216,.49],[.15,.627],[0,.635]],40);
  tor(body,pale,0,.316,0,.26,.011,true);
  ball(body,white,0,.47,.168,.17,.176,.085,28);
  ribbon(body,0,.628,.163,ruby,.736);
  const arms=[];
  for(const sign of [-1,1]){
    cyl(body,white,.083*sign,.214,0,.049,.294);
    shoe(body,sign,wood).position.x=.088*sign;
    arms.push(arm(g,c,skin[i],sign,true));
  }
  const scale=.818+(i%4)*.051,pivot=group(g,.003,.917,.526),pot=churn(pivot,.19*scale);
  pot.position.y=-.393*scale;
  cyl(pot,c,0,-.058,0,.207,.101,.207,64);
  star(pot,pale,0,-.055,.211,.047,6);
  for(const yy of [-.11,-.006])tor(pot,pale,0,yy,0,.202,.007,true);
  const theta=.536,R=.076,axis=V(0,0,1);
  // Contact on the smooth lacquer band. Both surfaces share a normal.
  const strike=V(.207*scale+R,-.451*scale,0).applyAxisAngle(axis,theta).add(pivot.position);
  const felt=ball(g,finish(0xb72d38,.015,.96,1),...strike.toArray(),R);
  const shaft=.567;
  cyl(g,gold,shaft,strike.y/2,strike.z,.021,strike.y);
  rod(g,bronze,[shaft,strike.y,strike.z],strike.toArray(),.023);
  ball(g,pale,shaft,strike.y,strike.z,.032);
  coil(g,shaft,.028,strike.z,.038,strike.y-.096,5,.009);
  tor(g,pale,shaft,.024,strike.z,.045,.009,true);
  const lever=group(g,0,-.255,.773);
  disk(lever,gold,0,0,0,.123,.051);
  box(lever,c,0,0,.056,.782,.088,.062,.032);
  for(const sign of [-1,1])stud(lever,.331*sign,0,.093,.041);
  const lifter=cyl(g,pale,0,0,0,.021,1);
  const shine=gleam(g,hits,.274);
  return {g,draw(f){
    const t=motion(hits,f,13,16),wave=spring(hits,f,.39,11);
    const bow=motion([{f:s.last+44+(i%4)*4}],f,29,44);
    const tilt=mix(-.178,theta,t);
    pivot.rotation.z=tilt;
    body.rotation.y=.097*t-.062;
    head.pose(f,.174*t+.114*Math.sin(.033*f+.653*i),.093+.206*t+.38*bow,.084*wave+.082*Math.cos(.034*f+i));
    const hand=(x)=>V(x,0,0).applyAxisAngle(axis,tilt).add(pivot.position);
    for(const [j,sign] of [-1,1].entries()){
      const a=V(.149*sign,.841,.022).applyAxisAngle(V(0,1,0),body.rotation.y);
      arms[j](a,V(.262*sign,.699+.076*t*sign,.221),hand(.064*sign),tilt);
    }
    const blow=motion(hits,f+3,12,13);
    lever.rotation.z=.396*blow-.174;
    link(lifter,V(.331*Math.cos(lever.rotation.z),lever.position.y+.331*Math.sin(lever.rotation.z),.795),V(shaft,0,.526));
    const v=felt.position.clone().sub(pivot.position).applyAxisAngle(axis,-tilt);
    const gap=v.x-.207*scale-R;
    const point=hand(0).add(V(.207*scale,-.451*scale,0).applyAxisAngle(axis,tilt));
    shine(f,point.x,point.y,.621);
    const minFoot=pivot.position.y-scale*(.655*Math.cos(tilt)+.19*Math.abs(Math.sin(tilt)));
    const rodGap=shaft-.047-(.003+scale*(.655*Math.max(0,Math.sin(tilt))+.211*Math.cos(tilt)));
    if(minFoot<0||rodGap<=0||v.x<=0)throw Error('Churn path');
    return {...measure(f,hits,gap,tilt),floor:round(minFoot),rodGap:round(rodGap),lever:round(lever.rotation.z)};
  }};
}
export function milkmaids(q,s){
  base(q,.345,.059,5.27,2.978,berry);
  for(const [w,z,y,c] of [[5.17,.816,.737,lake],[5.894,-.636,1.69,ruby]]){
    box(q,c,0,y-.078,z,w,.156,1.016,.057);
    box(q,pale,0,y-.032,z+.509,w-.142,.022,.021,.009);
    for(const a of [-1,1])cyl(q,bronze,a*(w*.5-.101),(y+.299)/2,z,.074,y-.316);
    rod(q,gold,[-w*.454,y-.224,z+.381],[w*.454,y-.224,z+.381],.041);
  }
  box(q,pine,0,.994,-.72,5.221,1.26,.866,.106);
  return ensemble(q,Array.from({length:8},(_,i)=>dairy(q,s,i)));
}
export function petticoat(q,s){
  const g=group(q,-1.682,.543,.319);
  cyl(g,blue,0,-.042,0,.703,.139);
  tor(g,pale,0,.027,0,.694,.018,true);
  cyl(g,bronze,0,.279,0,.077,.522);
  const turn=group(g,0,-.163,0);
  skirt(turn,ruby,blue,.449);turn.scale.setScalar(1.412);
  ball(turn,pale,0,.675,0,.159,.059,.159);
  const shine=star(turn,white,0,.316,.436,.059,4,.214);
  return f=>{
    const v=smooth(87,190,f-s.last);turn.rotation.y=TAU*1.173*v;
    shine.rotation.z=3*v;shine.scale.setScalar(Math.sin(P*v));
  };
}
