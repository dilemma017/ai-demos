import {T,V,P,TAU,group,mesh,ball,box,cyl,rod,tube,star,slab,tor,disk,stud,paint,gold,pale,bronze,ruby,pine,cream,wood,jade,white,black,finish,metal} from './kit.mjs';
import {smooth,clamp} from './score.mjs';
const ink=paint(0x243241),chestnut=paint(0x9a3725),saffron=paint(0xf39936),sand=paint(0xffc674),blue=paint(0x347a81),flint=paint(0x2d515b);
const doveGrey=paint(0x90b4c6),pearl=paint(0xf8ece0),dust=paint(0xd5a98b),rose=paint(0xe4b69f);
const glint=finish(0xfffbec,.05,.22,0,1.58);
// Small carved lozenges are tapered towards the tip, with a raised gilt rachis.
export function plume(p,m,x,y,z,length,width,depth,tilt=0,vein=true){
  const q=group(p,x,y,z);q.rotation.z=tilt;
  const g=new T.SphereGeometry(1,28,16);
  const a=g.attributes.position;
  for(let i=0;i<a.count;i++){const u=a.getX(i);
    a.setXYZ(i,(u-.94)*length*.5,a.getY(i)*width*(1+.38*u),a.getZ(i)*depth*(1+.23*u));}
  g.computeVertexNormals();mesh(q,g,m);
  if(vein)tube(q,pale,[[0,0,.26*depth],[-.28*length,0,.99*depth],[-.57*length,0,.97*depth],[-.846*length,0,.57*depth]],width*.043,12,6);
  return q;
}
function pupil(q,st){
  const eye=group(q);
  ball(eye,ink,0,0,0,.151,.155,.069,48);
  tor(eye,st?bronze:gold,0,0,.063,.133,.012,false,48);
  ball(eye,finish(0x572917,.17,.21),0,0,.061,.126,.126,.066,44);
  ball(eye,black,.012,.008,.088,.106,.112,.061,48);
  ball(eye,glint,.049,.048,.14,.032,.032,.012,20);
  ball(eye,white,-.044,-.035,.133,.012,.011,.006,16);
  return eye;
}
export const beak=[1.114,.57,0],tipRad=.034,pitchDown=-.276;
export function bird(p,type='partridge',variant=0){
  const dove=type==='dove',root=group(p),body=group(root),head=group(root),wings=[],eyes=[];
  const base=dove?(variant?paint(0xf6e8d8):pearl):sand;
  const neck=dove?(variant?paint(0xe7b8ad):rose):saffron;
  const cap=dove?(variant?paint(0xfbe9d2):paint(0xe2edf0)):paint(0xca5423);
  const bodyY=dove?.654:.737;
  const belly=ball(body,base,-.399,-.083,0,.925,bodyY,.66,64);
  belly.rotation.z=.179;
  // Broad plump breast, sloping saddle, fan tail.
  ball(body,neck,-.046,.155,0,.629,.695,.57,56).rotation.z=-.367;
  const tail=group(body,-1.035,-.054,0);
  for(let i=-2;i<=2;i++){
    const q=group(tail,0,.021*i,.093*i);q.rotation.y=i*.157;
    const c=dove?[doveGrey,white,pearl,white,doveGrey][i+2]:[ink,chestnut,blue,flint,chestnut][i+2];
    const l=(dove?1.13:.765)-.057*Math.abs(i);
    plume(q,c,0,0,0,l,.125,.095,-.205-i*.124);
    const pin=group(q);pin.rotation.z=-.205-i*.124;
    ball(pin,pale,-l*.782,0,.043,.039,.037,.035,16);
  }
  for(const sign of [-1,1]){
    const side=group(body);side.scale.z=sign;
    const wing=group(side,-.115,.164,.538);wings.push(wing);
    ball(wing,dove?doveGrey:ink,-.446,-.075,0,.693,.463,.176,44).rotation.z=.055;
    const flight=dove?[pearl,white,doveGrey,pearl,white]:[chestnut,blue,flint,blue,ink];
    for(let i=0;i<5;i++){
      const tilt=-.216+i*.126;
      plume(wing,flight[i],-.227,-.035-i*.038,.123+i*.003,1.087-i*.074,.128,.077,tilt,true);
    }
    const row=dove?[white,pearl,white,doveGrey]:[saffron,chestnut,paint(0xc45628),chestnut];
    for(let i=0;i<4;i++){
      const q=plume(wing,row[i],.021,.067-i*.052,.169+i*.009,.777-.056*i,.123,.093,-.206+i*.238);
      ball(q,dove?pale:cream,-.469+.04*i,0,.088,.081,.039,.019,20);
    }
    ball(wing,dove?white:flint,-.056,.016,.224,.281,.277,.113);
    tor(wing,pale,-.04,.022,.324,.141,.019);
    disk(wing,bronze,-.04,.022,.321,.114,.05);
    stud(wing,-.04,.022,.365,.071);
    for(let j=0;j<6;j++){
      const a=j*TAU/6;ball(wing,pale,-.04+Math.cos(a)*.196,.022+Math.sin(a)*.196,.298,.021,.021,.017,14);
    }
    // Cream and chestnut bars identify the partridge even in silhouette.
    if(!dove)for(let k=0;k<5;k++){
      const x=-.839+.167*k;
      const cy=-.48-Math.cos((k-2)*.49)*.094;
      const rot=group(side,x,cy,.412+.043*(k/4));rot.rotation.z=-.43;
      ball(rot,cream,0,0,0,.069,.184,.073,24);
      ball(rot,chestnut,.008,-.029,.041,.034,.131,.044,20);
    }
  }
  const cheek=group(head,.22,.664,0);
  cheek.userData.soloist=true;
  if(dove)cheek.scale.set(.929,.952,.949);
  ball(head,neck,.101,.33,0,.464,.546,.435,48).rotation.z=-.192;
  ball(cheek,cap,0,0,0,.531,.529,.49,64);
  if(!dove){
    ball(cheek,cream,.098,-.105,0,.456,.397,.482,56);
    ball(cheek,paint(0xa43921),-.065,.258,0,.425,.323,.41,48);
    for(let j=0;j<3;j++){
      const q=plume(cheek,[chestnut,paint(0xdd6b29),saffron][j],.023,.455+.014*j,(j-1)*.067,.456-j*.05,.083,.061,-.218-.178*j);
      ball(q,pale,-.335+j*.033,0,.044,.03,.021,.017,16);
    }
  }
  for(const side of [-1,1]){
    const face=group(cheek);face.scale.z=side;
    if(!dove){
      // Painted mask follows the cheek and turns towards the bib.
      tube(face,ink,[[-.366,.011,.323],[-.25,.103,.394],[.026,.111,.475],[.282,.079,.405],[.437,-.005,.261],[.487,-.041,.121]],.055,36);
      tube(face,ink,[[-.361,.013,.323],[-.288,-.13,.398],[-.143,-.311,.392],[.067,-.427,.303],[.217,-.436,.196],[.321,-.386,.014]],.057,34);
      tube(face,cream,[[-.293,.205,.356],[-.142,.268,.414],[.097,.272,.415],[.282,.196,.358]],.035,24);
      ball(face,ink,-.358,.012,.32,.058);
      ball(face,cream,-.293,.205,.356,.035);
      ball(face,cream,.282,.196,.358,.035);
      const blush=ball(face,paint(0xf09551),.119,-.16,.459,.113,.067,.028,24);
      blush.rotation.y=.126;
      for(let j=0;j<3;j++)ball(face,cream,.059+j*.057,-.143-.019*(j%2),.49,.0115,.0115,.006,12);
    }else{
      for(let j=0;j<4;j++)tube(face,j%2?white:ink,[[-.279-j*.025,-.199,.391-j*.015],[-.212-j*.038,-.338,.352-j*.019],[-.122-j*.051,-.41,.295-j*.027]],.027,16,9);
      ball(face,variant?paint(0xf0af96):paint(0xe99d86),.128,-.11,.451,.114,.061,.026);
    }
    const eye=group(face,.139,.086,.454);eye.rotation.y=.262;eye.rotation.x=-.158;
    if(dove)eye.scale.setScalar(.901);
    eyes.push(pupil(eye,dove));
  }
  // Bevelled, two-piece maple bill with a solid striking ferrule.
  const bill=group(head,.609,.573,0);
  slab(bill,dove?paint(0xad674a):paint(0xc33220),[[0,.087],[.134,.135],[.287,.112],[.472,.011],[.373,.003],[.073,.026]],.141,.036);
  slab(bill,dove?dust:paint(0xed7625),[[.027,.007],[.377,-.015],[.445,-.022],[.241,-.102],[.096,-.09]],.123,.023);
  tube(bill,ink,[[.085,.01,.101],[.267,.001,.1],[.433,-.006,.089]],.008,13,8);
  for(const z of [-1,1])ball(bill,ink,.192,.088,z*.105,.036,.014,.006,20);
  const tap=ball(head,pale,...beak,tipRad,tipRad,tipRad,32);
  // Fit the screw on the back of the bearing so the near wing can swing freely.
  {
    const g=group(root);g.scale.z=-1;
    disk(g,gold,.04,-.002,.511,.117,.037);
    stud(g,.04,-.002,.542,.076);
  }
  return {root,head,tail,tap,wings,tick(f,peck,flap,blinkCenter){
    head.rotation.z=peck;
    tail.rotation.z=.052*Math.sin(f*.062)+flap*.282;
    for(const wing of wings)wing.rotation.z=-.057-.254*flap;
    for(const eye of eyes)eye.scale.y=1-.94*Math.max(...blinkCenter.map(b=>smooth(5,0,Math.abs(f-b))));
  }};
}
