import {T,V,P,TAU,group,mesh,ball,box,cyl,rod,tube,star,slab,tor,disk,stud,paint,gold,pale,bronze,ruby,pine,cream,wood,jade,white,black,finish,metal,lathe,gear,coil,link,iron} from './kit.mjs';
import {bird,beak,tipRad,pitchDown} from './birds.mjs';
import {fork,holly,plinth,post,leaf,pearBell,bark} from './garden.mjs';
import {sparkle} from './window.mjs';
import {smooth,clamp,spring,motion,mix} from './score.mjs';

const pivot=V(-.69,2.18,0),contact=pivot.clone().add(V(...beak).applyAxisAngle(V(0,0,1),pitchDown));
contact.x+=tipRad;
const sizes=[.403,.352,.297],cx=1.624,top=3.462;
const slot=m=>m<=71?0:m<=76?1:2;
function sequencer(notes){
  let index=slot(notes[0].m),turn=0;
  const changes=[];
  for(const [i,n] of notes.entries()){
    if(slot(n.m)===index)continue;
    let delta=index-slot(n.m);if(delta>1)delta-=3;if(delta< -1)delta+=3;
    const start=Math.max(notes[i-1].f+4,n.f-30),end=n.f-5;
    changes.push({start,end,delta});index=slot(n.m);
  }
  return f=>changes.reduce((a,{start,end,delta})=>a+delta*smooth(start,end,f),-slot(notes[0].m))*TAU/3;
}
function tree(q,notes,encore){
  const tree=group(q,cx,0,0),rot=group(tree,0,top,0);
  // Fixed arbor and a hollow trumpet-shaped trunk with enamel collars.
  lathe(tree,bark,0,.528,0,[[.445,0],[.433,.048],[.307,.109],[.246,.198],[.157,.634],[.121,1.411],[.108,2.685],[.151,2.871],[.143,2.969]]);
  for(const [y,r,d,m] of [[.645,.312,.035,gold],[.785,.226,.025,pale],[1.26,.162,.026,gold],[2.98,.123,.02,pale],[3.385,.141,.032,gold]])tor(tree,m,0,y,0,r,d,true);
  cyl(rot,gold,0,.037,0,.234,.145,.198);
  cyl(rot,ruby,0,.129,0,.194,.088,.128);
  cyl(rot,gold,0,.214,0,.142,.077,.113);
  ball(rot,pale,0,.323,0,.094,.139,.094);
  const yaw=sequencer(notes);
  const bells=sizes.map((r,i)=>{
    const spoke=group(rot);spoke.rotation.y=i*TAU/3;
    const arm=cx-contact.x-r;
    fork(spoke,[[0,.039,0],[-arm*.36,.128,0],[-arm*.76,.134,0],[-arm,.068,0]],.057,bronze);
    leaf(spoke,-arm*.38,.134,.016,-.71,.411,i===1?jade:pine,.18);
    cyl(spoke,gold,-arm,0,0,.077,.188,.096);
    const stem=group(spoke,-arm,-.127,0);
    const pivot=group(stem);
    const pear=group(pivot,0,contact.y-top+.127,0);
    const sprig=pearBell(pear,r,i);
    rod(pivot,bronze,[0,0,0],[0,pear.position.y+r*1.41,0],.024);
    tor(pivot,pale,0,-.008,0,.058,.013);
    cyl(stem,pale,0,.159,0,.027,.348);
    cyl(spoke,bronze,-arm,-.111,0,.048,.118,.053);
    tor(spoke,pale,-arm,-.163,0,.047,.009,true,28);
    const glint=sparkle(pear,-r*.71,.05,r*1.04,.47,0xffdb82,0);
    const hits=notes.filter(e=>slot(e.m)===i);
    return {hits,pear,pivot,stem,sprig,glint};
  });
  return {rot,bells,update(f){
    rot.rotation.y=yaw(f);
    for(const [i,b] of bells.entries()){
      const {hits,pivot,stem,sprig,glint}=b;
      const bump=motion(hits,f,13,14);
      const swing=spring(hits,f,.323,10);
      // The stop holds the mouth off the striker until the next blow.
      const last=hits.findLast(e=>e.f<=f),next=hits.find(e=>e.f>=f);
      const clear=(last?smooth(0,2,f-last.f):1)*(next?smooth(0,5,next.f-f):1);
      stem.position.y=-.127-.234*(1-bump);
      // In the finale the first (largest) bell is freed after the strike.
      // Its slow pendulum mode outlasts the rapid vibration of the metal.
      const dt=encore&&i===0?f-encore:-1;
      const tail=dt>0?.171*Math.sin(.109*dt)*Math.exp(-dt/123)*(1-smooth(259,306,dt)):0;
      pivot.rotation.z=(.211*swing+tail)*clear;
      sprig.rotation.z=-.42+.353*spring(hits,f-2,.488,13)+tail*.511;
      const t=last?f-last.f:99;
      glint.material.opacity=.74*(1-smooth(0,14,t));glint.position.x=sizes[i]*(-.79+1.56*smooth(0,11,t));
    }
  }};
}
export function pear(q,s){
  const notes=s.notes.filter(n=>n.voice===1);
  plinth(q);
  const orchard=tree(q,notes,s.day===12?s.last:0);
  const root=group(q,...pivot.toArray()),b=bird(root);
  // Brass feet clamp around a branch, with a second branch behind the tail.
  fork(q,[[-2.25,.567,-.22],[-2.01,.883,-.16],[-1.953,1.17,-.141],[-1.67,1.305,-.011],[-.798,1.237,.02],[.093,1.316,-.07],[.712,1.22,-.052],[1.606,1.104,-.041]],.098);
  fork(q,[[-1.983,.984,-.157],[-2.369,1.326,-.327],[-2.38,1.781,-.461],[-2.567,2.014,-.497]],.059);
  fork(q,[[1.583,1.047,-.034],[1.984,1.187,-.07],[2.194,1.577,-.121],[2.485,1.73,-.193]],.063);
  fork(q,[[.48,1.249,-.113],[.708,1.538,-.496],[.693,1.485,-.71]],.052);
  holly(q,.698,1.471,-.703,.321,.078);
  holly(q,-1.944,.721,.107,.476,.854);
  for(const [x,y,z,sz,a] of [[-2.283,1.336,-.21,.497,.20],[-2.40,1.892,-.417,.42,1.02],[2.185,1.475,.006,.464,2.523],[2.374,1.685,-.192,.38,3.291],[.151,1.354,-.046,.37,2.919],[1.44,.789,.166,.412,.12],[-1.764,.67,.074,.314,-.39]])holly(q,x,y,z,sz,a);
  leaf(q,.575,1.307,.089,.42,.508,pine,.12);
  leaf(q,1.736,1.113,.065,2.775,.757,jade,-.39);
  for(const j of [1,-1]){
    const x=-1.118+j*.134,z=j*.202;
    rod(q,bronze,[x,1.269,z*.24],[x-.017,1.56,z],.05);
    for(let i=-1;i<=1;i++)tube(q,gold,[[x+i*.045,1.372,z*.24],[x+.065+i*.056,1.308,.094],[x+.082+i*.064,1.217,.092]],.018,16);
  }
  const crX=-1.166,crY=.942,cz=.846;
  post(q,crX,.605,.431,.091);post(q,-.518,.57,.316,.079);
  disk(q,bronze,crX,crY,.66,.097,.285);
  disk(q,bronze,-.518,.866,.633,.074,.273);
  const wheel=gear(q,crX,crY,cz-.088,.368,20,gold);
  const drive=gear(q,-.518,.866,cz-.088,.283,15,bronze);
  const dial=gear(q,.006,.825,cz-.088,.237,13,gold);
  const lever=group(root,0,0,cz);
  disk(lever,bronze,0,0,-.342,.074,.681);
  box(lever,bronze,-.219,0,0,.502,.087,.078,.031);
  box(lever,pale,-.246,0,.042,.381,.02,.014,.006);
  disk(lever,gold,0,0,.006,.114,.104);stud(lever,0,0,.071,.061);
  const joint=stud(lever,-.456,0,.065,.063);
  const dowel=cyl(q,pale,0,0,0,.033,1),crank=group(q,crX,crY,cz+.014);
  const eccentric=group(crank,.089,0,0);
  disk(eccentric,bronze,0,0,0,.122,.11);stud(eccentric,0,0,.073,.069);
  const springBase=group(q,crX,.978,cz+.019);
  const springCoil=coil(springBase,0,.261,0,.078,.622,9,.013);
  const collar=cyl(springBase,gold,0,.259,0,.097,.069);
  cyl(springBase,bronze,0,.865,0,.092,.055);
  post(q,.006,.56,.297,.068);
  disk(q,bronze,.006,.825,.624,.057,.27);
  // A hand-cut canopy occupies a different plane from the rotating crown.
  fork(q,[[1.605,.653,-.34],[1.458,1.42,-1.24],[1.469,2.77,-1.38],[1.384,3.54,-1.324],[.816,3.884,-.839],[.14,3.932,-.619]],.073);
  fork(q,[[1.354,3.49,-1.341],[1.75,3.807,-.95],[2.378,3.921,-.81]],.067);
  fork(q,[[1.474,2.942,-1.365],[2.23,3.2,-.946],[2.458,3.465,-.771]],.041);
  for(const [x,y,z,sz,a] of [[.101,3.904,-.602,.467,.217],[.717,3.856,-.738,.543,-.238],[1.11,3.755,-.935,.37,-1.17],[2.162,3.872,-.71,.526,3.03],[2.377,3.374,-.698,.378,2.599]]) holly(q,x,y,z,sz,a);
  leaf(q,.46,3.886,-.65,.568,.605,pine,.271);
  leaf(q,.068,3.912,-.591,.986,.403,jade,.177);
  leaf(q,1.676,3.776,-.71,-1.835,.485,jade,.22);
  leaf(q,2.23,3.863,-.72,3.722,.52,pine,.24);
  const driveNotes=notes;
  
  return {b,orchard,notes,tick(f){
    let cycles=0;
    for(const n of driveNotes)cycles+=smooth(-11,11,f-n.f);
    const theta=cycles*TAU-P/2;
    const raise=(Math.sin(theta)+1)/2;
    const down=mix(.119,pitchDown,raise);
    const bow=smooth(s.last+27,s.last+61,f)*(1-smooth(s.last+86,s.last+119,f));
    b.tick(f,down-.199*bow,.68*raise+.427*spring(notes,f-4,.272,12),[85,356,s.last+52,s.last+77]);
    lever.rotation.z=b.head.rotation.z;crank.rotation.z=theta;
    wheel.rotation.z=theta;
    drive.rotation.z=-theta*(20/15)+.208;
    dial.rotation.z=theta*(20/13)+.085;
    const top=V(-.456,0,.019).applyAxisAngle(V(0,0,1),lever.rotation.z).add(V(pivot.x,pivot.y,cz));
    const base=V(crX+.089*Math.cos(theta),crY+.089*Math.sin(theta),cz+.019);
    link(dowel,base,top);
    springCoil.position.y=collar.position.y=.225+.18*raise;
    springCoil.scale.y=(.864-collar.position.y)/.622;
    orchard.update(f);
    const point=b.tap.getWorldPosition(V()),k=notes.find(n=>n.f===f);
    let error=null;
    if(k){
      const index=slot(k.m),pear=orchard.bells[index].pear.getWorldPosition(V());
      error=Math.abs(point.distanceTo(pear)-tipRad-sizes[index]);
      if(error>.00001)throw Error('Missed pear at '+f+': '+error);
    }
    const space=Math.min(...orchard.bells.map((a,i)=>point.distanceTo(a.pear.getWorldPosition(V()))-tipRad-sizes[i]));
    return {space:+space.toFixed(5),neck:+down.toFixed(5),wheel:+theta.toFixed(4),bell:k?slot(k.m):null,error,...s.day===12&&{pendulum:+orchard.bells[0].pivot.rotation.z.toFixed(7)}};
  }};
}
