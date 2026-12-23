import {T,V,P,TAU,group,mesh,ball,box,cyl,rod,tube,star,slab,tor,disk,stud,paint,gold,pale,bronze,ruby,pine,cream,wood,jade,white,black,finish,metal,lathe,gear,coil,link,iron,amber} from './kit.mjs';
import {ink,berry,saffron,rouge,lake,eyes,wings,gleam,measure} from './carving.mjs';
import {smooth,mix,spring,motion} from './score.mjs';
import {line,ringRoll,round} from './parts.mjs';
import {base,blue,silver,mint,wine,ensemble} from './ballroom.mjs';
import {skin,coats,face,jacket,ribbon,arm,shoe,skirt} from './figures.mjs';
const colors=[[ruby,wine],[ruby,blue],[berry,ruby],[pine,lake],[lake,blue],[jade,pine],[blue,wine],[wine,ruby],[blue,lake]];
const angle=.971,radius=.564,tine=.008,pick=.037;
const pos=(a,r,y)=>V(r*Math.sin(a),y,r*Math.cos(a));
const lead=smooth(-22,38,0);
function harp(g,hits){
  const c=pos(angle,radius,0),rail=group(g,c.x,0,c.z);
  const beam=group(rail);beam.rotation.y=angle-P/2;
  const points=[[-.023,.045,0],[.124,.047,0],[.132,.359,0],[.128,.713,0],[.056,.819,0],[-.046,.776,0]];
  tube(beam,bronze,points,.027,48,12);
  for(const sign of [-1,1])tube(beam,pale,points.map(([x,y,z])=>[x,y,z+sign*.024]),.008,38,8);
  for(const [x,y] of [[0,.047],[0,.79],[.13,.478]]){
    ball(beam,gold,x,y,0,.043,.043,.043,18);
    stud(beam,x,y,.043,.016);
  }
  for(const x of [.058,.094])rod(beam,pale,[x,.049,0],[x,x<.07?.811:.79,0],.004);
  cyl(beam,bronze,.031,.023,0,.085,.065);
  const string=finish(0xffcd48,.62,.22,0,.23).clone();
  const top=cyl(g,string,0,0,0,tine,1,tine,14),bot=cyl(g,string,0,0,0,tine,1,tine,14);
  const a=pos(angle,radius,.052),b=pos(angle,radius,.787),shine=gleam(g,hits,.327);
  return (f,p)=>{
    const u=ringRoll(hits,f);
    const flex=.042*Math.sin(u*.805)*Math.exp(-u/9.3);
    const mid=pos(angle,radius+flex,.205);
    link(bot,a,mid);link(top,mid,b);
    shine(f,mid.x,mid.y,mid.z+.028);
    string.emissiveIntensity=.24+2.72*Math.exp(-u/9);
    const gap=Math.min(...[a,b].map(end=>new T.Line3(end,mid).closestPointToPoint(p,true,V()).distanceTo(p)))-pick-tine;
    return {gap,flex};
  };
}
function dancer(q,s,i){
  const lineNo=Math.floor(i/3),col=i%3,hits=line(s,9,i);
  const x=(col-1)*(1.471+lineNo*.204)+(lineNo===1?-.169:-.055);
  const g=group(q,x,.523+.834*lineNo,1.076-lineNo*1.551);
  const rotor=group(g),model=group(rotor);
  const [col1,col2]=colors[i];
  const head=face(model,i,col1,'lady');
  jacket(model,col1,gold,'lady');const silk=skirt(model,col1,col2,.411);
  const hands=[arm(model,col1,cream,-1),arm(model,col1,cream,1)];
  cyl(rotor,cream,-.036,.227,0,.047,.325);
  const toe=shoe(rotor,-1,col1);toe.position.x=-.036;
  const raised=group(rotor,.074,.411,0);
  ball(raised,white,.074,-.161,.04,.046,.046,.046,22);
  rod(raised,white,[0,0,0],[.074,-.161,.04],.051,.045);
  rod(raised,white,[.074,-.161,.04],[.099,-.22,-.143],.045,.033);
  const free=shoe(raised,1,col2);free.position.set(.112,-.247,-.155);free.rotation.x=-.88;
  const harpAt=harp(g,hits);
  const felt=ball(rotor,cream,0,0,0,pick),stem=cyl(rotor,gold,0,0,0,.019,1);
  cyl(g,bronze,0,-.021,0,.417,.047);
  tor(g,pale,0,-.006,0,.409,.018,true);
  disk(g,bronze,0,-.101,.604,.081,.034);
  const wheel=star(g,pale,0,-.102,.635,.066,6,.47);
  return {g,draw(f){
    let cycles=0;
    for(const n of hits)cycles+=smooth(-22,38,f-n.f);
    const t=motion(hits,f,21,34),r=spring(hits,f,.27,13);
    const yaw=TAU*cycles;
    const turn=(lineNo===1?-1:1);
    rotor.rotation.y=yaw*turn;
    const bow=motion([{f:s.last+43+col*6}],f,29,44);
    model.rotation.y=-turn*TAU*lead*t+.168*Math.sin(.033*f+i)*(1-t);
    head.pose(f,-turn*.189*t,.389*bow+.089*t,.081*r+.084*Math.sin(.039*f+i));
    for(const [j,d] of [-1,1].entries()){
      const high=d*turn===1;
      const v=.092+.376*t;
      hands[j](V(d*.15,.853,.018),V(d*.265,.714+v*(high?.57:.25),.049),
        V(d*(.371-.047*t*(high?1:0)),.716+v*(high?1.12:.368),.141),d*(high?.611:.24));
    }
    raised.rotation.x=.203*t;
    silk.scale.set(1+.071*t,1,1+.071*t);
    const a=angle-turn*TAU*lead,R=.432+.087*t;
    felt.position.copy(pos(a,R,.205));
    link(stem,pos(a,.259,.303),felt.position);
    const p=pos(a+yaw*turn,R,.205);
    const {gap,flex}=harpAt(f,p);
    const handClear=radius-.046-Math.hypot(.371,.141)-.082;
    const silkClear=radius-Math.abs(flex)-tine-(.411+.021+.014)*silk.scale.x;
    if(Math.min(handClear,silkClear)<=0)throw Error('Ballerina to harp at '+f);
    wheel.rotation.z=-yaw*turn;
    return {...measure(f,hits,gap,yaw*turn),flex:round(flex),silkClear:round(silkClear),tip:p.toArray().map(round)};
  }};
}
export function dancers(q,s){
  for(let j=0;j<3;j++){
    const y=.523+.834*j,z=1.076-j*1.551,w=4.51+.483*j;
    base(q,y-.041,z,w,1.271,[wine,pine,blue][j]);
    if(j){
      box(q,wood,0,(y-.241)/2,z,w-.182,y-.507,.839,.09);
      for(const d of [-1,1])cyl(q,bronze,d*(w/2-.117),(y-.165)/2,z+.429,.071,y-.426);
    }
    for(const d of [-1,1])star(q,pale,d*.73,y-.137,z+.641,.056,4);
  }
  return ensemble(q,Array.from({length:9},(_,i)=>dancer(q,s,i)));
}
export function winding(q,s){
  const root=group(q,-1.934,.518,.153);
  cyl(root,bronze,0,0,0,.506,.172);
  tor(root,pale,0,.085,0,.48,.022,true);
  const spring=coil(root,0,.091,0,.318,1.033,7,.034);
  const cap=group(root);
  cyl(cap,ruby,0,0,0,.44,.101);
  tor(cap,pale,0,.041,0,.435,.017,true);star(cap,pale,0,.055,0,.294,6).rotation.x=-P/2;
  return f=>{
    const v=smooth(88,182,f-s.last);spring.scale.y=1-.5*v;
    cap.position.y=.127+spring.scale.y*1.033;cap.rotation.y=-.767*v;
  };
}
