import {T,V,P,TAU,group,mesh,ball,box,cyl,rod,tube,star,slab,tor,disk,stud,paint,gold,pale,bronze,ruby,pine,cream,wood,jade,white,black,finish,metal,lathe,gear,coil,link,iron,amber} from './kit.mjs';
import {ink,berry,saffron,rouge,lake,eyes,wings,gleam,measure} from './carving.mjs';
import {smooth,mix,spring,motion} from './score.mjs';
import {line,ringRoll,round} from './parts.mjs';
import {plume} from './birds.mjs';
import {ensemble,base,silver,blue,mint} from './ballroom.mjs';
// Reflect only the seven lacquered figures in the ice. The mirror has no
// sightline to the clock centre. The hardware below remains visible through it.
function mirror(ice,subjects){
  const scene=new T.Scene(),map=new Map(),copies=[];
  const target=new T.WebGLRenderTarget(1536,864,{type:T.HalfFloatType});
  const sheet=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{mirror:{value:target.texture}},
    vertexShader:'varying vec4 proj;void main(){proj=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=proj;}',
    fragmentShader:`varying vec4 proj;uniform sampler2D mirror;
    void main(){vec2 uv=proj.xy/proj.w*.5+.5;
      vec4 c=texture2D(mirror,uv+vec2(.00062*sin(uv.y*451.),.0003*cos(uv.x*375.)));
      float v=c.a;
      gl_FragColor=vec4(mix(vec3(.11,.42,.71),c.rgb*vec3(.69,.94,1.08),v),.21+.46*v);}`});
  ice.material=sheet;ice.castShadow=false;ice.renderOrder=5;
  for(const g of subjects)g.traverse(o=>{
    if(!o.isMesh)return;
    const c=o.material.color;
    if(!map.has(c))map.set(c,new T.MeshBasicMaterial({color:c}));
    const ghost=new T.Mesh(o.geometry,map.get(c));ghost.matrixAutoUpdate=false;
    copies.push([o,ghost]);scene.add(ghost);
  });
  const M=new T.Matrix4().makeScale(1,-1,1).setPosition(0,2,0),old=new T.Color();
  return (renderer,cam)=>{
    const view=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    ice.updateWorldMatrix(true,false);if(!view.intersectsObject(ice))return;
    for(const [o,ghost] of copies){ghost.matrix.multiplyMatrices(M,o.matrixWorld);ghost.matrixWorldNeedsUpdate=true}
    const alpha=renderer.getClearAlpha(),rt=renderer.getRenderTarget();
    renderer.getClearColor(old);renderer.setClearColor(0,0);
    renderer.setRenderTarget(target);renderer.render(scene,cam);
    renderer.setRenderTarget(rt);renderer.setClearColor(old,alpha);
  };
}
const pearl=paint(0xd0e3f0),snow=paint(0xfffbf1),orange=paint(0xee671b),sky=paint(0x86bdd8);
function swan(body,i){
  const accent=[lake,ruby,blue,pine,ruby,lake,blue][i];
  const toy=group(body);toy.scale.setScalar(.775);
  ball(toy,snow,-.018,.233,0,.466,.262,.315,44);
  for(let j=-1;j<2;j++)plume(toy,j?pearl:snow,-.33,.289,j*.084,.31,.089,.065,-.46+.031*j);
  const flap=wings(toy,pearl,snow,sky,.066,.379,.223,.668,1);
  const neck=group(toy,.226,.336,0);
  tube(neck,snow,[[0,-.119,0],[.125,.079,0],[.116,.214,0],[-.035,.432,0],[-.078,.635,0],[-.019,.769,0],[.131,.812,0]],.103,48,28);
  ball(neck,snow,.069,.042,0,.169,.187,.178);
  const head=group(neck,.157,.809,0);head.userData.soloist=true;ball(head,snow,0,0,0,.204,.174,.165,40);
  for(const sign of [-1,1]){
    ball(head,ink,.139,-.004,sign*.089,.093,.069,.047).rotation.y=sign*.47;
  }
  const blink=eyes(head,.094,.023,.129,.054,.46);
  ball(head,orange,.274,-.049,0,.156,.054,.078).rotation.z=-.29;
  ball(head,black,.391,-.089,0,.04,.031,.056);ball(head,ink,.203,.001,0,.046,.054,.074);
  for(const side of [-1,1])ball(head,black,.293,-.031,side*.063,.017,.007,.006,12);
  tor(neck,accent,.124,.146,0,.117,.028,true);
  tor(neck,pale,.123,.164,0,.132,.007,true);
  const crown=group(head,-.027,.158,0);
  cyl(crown,gold,0,.013,0,.086,.055,.101,24);
  for(let j=0;j<5;j++){
    const p=group(crown);p.rotation.y=j*TAU/5;
    cyl(p,pale,0,.062,.071,.036,.091,.005,12);
    ball(p,accent,0,.114,.071,.021,.021,.021,12);
  }
  for(const sign of [-1,1]){
    const q=group(neck,.089,.063,.18*sign);q.scale.z=sign;stud(q,0,0,0,.047);
  }
  return (f,lift,r,bow)=>{
    neck.rotation.z=-.208*lift+.066*r-.332*bow;
    head.rotation.z=.061*lift-.128*bow+.029*Math.sin(.052*f+i);
    flap(-.362-.391*lift+.094*r-.046*Math.cos(.045*f+i));blink(f,11+i*23);
  };
}
function skate(q,i,s){
  const front=i%2,side=i<4?1:-1,x=(i-3)*.831,z=front?.707:-.842;
  const g=group(q,x,0,z),hits=line(s,7,i),carrier=group(g);
  const body=group(carrier,0,1.024,0),draw=swan(body,i);
  body.scale.x=side;
  const pluck=group(carrier,0,0,.302);
  cyl(pluck,bronze,0,.903,0,.029,.212);
  ball(pluck,gold,0,.808,0,.068);
  ball(carrier,gold,0,1.043,.302,.048);
  rod(carrier,gold,[0,1.05,0],[0,1.043,.304],.043);
  box(g,blue,0,.278,.301,1.158,.17,.333,.051);
  box(g,pale,0,.367,.301,1.11,.031,.308,.011);
  const glass=finish(0x48deff,.43,.12,2).clone();glass.emissive.set(0x41eaff);
  const key=group(g,0,.692,.302);
  box(key,glass,0,0,0,.924,.096,.194,.025);
  box(key,white,0,.018,.097,.87,.01,.004);
  for(const h of [-1,1]){
    cyl(g,bronze,h*.397,.503,.302,.038,.279);
    coil(g,h*.397,.405,.302,.071,.216,4,.012);
    stud(key,h*.394,0,.104,.037);
    tube(g,pale,[[-.55,1.012,h*.198+.032],[-.34,1.012,h*.198],[0,1.012,h*.198-.07],[.34,1.012,h*.198],[.55,1.012,h*.198+.032]],.006,28,6);
  }
  const shine=gleam(g,hits,.385);
  return {g,body,draw(f){
    const k=motion(hits,f,10,9),u=ringRoll(hits,f),r=spring(hits,f,.39,11);
    const bow=motion([{f:s.last+45+i*3}],f,29,39);
    const slide=.169*Math.sin(.054*f+i*.296)+.057*side*(motion(hits,f-9,15,12)-motion(hits,f+9,15,12));
    carrier.position.set(slide,0,.051*(slide/.29)**2);
    body.rotation.y=side*(-.27+.132*Math.sin(.054*f+i*.899));
    draw(f,k,r,bow);
    pluck.position.y=.128*(1-k);
    key.position.y=.692-.03*Math.sin(Math.min(26,u)*.73)*Math.exp(-u/7.9);
    glass.emissiveIntensity=.093+1.47*Math.exp(-u/11);
    const gap=pluck.position.y+.808-.068-key.position.y-.048;
    shine(f,slide,.742,.417);
    return {...measure(f,hits,gap,k),slide:round(slide),flex:round(key.position.y)};
  }};
}
export function swans(q,s){
  base(q,.257,.012,5.51,3.239,blue);
  for(const x of [-1,1])for(const z of [-1,1]) {
    const a=group(q,x*2.612,0,z*1.467);
    cyl(a,gold,0,.615,0,.074,.714);
    for(const y of [.314,.871])tor(a,pale,0,y,0,.084,.023,true);
  }
  const ice=box(q,silver,0,.977,.012,5.464,.046,3.184,.021);
  for(const z of [-1,1]){
    box(q,silver,0,.972,.012+z*1.568,5.498,.03,.072,.022);
    box(q,pale,0,.999,.012+z*1.568,5.461,.024,.054,.019);
  }
  const players=Array.from({length:7},(_,i)=>skate(q,i,s));
  return {...ensemble(q,players),mirror:mirror(ice,players.map(p=>p.body))};
}
