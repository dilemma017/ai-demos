import {T,V,P,TAU,group,mesh,ball,box,cyl,slab,tor,star,paint,gold,pale,bronze,ruby,pine,cream,wood,jade} from './kit.mjs';
import {handHour} from './score.mjs';
export const R=12,inner=8.24,outer=15.40;
export const angle=h=>h*P/6;
export const center=h=>V(Math.sin(angle(h))*R,0,-Math.cos(angle(h))*R);
export const world=(h,x,y,z)=>V(x,y,z).applyAxisAngle(V(0,1,0),-angle(h)).add(center(h));
export function sector(parent,h){
  const g=group(parent,...center(h).toArray());g.rotation.y=-angle(h);g.name='Hour '+h;return g;
}
function plaque(root,inner,outer,arc,Y,thick,mat){
  const xy=[];
  for(const [r,sign] of [[outer,1],[inner,-1]])for(let i=0;i<=36;i++){
    const a=sign*arc*(i/36-.5);xy.push([r*Math.sin(a),r*Math.cos(a)-R]);
  }
  const q=slab(root,mat,xy,thick,.024);q.rotation.x=-P/2;q.position.y=Y;return q;
}
function face(g){
  const c=document.createElement('canvas');c.width=c.height=3072;const ctx=c.getContext('2d');
  ctx.translate(1536,1536);ctx.fillStyle='#ffefd6';ctx.fillRect(-1536,-1536,3072,3072);
  for(let i=0;i<60;i++){
    ctx.fillStyle=i%5?'#b98445':'#a03032';ctx.fillRect(-6,-1490,12,i%5?44:78);
    if(i%5===0){
      ctx.save();ctx.translate(0,-1218);ctx.rotate(-TAU*i/60);
      ctx.font='bold 304px Georgia, serif';ctx.fillStyle=i===0?'#831328':'#062520';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(i?i/5:12),0,0);ctx.restore();
    }
    ctx.rotate(TAU/60);
  }
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
  const plane=mesh(g,new T.CircleGeometry(7.98,180),new T.MeshStandardMaterial({map:tex,roughness:.52}),0,.103,0);plane.rotation.x=-P/2;
}
export function dial(parent,day,proof){
  const g=group(parent);g.name='Winter clock';
  cyl(g,wood,0,-.967,0,15.95,1.52,16.08,240);
  cyl(g,pine,0,-.27,0,15.98,.44,15.88,240);
  for(const [r,y,t,m] of [[16.0,-.21,.07,gold],[15.86,-.04,.105,pale],[15.6,.01,.054,gold],[8.05,.05,.118,gold],[7.94,.09,.047,pale],[5.16,.135,.071,gold],[4.86,.135,.032,bronze],[1.55,.14,.085,gold]]) tor(g,m,0,y,0,r,t,true,256);
  const stations=[];
  for(let h=1;h<=12;h++){
    const q=sector(g,h);stations[h]=q;
    plaque(q,inner-.06,outer,.508,-.045,.17,gold);
    plaque(q,inner+.11,outer-.16,.487,.043,.125,cream);
    if(h>day||h===day&&(day===7||day===11)){
      const cover=group(q);q.userData.cover=cover;
      install(cover);
    }
    function install(q){
      plaque(q,inner+.21,outer-.26,.465,.213,.27,paint(0x196357));
      plaque(q,inner+.35,outer-.4,.432,.362,.048,paint(0x35796a));
      const lid=group(q,0,.427,0);
      for(const [r,m] of [[1.82,pale],[1.70,bronze]])tor(lid,m,0,0,0,r,.028,true);
      for(let j=0;j<8;j++){
        const d=group(lid);d.rotation.y=j*P/4;
        ball(d,gold,0,0,1.1,.07,.043,.417);ball(d,pale,0,0,1.594,.042);
      }
      star(lid,pale,0,.027,0,.75,8,.35).rotation.x=-P/2;
    }
    for(let i=-2;i<3;i++){
      const a=i*TAU/60;
      ball(q,i===0?ruby:pale,15.72*Math.sin(a),.045,R-15.72*Math.cos(a),i===0?.12:.065,.062,i===0?.12:.065,18);
    }
  }
  cyl(g,cream,0,-.01,0,7.99,.208,7.99,160);
  if(proof||day===12)face(g);
  else cyl(g,pine,0,.12,0,7.93,.105,7.93,160);
  for(let i=0;i<12;i++){
    const q=group(g);q.rotation.y=i*P/6;
    for(const [sign,m] of [[1,gold],[-1,pine]]){
      const o=slab(q,m,[[0,1.03],[sign*.52,1.65],[0,4.59]],.042,.016);
      o.position.y=.2;o.rotation.x=-P/2;
    }
    ball(q,ruby,0,.24,-3.18,.108,.077,.108);
    star(q,gold,.99,.206,-3.85,.244,4).rotation.x=-P/2;
  }
  const hand=group(g,0,.646,0);
  for (const [s,m,y] of [[1,gold,0],[.90,ruby,.105]]){
    const o=slab(hand,m,[[0,5.19*s],[-.52*s,3.54*s],[-.19*s,3.78*s],[-.18*s,1.14*s],[-.32*s,-1.55*s],[0,-2.16*s],[.32*s,-1.55*s],[.18*s,1.14*s],[.19*s,3.78*s],[.52*s,3.54*s]],.095,.035);
    o.rotation.x=-P/2;o.position.y=y;
  }
  cyl(g,gold,0,.608,0,.84,.884,.662,64);ball(g,ruby,0,1.05,0,.575,.29,.575);
  tor(g,pale,0,1.063,0,.57,.06,true);
  return {g,stations,hand,tick(s,f){hand.rotation.y=-angle(handHour(s,f))}};
}
