import {T,V,P,TAU,group,ball,box,cyl,rod,tube,star,slab,tor,disk,stud,paint,gold,pale,bronze,ruby,pine,cream,wood,jade,white,black,finish,metal,lathe,gear,coil,link} from './kit.mjs';
import {plume} from './birds.mjs';
import {holly,plinth,post,leaf} from './garden.mjs';
import {ink,berry,saffron,rouge,lake,eyes,wings,toes,gleam,measure,bellows} from './carving.mjs';
import {smooth,mix,spring,motion} from './score.mjs';
import {line,ringRoll} from './parts.mjs';

const sea=paint(0x235285),azure=paint(0x3da9b5),lemon=paint(0xffcb43),carmine=paint(0xdc4532);
function songbird(g,i){
  const inner=i===1||i===2,sign=i<2?1:-1;
  const bird=group(g,sign*.066,.496,0);
  bird.rotation.y=-sign*(inner?.822:.544);bird.scale.set(.569*sign,.569,.569);
  const c=[azure,sea,ink,lake][i],bib=[lemon,carmine,paint(0xff772f),lemon][i];
  const body=group(bird),head=group(bird,.056,.339,0);
  ball(body,c,-.19,-.026,0,.687,.555,.471,48).rotation.z=.281;
  ball(body,cream,.012,-.129,0,.516,.464,.463,48).rotation.z=-.49;
  const throat=ball(body,bib,.198,.099,0,.423,.433,.404,44);
  toes(body,-.14,-.795,0);
  const fan=group(body,-.645,-.101,0);
  for(let n=0;n<3;n++){
    const a=plume(fan,[c,ink,c][n],0,0,(n-1)*.084,.72-.074*n,.098,.086,.36-.197*n);
    ball(a,cream,-.52+.049*n,0,.054,.084,.041,.018,16);
  }
  const flap=wings(body,ink,c,inner?azure:sea,-.043,.036,.394,.907,1);
  head.userData.soloist=[.025,.121,0];
  ball(head,cream,.025,.121,0,.489,.458,.419,52);
  ball(head,c,-.038,.269,0,.477,.376,.438,48);
  for(const z of [-1,1]){
    const face=group(head);face.scale.z=z;
    ball(face,inner?ink:sea,.109,.186,.357,.351,.127,.067,36).rotation.z=.032;
    tube(face,cream,[[-.267,.381,.331],[-.072,.401,.413],[.153,.392,.381],[.339,.352,.289]],.025,20);
    ball(face,inner?carmine:saffron,.224,-.019,.357,.101,.06,.029).rotation.y=.38;
    for(let n=0;n<3;n++)ball(face,cream,.176+n*.041,-.015-(n%2)*.019,.388-.014*n,.011,.011,.008,12);
  }
  for(let j=0;j<3;j++){
    const feather=plume(head,[c,inner?saffron:lemon,c][j],.087,.596-.019*j,(j-1)*.076,.48-.058*j,.052,.044,-.19-.191*j);
    ball(feather,pale,-.314+.04*j,0,.044,.026,.018,.012,12);
  }
  const blink=eyes(head,.172,.208,.396,.118,.253);
  const lower=group(head,.393,.073,0);
  slab(head,saffron,[[.374,.173],[.531,.155],[.748,.086],[.45,.077]],.122,.016);
  slab(lower,paint(0xdc6818),[[.004,-.016],[.319,-.019],[.134,-.103],[.028,-.081]],.096,.014);
  for(const sign of [-1,1])ball(head,bronze,.509,.128,sign*.077,.026,.012,.007,14);
  return (f,open,k,rebound,bow)=>{
    lower.rotation.z=-.449*open;
    head.rotation.z=.017+.261*open-.31*bow+.089*rebound+.041*Math.sin(f*.042+i);
    flap(-.083-.402*k-.207*rebound);
    throat.scale.set(.42+.072*open,.436+.028*k,.403+.036*open);
    fan.rotation.z=.16*rebound-.237*open;
    blink(f,19+43*i);
  };
}
export function pipes(q,s){
  plinth(q,berry);
  const air=bellows(q,0,.606,.72);
  const notes=line(s,4),brass=metal(0xffbf55,.267);
  // A wind chest with four independent slides. The front caps are on the
  // same stem as the carved bird. The slot is open at maximum lift.
  box(q,wood,0,.724,-.073,4.496,.359,.733,.115);
  box(q,ink,0,.914,-.083,4.502,.085,.712,.039);
  for(const sign of [-1,1]){
    const side=group(q);side.scale.x=sign;
    tube(side,brass,[[.744,.732,.84],[1.27,.766,.778],[1.452,1.14,.385],[1.797,1.249,.188]],.082);
    tube(side,bronze,[[.714,.739,.739],[1.131,.938,.487],[.833,1.492,.118],[.617,1.526,.04]],.049);
    holly(side,2.093,.924,.226,.399,-2.613);
    leaf(side,1.953,.933,.159,-1.277,.618,pine,.215);
    star(side,pale,1.939,.735,.304,.094,6);
  }
  const flutes=[0,1,2,3].map(i=>{
    const x=(i-1.5)*1.165,top=[1.934,2.346,2.346,1.934][i];
    const g=group(q,x,0,-.038),h=top-.94;
    const tubeFinish=[lake,berry,berry,lake][i];
    cyl(g,brass,0,.929+h/2,0,.142,h,.177);
    cyl(g,tubeFinish,0,top-.409,0,.192,.511,.206);
    for(const dy of [-.662,-.584,-.265,-.145])tor(g,pale,0,top+dy,0,.202,.021,true,48);
    for(let j=0;j<8;j++){
      const a=group(g);a.rotation.y=P*j/4;
      star(a,j%2?gold:cream,0,top-.409,.206,j%2?.037:.071,4);
    }
    lathe(g,gold,0,top-.163,0,[[.166,-.05],[.214,.02],[.237,.103],[.277,.139],[.266,.16],[.197,.157],[.159,.089]],48);
    tor(g,pale,0,top-.012,0,.256,.023,true);
    cyl(g,ink,0,top-.012,0,.223,.026);
    const cap=group(g,0,top,0);
    cyl(cap,gold,0,-.101,0,.061,.274);
    cyl(cap,bronze,0,.046,0,.295,.052,.272);
    cyl(cap,pale,0,.088,0,.254,.052,.259);
    cyl(cap,pine,0,.124,0,.234,.041,.217);
    const perching=group(cap,0,.104,0);
    const chirp=songbird(perching,i);
    const hits=line(s,4,i),shine=gleam(g,hits,.432);
    // Each guide rises from a shoulder on the pipe. At full lift the top
    // of the bronze cap (.046 + .026) meets the lower face of both stops.
    for(const sign of [-1,1]){
      rod(g,bronze,[sign*.161,top-.187,0],[sign*.324,top-.11,0],.033);
      cyl(g,bronze,sign*.324,top+.085,0,.022,.409);
      box(g,gold,sign*.284,top+.271,0,.121,.036,.082,.009);
      ball(g,gold,sign*.324,top+.298,0,.037);
    }
    const threshold=group(g,.25,top+.253,0);
    const pin=group(cap,.25,.072,0);
    return f=>{
      const k=motion(hits,f,8,13),j=spring(hits,f,.43,9);
      const n=hits.findLast(e=>e.f<=f),age=n?f-n.f:999;
      const open=Math.max(k,n?1-smooth(n.d*.62,n.d*.87+4,age):0);
      const bow=smooth(s.last+19+i*4,s.last+53+i*4,f)*(1-smooth(s.last+82,s.last+115,f));
      cap.position.y=top+.181*k;
      chirp(f,open,k,j,bow);
      shine(f,0,top+.129,.307);
      const gap=g.worldToLocal(threshold.getWorldPosition(V())).y-g.worldToLocal(pin.getWorldPosition(V())).y;
      return measure(f,hits,gap,k);
    };
  });
  return {tick(f){
    const puff=motion(notes,f-3,11,17);
    air.draw(.826+.088*Math.cos((f-11)*.043)-.615*puff);
    return flutes.map(fn=>fn(f));
  }};
}
