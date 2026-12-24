import {T,V,P,TAU,group,mesh,ball,box,cyl,rod,tube,star,slab,tor,disk,stud,paint,gold,pale,bronze,ruby,pine,cream,wood,jade,white,black,finish,metal,lathe,gear,coil,link,iron} from './kit.mjs';
import {bird,plume} from './birds.mjs';
import {fork,holly,plinth,post,leaf,bark} from './garden.mjs';
import {sparkle} from './window.mjs';
import {smooth,clamp,spring,motion,mix} from './score.mjs';

const hub=1.829,amplitude=.189,dx=1.362,drop=.483,point=.036,thick=.017;
const strikeX=dx*Math.cos(amplitude)-drop*Math.sin(amplitude);
const baseY=hub-dx*Math.sin(amplitude)-drop*Math.cos(amplitude)-point-thick;
const cordZ=.423;
const harp=paint(0x184252),sound=paint(0x092e39),cherry=paint(0x9a2533);
function pendant(g,side){
  const q=group(g,.17,-.247,.442);
  q.rotation.z=-.194;
  tube(q,pale,[[-.359,.13,-.069],[-.125,-.072,.053],[.103,-.113,.016],[.341,.021,-.177]],.019,20);
  tor(q,gold,.104,-.209,.011,.094,.022);
  disk(q,side===0?paint(0x3ea2a0):ruby,.104,-.209,.011,.078,.033);
  star(q,pale,.104,-.202,.034,.051,4);
}
function profile(q,s,sign,side){
  const x=sign*1.092;
  const seat=group(q,x,.69,0);
  seat.scale.set(-sign*.70,.70,.70);
  const b=bird(seat,'dove',side);
  pendant(b.root,side);
  // A low articulated ankle keeps the carved bird almost upright on a tilting bar.
  for(const z of [-.186,.186]){
    rod(seat,bronze,[-.213,-.61,z],[-.223,-.974,z*.36],.054);
    for(let i=-1;i<=1;i++)tube(seat,pale,[[-.247+i*.054,-.855,z*.35],[-.146+i*.074,-.863,.17],[-.118+i*.09,-1.012,.219]],.018,12,8);
  }
  // Three bands on the side of each neck, like the markings of a turtle dove.
  for(const z of [-1,1]){
    const patch=group(b.root,-.175,.478,z*.498);patch.scale.z=z;
    patch.rotation.z=.349;
    const oval=ball(patch,harp,0,0,.013,.162,.083,.045,32);
    for(let i=-1;i<=1;i++)ball(patch,cream,i*.076,0,.051,.016,.072,.013,16).rotation.z=.161;
  }
  const cheek=group(b.head);
  if(side===0){
    for(let j=0;j<3;j++){
      const pl=plume(cheek,[paint(0x469a9f),paint(0x568b99),paint(0xafcbd3)][j],.134,1.083+j*.013,-.089+j*.062,.376-j*.036,.05,.052,-.19-.17*j);
    }
  }else holly(cheek,-.096,.997,.279,.196,-.05);
  const wing=b.wings[1];
  for(let i=0;i<4;i++){
    const q=group(wing,-.67+.062*i,.091-i*.134,.213);
    ball(q,side?cherry:harp,0,0,0,.043,.037,.018,18);
    ball(q,pale,.002,.003,.018,.016,.016,.008,12);
  }
  return {b,seat};
}
function plectrum(g,sign){
  const u=group(g,sign*dx,0,cordZ);
  rod(g,bronze,[sign*dx,0,0],[sign*dx,0,cordZ],.057);
  disk(u,gold,0,0,0,.126,.082);
  stud(u,0,0,.057,.073);
  slab(u,pale,[[-.094,-.057],[-.075,-.228],[-.044,-.336],[-.016,-drop],[.016,-drop],[.044,-.336],[.075,-.228],[.094,-.057]],.05,.011);
  box(u,cherry,0,-.183,.037,.081,.174,.017,.007);
  ball(u,pale,0,-.187,.053,.021,.021,.012,16);
  ball(u,cream,0,-drop,0,point);
  return u;
}
function stringBed(q,sign,hits){
  const x=sign*1.257;
  const g=group(q,x,.93,.079);
  box(g,bronze,0,0,0,1.942,.734,.22,.123);
  box(g,harp,0,.004,.098,1.888,.675,.111,.094);
  box(g,sound,0,.035,.149,1.732,.511,.075,.057);
  for(const side of [-1,1]){
    for(const y of [-.243,.266])stud(g,side*.825,y,.205,.036);
    rod(g,gold,[side*.753,-.205,.272],[side*.753,.239,.272],.041);
    for(const y of [-.148,-.029,baseY-.93]){disk(g,y>0?pale:bronze,side*.753,y,cordZ-.079,.058,.099);stud(g,side*.753,y,cordZ-.018,.034)}
  }
  for(const h of [-.148,-.029])rod(g,bronze,[-.754,h,cordZ-.079],[.754,h,cordZ-.079],.009);
  for(let i=-2;i<=2;i++)star(g,i===0?pale:bronze,i*.213,-.244,.181,i===0?.049:.028,4,.34);
  const mat=finish(0xffcb53,.49,.204,2,.56);
  const wire=cyl(q,mat,x,baseY,cordZ,thick,1.506,thick,12);
  wire.rotation.z=-P/2;
  const geom=new T.CylinderGeometry(thick,thick,1.506,12,32);
  wire.geometry=geom;wire.scale.set(1,1,1);
  const pos=geom.attributes.position,rest=pos.array.slice();
  const glow=sparkle(q,sign*strikeX,baseY,cordZ+.072,.523,0xffbb39,0);
  const shimmer=star(q,pale,sign*strikeX,baseY,cordZ+.064,.083,4,.24);
  return f=>{
    const last=hits.findLast(n=>n.f<=f),delta=last?f-last.f:99;
    // The string first travels down, then clears the withdrawing plectrum
    // on its first upward swing, including the slowest return of the rocker.
    const pulse=delta<36 ? -Math.sin(delta*.66)*Math.exp(-delta*.126) : 0;
    for(let i=0;i<pos.count;i++){
      const u=(rest[3*i+1]+.753)/1.506;
      pos.setX(i,rest[3*i]-.071*pulse*Math.sin(u*P));
    }
    pos.needsUpdate=true;
    const strength=1-smooth(0,12,delta);
    glow.material.opacity=strength*.964;
    shimmer.visible=strength>.03;shimmer.scale.setScalar(strength);shimmer.rotation.z=.143*delta;
    return pulse;
  };
}
function turn(notes,f){
  const part=(n)=>n%2?-1:1;
  let t=0;
  for(let i=0;i<notes.length;i++){
    const n=notes[i],delta=f-n.f,v=part(i);
    if(Math.abs(delta)>17)continue;
    const width=delta<0?(i===0?13:Math.min(17,(n.f-notes[i-1].f)*.5)):
      (i===notes.length-1?17:Math.min(17,(notes[i+1].f-n.f)*.5));
    if(Math.abs(delta)<=width)t+=v*Math.cos(.5*P*delta/width);
  }
  return amplitude*t;
}

