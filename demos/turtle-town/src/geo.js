import * as T from 'three';
import {mergeGeometries,mergeVertices,toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
export const PI=Math.PI,TAU=2*PI;
const clean=g=>{g=g.clone();for(const k of Object.keys(g.attributes))if(k!=='position')g.deleteAttribute(k);if(!g.index)g=mergeVertices(g,1e-4);else g=mergeVertices(g,1e-4);
 const p=g.attributes.position,ix=g.index.array,o=[];for(let i=0;i<ix.length;i+=3){const[a,b,c]=[ix[i],ix[i+1],ix[i+2]];if(a!==b&&b!==c&&a!==c)o.push(a,b,c)}g.setIndex(o);return g};
export const solid=g=>clean(g);
export const tf=(g,{p=[0,0,0],r=[0,0,0],s=1}={})=>{const S=typeof s==='number'?[s,s,s]:s;return g.clone().applyMatrix4(new T.Matrix4().compose(new T.Vector3(...p),new T.Quaternion().setFromEuler(new T.Euler(...r)),new T.Vector3(...S)))};
export const circ=(r,n=40,x=0,y=0,a0=0)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(a0+i/n*TAU),y+r*Math.sin(a0+i/n*TAU)]);
export const hexa=(r,x=0,y=0)=>circ(r,6,x,y,PI/6);
// extrude XY polygon with holes from z0 to z1, chamfer bv keeps the nominal outline
export const ext=(pts,z0,z1,holes=[],bv=.35)=>{const s=new T.Shape(pts.map(p=>new T.Vector2(...p)));for(const h of holes)s.holes.push(new T.Path(h.map(p=>new T.Vector2(...p))));
 const d=z1-z0;const b=Math.min(bv,d*.3);const g=new T.ExtrudeGeometry(s,b>0?{depth:d-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:1,curveSegments:1}:{depth:d,bevelEnabled:false});g.translate(0,0,z0+b);return clean(g)};
export const box=(w,h,d,p=[0,0,0],r=[0,0,0],bv=.25)=>tf(ext([[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]],-d/2,d/2,[],bv),{p,r});
export const cyl=(r,y0,y1,n=40,bv=.3)=>tf(ext(circ(r,n),y0,y1,[],bv),{r:[-PI/2,0,0]});
export const tube=(r,ri,y0,y1,n=48,bv=.3)=>tf(ext(circ(r,n),y0,y1,[circ(ri,n)],bv),{r:[-PI/2,0,0]});
export const lathe=(prof,n=40)=>clean(new T.LatheGeometry(prof.map(p=>new T.Vector2(...p)),n));
export const ball=(r,p=[0,0,0],s=[1,1,1],n=28)=>tf(clean(new T.SphereGeometry(r,n,Math.round(n*.7))),{p,s});
export const rod=(a,b,r,r2=r,n=20)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),L=A.distanceTo(B);const g=clean(new T.CylinderGeometry(r2,r,L,n));const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),B.clone().sub(A).normalize());return g.applyQuaternion(q).translate(...A.add(B).multiplyScalar(.5).toArray())};
export const hull=cs=>{const P=[];for(const[x,y,r]of cs)P.push(...circ(r,48,x,y));P.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);const f=Q=>{const h=[];for(const p of Q){while(h.length>1&&cr(h[h.length-2],h[h.length-1],p)<=1e-9)h.pop();h.push(p)}h.pop();return h};return[...f(P),...f([...P].reverse())]};
export const roundPoly=(pts,r,n=5)=>{const o=[],N=pts.length;for(let i=0;i<N;i++){const p=pts[i],a=pts[(i+N-1)%N],b=pts[(i+1)%N];const la=Math.hypot(a[0]-p[0],a[1]-p[1]),lb=Math.hypot(b[0]-p[0],b[1]-p[1]);const k=Math.min(p[2]??r,la*.45,lb*.45);const A=[p[0]+(a[0]-p[0])/la*k,p[1]+(a[1]-p[1])/la*k],B=[p[0]+(b[0]-p[0])/lb*k,p[1]+(b[1]-p[1])/lb*k];for(let j=0;j<=n;j++){const t=j/n,u=1-t;o.push([u*u*A[0]+2*u*t*p[0]+t*t*B[0],u*u*A[1]+2*u*t*p[1]+t*t*B[1]])}}return o};
// closed grid solid: top(u,v) & bottom(u,v); wrapU closes the strip into a ring
export const slab=(top,bot,nu,nv,wrap)=>{const P=[],I=[],W=nu+1,H=nv+1;for(const f of[top,bot])for(let j=0;j<H;j++)for(let i=0;i<W;i++)P.push(...f(wrap&&i===nu?0:i/nu,j/nv));const o=W*H,q=(a,b,c,d)=>I.push(a,b,c,a,c,d),id=(i,j)=>j*W+i;
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=id(i,j),b=id(i+1,j),c=id(i+1,j+1),d=id(i,j+1);q(a,b,c,d);q(o+a,o+d,o+c,o+b)}
 for(let i=0;i<nu;i++){q(id(i,0),o+id(i,0),o+id(i+1,0),id(i+1,0));q(id(i,nv),id(i+1,nv),o+id(i+1,nv),o+id(i,nv))}
 if(!wrap)for(let j=0;j<nv;j++){q(id(0,j),id(0,j+1),o+id(0,j+1),o+id(0,j));q(id(nu,j),o+id(nu,j),o+id(nu,j+1),id(nu,j+1))}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);return orient(clean(g))};
