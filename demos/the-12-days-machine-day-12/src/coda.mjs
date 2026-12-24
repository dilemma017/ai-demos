import {T,V,P,TAU,group,mesh,ball,box,cyl,rod,tube,star,tor,disk,stud,paint,gold,pale,bronze,ruby,pine,cream,wood,jade,white,finish} from './kit.mjs';
import {smooth} from './score.mjs';
import {holly} from './garden.mjs';
// A small shutter in the brass lid. Its shadows have no dependency on day 2.
export function lantern(q,s){
  const base=group(q,3.988,.45,-.28);
  base.rotation.y=-.19;
  const h=group(base);
  const c=document.createElement('canvas');c.width=c.height=768;
  const ctx=c.getContext('2d');
  const paper=ctx.createRadialGradient(375,386,90,384,384,388);
  paper.addColorStop(0,'#ffecaa');paper.addColorStop(.71,'#ffc25c');paper.addColorStop(1,'#ab561e');
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  disk(h,pine,0,1.04,0,1.014,.146,88);
  const mat=new T.MeshBasicMaterial({map:tex});mesh(h,new T.CircleGeometry(.949,80),mat,0,1.04,.081);
  tor(h,gold,0,1.04,.045,.969,.057,false,96);
  tor(h,pale,0,1.04,.091,.907,.014,false,96);
  cyl(base,bronze,0,.057,0,.394,.156,.318);tor(base,gold,0,.098,0,.355,.029,true);
  box(h,bronze,0,.059,0,.568,.161,.199,.031);
  stud(h,0,.124,.114,.081);holly(h,.013,1.991,.126,.362,.266);
  function circle(x,y,rx,ry,r=0){ctx.beginPath();ctx.ellipse(x,y,rx,ry,r,0,TAU);ctx.fill()}
  function shadow(f){
    ctx.resetTransform();ctx.fillStyle=paper;ctx.fillRect(0,0,768,768);
    ctx.translate(384,399);ctx.save();
    ctx.fillStyle='#774428';ctx.filter='blur(8px)';
    circle(0,84,29,152);circle(0,213,101,17);
    const theta=.219*Math.sin((f-s.last-95)*.123);
    ctx.rotate(theta);circle(0,0,298,23);
    for(const dir of [1,-1]){
      ctx.save();ctx.translate(-dir*183,-59);ctx.scale(dir,1);
      circle(0,-29,75,60,-.312);circle(46,-84,44,44);
      circle(13,1,7,53);circle(-22,1,8,53);
      ctx.beginPath();ctx.moveTo(-34,-43);ctx.lineTo(-128,-76);ctx.lineTo(-64,-8);ctx.closePath();ctx.fill();
      ctx.beginPath();ctx.moveTo(79,-85);ctx.lineTo(117,-72);ctx.lineTo(79,-62);ctx.closePath();ctx.fill();ctx.restore();
    }
    ctx.restore();tex.needsUpdate=true;
    return theta;
  }
  return f=>{
    const u=smooth(s.last+88,s.last+139,f);
    base.visible=u>0;
    h.rotation.x=-P*.5*(1-u);
    if(u>0)return shadow(f);
    return 0;
  };
}