// The two carved bodies move on the same tilting bar. In its own frame,
// find the innermost solid surface on each side including the beak, wings,
// feet and pendants. Tighten any close bounding box with real vertices.
function innerSpace(arm,seats){
  const inv=new T.Matrix4(),local=new T.Matrix4();
  return ()=>{
    arm.updateWorldMatrix(true,true);
    inv.copy(arm.matrixWorld).invert();
    return seats.map((seat,i)=>{
      const side=i?1:-1;
      let min=Infinity;
      seat.traverseVisible(o=>{
        if(!o.isMesh)return;
        const g=o.geometry;
        if(!g.boundingBox)g.computeBoundingBox();
        const b=g.boundingBox,m=local.multiplyMatrices(inv,o.matrixWorld).elements;
        const ax=side*m[0],ay=side*m[4],az=side*m[8],x=side*m[12];
        const d=x+ax*(ax>=0?b.min.x:b.max.x)+ay*(ay>=0?b.min.y:b.max.y)+az*(az>=0?b.min.z:b.max.z);
        if(d>=min)return;
        if(d>.32){min=d;return}
        const p=g.attributes.position.array;
        for(let j=0;j<p.length;j+=3)min=Math.min(min,x+ax*p[j]+ay*p[j+1]+az*p[j+2]);
      });
      return min;
    });
  };
}
export function doves(q,s){
  const notes=s.notes.filter(n=>n.voice===2);
  const partridge=s.notes.filter(n=>n.voice===1);
  const subsets=[notes.filter((_,i)=>!(i%2)),notes.filter((_,i)=>i%2)];
  plinth(q,cherry);
  post(q,0,-.07,hub-.53,.226);
  const arm=group(q,0,hub,0);
  fork(arm,[[-2.207,.117,0],[-1.88,-.012,0],[-1.44,.016,0],[-.795,0,0],[0,0,0],[.795,0,0],[1.44,.016,0],[1.88,-.012,0],[2.207,.117,0]],.12,cherry);
  for(const sign of [-1,1]){
    const d=group(arm);d.scale.x=sign;
    fork(d,[[1.691,0,0],[1.965,.167,-.136],[2.102,.326,-.169]],.049);
    holly(d,2.095,.177,.04,.366,3.588);
    leaf(d,2.076,.206,-.039,2.246,.454,jade,.142);
    for(const x of [.61,1.755]){
      const cuff=tor(d,pale,x,0,0,.123,.021);cuff.rotation.y=P/2;
    }
  }
  const pairs=[-1,1].map((sign,i)=>({
    ...profile(arm,s,sign,i),pick:plectrum(arm,sign),play:stringBed(q,sign,subsets[i])
  }));
  const measured=s.day===12?innerSpace(arm,pairs.map(p=>p.seat)):null;
  // Coaxial bearing, star and moving spokes.
  disk(q,bronze,0,hub,.21,.157,.563);
  const cog=gear(q,0,hub,.327,.346,22,gold);
  disk(q,pine,0,hub,.453,.231,.105);
  tor(q,pale,0,hub,.514,.194,.021);
  const gem=star(q,pale,0,hub,.535,.146,8,.456);
  ball(q,ruby,0,hub,.568,.069,.069,.047);
  const spindle=gear(q,0,1.216,.369,.268,17,bronze);
  const drive=gear(q,0,.779,.39,.166,11,pale);
  disk(q,bronze,0,1.216,.079,.084,.631);
  disk(q,bronze,0,.779,.079,.074,.691);
  const supports=[-1,1].map(sign=>{
    const stem=group(q,sign*.627,1.282,-.023);
    cyl(stem,bronze,0,.178,0,.036,.36);
    return coil(stem,0,0,0,.091,.438,6,.015);
  });
  return {notes,tick(f){
    // The escapement disengages the answering cam while the beam is
    // plucking a string. This is only needed at the two shared cadences.
    const free=s.day===12?1-motion(notes,f,24,28):1;
    const response=free*(motion(partridge,f,12,17)*.055+spring(partridge,f,.183,18)*.048);
    const t=turn(notes,f)+response;
    arm.rotation.z=t;
    cog.rotation.z=t;gem.rotation.z=t;
    spindle.rotation.z=-t*22/17+.092;drive.rotation.z=t*22/11+.105;
    const poses=[];
    for(const [i,pair] of pairs.entries()){
      const {b,seat,play,pick}=pair,sign=i?1:-1;
      const push=motion(subsets[i],f,11,15),release=spring(subsets[i],f-2,.348,10);
      supports[i].scale.y=1+.286*sign*(t/amplitude);
      seat.rotation.z=-t*.73;
      const answer=.057*Math.sin(.049*f+i*2.7)+.035*Math.sin(.087*f);
      const handoff=.18*smooth(500,553,f)*(1-smooth(610,657,f));
      const bow=smooth(s.last+23+i*7,s.last+53+i*7,f)*(1-smooth(s.last+81+i*7,s.last+117+i*7,f));
      b.tick(f,.027+answer-.236*push-.31*bow-handoff+response*sign*.76,.86*push+.65*Math.abs(response)+.34*release+.066*Math.sin(f*.056+i),i?[90,353,560,846]:[157,382,607,816]);
      const pulse=play(f);
      const contact=q.worldToLocal(pick.localToWorld(V(0,-drop,0)));
      const distance=contact.y-baseY-point-thick-.071*pulse*Math.sin(P*((contact.x-sign*1.257)+.753)/1.506);
      const strike=subsets[i].some(e=>e.f===f);
      if(strike&&(Math.abs(distance)>1e-6||Math.abs(contact.x-sign*strikeX)>1e-6||Math.abs(contact.z-cordZ)>1e-6||Math.abs(pulse)>1e-6))throw Error('Pick missed at '+f);
      poses.push({strike,space:+distance.toFixed(5),pulse:+pulse.toFixed(5)});
    }
    const halves=measured?.();
    const between=halves?halves[0]+halves[1]:null;
    if(measured&&!(between>0))throw Error('Doves on shared beam '+f+' '+between);
    return {turn:+t.toFixed(5),left:poses[0],right:poses[1],...s.day===12&&{response:+response.toFixed(7),birdSpace:+between.toFixed(6)}};
  }};
}
