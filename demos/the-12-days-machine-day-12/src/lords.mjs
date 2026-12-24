import {T,V,P,TAU,group,mesh,ball,box,cyl,rod,tube,star,slab,tor,disk,stud,paint,gold,pale,bronze,ruby,pine,cream,wood,jade,white,black,finish,metal,lathe,gear,coil,link,iron,amber} from './kit.mjs';
import {ink,berry,saffron,rouge,lake,eyes,wings,gleam,measure} from './carving.mjs';
import {smooth,mix,spring,motion} from './score.mjs';
import {line,ringRoll,round} from './parts.mjs';
import {base,blue,silver,mint,wine,ensemble} from './ballroom.mjs';
import {skin,coats,face,jacket,ribbon,arm,shoe} from './figures.mjs';
function topper(head,i,c){
  const hat=group(head,0,.187,-.019);
  const velvet=i%3===0?paint(0x302339):ink;
  lathe(hat,velvet,0,0,0,[[0,-.013],[.245,-.013],[.291,.009],[.291,.022],[.208,.029],[.188,.049],[.218,.277],[.229,.321],[.204,.333],[0,.333]],48);
  for(const [y,r] of [[.016,.291],[.324,.216],[.117,.196]])tor(hat,pale,0,y,0,r,.009,true,48);
  cyl(hat,c,0,.076,0,.195,.072,.199);
  star(hat,gold,0,.085,.202,.046,6);
  for(let n=0;n<3;n++){
    const feather=ball(hat,n===1?cream:c,-.19-.029*n,.172+n*.031,.074,.032,.093+.021*n,.024,20);
    feather.rotation.z=.208+.169*n;
  }
  return hat;
}
function leg(g,sign,color){
  const thigh=cyl(g,color,0,0,0,.08,1,.065,24),sock=cyl(g,cream,0,0,0,.052,1,.044,24);
  const knee=ball(g,color,0,0,0,.071,.071,.071,20);
  const button=ball(g,pale,0,0,0,.021,.021,.017,14);
  const boot=shoe(g,sign);
  return (hip,lift,tuck)=>{
    const high=sign>0;
    const A=V(.081*sign,.567+hip,0);
    const B=V(sign*(.094+.062*lift+.022*tuck),.322+hip*.48+.047*lift,(high?.169:.044)*lift+.104*tuck);
    const C=V(sign*(.099+.133*lift),.093+(high?.132:.066)*lift,(high?.138:-.164)*lift);
    link(thigh,A,B);link(sock,B,C);knee.position.copy(B);button.position.copy(B).z+=.066;
    boot.position.copy(C);boot.position.y-=.093;boot.rotation.x=(high?-.229:.404)*lift;
    return boot.position.y;
  };
}
function lord(q,s,i){
  const hits=line(s,10,i),high=i>=5,c=coats[i];
  const g=group(q,((i%5)-2)*(high?1.141:1.027)+(high?.038:0),high?1.479:.443,high?-.985:.678);
  const pad=group(g),fly=group(g),body=group(fly),head=face(body,i,c,'lord'),hat=topper(head.h,i,c);
  jacket(body,c,cream,'lord');
  ball(body,ink,0,.53,0,.159,.097,.142);
  const limbs=[-1,1].map(d=>{
    const tail=group(body,.084*d,.638,-.111);
    box(tail,c,0,-.132,0,.123,.303,.064,.03);
    tail.rotation.z=d*.18;
    ball(body,gold,d*.177,.907,.014,.1,.041,.093,22);
    return {d,tail,wave:arm(body,c,cream,d),kick:leg(fly,d,ink)};
  });
  cyl(g,bronze,0,.036,0,.409,.073);
  tor(g,pale,0,.07,0,.38,.018,true);
  cyl(g,ink,0,.183,0,.089,.29);
  const springBase=coil(g,0,.069,0,.234,.365,5,.021);
  cyl(pad,pale,0,-.18,0,.06,.298);
  cyl(pad,c,0,-.069,0,.392,.094);
  tor(pad,gold,0,-.094,0,.386,.017,true);
  cyl(pad,finish(0xd43935,.01,.951,1),0,-.015,0,.343,.03);
  tor(pad,pale,0,-.025,0,.361,.013,true);
  for(const d of [-1,1])stud(pad,d*.126,-.063,.369,.028);
  const shine=gleam(g,hits,.369);
  return {g,draw(f){
    const e=hits.findLast(n=>n.f<=f+36);
    const u=e?f-e.f:1000;
    const prep=1-smooth(0,7,Math.abs(u+29)),t=Math.max(0,1-((u+11)/11)**2);
    const damp=u>=0?Math.sin(.36*u)*Math.exp(-u/6.81):0;
    const rest=.531-.112*prep-.132*damp;
    const rise=(.413+.018*(i%5))*t;
    pad.position.y=rest;springBase.scale.y=(rest-.173)/.365;
    fly.position.y=rest+rise;
    fly.rotation.y=.108*Math.sin(f*.042+i)+.246*t*(high?-1:1);
    const tuck=.72*prep+motion(hits,f-3,4,10);
    const bow=motion([{f:s.last+44+(i%5)*4}],f,29,44);
    const hip=-.087*tuck+.019*t;
    body.position.y=hip;
    head.pose(f,.142*Math.sin(.063*f+i),.152*tuck-.127*t+.399*bow,.067*Math.sin(.052*f+i));
    const bootHeights=limbs.map(({d,wave,kick,tail})=>{
      const side=high?-d:d;tail.rotation.x=.637*t+.102*tuck;
      wave(V(d*.16,.867,0),V(d*(.268+.035*t),.677+(.149+.108*side)*t,.05),
        V(d*(.255+.077*t),.565+(.408+.195*side)*t+.082*tuck,.139),d*(.133+.44*t));
      return kick(hip,t,tuck);
    });
    const pause=i===9?11:4,delay=Math.max(0,1-((u+5)/(pause+5))**2);
    const air=i===9?.372*Math.max(0,1-((u+2)/13)**2):.085*delay;
    hat.position.y=.187+air;hat.rotation.z=(i===9?.226:.096)*delay;
    const gap=fly.position.y+Math.min(...bootHeights)-pad.position.y;
    shine(f,0,rest+.017,.307);
    if(u===0&&(t!==0||Math.max(...bootHeights)>1e-6))throw Error('Both soles must land');
    if(u===pause&&air>1e-6)throw Error('Hat not seated');
    return {...measure(f,hits,gap,rise),pad:round(rest),hat:round(air),tuck:round(tuck),seated:u===pause};
  }};
}
export function lords(q,s){
  base(q,.443,.667,5.156,1.161,pine);
  base(q,1.479,-.986,5.952,1.129,wine);
  box(q,blue,0,.676,-.974,5.556,1.089,.721,.089);
  for(let k=-2;k<=2;k++)star(q,pale,k*1.133,.821,-.603,.159,8,.367);
  return ensemble(q,Array.from({length:10},(_,i)=>lord(q,s,i)));
}
// Only the mouthpiece and its ribbon are shown on the next closed lid.
export function breeze(q,s){
  const root=group(q,-1.655,.488,.459);
  cyl(root,bronze,0,0,0,.442,.152);
  tor(root,pale,0,.064,0,.419,.02,true);
  cyl(root,pine,0,.596,0,.168,1.07);
  for(const y of [.139,.409,.97,1.081])tor(root,pale,0,y,0,.166,.022,true);
  for(const y of [.231,.323,.551,.682,.803]){
    disk(root,bronze,0,y,.163,.043,.018);
    disk(root,black,0,y,.174,.033,.011);
  }
  const cap=group(root,0,1.161,0);
  cyl(cap,gold,0,0,0,.179,.149,.111);
  box(cap,wood,0,.107,0,.189,.128,.139,.029);
  box(cap,ink,0,.139,.071,.112,.032,.017,.007);
  const silk=finish(0xc72031,.37,.295,1);silk.side=T.DoubleSide;
  const N=32,cloth=new T.PlaneGeometry(1,1,N,4);
  const vertices=cloth.attributes.position;
  const flag=mesh(root,cloth,silk);flag.frustumCulled=false;
  const ends=Array.from({length:N+1},()=>ball(root,pale,0,0,0,.012,.012,.012,10));
  ribbon(root,.159,.895,.074,ruby,1.32);
  return (f,gust=0)=>{
    const u=f-s.last,v=smooth(87,118,u)*(1-.68*smooth(155,195,u))+gust;
    for(let k=0;k<=N;k++){
      const t=k/N,a=6.9*t-u*.131;
      for(let j=0;j<5;j++){
        const w=j/4-.5;
        const x=.148+.911*t-.074*(1-2*Math.abs(w))*smooth(.9,1,t);
        const y=.898+t*(-.486+.704*v)+w*.169+.106*t*Math.sin(a)*v;
        const z=.087+.089*t*Math.sin(a+.92)*v+w*.104*Math.cos(a+.48);
        vertices.setXYZ(j*(N+1)+k,x,y,z);
        if(!j)ends[k].position.set(x,y,z);
      }
    }
    vertices.needsUpdate=true;cloth.computeVertexNormals();cloth.computeBoundingBox();cloth.computeBoundingSphere();
  };
}
