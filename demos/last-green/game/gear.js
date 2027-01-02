(function(G,T){
'use strict';
const {cos,sin,PI,abs,max,min}=Math;
const v=(x,y,z)=>new T.Vector3(x,y,z);
function makeEquipment(scene,sf,low){
 const {mat,add,uniforms:U}=sf;
 const sphere=new T.SphereGeometry(G.BALL,low?36:68,low?23:46);
 const ball=add(sphere,mat(null,`
   varying vec3 posW,normW;varying vec2 coord;
   void main(){
     vec3 E=normalize(cameraPosition-posW),N=normalize(normW);
     vec3 Tn=normalize(dFdx(posW)+vec3(1e-10)),Bn=normalize(dFdy(posW)+vec3(1e-10));
     float lat=coord.y*17.,k=floor(lat);
     float n=max(3.,floor(sin(PI*(k+.5)/17.)*34.+.5));
     vec2 cell=vec2(fract(coord.x*n+mod(k,2.)*.5)-.5,fract(lat)-.5);
     float rr=dot(cell,cell),a=length(cell);
     float cavity=1.-smoothstep(.085,.213,rr);
     float lod=smoothstep(.57,2.,1./max(.001,fwidth(lat)));
     float h=.012*lod*cavity;
     vec3 nn=normalize(N-(dFdx(h)*Tn+dFdy(h)*Bn)*16.);
     float d=dot(nn,sun),nv=max(0.,dot(N,E));
     vec3 lower=mix(vec3(.48,.62,.605),vec3(.633,.708,.77),smoothstep(.011,.09,posW.y-2.45));
     if(posW.y>59.9&&posW.z>-.2)lower=vec3(.62,.67,.47);
     vec3 rgb=mix(lower,vec3(.937,.973,1.),smoothstep(-.97,.35,nn.y));
     rgb*=.86+.194*d+.084*smoothstep(-.15,.85,d);
     rgb=mix(rgb,vec3(1.,.992,.932),.61*smoothstep(.02,.58,d));
     float lines=1.-smoothstep(.005,.009,abs(abs(coord.y-.5)-.014));
     float arrow=1.-smoothstep(.002,.006,abs(coord.y-.5));
     float segment=1.-smoothstep(.084,.10,abs(coord.x-.262));
     rgb=mix(rgb,vec3(.059,.174,.163),lines*segment*.96);
     rgb=mix(rgb,vec3(.911,.533,.202),arrow*segment);
     rgb+=.164*pow(max(0.,dot(reflect(-E,nn),sun)),49.);
     rgb*=1.-.084*lod*cavity;
     rgb*=.69+.31*smoothstep(.0,.48,nv);
     gl_FragColor=vec4(clamp(rgb,0.,1.),1.);
   }`));
 const tee=new T.Group();scene.add(tee);tee.position.y=G.TEE;
 const birch=new T.MeshStandardMaterial({color:0xefcf9b,roughness:.7});
 const stem=add(new T.CylinderGeometry(.0037,.002,.013,12),birch,tee);stem.position.y=.006;
 const saddle=add(new T.CylinderGeometry(.0092,.0038,.006,22),birch,tee);saddle.position.y=.0152;
 const club=new T.Group(),head=new T.Group();
 scene.add(club);club.add(head);club.position.set(0,G.TEE,0);
 const steel=mat(null,`
   varying vec3 posW,normW;varying vec2 coord;
   void main(){
    vec3 n=normalize(normW),E=normalize(cameraPosition-posW);
    vec3 dir=reflect(-E,n);
    float h=dir.y+.08*sin(dir.x*6.4+dir.z);
    vec3 c=mix(vec3(.11,.148,.123),vec3(.462,.505,.379),smoothstep(-.95,-.2,h));
    c=mix(c,vec3(.048,.116,.127),smoothstep(-.18,-.045,h));
    c=mix(c,vec3(.929,.952,.985),smoothstep(-.02,.049,h));
    c=mix(c,clouds(dir)*vec3(.81,.856,.913),smoothstep(.056,.297,h));
    float abrasion=texture2D(grain,vec2(posW.x*9.,posW.y*84.)).x;
    c+=vec3(.9,.89,.73)*(.13+.74*pow(max(dot(dir,sun),.0),39.));
    c*=.98+.07*abrasion;
    c=mix(c,vec3(.97,.994,1.),.26*pow(1.-sat(dot(n,E)),4.));
    gl_FragColor=vec4(c,1.);
   }`);
 const carbon=new T.MeshStandardMaterial({color:0x172623,roughness:.54,metalness:.27});
 const warm=new T.MeshStandardMaterial({color:0xe9a551,roughness:.38,metalness:.33});
 const ivory=new T.MeshStandardMaterial({color:0xe9e6d9,roughness:.79});
 function ironShape(points,depth,bevel,material,z){
   const outline=new T.Shape();
   points.forEach(([x,y],i)=>{if(i===0)outline.moveTo(x,y);else outline.lineTo(x,y)});outline.closePath();
   const g=new T.ExtrudeGeometry(outline,{steps:1,depth,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:4});
   const m=add(g,material,head);m.position.z=z;return m;
 }
 const face=[[-.055,.006],[-.05,-.005],[-.041,-.009],[.034,-.009],[.046,-.003],[.049,.011],[.034,.021],[-.032,.04],[-.048,.038],[-.055,.028]];
 ironShape(face,.009,.0028,steel,-.008);
 ironShape([[-.05,.003],[-.04,-.003],[.031,-.003],[.04,.002],[.038,.012],[-.036,.032],[-.048,.027]],.005,.0013,carbon,.0023);
 ironShape([[-.048,.001],[-.031,-.006],[.031,-.006],[.04,.001],[.039,.005],[-.046,.012]],.008,.0016,steel,.008);
 ironShape([[-.041,.014],[.028,.008],[.033,.010],[-.041,.018]],.002,.00051,warm,.0083);
 const pole=(parent,a,b,r0,r1,material)=>{
   const delta=b.clone().sub(a),obj=add(new T.CylinderGeometry(r1,r0,delta.length(),18),material,parent);
   obj.position.copy(a).lerp(b,.5);obj.quaternion.setFromUnitVectors(v(0,1,0),delta.normalize());return obj;
 };
 const sh=(t)=>v(.041+t*.52,.010+t*.825,.003+t*.24);
 for(const [a,b,r0,r1,m] of [[0,.057,.009,.008,steel],[.057,.072,.008,.0062,carbon],[.072,.078,.0064,.006,warm],[.078,.79,.005,.0064,steel],[.79,.815,.009,.009,warm],[.815,1.08,.011,.014,carbon]])pole(head,sh(a),sh(b),r0,r1,m);
 for(let i=0;i<24;i++)pole(head,sh(.826+i*.01),sh(.828+i*.01),.0114+i*.00013,.0114+i*.00013,i%7?carbon:ivory);
 // A fitted glove curls around the shaft. The grip stays above the ball at address.
 const grip=new T.Group();head.add(grip);grip.position.copy(sh(.917));grip.quaternion.setFromUnitVectors(v(0,1,0),sh(1).sub(sh(0)).normalize());
 function part(px,py,pz,x,y,z,material,turn=0){
   const m=add(new T.SphereGeometry(1,20,13),material,grip);m.position.set(px,py,pz);m.scale.set(x,y,z);m.rotation.z=turn;
 }
 part(.031,0,.001,.025,.054,.036,ivory);
 for(let j=0;j<4;j++){
   let f=.033-.021*j;
   part(.014,f,.023,.027,.011,.012,ivory,.21);
   part(-.011,f-.004,.013,.012,.011,.019,ivory);
   part(-.012,f-.003,-.009,.010,.0095,.014,ivory);
 }
 part(.005,.018,-.024,.012,.039,.012,ivory,.57);
 part(.057,.025,0,.024,.044,.038,ivory,-.69);
 part(.062,.025,0,.018,.036,.034,carbon,-.69);
 // Ballistic droplets, blade flecks and the small puff of grass at first impact.
 const rand=G.seedRandom(309);
 function burst(n,water){
   const shape=new T.BufferGeometry(),a=[],color=[];
   for(let i=0;i<n;i++){
     let angle=rand()*2*PI,speed=(water?.4:.06)+rand()*(water?1.57:1.04);
     a.push(sin(angle)*speed,(water?.92:.43)+rand()*(water?2.45:1.08),cos(angle)*speed);
     color.push(.65+.35*rand(),.73+.26*rand(),.41+rand()*.57);
   }
   shape.setAttribute('position',new T.Float32BufferAttribute(a,3));
   shape.setAttribute('tint',new T.Float32BufferAttribute(color,3));
   const u={life:{value:0},origin:{value:v(0,0,0)},isWater:{value:water?1:0},pixels:{value:720}};
   const m=mat(`
    uniform float life,isWater,pixels;uniform vec3 origin;attribute vec3 tint;varying vec3 col;varying float alpha;
    void main(){
     vec3 p=origin+position*life;p.y-=4.905*life*life;
     col=mix(vec3(.57,.74,.15)*tint,vec3(.843,.953,1.)*(.46+.47*tint.z),isWater);
     alpha=smoothstep(-.024,.094,p.y-origin.y)*(1.-smoothstep(.26,.7,life));
     vec4 mv=viewMatrix*vec4(p,1.);
     gl_PointSize=clamp(pixels*mix(.0032,.014,isWater)*tint.z/max(.1,-mv.z),1.,13.);
     gl_Position=projectionMatrix*mv;
    }`,`
      varying vec3 col;varying float alpha;
      void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(col,alpha*(1.-smoothstep(.22,.51,d)));}
    `,u,{transparent:true,depthWrite:false,blending:T.NormalBlending});
   const drops=new T.Points(shape,m);scene.add(drops);drops.frustumCulled=false;
   return (age,x,y,z,h)=>{drops.visible=age>=0&&age<.76;if(drops.visible){u.life.value=age;u.origin.value.set(x,y,z);u.pixels.value=h}};
 }
 const splash=burst(low?98:280,true),chips=burst(28,false),turf=burst(23,false);
 // The crown rises from the water contact and folds back into the expanding ring.
 const crown=add(new T.PlaneGeometry(1,1,low?42:90,7),mat(`
  varying vec2 uv0;varying float gleam;
  void main(){
    float theta=uv.x*2.*PI;
    vec2 dir=vec2(cos(theta),sin(theta));
    float v=uv.y;
    float height=noise(dir*12.+2.4)*.66+.16+.089*sin(13.*theta);
    float rad=.026+sqrt(max(.0,splash))*(.27+.19*v+.086*sin(theta*5.+1.)*v+.095*sin(theta*11.-.5));
    vec3 p=vec3(ballPos.x+dir.x*rad,0.,ballPos.z+dir.y*rad);
    float level=waveY(p.xz*vec2(1.,-1.));
    p.y=level-.028+v*height*max(.0,4.23*splash-8.42*splash*splash);
    uv0=uv;gleam=.65-.28*dir.x;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,`
   varying vec2 uv0;varying float gleam;
   void main(){
     float lacy=fractal(uv0*vec2(48.,6.)+1.6*splash);
     float fade=(1.-smoothstep(.225,.52,splash))*smoothstep(.0,.032,splash);
     float margin=1.-smoothstep(.79,.995,uv0.y);
     float a=fade*margin*smoothstep(.30,.73,lacy+.16*uv0.y);
     vec3 foam=mix(vec3(.149,.506,.568),vec3(.99,.997,.96),sat(.23+gleam*lacy+uv0.y*.38));
     gl_FragColor=vec4(foam,.92*a);
   }
  `,{},{transparent:true,side:T.DoubleSide,depthWrite:false}));
 crown.frustumCulled=false;
 function update(c,s,b,height,aspect){
   crown.visible=c.state==='water'&&c.time-c.finish<.52;
   ball.position.set(b.x,b.y,-b.z);
   ball.visible=c.state!=='water';
   ball.rotation.order='YXZ';
   ball.rotation.set(b.rev,(c.stroke?.aim||s.aim)*-1+.15,b.rev*(c.stroke?.face||0)*.023+.058);
   const elapsed=c.stroke?c.age:0,turn=c.stroke?c.stroke.aim:s.aim;
   club.rotation.y=-turn;
   const pull=s.draw,stationary=c.stroke?0:1,launch=min(.17,elapsed);
   const room=G.smooth(.42,1.14,aspect);
   head.position.set(.012*stationary+(.042+.126*room)*pull*pull-.43*launch,.017+.153*pull*pull+15.*launch*launch,.030+.040*stationary+(.116+.068*room)*pull-9.1*launch);
   head.rotation.set(.16-.73*pull+launch*5.7,-pull*.45-launch*5.3+(.069*s.face),-.08-.27*pull);
   club.visible=elapsed<.18;tee.visible=elapsed<.32;
   head.updateWorldMatrix(true,false);U.headPos.value.setFromMatrixPosition(head.matrixWorld);
   if(!club.visible)U.headPos.value.set(70,0,70);
   chips(c.stroke?elapsed:-1,0,60.009,0,height);
   let a=c.landing;turf(a?c.time-a.time:-1,a?.x||0,a?G.height(a.x,a.z):0,-(a?.z||0),height);
   splash(c.state==='water'?c.time-c.finish:-1,b.x,b.y,-b.z,height);
 }
 return {update};
}
G.makeEquipment=makeEquipment;
})(Green,THREE);
