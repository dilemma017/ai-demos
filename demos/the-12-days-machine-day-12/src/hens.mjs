import {T,V,P,TAU,group,ball,box,cyl,rod,tube,star,slab,tor,disk,stud,paint,gold,pale,bronze,ruby,pine,cream,wood,jade,white,black,finish,gear,coil,link} from './kit.mjs';
import {plume} from './birds.mjs';
import {holly,plinth,post} from './garden.mjs';
import {ink,berry,saffron,rouge,lake,eyes,wings,toes,gleam,measure} from './carving.mjs';
import {smooth,mix,spring,motion} from './score.mjs';
import {line} from './parts.mjs';
const size=.746, pitch=-.923, yaw=-.716;
const point=V(.968,.506,0),radius=.049;
const impact=point.clone().multiplyScalar(size).applyAxisAngle(V(0,0,1),pitch).applyAxisAngle(V(0,1,0),yaw);
function hen(g,i){
  const coat=[paint(0xf9d4a0),white,paint(0xdd7435)][i],neck=[paint(0xe78331),cream,paint(0xf6a849)][i];
  const plumage=[[berry,paint(0xdf6026),saffron],[ink,lake,paint(0x75b3ab)],[ink,pine,paint(0x9c301c)]][i];
  const figure=group(g);figure.scale.setScalar(size);figure.rotation.y=yaw;
  const body=group(figure);
  ball(body,coat,-.267,-.048,0,.713,.597,.52,48);
  ball(body,neck,.032,.124,0,.478,.586,.446,40);
  const tail=group(body,-.732,-.014,0);
  for(let j=0;j<5;j++){
    const m=plumage[j%3],t=plume(tail,m,0,0,(j-2)*.076,.745-j*.063,.139,.079,-1.21+j*.205);
    t.rotation.y=(j-2)*.124;
    ball(t,pale,-.536+.048*j,0,.051,.041,.036,.018,14);
  }
  const flutter=wings(body,...plumage,-.042,.059,.439,.92);
  toes(body,-.293,-.788,0);
  const head=group(figure);head.userData.soloist=[.216,.609,0];
  ball(head,neck,.083,.297,0,.364,.49,.354,44);
  ball(head,coat,.216,.609,0,.452,.451,.414,52);
  // A deep red, scalloped comb and two carved wattles.
  const comb=group(head,.112,.972,0);
  for(let k=0;k<4;k++){
    const a=ball(comb,k===0?ruby:rouge,-.233+k*.172,.026+.073*Math.sin(k*1.09),0,.122,.173+.048*k,.091,36);
    a.rotation.z=.654-k*.18;
  }
  for(const sign of [-1,1]){
    const side=group(head);side.scale.z=sign;
    ball(side,ruby,.57,.334,.119,.099,.187,.076).rotation.z=-.22;
    ball(side,paint(0xf28b62),.402,.512,.357,.101,.054,.03).rotation.y=.38;
    for(let j=0;j<3;j++)ball(side,cream,.351+j*.043,.517-(j%2)*.018,.392-j*.011,.01,.01,.008,12);
    for(let j=0;j<4;j++)plume(side,j%2?neck:coat,.188-j*.087,.362,.334,.28,.067,.041,1.12-.13*j,false);
  }
  const blink=eyes(head,.375,.718,.369,.126,.31);
  slab(head,saffron,[[.556,.608],[.693,.642],[.844,.605],[.942,.511],[.599,.505]],.166,.026);
  slab(head,paint(0xc45619),[[.571,.474],[.88,.475],[.729,.391],[.593,.408]],.132,.018);
  for(const sign of [-1,1])ball(head,bronze,.714,.572,sign*.11,.034,.015,.009,14);
  const tip=ball(head,pale,...point.toArray(),radius);
  return {tip,draw(f,a,r,k){
    head.rotation.z=a;comb.rotation.z=.088*r;
    flutter(-.097-.384*k-.233*r);
    tail.rotation.z=-.202*k+.104*r+.042*Math.sin(f*.055+i);blink(f,i*37);
  }};
}
export function hens(q,s){
  plinth(q,lake);
  box(q,wood,0,.719,.04,4.562,.339,1.133,.092);
  box(q,pine,0,.758,.58,4.526,.263,.173,.062);
  rod(q,bronze,[-2.29,.908,.481],[2.329,.908,.481],.076);
  for(const j of [-1,1]){holly(q,j*2.08,.87,.726,.365,j>0?P+.1:.1);ball(q,pale,j*2.32,.908,.478,.105)}
  const trio=[0,1,2].map(i=>{
    const notes=line(s,3,i),bx=(i-1)*1.59+.292,by=.91,bz=.484;
    const height=1.496-i*.185,top=by+height;
    // Same star, stripe, profile, height and stain as the three Day 2 tongues.
    const bar=group(q,bx,by,bz);
    box(bar,[paint(0xbd4e2a),paint(0xe59546),paint(0xa73424)][i],0,height*.5,0,.366,height,.141,.064);
    box(bar,gold,0,height-.178,.078,.297,.035,.038,.016);
    star(bar,pale,0,height-.389,.087,.102,4);
    stud(bar,0,.112,.091,.068);
    const pivot=group(q,bx-impact.x,top+radius*size-impact.y,bz-impact.z);
    const b=hen(pivot,i),shine=gleam(q,notes,.445);
    const x=pivot.position.x-.166,z=pivot.position.z-.142;
    const base=group(q,x,0,z),seat=group(base);
    const reach=pivot.position.y-.788*size;
    box(seat,pine,0,-.056,0,.714,.116,.476,.053);
    rod(seat,pale,[-.34,-.012,.21],[.34,-.012,.21],.025);
    post(q,x,z,reach-.59,.115);
    const springUnit=coil(base,0,1.007,0,.149,.71,8,.021);
    const cog=gear(q,x,1.18,bz,.239,16,i===1?bronze:gold);
    disk(q,bronze,x,1.18,.182,.056,.727);
    const pin=group(cog,.108,0,.101);stud(pin,0,0,0,.045);
    const lever=cyl(q,pale,0,0,0,.028,1);
    const bearing=group(pivot,-.083,.047,.641);
    disk(bearing,bronze,0,0,-.098,.089,.21);stud(bearing,0,0,.025,.066);
    for(const dx of [-.314,.314])star(q,pale,x+dx,.755,.675,.073,4);
    return f=>{
      const k=motion(notes,f,10,12),r=spring(notes,f-1,.37,11);
      const bow=smooth(s.last+17+i*7,s.last+47+i*7,f)*(1-smooth(s.last+76,s.last+112,f));
      const lift=s.day===3?smooth(-25+i*18,3+i*18,f):1;
      const dip=.112*k+.066*bow+.35*(1-lift);
      const a=mix(.098+.044*Math.sin(f*.058+i)-.25*bow,pitch,k);
      pivot.position.y=top+radius*size-impact.y+.112-dip;
      seat.position.y=reach+.112-dip;springUnit.scale.y=(seat.position.y-1.11)/.71;
      b.draw(f,a,r,k);cog.rotation.z=-1.195+2.688*k+.108*r;
      link(lever,q.worldToLocal(pin.getWorldPosition(V())),q.worldToLocal(bearing.getWorldPosition(V())));
      const dt=f-(notes.findLast(n=>n.f<=f)?.f??-999);
      bar.rotation.x=-.031*Math.sin(dt*.68)*Math.exp(-dt/7);
      const pt=bar.worldToLocal(b.tip.getWorldPosition(V()));
      const gap=pt.y-height-radius*size;
      if(notes.some(n=>n.f===f)&&Math.hypot(pt.x,pt.z)>.00001)throw Error('Tongue alignment');
      shine(f,bx,top+.018,bz+.105);
      return measure(f,notes,gap,a);
    };
  });
  return {tick:f=>trio.map(fn=>fn(f))};
}
