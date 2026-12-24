import * as T from 'three';
import {RoundedBoxGeometry} from './rounded.js';
export {T};
export const P=Math.PI,TAU=P*2, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export function rng(seed){return ()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)}
const mats=new Map(),geos=new Map();
export function finish(hex,metal=.12,rough=.38,texture=0,emit=0){
  const k=[hex,metal,rough,texture,emit].join(':');
  if(mats.has(k))return mats.get(k);
  const m=new T.MeshStandardMaterial({color:hex,metalness:metal,roughness:rough,emissive:emit?hex:0,emissiveIntensity:emit});
  if(texture){
    m.customProgramCacheKey=()=>String(texture);
    m.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 surfaceP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsurfaceP=position;');
      shader.fragmentShader='varying vec3 surfaceP;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 p=surfaceP;
        float g=sin(21.*p.x+sin(7.*p.z)+4.*p.y);
        float whorl=(p.y+0.27*p.z+0.015*g+0.045*sin(p.x*4.+p.z*2.));
        float lines=sin(whorl*158.+0.8*sin(whorl*52.));
        float grain=sin(whorl*336.+1.2*g);
        float fleck=fract(52.982*fract(dot(floor(p*470.),vec3(.06711056,.00583715,.0352))));
        diffuseColor.rgb*=1.+${texture===1?'.028*lines+.012*grain+.022*g+.035*(fleck-.5)':'.019*grain+.06*(fleck-.5)+.011*g'};
        `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor+=.027*(fleck-.5)+.009*lines;');
    };
  }
  mats.set(k,m);return m;
}
export const paint=(c,r=.375)=>finish(c,.075,r,1),metal=(c=0xffbf55,r=.216)=>finish(c,.88,r,2);
export const gold=metal(0xffc15b),pale=metal(0xffdc86,.24),bronze=metal(0xad5524,.31),iron=metal(0x51403a,.315),
  ruby=paint(0xbd2134),pine=paint(0x09574b),jade=paint(0x259477),cream=paint(0xffefce),wood=paint(0x97442b),
  white=paint(0xfff9e9),black=finish(0x160f17,.13,.145),amber=finish(0xffb748,.15,.23,0,2.1);
export function group(p,x=0,y=0,z=0){const g=new T.Group();p.add(g);g.position.set(x,y,z);return g}
export function mesh(p,g,m,x=0,y=0,z=0){const o=new T.Mesh(g,m.isMaterial?m:finish(m));o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o}
function geo(key,mk){if(!geos.has(key))geos.set(key,mk());return geos.get(key)}
export function ball(p,m,x,y,z,rx,ry=rx,rz=rx,s=32){
  const o=mesh(p,geo('s'+s,()=>new T.SphereGeometry(1,s,s*2/3|0)),m,x,y,z);o.scale.set(rx,ry,rz);return o;
}
export function box(p,m,x,y,z,w,h,d,r=0){
  const o=mesh(p,r?geo(['b',w,h,d,r].join(),()=>new RoundedBoxGeometry(w,h,d,3,r)):geo('box',()=>new T.BoxGeometry()),m,x,y,z);
  if(!r)o.scale.set(w,h,d);return o;
}
export function cyl(p,m,x,y,z,r,h,rt=r,s=48){
  const o=mesh(p,geo(['c',rt/r,s].join(),()=>new T.CylinderGeometry(rt/r,1,1,s)),m,x,y,z);
  o.scale.set(r,h,r);return o;
}
export function disk(p,m,x,y,z,r,d,s=48){const o=cyl(p,m,x,y,z,r,d,r,s);o.rotation.x=P/2;return o}
export function tor(p,m,x,y,z,r,t,horizontal=false,seg=64){
  const o=mesh(p,geo(['t',r,t,seg].join(),()=>new T.TorusGeometry(r,t,10,seg)),m,x,y,z);
  if(horizontal)o.rotation.x=P/2;return o;
}
export function tube(p,m,points,r,steps=32,sides=10){
  const path=new T.CatmullRomCurve3(points.map(q=>V(...q)));
  return mesh(p,new T.TubeGeometry(path,steps,r,sides,false),m);
}
export function rod(p,m,a,b,r,rt=r,s=24){
  const start=V(...a),end=V(...b),dir=end.clone().sub(start);
  const o=cyl(p,m,...start.lerp(end,.5).toArray(),r,dir.length(),rt,s);o.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize());return o;
}
export function link(o,a,b){
  const axis=b.clone().sub(a);o.scale.y=axis.length();o.position.copy(a).lerp(b,.5);o.quaternion.setFromUnitVectors(V(0,1,0),axis.normalize());
}
export function lathe(p,m,x,y,z,profile,s=64){
  const path=new T.SplineCurve(profile.map(q=>new T.Vector2(...q)));
  const pts=path.getPoints(profile.length*4);
  return mesh(p,new T.LatheGeometry(pts,s),m,x,y,z);
}
export function slab(p,m,xy,d,bevel=.012,z=0){
  const sh=new T.Shape(xy.map(q=>new T.Vector2(...q)));sh.closePath();
  const g=new T.ExtrudeGeometry(sh,{steps:1,depth:d,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3,curveSegments:32});
  return mesh(p,g,m,0,0,z-d*.5);
}
export function star(p,m,x,y,z,r,n=5,ratio=.46){
  const pts=Array.from({length:2*n},(_,i)=>{const a=i*P/n,rr=i%2?r*ratio:r;return [rr*Math.sin(a),rr*Math.cos(a)]});
  const o=slab(p,m,pts,r*.085,r*.036);o.position.set(x,y,z);return o;
}
export function stud(p,x,y,z,r=.06,m=pale){
  const g=group(p,x,y,z);
  disk(g,bronze,0,0,-r*.17,r*1.14,r*.43);
  ball(g,m,0,0,0,r,r,r*.44,24);box(g,iron,0,0,r*.415,r*1.39,r*.122,r*.038).rotation.z=.62;
  return g;
}
export function gear(p,x,y,z,r,N=18,m=gold){
  const g=group(p,x,y,z),teeth=[];
  for(let i=0;i<N;i++)for(const [da,dr] of [[-.48,-.48],[-.335,-.48],[-.18,.44],[.18,.44],[.335,-.48]]){
    const a=TAU*(i+da)/N,R=r*(1+dr*2/N); teeth.push([R*Math.cos(a),R*Math.sin(a)]);
  }
  const shape=new T.Shape(teeth.map(a=>new T.Vector2(...a)));
  const hole=new T.Path();hole.absarc(0,0,r*.70,0,TAU,true);shape.holes.push(hole);
  const e=new T.ExtrudeGeometry(shape,{depth:.062,bevelEnabled:true,bevelSize:.008,bevelThickness:.009,bevelSegments:2,curveSegments:40});
  mesh(g,e,m,0,0,-.031); tor(g,pale,0,0,.032,r*.816,.009);
  for(let i=0;i<6;i++) {let q=group(g);q.rotation.z=i*TAU/6;box(q,m,0,r*.42,0,r*.142,r*.635,.056,.014);ball(q,bronze,0,r*.816,.04,r*.043,r*.043,.014,14)}
  disk(g,m,0,0,0,r*.28,.115);stud(g,0,0,.069,r*.17);return g;
}
export function coil(p,x,y,z,r,height,turns=7,wire=.014){
  const g=group(p,x,y,z);
  tube(g,pale,Array.from({length:turns*14+1},(_,i)=>[r*Math.cos(i*TAU/14),height*i/(turns*14),r*Math.sin(i*TAU/14)]),wire,turns*20,8);return g;
}
