import {T,V,P,TAU,group,mesh,ball,box,cyl,rod,tube,star,tor,disk,stud,paint,gold,pale,bronze,ruby,pine,cream,wood,jade,white,finish,link,gear} from './kit.mjs';
import {world} from './dial.mjs';
import {smooth,mix} from './score.mjs';
import {holly,leaf} from './garden.mjs';
export function relay(parent,s){
  const g=group(parent),start=world(1,.006,.825,.858),end=world(2,0,.779,.737);
  const a=group(g,...start.toArray()),b=group(g,...end.toArray());
  for(const [p,h] of [[a,1],[b,2]]){
    p.rotation.y=-h*P/6;
    disk(p,bronze,0,0,-.091,.055,.38);
    disk(p,gold,0,0,.018,.133,.071);
    tor(p,pale,0,0,.061,.118,.008);
  }
  const conrod=cyl(g,bronze,0,0,0,.051,1),bar=cyl(g,pale,0,0,0,.021,1);
  const axles=[a,b].map(p=>{const rot=group(p,0,0,.069);disk(rot,ruby,.082,0,0,.064,.125);stud(rot,.082,0,.092,.047);return rot});
  const collars=[];
  for(const u of [.119,.344,.369,.623,.648,.881]){
    const p=group(g);
    cyl(p,gold,0,0,0,.081,.088);
    tor(p,pale,0,0,0,.08,.009,true,28);collars.push({p,u});
  }
  return (f,tilt,theta)=>{
    const t=-tilt*7+.181*Math.sin(.165*f)+theta;
    axles[0].rotation.z=t;
    axles[1].rotation.z=t;
    const pos=axles.map(x=>V(.082,0,.022).applyMatrix4((x.updateWorldMatrix(true,false),x.matrixWorld)));
    link(conrod,...pos);
    link(bar,...pos.map(v=>v.clone().add(V(-.033,.031,.011))));
    for(const {p,u} of collars){
      p.position.copy(pos[0]).lerp(pos[1],u);p.quaternion.copy(conrod.quaternion);
    }
  };
}
export function slats(q,s){
  const base=group(q,3.694,.441,-.532);base.rotation.y=-.146;
  const h=group(base);
  box(h,pine,0,.061,0,1.377,.149,.369,.059);
  rod(h,bronze,[-.713,.178,0],[.713,.178,0],.065);
  const blocks=[];
  for(let i=0;i<3;i++){
    const p=group(h,(i-1)*.422,.183,0),height=1.496-i*.185;
    box(p,[paint(0xbd4e2a),paint(0xe59546),paint(0xa73424)][i],0,height*.5,0,.366,height,.141,.064);
    box(p,gold,0,height-.178,.078,.297,.035,.038,.016);
    star(p,pale,0,height-.389,.087,.102,4);
    stud(p,0,.112,.091,.068);blocks.push(p);
  }
  holly(h,-.557,.109,.147,.297,-.061);
  return f=>{
    const v=smooth(s.last+62,s.last+101,f);
    h.visible=v>.001;h.position.y=-.14*(1-v);
    blocks.forEach((p,i)=>{p.rotation.x=-P*.5*(1-smooth(s.last+83+17*i,s.last+124+17*i,f))});
    return blocks.map(b=>b.rotation.x);
  };
}
