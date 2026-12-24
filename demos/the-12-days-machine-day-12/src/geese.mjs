import {T,V,P,TAU,group,ball,box,cyl,rod,tube,star,slab,tor,disk,stud,paint,gold,pale,bronze,ruby,pine,cream,wood,jade,white,black,finish,metal,lathe,gear,coil,link} from './kit.mjs';
import {plume} from './birds.mjs';
import {holly,plinth,post,leaf} from './garden.mjs';
import {ink,berry,saffron,rouge,lake,eyes,wings,toes,gleam,measure} from './carving.mjs';
import {smooth,mix,spring,motion} from './score.mjs';
import {line,ringRoll,round} from './parts.mjs';
import {egg,radius} from './egg.mjs';
const pumpkin=paint(0xef661d),grey=paint(0x9caec2),down=paint(0xf7e8d2);
const colors=[ruby,lake,pine,ruby,lake,pine],tints=[0xc12226,0x297487,0x105042];
const lane=i=>(i-2.5)*.821;
function goose(q,i,hits,s){
  const scarf=colors[i],side=i<3?1:-1;
  const perch=group(q,0,1.854,-.819);
  const toy=group(perch);toy.rotation.y=-side*(i===2||i===3?1.429:1.101);toy.scale.x=side;
  const coat=i%3===1?down:white;
  const breast=ball(toy,coat,-.067,.014,0,.448,.312,.289,44);
  breast.rotation.z=.125;
  const tail=group(toy,-.349,.088,0);
  for(let j=0;j<3;j++)plume(tail,j===1?grey:white,0,0,(j-1)*.059,.275-j*.024,.071,.061,-.603+.189*j);
  const flap=wings(toy,grey,white,down,.029,.094,.222,.474,1);
  for(const z of [-1,1]){
    const foot=group(toy,-.07,-.322,z*.109);
    cyl(foot,bronze,0,.038,0,.029,.128);
    ball(foot,pumpkin,.083,-.031,0,.142,.037,.07,24);
    for(let k=-1;k<=1;k++)ball(foot,saffron,.175,-.042,k*.042,.089,.022,.021,16);
  }
  const neck=group(toy,.142,.157,0);
  tube(neck,coat,[[0,-.074,0],[.095,.127,0],[.07,.364,0],[.115,.606,0],[.185,.698,0]],.139,32,28);
  const head=group(neck,.209,.727,0);head.userData.soloist=true;
  ball(head,coat,0,0,0,.263,.236,.218,44);
  const blink=eyes(head,.095,.04,.179,.065,.424);
  for(const sign of [-1,1]){
    const side=group(head);side.scale.z=sign;
    ball(side,paint(0xf5ab79),.06,-.068,.2,.057,.032,.011,24);
    ball(side,bronze,.279,-.013,.079,.019,.008,.005,14);
  }
  ball(head,pumpkin,.33,-.073,0,.176,.057,.091).rotation.z=-.131;
  slab(head,saffron,[[.169,.022],[.241,.045],[.317,-.014],[.468,-.044],[.489,-.071],[.291,-.06],[.174,-.049]],.122,.016);
  const bill=group(head,.48,-.062,0);
  const scarfRoot=group(neck,.089,.226,0);
  scarfRoot.rotation.z=-.14;
  for(const [dy,w,c] of [[0,.047,scarf],[.047,.031,scarf],[-.016,.009,pale],[.033,.008,pale]])
    tor(scarfRoot,c,0,dy,0,.157+(w<.011?.039:0),w,true,40);
  const knot=group(scarfRoot,.13,0,.122);
  const ribbon=group(knot);
  for(const j of [-1,1]){
    const lace=box(ribbon,scarf,.044*j,-.107,0,.075,.245,.042,.016);
    lace.rotation.z=j*.403;
    for(const dy of [-.072,-.095])box(lace,pale,0,dy,.021,.074,.009,.006);
  }
  ball(knot,scarf,0,0,.023,.082);
  star(knot,pale,0,.006,.102,.049,5);
  const axle=group(neck);
  for(const sign of [-1,1]){
    const q=group(axle);q.scale.z=sign;
    stud(q,0,.019,.16,.053);
  }
  return f=>{
    const lead=motion(hits,f+11,9,13),rec=spring(hits,f,.36,13);
    const bow=smooth(s.last+13+i*5,s.last+48+i*5,f)*(1-smooth(s.last+80,s.last+138,f));
    const a=-.329*lead+.063*rec-.292*bow+.036*Math.sin(.052*f+i);
    neck.rotation.z=a;head.rotation.z=-a*.37-.106*lead;
    flap(-.148-.412*lead+.112*rec);ribbon.rotation.z=.19*lead+.207*rec;
    tail.rotation.z=-.22*lead+.131*rec;
    blink(f,19+27*i);return {a,point:q.parent.worldToLocal(bill.getWorldPosition(V()))};
  };
}
// One lane per goose. The shell's long axis lies along X. Gravity and the
// ramp share the exit tangent. After the first bounce felt absorbs the energy.
const z0=-.298,zEdge=.435,dz=.124,grade=.486,fall=.206;
const hitZ=zEdge+3*dz,plateY=.878,cupZ=1.396,felt=.666;
const rampLength=zEdge-z0;
const rampY=z=>plateY+fall+grade*(zEdge-z);
function way(u,r){
  const y=plateY+r,arc=Math.sqrt(1+grade*grade);
  if(u< -3){
    const t=Math.max(0,(u+12)/9);
    const d=(2*rampLength-9*dz)*t+(9*dz-rampLength)*t*t;
    const z=z0+d;
    return [z,rampY(z)+r,(z-hitZ)*arc/r];
  }
  if(u<0){
    const k=u+3;
    return [zEdge+dz*k,y+fall-dz*grade*k-(fall-dz*grade*3)*k*k/9,u*dz*arc/r];
  }
  const t=Math.min(1,u/13);
  const bounce=u>13&&u<18?.028*Math.sin((u-13)*P/5):0;
  return [mix(hitZ,cupZ,t),y+(.566*t)-(.566+plateY-felt)*t*t+bounce,3.396*t+.134*Math.sin(t*P)+bounce*1.8];
}
function chute(q,i,s){
  const g=group(q,lane(i),0,0),hits=line(s,6,i),bird=goose(g,i,hits,s);
  const c=colors[i],plate=metal(i%2?0xf9cd7d:0xf5d795,.247);
  const pl=group(g,0,1.426,-.819);
  box(pl,c,0,0,0,.703,.117,.621,.041);
  box(pl,pale,0,.036,.298,.61,.039,.043,.012);
  post(g,0,-.817,.89,.097);
  coil(g,0,.592,-.818,.154,.768,7,.021);
  const rail=group(g,0,rampY((z0+zEdge)/2),.5*(z0+zEdge));
  rail.rotation.x=Math.atan(grade);
  const length=rampLength*Math.sqrt(1+grade*grade);
  const o=egg(g,i);o.rotation.z=P/2;
  const shell=o.children[0].geometry;shell.computeBoundingBox();
  const r=-shell.boundingBox.min.x;
  // Lower the sloping surface to be exactly tangent to the circular section.
  const drop=r*(1/Math.sqrt(1+grade*grade)-1);
  box(rail,wood,0,drop-.097,0,.566,.142,length+.031,.036);
  box(rail,cream,0,drop-.013,0,.496,.026,length+.021,.009);
  for(const sign of [-1,1]){
    box(rail,c,sign*.282,.042,0,.075,.175,length+.093,.027);
    box(rail,pale,sign*.282,.133,0,.06,.02,length+.084,.009);
    stud(rail,sign*.282,.05,length*.5+.047,.028);
    cyl(g,bronze,sign*.254,.842,.199,.037,.611);
    cyl(g,pale,sign*.243,.674,hitZ,.031,.262);
    coil(g,sign*.243,.543,hitZ,.058,.276,4,.012);
  }
  const latch=group(rail,0,0,-length*.5+.289);
  rod(latch,bronze,[-.287,0,0],[.287,0,0],.024);
  ball(latch,gold,0,0,0,.064);
  const key=group(g,0,plateY,hitZ);
  box(key,plate,0,-.033,0,.654,.066,.349,.026);
  for(const sign of [-1,1])stud(key,sign*.263,-.029,.176,.026);
  box(key,c,0,-.028,.175,.397,.034,.012,.005);
  const ash=group(g,0,.525,cupZ);
  cyl(ash,bronze,0,.034,0,.328,.088,.312);
  cyl(ash,c,0,.088,0,.312,.057,.303);
  cyl(ash,finish(tints[i%3],.02,.92,1),0,.136,0,.273,.01);
  tor(ash,pale,0,.101,0,.314,.014,true);
  tor(ash,finish(0x9d1c30,.01,.95,1),0,.149,0,.276,.042,true);
  const shine=gleam(g,hits,.351);
  const deck=ash.children[2];
  cyl(ash,ink,0,.123,0,.27,.005);
  return f=>{
    const {a:nod,point}=bird(f),n=hits.findLast(e=>e.f<=f+12),next=hits.find(e=>e.f>f+12);
    const u=n?f-n.f:-12;
    const [z,y,a]=way(u,r);
    let lift=0,slide=0,roll=a;
    if(n&&next){
      const t=next.f-f;
      // The shutter takes the egg down and the carrier returns under the deck.
      if(t<57){
        lift=smooth(57,42,t);slide=smooth(43,27,t);roll=mix(a,way(-12,r)[2],slide);
        if(t<27)lift=1-smooth(27,13,t);
      }
    }
    const reset=way(-12,r);
    deck.position.y=.136-.29*lift;
    o.position.set(0,mix(mix(y,reset[1],slide),.285,lift),mix(z,reset[0],slide));
    o.rotation.x=roll;

    key.position.y=plateY-.059*Math.sin(Math.max(0,u)*.663)*Math.exp(-Math.max(0,u)/5.7);
    latch.position.y=.136-.246*motion(hits,f+7,10,9);
    const ballPos=rail.worldToLocal(o.getWorldPosition(V()));
    const railGap=ballPos.y-drop-r;
    if(!lift&&u>=-12&&u<=-3&&Math.abs(railGap)>1e-5)throw Error('Rail clearance '+i+' '+f);
    const latchGap=ballPos.distanceTo(latch.position)-r-.064;
    if(!lift&&u>=-12&&u<=-3&&latchGap<-.00001)throw Error('Release clearance '+i+' '+f+' '+latchGap);
    const rel=key.worldToLocal(o.getWorldPosition(V()));
    const gap=Math.hypot(Math.max(0,Math.abs(rel.z)-.1745),Math.max(0,rel.y,-.066-rel.y))-r;
    shine(f,0,plateY+.033,hitZ+.164);
    return {...measure(f,hits,gap,nod),y:round(o.position.y),z:round(o.position.z),roll:round(roll),bill:point.toArray().map(round),ramp:u>=-12&&u<=-3&&!lift?round(railGap):null,release:u>=-12&&u<=-3&&!lift?round(latchGap):null};
  };
}
export function geese(q,s){
  
  box(q,bronze,0,.209,.165,5.11,.151,3.161,.074);
  box(q,wood,0,.359,.165,5.138,.29,3.211,.141);
  box(q,pine,0,.473,.167,5.14,.128,3.185,.06);
  box(q,pale,0,.434,1.762,4.981,.044,.032,.012);
  box(q,berry,0,.737,-.032,4.845,.407,.712,.104);
  for(let i=0;i<6;i++)star(q,pale,lane(i),.744,.325,.117,6);
  for(const sign of [-1,1])holly(q,sign*2.33,.549,.412,.268,sign===1?P:0);
  const tracks=Array.from({length:6},(_,i)=>chute(q,i,s));
  return {tick(f){
    const row=tracks.map(fn=>fn(f));
    for(let i=1;i<row.length;i++){
      const gap=row[i].bill[0]-row[i-1].bill[0]-.21;
      if(gap<=0)throw Error('Bill overlap risk '+i+' '+f+' '+gap);
      row[i].billClear=round(gap);
    }
    return row;
  }};
}