export const volume=g=>{const p=g.attributes.position.array,x=g.index.array;let v=0,c=[0,0,0];for(let i=0;i<x.length;i+=3){const a=x[i]*3,b=x[i+1]*3,d=x[i+2]*3;const w=(p[a]*(p[b+1]*p[d+2]-p[b+2]*p[d+1])-p[a+1]*(p[b]*p[d+2]-p[b+2]*p[d])+p[a+2]*(p[b]*p[d+1]-p[b+1]*p[d]))/6;v+=w;for(let k=0;k<3;k++)c[k]+=w*(p[a+k]+p[b+k]+p[d+k])/4}return{v,c:c.map(x=>x/v)}};
export const orient=g=>{if(volume(g).v<0){const x=g.index.array;for(let i=0;i<x.length;i+=3){const t=x[i];x[i]=x[i+1];x[i+1]=t}}return g};
// involute spur gear outline, tooth centred on angle a0
const inv=a=>Math.tan(a)-a;
export const AL=25*PI/180,BK=.22;
export const gearPts=(m,z,a0=0,bk=BK)=>{const r=m*z/2,rb=r*Math.cos(AL),ro=r+m*.95,rr=r-1.25*m,h=PI/(2*z)-bk/(2*r)+inv(AL);const o=[];const K=6,rs=Math.max(rb,rr);
 const ha=R=>h-inv(Math.acos(Math.min(1,rb/R)));
 for(let i=0;i<z;i++){const c=a0+i/z*TAU,L=[];if(rr<rb)L.push([rr,ha(rb)]);for(let k=0;k<=K;k++){const R=rs+(ro-rs)*k/K;L.push([R,Math.max(.01,ha(R))])}
  const v=(R,a)=>o.push([R*Math.cos(a),R*Math.sin(a)]);v(rr,c-PI/z);for(const[R,a]of L)v(R,c-a);for(const[R,a]of L.reverse())v(R,c+a)}return o};
// face (crown) gear, axis Y, teeth toward -Y; y measured from the pinion axis; exact conjugate rack section at every radius
export const faceTeeth=(m,z,N,rIn,rOut,a0,bk=BK,tip=.88)=>{const r0=m*z/2,rb=r0*Math.cos(AL),t0=PI*m/2-bk,yt=r0-m*tip,yb=r0+1.25*m+.3,out=[],K=5;
 for(let i=0;i<N;i++){const P=[],I=[];const a=a0+(i+.5)/N*TAU;for(let k=0;k<=K;k++){const R=rIn+(rOut-rIn)*k/K,d=R*z/N,ad=Math.acos(Math.min(1,rb/d));const t=2*d*(t0/(2*r0)+inv(AL)-inv(ad)),S=TAU*d/z-t-bk;
   for(const[y,sg]of[[yt,-1],[yt,1],[yb,1],[yb,-1]]){const w=Math.max(.12,S/2+(y-d)*Math.tan(ad))*sg/R;P.push(R*Math.cos(a+w),y,R*Math.sin(a+w))}}
  for(let k=0;k<K;k++)for(let e=0;e<4;e++){const A=k*4+e,B=k*4+(e+1)%4;I.push(A,B,B+4,A,B+4,A+4)}I.push(0,2,1,0,3,2);const q=K*4;I.push(q,q+1,q+2,q,q+2,q+3);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);out.push(orient(g))}return mergeGeometries(out)};
export const merge=l=>mergeGeometries(l.map(g=>{const h=new T.BufferGeometry();h.setAttribute('position',g.attributes.position);h.setIndex([...g.index.array]);return h}));
export const shade=g=>toCreasedNormals(g,.6);
