import {T,V,P,TAU,group,mesh,ball,box,cyl,tube,star,tor,disk,paint,gold,pale,bronze,ruby,pine,cream,wood,jade,white,finish} from './kit.mjs';
const saturate=x=>Math.min(1,Math.max(0,x));
export const radius=.142;
export function egg(q,variant=0){
  const g=group(q),r=radius;
  const shape=new T.SphereGeometry(1,48,32);
  const pos=shape.attributes.position;
  for(let j=0;j<pos.count;j++){
    const u=pos.getY(j);
    pos.setXYZ(j,r*pos.getX(j)*(1-u*.137),u*r*1.331,r*pos.getZ(j)*(1-u*.137));
  }
  shape.computeVertexNormals();
  mesh(g,shape,paint(0xfff9ed,.298));
  for(let i=0;i<12;i++){
    const a=TAU*i/12;
    const b=group(g);b.rotation.y=a;
    ball(b,i%2?pale:bronze,0,-.074,.136,.009,.007,.006,12);
  }
  return g;
}
export function nest(q){
  const g=group(q,-2.445,0,-2.492);
  cyl(g,wood,0,.566,0,.542,.311,.416);
  cyl(g,pine,0,.893,0,.325,.378,.281);
  cyl(g,gold,0,1.132,0,.31,.168,.407);
  tor(g,pale,0,1.202,0,.393,.041,true);
  tor(g,ruby,0,1.228,0,.301,.081,true);
  const cylRod=cyl(g,bronze,0,1.21,0,.089,.23);
  const cup=group(g);
  cyl(cup,gold,0,-.013,0,.112,.082,.214);
  tor(cup,pale,0,.037,0,.202,.019,true);
  tor(cup,ruby,0,.049,0,.183,.017,true);
  const o=egg(g);o.scale.setScalar(1.678);
  return t=>{g.position.y=-1.294*(1-saturate(t*2));o.position.y=1.507+.169*t;o.rotation.z=-.109+.229*t;
    cup.position.y=1.245+.169*t;
    cylRod.position.y=1.168+t*.0845;cylRod.scale.y=.142+t*.169};

}
