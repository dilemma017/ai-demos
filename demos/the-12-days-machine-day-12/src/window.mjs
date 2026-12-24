import {T,V,P,TAU,rng,group,mesh,ball,box,cyl,rod,tube,star,paint,gold,pale,bronze,ruby,pine,cream,wood,jade,finish} from './kit.mjs';
import {angle} from './dial.mjs';
let glowTexture;
function disc(){
  const c=document.createElement('canvas');c.width=c.height=128;
  const g=c.getContext('2d'),grad=g.createRadialGradient(64,64,0,64,64,64);
  for(const [a,b] of [[0,1],[.18,.79],[.32,.37],[.61,.083],[1,0]])grad.addColorStop(a,'rgba(255,255,255,'+b+')');
  g.fillStyle=grad;g.fillRect(0,0,128,128);return new T.CanvasTexture(c);
}
export function sparkle(parent,x,y,z,size,color=0xffbc53,alpha=.29){
  if(!glowTexture)glowTexture=disc();
  const sprite=new T.Sprite(new T.SpriteMaterial({map:glowTexture,color,opacity:alpha,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  sprite.position.set(x,y,z);parent.add(sprite);sprite.scale.set(size,size,1);return sprite;
}
export function winter(scene){
  const outside=group(scene);outside.rotation.y=-angle(1.5);
  const rand=rng(3327),wall=[0x33628a,0x405e82,0x884953,0x557198,0x368590,0x995639];
  const snow=finish(0xcbe5ff,0,.91),roof=paint(0x1f3b59),trim=paint(0x584039);
  const flame=finish(0xffad48,.05,.22,0,2.72),light=finish(0xffc867,0,.18,0,10.5);
  const sky=new T.MeshBasicMaterial({color:0x4272a5});
  box(outside,sky,0,9,-53,164,92,.5);
  for(let layer=0;layer<2;layer++){
    let left=-47;
    while(left<46){
      const w=4.5+rand()*3.24,k=left+w*.5;left+=w+.25;
      const h=6.9+rand()*4.1+layer*5.2;
      const home=group(outside,k*.714,(h-8.5)*.622+.3,-32-12*layer-rand()*3);home.scale.setScalar(.66);
      const color=paint(wall[Math.floor(rand()*wall.length)]);
      box(home,color,0,-h/2,0,w,h,4);
      const slope=w*.38;
      for(let d of [-1,1]){
        const r=group(home,d*w*.25,slope*.5,0);
        r.rotation.z=-d*Math.atan(.76);
        box(r,roof,0,0,0,w*.71,.26,5);
        box(r,snow,0,.207,0,w*.715,.18,5.08);
        for(let l=0;l<8;l++)ball(r,snow,w*.69*(l/7-.5),.173,2.52,.38,.14+rand()*.16,.18,12);
      }
      box(home,trim,w*.24,slope*.75,.25,.58,2.3,.73);
      box(home,snow,w*.24,slope*.75+1.16,.25,.78,.15,.94);
      const floors=h>9?3:2;
      for(let i=0;i<3;i++)for(let j=0;j<floors;j++){
        const win=group(home,(i-1)*w*.29,-1.37-j*2.7,2.05);
        const lit=rand()<.604;
        box(win,roof,0,0,0,1.22,1.78,.09);
        box(win,lit?flame:paint(0x21416c),0,0,.06,1.04,1.53,.1);
        box(win,trim,0,0,.141,.081,1.53,.03);box(win,trim,0,.12,.141,1.09,.084,.03);
        box(win,snow,0,-.856,.1,1.42,.156,.3);
        if(lit)sparkle(win,0,0,.24,3.8,0xffa849,.32);
      }
      ball(home,flame,0,.786,2.09,.387,.387,.061,14);
    }
  }
  for(const x of [-23,-14,-7,4.3,11.3,17.4,26]){
    const h=4.5+rand()*4.4;
    const tree=group(outside,x,-3.3,-22-rand()*2.2);
    for(let i=0;i<5;i++){
      const rad=h*(.25-i*.036),y=h*i*.164;
      cyl(tree,paint(0x104150),0,y,0,rad,h*.431,.01,24);
      cyl(tree,snow,0,y+.34,0,rad*.86,h*.398,.006,24);
    }
    for(let j=0;j<20;j++){
      const u=j/20,theta=u*19,rad=h*(.267-.216*u);
      const x=Math.sin(theta)*rad,z=Math.cos(theta)*rad;
      ball(tree,light,x,h*u*.86,z,.085,.085,.085,12);
      sparkle(tree,x,h*u*.86,z,.95);
    }
    star(tree,flame,0,h*.905,0,.435);
  }
  // The pane is outside the dial. No flakes are placed on the toy side.
  for(const x of [-34,-26,-16,-6.8,7.9,17.1,27.8,38]){
    box(outside,wood,x,6,-18.95,.49,23,.68);
    box(outside,gold,x+.17,6,-18.57,.048,23,.067);
    box(outside,paint(0x5c2a22),x-.22,6,-18.55,.113,23,.14);
  }
  for(const y of [-1.34,8.48])box(outside,wood,0,y,-18.9,92,.5,.75);
  box(outside,snow,0,-1.13,-19.35,91,.38,.74);
  const pw=1.1;
  for(let i=-38;i<=38;i++){
    const x=i*pw,y=5.05-1.19*Math.cos(.535*x+.77);
    const X=x+pw,Y=5.05-1.19*Math.cos(.535*X+.77);
    rod(outside,pine,[x,y,-18.4],[X,Y,-18.4],.055,.055,10);
    ball(outside,light,x,y-.09,-18.34,.144,.179,.144,14);
    sparkle(outside,x,y-.09,-18.1,1.25,0xffc469,.81);
  }
  const flakes=1600,geo=new T.BufferGeometry(),pts=new Float32Array(flakes*3),speeds=new Float32Array(flakes);
  for(let i=0;i<flakes;i++){
    pts.set([rand()*67-33,rand()*19-7,-19.72-rand()*12.1],i*3);
    speeds[i]=.39+rand()*.91;
  }
  geo.setAttribute('position',new T.BufferAttribute(pts,3));geo.setAttribute('speed',new T.BufferAttribute(speeds,1));
  const uni={t:{value:0},pixelScale:{value:1080}};
  const flakesMat=new T.ShaderMaterial({uniforms:uni,transparent:true,depthWrite:false,vertexShader:`
    uniform float t,pixelScale;attribute float speed;varying float strength;
    void main(){vec3 p=position;p.y=mod(p.y+7.-t*speed,19.)-7.;
    p.x+=.34*sin(p.y*.82+speed*3.+t*.46)+t*.16;
    vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;
    gl_PointSize=clamp(pixelScale*projectionMatrix[1][1]* .065*speed/-v.z,1.,48.);
    strength=.41+.28*speed;}`,fragmentShader:`varying float strength;
    void main(){float a=1.-smoothstep(.19,.5,length(gl_PointCoord-.5));gl_FragColor=vec4(4.6,4.95,5.15,a*strength);}`});
  outside.add(new T.Points(geo,flakesMat));
  outside.traverse(q=>{q.castShadow=false;q.receiveShadow=false});
  return (f,H,axis=1.5)=>{outside.rotation.y=-angle(axis);uni.t.value=f/60;uni.pixelScale.value=H};
}
