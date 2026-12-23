import {T,V,P,TAU,group,mesh,ball,box,cyl,rod,tube,star,slab,tor,disk,stud,paint,gold,pale,bronze,ruby,pine,cream,wood,jade,white,black,finish,metal,lathe,gear,coil,link,iron,amber} from './kit.mjs';
import {ink,berry,saffron,rouge,lake,eyes,wings,gleam,measure} from './carving.mjs';
import {smooth,mix,spring,motion} from './score.mjs';
import {line,ringRoll,round} from './parts.mjs';
// Bound each player's swept moving assembly separately in station coordinates.
// Global sector clearance also includes the stationary chassis and all fittings.
export function ensemble(root,players){
  const inv=new T.Matrix4(),local=new T.Matrix4(),part=new T.Box3();
  const bounds=players.map(()=>new T.Box3());
  return {tick(f){
    const row=players.map(p=>p.draw(f));
    root.updateWorldMatrix(true,true);inv.copy(root.matrixWorld).invert();
    for(const [i,p] of players.entries()){
      const b=bounds[i].makeEmpty();
      p.g.traverseVisible(o=>{
        if(!o.isMesh||o.userData.lightOnly)return;
        if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
        b.union(part.copy(o.geometry.boundingBox).applyMatrix4(local.multiplyMatrices(inv,o.matrixWorld)));
      });
    }
    for(let i=0;i<row.length;i++){
      const a=bounds[i];let gap=Infinity;
      for(let j=0;j<row.length;j++)if(i!==j){
        const b=bounds[j];
        const d=Math.max(b.min.x-a.max.x,a.min.x-b.max.x,b.min.z-a.max.z,a.min.z-b.max.z);
        if(d<=0)throw Error('Station '+row.length+' lanes '+i+'/'+j+' at '+f+' overlap '+d);
        gap=Math.min(gap,d);
      }
      row[i].neighbor=round(gap);
    }
    return row;
  }};
}
export const silver=metal(0xc8dfec,.268),wine=paint(0x821b39),blue=paint(0x255084),mint=paint(0x7ed2c7);
export function base(g,y,z,w,d,m=pine){
  box(g,bronze,0,y-.213,z,w-.08,.122,d-.08,.052);
  box(g,wood,0,y-.137,z,w,.193,d,.084);
  box(g,m,0,y-.055,z,w-.017,.111,d-.011,.043);
  box(g,pale,0,y-.092,z+d*.5-.006,w-.18,.023,.019,.009);
}
export function churn(q,r=.19){
  const g=group(q);g.scale.setScalar(r/.19);
  lathe(g,silver,0,0,0,[[0,-.262],[.173,-.262],[.19,-.224],[.19,.099],[.18,.141],[.127,.19],[.127,.235],[.14,.244],[.129,.25],[.114,.207],[.1,.19],[0,.186]],48);
  for(const [y,v,m] of [[-.228,.189,gold],[.114,.19,gold],[.219,.136,pale],[-.197,.19,bronze]])tor(g,m,0,y,0,v,.012,true,40);
  cyl(g,blue,0,-.058,0,.191,.102);
  for(const d of [-1,1]){
    rod(g,gold,[d*.154,.16,0],[d*.218,.16,0],.023);
    ball(g,bronze,d*.201,.16,0,.034);
  }
  tube(g,bronze,[[-.215,.16,0],[-.221,.296,0],[-.146,.382,0],[0,.393,0],[.146,.382,0],[.221,.296,0],[.215,.16,0]],.014);
  rod(g,wood,[-.09,.393,0],[.09,.393,0],.026);
  star(g,pale,0,-.054,.194,.051,6);
  cyl(g,ink,0,.203,0,.113,.013);
  return g;
}
export function nextDetail(q,s){
  if(s.day===7){
    const tray=group(q,-1.78,.532,.56);
    cyl(tray,bronze,0,-.029,0,.501,.124);
    tor(tray,pale,0,.031,0,.466,.024,true);
    const arm=group(tray,0,.034,0),jug=churn(arm,.29);jug.position.y=.401;
    return f=>{const u=Math.max(0,f-s.last-121);arm.rotation.z=.334*Math.sin(.165*u)*Math.exp(-u/22);arm.position.y=.034+.08*Math.abs(Math.sin(.165*u))*Math.exp(-u/22)};
  }
  throw Error('Missing close-up');
}
