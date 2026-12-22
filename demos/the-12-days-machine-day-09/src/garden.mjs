import {T,V,P,TAU,group,mesh,ball,box,cyl,rod,tube,star,slab,tor,disk,stud,paint,gold,pale,bronze,ruby,pine,cream,wood,jade,white,black,finish,metal,lathe} from './kit.mjs';
import {plume} from './birds.mjs';
export const bark=paint(0x794025),mint=paint(0x62ac7e);
export function leaf(p,x,y,z,theta,size=.5,m=pine,twist=0){
  const g=group(p,x,y,z);g.rotation.set(twist,0,theta);
  plume(g,m,0,0,0,size,size*.24,size*.087,0,true);
  for(const sign of [-1,1])for(let i=0;i<3;i++){
    const u=.22+.164*i;
    tube(g,i===0?pale:mint,[[-u*size,0,.087*size],[-(u+.059)*size,sign*.073*size,.081*size],[-(u+.135)*size,sign*.155*size,.048*size]],size*.006,8,5);
  }
  return g;
}
export function holly(p,x,y,z,size=.47,tilt=0){
  const g=group(p,x,y,z);g.rotation.z=tilt;
  leaf(g,0,0,0,.32,size,pine,.29);
  leaf(g,0,0,0,-.52,size*.9,jade,-.16);
  leaf(g,0,0,0,-1.47,size*.74,pine,.36);
  for(const [a,b] of [[-.17,.13],[.044,.18],[-.016,-.05]]){
    ball(g,ruby,a*size,b*size,.074,size*.139,size*.14,size*.14,22);
    ball(g,bronze,(a+.02)*size,(b+.04)*size,.074+size*.129,size*.032,size*.032,size*.012,14);
  }
  return g;
}
export function fork(p,pts,r=.1,m=bark){
  tube(p,m,pts,r,34,16);
  tube(p,gold,pts.map(([x,y,z])=>[x,y+r*.48,z+r*.834]),r*.098,40,8);
}
export function plinth(p,shade=pine){
  const g=group(p,0,.136,0);
  const turned=group(g);
  turned.scale.z=.602;
  cyl(turned,wood,0,.104,0,2.644,.18,2.57,128);
  cyl(turned,shade,0,.235,0,2.562,.233,2.493,128);
  cyl(turned,cream,0,.363,0,2.54,.064,2.513,128);
  for(const [y,r,d,m] of [[.042,2.623,.034,bronze],[.146,2.594,.054,gold],[.315,2.529,.041,pale],[.397,2.47,.026,gold],[.402,2.322,.013,bronze]])tor(turned,m,0,y,0,r,d,true,144);
  for(let i=0;i<48;i++){
    const a=TAU*i/48,b=group(turned);b.rotation.y=a;
    if(i%4===0)star(b,pale,0,.23,2.544,.073,4);
    else ball(b,i%2?gold:ruby,0,.226,2.541,.037,.036,.041,12);
  }
  return g;
}
export function post(p,x,z,height,r=.117){
  const y=.516;
  cyl(p,bronze,x,y+height/2,z,r*.73,height,r*.71);
  for(const [f,w,m] of [[.02,1.52,gold],[.068,1.2,pale],[.14,.91,gold],[.85,.94,bronze],[.94,1.07,pale]]){
    cyl(p,m,x,y+height*f,z,r*w,.065,r*w*.96);
  }
}
export function pearBell(p,r,index){
  const g=group(p);g.scale.setScalar(r);
  const shell=metal([0xffb635,0xffcb53,0xffce73][index],.247);
  const profile=[[.31,-.85],[.58,-.773],[.89,-.453],[.974,-.205],[1,0],[.971,.207],[.923,.365],[.705,.684],[.538,.91],[.41,1.173],[.305,1.285],[.118,1.316],[.003,1.319]];
  const bell=lathe(g,shell,0,0,0,profile,64);
  // Match the exact sampled meridian of the spun shell. Sink the enamel foot
  // below it and bend the top to follow both curvatures, even in silhouette.
  const outline=bell.geometry.parameters.points;
  function radiusAt(y){
    const i=outline.findIndex(v=>v.y>=y);
    const a=outline[i-1],b=outline[i];
    return a.x+(b.x-a.x)*(y-a.y)/(b.y-a.y);
  }
  tor(g,pale,0,-.832,0,.394,.058,true);
  tor(g,bronze,0,-.686,0,.705,.032,true);
  tor(g,pale,0,-.615,0,.78,.024,true);
  tor(g,bronze,0,.88,0,.552,.044,true);
  tor(g,pale,0,.947,0,.514,.035,true);
  tor(g,pale,0,1.235,0,.377,.035,true);
  cyl(g,bronze,0,-.815,0,.365,.039,.334);
  rod(g,iron,[0,-.822,0],[0,-1.067,0],.073);
  ball(g,bronze,0,-1.101,0,.173);
  const dotmat=paint([0xa71925,0x184937,0xb53f21][index]);
  for(let i=0;i<14;i++){
    const q=group(g);q.rotation.y=i*TAU/14;
    if(i%2===0){
      const inlay=star(q,dotmat,0,0,0,.100,4,.34);
      const pos=inlay.geometry.attributes.position;
      for(let j=0;j<pos.count;j++){
        const x=pos.getX(j),y=pos.getY(j)-.355,r=radiusAt(y);
        pos.setXYZ(j,x,y,Math.sqrt(r*r-x*x)-.005+pos.getZ(j)*2.1);
      }
      pos.needsUpdate=true;
      inlay.geometry.computeVertexNormals();
    }else ball(q,pale,0,-.355,radiusAt(-.355),.041,.045,.026,16);
    ball(q,bronze,0,.758,radiusAt(.758),.049,.051,.035,16);
  }
  cyl(g,bronze,0,1.39,0,.207,.19,.139);
  tor(g,gold,0,1.439,0,.182,.047,true);
  const sprig=leaf(g,0,1.41,.03,-.42,1.1,pine,-.21);
  leaf(g,0,1.456,.06,P+.14,.71,jade,.44);
  return sprig;
}
const iron=metal(0x4b3326);
