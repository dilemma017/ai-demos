import {T,V,P,TAU,group,mesh,ball,box,cyl,rod,tube,star,tor,disk,stud,paint,gold,pale,bronze,ruby,pine,cream,wood,jade,white,black,finish,metal,lathe,link} from './kit.mjs';
import {ink,berry,saffron,lake,measure} from './carving.mjs';
import {smooth,mix,spring,motion} from './score.mjs';
import {line,ringRoll,round} from './parts.mjs';
import {base,blue,silver,mint,wine,ensemble} from './ballroom.mjs';
import {skin,coats,face,jacket,ribbon,arm,shoe} from './figures.mjs';
import {sparkle} from './window.mjs';
const radius=.288,contact=.09,tip=.038,dip=.021,table=.726,center=.494;
const paintwork=[ruby,blue,pine,wine,blue,pine,berry,blue,pine,berry,blue,ruby];
const skinTone=finish(0xffe6b6,.048,.563,1),ebony=paint(0x151f32);
const rank=i=>Math.floor(i/4);
const place=i=>[(i%4-1.5)*(1.205+.16*rank(i)),.477+rank(i)*1.047,1.376-rank(i)*1.839];

function uniform(head,i,c){
  const g=group(head,0,.183,0);
  const brim=ball(g,ebony,0,.005,.14,.233,.025,.173,26);
  brim.rotation.x=.114;
  cyl(g,ink,0,.139,-.018,.233,.31,.267,48);
  for(const [y,r] of [[.013,.236],[.24,.26],[.286,.266]])tor(g,pale,0,y,-.018,r,.011,true,44);
  cyl(g,c,0,.062,-.018,.241,.077,.249);
  const rose=group(g,0,.135,.234);
  disk(rose,bronze,0,0,0,.082,.026,28);
  star(rose,pale,0,0,.017,.089,8,.563);
  ball(rose,c,0,0,.028,.042,.042,.021,18);
  const tuft=group(g,0,.281,.066);
  ball(tuft,gold,0,0,0,.066,.059,.069,20);
  for(let n=-2;n<=2;n++){
    const u=group(tuft);u.rotation.z=n*.194;
    ball(u,n%2?c:white,0,.102,0,.038,.108-.013*Math.abs(n),.044,18);
  }
  for(const d of [-1,1]){
    tube(g,pale,[[0,.087,.234],[d*.091,.052,.23],[d*.187,.04,.162],[d*.236,.066,.043]],.011,18,8);
    ball(g,gold,d*.239,.067,.041,.028);
  }
  return tuft;
}
// A triangulated, stretched drum skin. The two palm-wood balls land at
// polar vertices 5/16 of the way out, on opposite sides of the centre.
function membrane(g,hits){
  const drum=group(g,0,table,center);
  const geo=new T.BufferGeometry(),points=[0,0,0],idx=[];
  const sides=64;
  for(let row=1;row<=16;row++)for(let j=0;j<sides;j++){
    const a=TAU*j/sides,r=row*radius/16;
    points.push(r*Math.cos(a),0,r*Math.sin(a));
    const k=1+(row-1)*sides+j,k1=1+(row-1)*sides+(j+1)%sides;
    if(row===1)idx.push(0,k1,k);
    else idx.push(k-sides,k1-sides,k,k,k1-sides,k1);
  }
  const pos=new T.Float32BufferAttribute(points,3);
  geo.setAttribute('position',pos);geo.setIndex(idx);geo.computeVertexNormals();
  mesh(drum,geo,skinTone);
  const sideIndex=d=>1+4*sides+(d<0?sides/2:0);
  const glow=[-1,1].map(d=>sparkle(drum,d*contact,.036,0,.356,0xffcb6c,0));
  const wave=tor(drum,finish(0xffd57f,.43,.229,2,.61),0,.003,0,.207,.007,true,64);
  return f=>{
    const j=hits.findLastIndex(e=>e.f<=f),n=hits[j],t=n?f-n.f:999;
    const hand=n?.hand??-1,fall=Math.exp(-.253*t);
    const drumX=hand*contact;
    wave.visible=t>0&&t<9;
    wave.position.set(drumX*(1-smooth(0,7,t)),.003,0);
    wave.scale.set(.117+.128*t,.117+.128*t,1-.93*smooth(0,8,t));
    for(let i=0;i<2;i++)glow[i].material.opacity=(i===(hand+1)/2?.81:0)*fall;
    for(let k=0;k<pos.count;k++){
      const x=pos.getX(k),z=pos.getZ(k),r=Math.hypot(x-drumX,z);
      const envelope=1-smooth(.2,radius,Math.hypot(x,z));
      const dent=t===0?-dip*Math.exp(-r*r/.0053):t<19?
        .012*fall*Math.sin(1.71*t-r*29)*Math.exp(-r*r/Math.max(.001,t*.014)):0;
      pos.setY(k,envelope*dent);
    }
    if(Math.min(pos.getY(sideIndex(-1)),pos.getY(sideIndex(1)))<=-.037)throw Error('Drum well at '+f);
    pos.needsUpdate=true;geo.computeVertexNormals();
    return d=>V().fromBufferAttribute(pos,sideIndex(d)).add(drum.position);
  };
}
function barrel(g,i,c,hits){
  const q=group(g,0,table,center);
  const accent=i%2?ruby:pine;
  cyl(q,accent,0,-.209,0,.296,.344,.297,48);
  for(const h of [-.358,-.058]){
    cyl(q,wood,0,h,0,.307,.083,.307,48);
    for(const delta of [-.032,.032])tor(q,gold,0,h+delta,0,.308,.011,true,44);
  }
  tor(q,pale,0,-.007,0,.296,.009,true,64);
  for(let j=0;j<12;j++){
    const lug=group(q);lug.rotation.y=(j+.5)*TAU/12;
    rod(lug,cream,[0,-.071,.316],[.082,-.346,.305],.01,.01,12);
    rod(lug,cream,[0,-.071,.316],[-.082,-.346,.305],.01,.01,12);
    for(const y of [-.067,-.339])ball(lug,gold,0,y,.307,.022,.021,.022,14);
    if(!(j%2))star(lug,pale,0,-.229,.299,.036,4,.43);
  }
  disk(q,bronze,0,-.206,.314,.078,.026);
  star(q,pale,0,-.206,.334,.063,8);
  for(const d of [-1,1])rod(g,bronze,[d*.143,.596,.039],[d*.203,.507,.269],.023);
  return membrane(g,hits);
}
function stroke(g,d,notes,c,i){
  const grip=arm(g,c,cream,d),axis=V(-d*.257,0,.26).normalize();
  const wrist=V(d*.347,.923,.234),length=Math.hypot(.257,.26,wrist.y-table+dip-tip);

  const stick=group(g);
  cyl(stick,wood,0,(length-.107)/2,0,.023,length+.107,.012,20);
  cyl(stick,ruby,0,-.046,0,.024,.119,.024,24);
  ball(stick,gold,0,-.102,0,.026,.026,.026,16);
  for(const y of [.071,length-.058])tor(stick,pale,0,y,0,y<.1?.021:.015,.004,true,24);
  const felt=ball(stick,cream,0,length,0,tip,tip,tip,32);
  return (f,skinPoint,shoulder,salute)=>{
    const k=motion(notes,f,9,7),r=spring(notes,f,.53,5);
    const idle=.043*Math.sin(.08*f+i+d);
    // The rebound limit follows the displaced surface, including its first positive lobe.
    const low=Math.asin((skinPoint(d).y+tip-wrist.y)/length);
    const angle=low+(1-k)*(.719+idle+.107*r+.284*motion(notes,f+10,9,4)+.102*salute);
    const aim=axis.clone().multiplyScalar(Math.cos(angle));aim.y=Math.sin(angle);
    const palm=wrist.clone();
    palm.y+=(1-k)*(.017*Math.sin(.083*f+i)+.02*salute);
    const elbow=V(d*(.341+.047*k),.779-.084*k,.071);
    grip(shoulder,elbow,palm,d*.331);
    stick.position.copy(palm);stick.quaternion.setFromUnitVectors(V(0,1,0),aim);
    const end=g.worldToLocal(felt.getWorldPosition(V()));
    const target=skinPoint(d),gap=end.y-tip-target.y;
    if(k===1&&Math.hypot(target.x-end.x,target.z-end.z,gap)>.00001)throw Error('Missed skin '+i+' '+f);
    // Exact shaft crossing of the outer hoop in the XZ plane, allowing for
    // the stick radius and the upper lip of the brass rim.
    const delta=V(palm.x,0,palm.z-center);
    const b=axis.dot(delta),cross=-b-Math.sqrt(b*b-delta.lengthSq()+.3**2);
    const clear=palm.y+Math.tan(angle)*cross-table-.026;
    if(clear<0)throw Error('Drum rim '+f);
    return {gap,k,clear,x:end.x,y:end.y};
  };
}
function drummer(q,s,i){
  const hits=line(s,12,i).map((e,j)=>({...e,hand:(j+i)%2?1:-1}));
  const c=paintwork[i],g=group(q,...place(i)),torso=group(g,0,.574,0);
  const uniformRoot=group(torso,0,-.574,0);
  const head=face(uniformRoot,(i*7+2)%10,c,i%3===2?'band':'lord');
  const feather=uniform(head.h,i,c);
  jacket(uniformRoot,c,cream,'lord');
  ball(g,ebony,0,.545,0,.162,.092,.146,24);
  cyl(g,bronze,0,-.047,.062,.449,.096,.441,44);
  const light=finish(0xfa9b24,.51,.28,2,.117).clone();
  tor(g,light,0,-.008,.062,.428,.02,true,48);
  for(const d of [-1,1]){
    cyl(g,ebony,d*.085,.323,0,.066,.429,.083,28);
    cyl(g,ink,d*.085,.181,0,.076,.181,.076,28);
    tor(g,pale,d*.085,.276,0,.076,.009,true,28);
    shoe(g,d).position.x=d*.085;
    ball(uniformRoot,pale,d*.174,.912,0,.112,.053,.102,24);
    for(let n=-2;n<=2;n++)cyl(uniformRoot,gold,d*(.253-.009*Math.abs(n)),.846,.03*n,.011,.09,.014,12);
  }
  const arms=[-1,1].map(d=>stroke(g,d,hits.filter(q=>q.hand===d),c,i));
  const skin=barrel(g,i,c,hits);
  return {g,draw(f){
    const landing=motion(hits,f,10,9),ring=spring(hits,f,.39,11);
    const bow=motion([{f:s.last+48+rank(i)*4}],f,29,43);
    torso.rotation.x=.114*landing+.176*bow;
    head.pose(f,.138*Math.sin(.045*f+i),.112*landing-.076*ring+.411*bow,.036*Math.cos(.047*f+i));
    feather.rotation.x=.193*ring+.056*Math.sin(f*.147+i);
    light.emissiveIntensity=.107+landing*2.7;
    const surface=skin(f);
    const strokes=arms.map((fn,j)=>fn(f,surface,g.worldToLocal(uniformRoot.localToWorld(V((j*2-1)*.172,.878,.024))),bow));
    const active=strokes[0].gap<strokes[1].gap?0:1,hit=strokes[active];
    const left=strokes[0],right=strokes[1],between=right.x-left.x-2*tip;
    if(between<=0)throw Error('Sticks crossed '+i+' '+f);
    return {...measure(f,hits,hit.gap,hit.k),hand:active*2-1,membrane:round(surface(active*2-1).y-table),
      left:round(left.y),right:round(right.y),rim:round(Math.min(left.clear,right.clear)),stickClear:round(between),bow:round(bow)};
  }};
}
export function drummers(q,s){
  for(let i=0;i<3;i++){
    const [,y,z]=place(i*4),w=4.729+.478*i;
    base(q,y-.093,z+.186,w,1.435,[wine,pine,blue][i]);
    if(i>0){
      box(q,wood,0,(y-.204)/2,z+.02,w-.241,y-.538,1.164,.076);
      for(let j=-1;j<=1;j++)star(q,pale,j*(1.205+.16*i),y-.687,z+.616,.139,8,.443);
      for(let j=0;j<4;j++)cyl(q,bronze,(j-1.5)*(1.205+.16*i),y*.5,z+.561,.063,y-.301);
    }
  }
  return ensemble(q,Array.from({length:12},(_,i)=>drummer(q,s,i)));
}
