import {T,V,P} from './kit.mjs';
import {R,inner,outer} from './dial.mjs';
const m=new T.Matrix4(),inv=new T.Matrix4(),c=Math.cos(P/12),a=Math.sin(P/12);
function gap(x,z){return Math.min((R-z)*a-Math.abs(x)*c,R-z-inner,outer-Math.hypot(x,R-z))}
// A conservative world-space test of all rigid mesh boxes against the two
// radial sector sides and circles. Tighten any marginal bound with vertices.
// The shared 1-2 connecting rod and optical sprites are intentionally separate.
export function clearance(roots){
  return ()=>roots.map(root=>{
    let min=Infinity;
    root.updateWorldMatrix(true,true);
    inv.copy(root.matrixWorld).invert();
    root.traverseVisible(o=>{
      if(!o.isMesh)return;
      const g=o.geometry;
      if(!g.boundingBox)g.computeBoundingBox();
      const {min:lo,max:hi}=g.boundingBox;
      const e=m.multiplyMatrices(inv,o.matrixWorld).elements;
      let d=Infinity;
      for(let j=0;j<8;j++){
        const x=j&1?lo.x:hi.x,y=j&2?lo.y:hi.y,z=j&4?lo.z:hi.z;
        d=Math.min(d,gap(e[0]*x+e[4]*y+e[8]*z+e[12],e[2]*x+e[6]*y+e[10]*z+e[14]));
      }
      if(d<.04){
        const p=g.attributes.position.array;
        d=Infinity;
        for(let j=0;j<p.length;j+=3){
          const x=p[j],y=p[j+1],z=p[j+2];
          d=Math.min(d,gap(e[0]*x+e[4]*y+e[8]*z+e[12],e[2]*x+e[6]*y+e[10]*z+e[14]));
        }
      }
      min=Math.min(min,d);
    });
    return +min.toFixed(5);
  });
}
