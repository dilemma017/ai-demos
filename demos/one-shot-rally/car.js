// Hand-built Varg 17. Local +Z points through the grille.
const scene=new THREE.Scene(),car=new THREE.Group(),body=new THREE.Group(),axles=[];
scene.add(car);car.add(body);
const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
renderer.setSize(W,H,false);renderer.setClearColor(0,0);renderer.outputColorSpace=THREE.SRGBColorSpace;
scene.add(new THREE.HemisphereLight(0xfff0de,0x8296ae,1.65));
const sun=new THREE.DirectionalLight(0xffdab3,2.8);sun.position.set(-5,8,4);scene.add(sun);
const rim=new THREE.DirectionalLight(0xaccfe8,1.4);rim.position.set(3,3,-4);scene.add(rim);
const mat=(color,roughness=.65)=>new THREE.MeshStandardMaterial({color,roughness,metalness:.10});
const red=mat(0xac312d),lightRed=mat(0xcf4935),darkRed=mat(0x762f31),rubber=mat(0x182028),rimMat=mat(0xc8bc9c),steel=mat(0x68757e),trim=mat(0x27323a),glass=mat(0x344c5c,.28),ivory=mat(0xe4dab9);
function mesh(parent,geo,m,x=0,y=0,z=0){const obj=new THREE.Mesh(geo,m);obj.position.set(x,y,z);parent.add(obj);return obj}
function box(parent,x,y,z,w,h,d,m){return mesh(parent,new THREE.BoxGeometry(w,h,d),m,x,y,z)}
function panel(points,m,parent=body){const xyz=[];for(let i=1;i<points.length-1;i++)xyz.push(...points[0],...points[i],...points[i+1]);const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));geo.computeVertexNormals();m.side=THREE.DoubleSide;return mesh(parent,geo,m)}
function rod(parent,a,b,r,m){const A=v3(...a),B=v3(...b),o=mesh(parent,new THREE.CylinderGeometry(r,r,A.distanceTo(B),7),m);o.position.copy(A).lerp(B,.5);o.quaternion.setFromUnitVectors(v3(0,1,0),B.sub(A).normalize());return o}
function profile(){
 const s=new THREE.Shape();s.moveTo(-1.9,.45);s.lineTo(-1.9,.96);s.lineTo(-1.67,1.11);s.lineTo(-.87,1.12);s.lineTo(.9,1.08);s.lineTo(1.82,.94);s.lineTo(1.92,.82);s.lineTo(1.91,.45);
 for(const z of [1.18,-1.19]){s.lineTo(z+.48,.45);for(let i=0;i<=16;i++){const a=i/16*PI;s.lineTo(z+Math.cos(a)*.48,.41+Math.sin(a)*.48)}}s.closePath();
 const geo=new THREE.ExtrudeGeometry(s,{depth:1.55,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.034,bevelThickness:.045});geo.translate(0,0,-.775);geo.rotateY(-PI/2);mesh(body,geo,red);
}
profile();
box(body,0,.54,0,1.54,.23,3.8,trim);
const sections=[[-1.42,.755,1.09],[-.97,.666,1.61],[.30,.636,1.65],[.97,.758,1.075]];
function side(s,i){const [z,w,y]=sections[i];return [s*w,y,z]}
for(let i=0;i<3;i++)panel([side(-1,i),side(1,i),side(1,i+1),side(-1,i+1)],i===1?lightRed:glass);
for(const s of [-1,1]){
 panel([side(s,0),side(s,1),side(s,2),side(s,3)],glass);
 for(const [a,b] of [[0,1],[1,2],[2,3],[3,0]])rod(body,side(s,a),side(s,b),a===3?.038:.043,a===3?trim:red);
 rod(body,[s*.753,1.09,-.46],[s*.655,1.62,-.51],.037,trim);
 rod(body,[s*.752,1.09,-1.04],[s*.666,1.59,-.84],.023,trim);
 // Reflected blue ridge on each side window.
 panel([[s*.735,1.23,.58],[s*.685,1.47,.38],[s*.676,1.51,.02],[s*.714,1.33,.25]],mat(0x65818d));
 box(body,s*.833,.52,0,.07,.092,1.48,darkRed);
 for(const z of [-1.19,1.18]){for(let j=0;j<12;j++){const a=j/12*PI,b=(j+1)/12*PI;
 const pt=(ang,rr)=>[s*.836,.405+Math.sin(ang)*rr,z+Math.cos(ang)*rr];
 panel([pt(a,.491),pt(b,.491),pt(b,.412),pt(a,.412)],trim)}}
 const x=s*.834;
 panel([[x,.59,-.69],[x,.59,-.38],[x,1.04,.22],[x,1.05,-.10]],ivory);
 panel([[x,.60,-.81],[x,.60,-.74],[x,1.05,-.14],[x,1.05,-.21]],mat(0xe4a25a));
 box(body,s*.843,1.005,-.32,.022,.035,.15,trim);rod(body,[s*.81,1.06,.65],[s*.95,1.14,.65],.026,trim);
 box(body,s*.983,1.15,.66,.17,.12,.19,darkRed);
 box(body,s*.79,.35,-1.65,.17,.29,.036,rubber);
}
const windshield=(u,v)=>[u*(.758-.122*v),1.078+.575*v,.975-.675*v];
panel([windshield(-.96,.14),windshield(-.82,.3),windshield(-.24,.8),windshield(-.43,.88)],mat(0x62808b));
panel([windshield(-.98,.85),windshield(.98,.85),windshield(.98,.99),windshield(-.98,.99)],ivory);
rod(body,windshield(-.68,.04),windshield(-.15,.22),.013,trim);rod(body,windshield(.05,.04),windshield(.64,.22),.013,trim);
rod(body,[.14,1.63,-.79],[.16,2.05,-.98],.009,trim);
box(body,0,1.13,-1.63,1.77,.075,.22,darkRed);
box(body,0,.438,1.92,1.78,.125,.18,trim);box(body,0,.45,-1.94,1.74,.15,.13,trim);
box(body,0,.738,1.918,1.58,.266,.045,trim);
for(let j=0;j<5;j++)box(body,0,.644+j*.039,1.949,.75,.012,.017,steel);
const lamp=new THREE.MeshBasicMaterial({color:0xffe5a1}),amber=new THREE.MeshBasicMaterial({color:0xffa750});
for(const s of [-1,1]){
 box(body,s*.57,.79,1.952,.35,.155,.040,lamp);
 for(let j=0;j<4;j++)box(body,s*.57+(j-1.5)*.069,.79,1.976,.009,.15,.01,rimMat);
 box(body,s*.777,.755,1.941,.07,.130,.042,amber);
 box(body,s*.61,.84,-1.92,.39,.145,.05,mat(0x9f2525));
 box(body,s*.55,.447,2.014,.1,.041,.013,amber);
}
for(const s of [-1,1]){const pt=(z,x,y)=>[s*x,y,z];
 panel([pt(1.69,.55,.972),pt(1.69,.63,.974),pt(1.01,.54,1.087),pt(1.01,.42,1.089)],ivory)}
// Graphic pieces are built once at print resolution.
function printPlate(text,bg,ink){const c=sheet(256,160),g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,256,160);
 g.fillStyle=ink;g.font='italic 900 133px Arial';g.textAlign='center';g.fillText(text,123,128);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide})}
for(const s of [-1,1]){const num=mesh(body,new THREE.PlaneGeometry(.53,.34),printPlate('17','#ebdfb9','#293337'),s*.841,.835,.26);num.rotation.y=s*PI/2}
function spinningRim(side){
 // Average the spoke mask over the shutter angle. The polished lip and hub stay sharp.
 const c=sheet(192,192),g=c.getContext('2d'),im=g.createImageData(192,192),span=.80;
 for(let y=0;y<192;y++)for(let x=0;x<192;x++){
  const u=(x-95.5)/95.5,v=(y-95.5)/95.5,r=Math.hypot(u,v),phi=Math.atan2(v,u);
  let bronze=0;
  for(let i=0;i<24;i++){
   const angle=phi+(i/23-.5)*span;
   const mask=Math.cos(8*(angle+.24*r));
   bronze+=Math.max(0,Math.min(1,(mask-.25)*6))/24;
  }
  const lip=Math.exp(-((r-.91)**2)/.0011),lathe=3*Math.cos(r*112);
  let k=(y*192+x)*4;
  for(const [ch,dark,hi] of [[0,49,222],[1,46,184],[2,43,122]])im.data[k+ch]=dark+(hi-dark)*bronze+lip*57+lathe;
  im.data[k+3]=r<=1?255:0;
 }
 g.putImageData(im,0,0);const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
 const face=new THREE.Mesh(new THREE.CircleGeometry(.253,64),new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide}));
 face.rotation.y=side*PI/2;face.position.x=side*.172;return face;
}
function disk(parent,r,th,m,x){const o=mesh(parent,new THREE.CylinderGeometry(r,r,th,32),m,x,0,0);o.rotation.z=PI/2;return o}
for(const z of [-1.19,1.18])for(const s of [-1,1]){
 const hub=new THREE.Group();car.add(hub);hub.position.set(s*.83,.402,z);const roll=new THREE.Group();hub.add(roll);
 disk(roll,.398,.224,rubber,0);disk(roll,.266,.026,rimMat,s*.12);disk(roll,.204,.03,trim,s*.134);
 for(let j=0;j<8;j++){const a=j/8*2*PI,o=box(roll,s*.151,Math.sin(a)*.137,Math.cos(a)*.137,.025,.048,.155,rimMat);o.rotation.x=-a}
 roll.add(spinningRim(s));disk(roll,.085,.035,steel,s*.183);axles.push({hub,roll,z,s});
}
// Printed glass makes the driver, diagonal cage and reflected treeline legible at the apex.
function printedSurface(points,painter,width=640,height=256){
 const tex=sheet(width,height),g=tex.getContext('2d');painter(g,width,height);
 const map=new THREE.CanvasTexture(tex);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
 const geo=new THREE.BufferGeometry();const flat=[];for(const i of [0,1,2,0,2,3])flat.push(...points[i]);
 geo.setAttribute('position',new THREE.Float32BufferAttribute(flat,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,0,1,1,0,1],2));
 geo.computeVertexNormals();return mesh(body,geo,new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide}));
}
printedSurface([windshield(1,.02),windshield(-1,.02),windshield(-1,.985),windshield(1,.985)].map(p=>[p[0],p[1]+.006,p[2]+.024]),(g,w,h)=>{
 g.fillStyle=grad(g,0,h,[[0,'#8faaa9'],[.46,'#586e75'],[.47,'#465f68'],[1,'#243a45']]);g.fillRect(0,0,w,h);
 poly(g,[[16,229],[211,91],[221,93],[51,236]],'#a1a99c77');poly(g,[[580,234],[437,87],[445,84],[602,232]],'#a1a99c66');
 for(const [x,y,size] of [[420,153,41],[171,164,34]]){
  ellipse(g,x,y+67,size*1.52,size*1.59,'#28343a');
  for(const sign of [-1,1])line(g,[[x+sign*size*.8,y+34],[x+sign*size*.55,y+89]],'#9c5e47',8);
  ellipse(g,x,y,size,size*1.09,'#41535b');ellipse(g,x-2,y-2,size*.94,size,'#c7c7b9');
  poly(g,[[x-size*.95,y-7],[x-size*.43,y-15],[x+size*.81,y-13],[x+size*.92,y+4],[x+size*.44,y+10],[x-size*.73,y+8]],'#182d36');
  line(g,[[x-size*.61,y-8],[x+size*.56,y-11]],'#809a9d',3);
  poly(g,[[x-size*.84,y+13],[x-size*.33,y+21],[x+size*.49,y+17],[x+size*.32,y+30],[x-size*.55,y+26]],'#71818a');
  ellipse(g,x+size*.88,y+5,size*.13,size*.23,'#68808a');
 }
 g.strokeStyle='#1f2c32';g.lineWidth=7;g.beginPath();g.ellipse(175,223,40,28,0,Math.PI,2*Math.PI);g.stroke();
 for(let j=0;j<20;j++){const x=j*34;poly(g,[[x,119],[x+12,81+12*Math.sin(j*3)],[x+27,123]],'#c5d5cd14')}
 g.fillStyle='#ded3b6';g.fillRect(0,0,w,40);g.fillStyle='#393f40';g.textAlign='center';g.font='bold 27px Arial';g.save();g.translate(w,0);g.scale(-1,1);g.fillText('V A R G   /   S P O R T',w/2,30);g.restore();
});
printedSurface([[-.835,.616,-.43],[-.835,.616,-.76],[-.835,.766,-.76],[-.835,.766,-.43]],(g,w,h)=>{g.fillStyle='#883932';g.fillRect(0,0,w,h);g.fillStyle='#e7d4ad';g.font='bold 153px Arial';g.translate(w,0);g.scale(-1,1);g.fillText('VARG',33,176)});
printedSurface([[.31,.545,2.025],[-.31,.545,2.025],[-.31,.68,2.025],[.31,.68,2.025]],(g,w,h)=>{g.fillStyle='#ddd7c1';g.fillRect(0,0,w,h);g.fillStyle='#27373e';g.font='bold 132px Consolas';g.textAlign='center';g.translate(w,0);g.scale(-1,1);g.fillText('KAL 017',w/2,177)});
for(const s of [-1,1]){
 const z=1.99,x=s*.38,y=.576;const shell=mesh(body,new THREE.CylinderGeometry(.108,.113,.09,32),trim,x,y,z);shell.rotation.x=PI/2;
 const lens=mesh(body,new THREE.CylinderGeometry(.089,.089,.014,32),lamp,x,y,z+.055);lens.rotation.x=PI/2;
 for(let j=-2;j<=2;j++)box(body,x+j*.027,y,z+.064,.007,.12,.012,rimMat);
 // Pressed hood vents and snow caked along the lower sill.
 for(let k=0;k<4;k++){let zz=1.09+k*.057;let slot=box(body,s*.45,1.105-k*.008,zz,.21,.012,.021,trim);slot.rotation.x=.13}
 const rr=random(s+219);for(let i=0;i<29;i++){let zz=rr()*1.12-.56;box(body,s*.859,.505+rr()*.08,zz,.009,.006+rr()*.018,.008+rr()*.03,steel)}
}
// All dimensions are metres. Integrate the speed profile before sampling the arc-length map.
const apexTime=4.2,entryVelocity=224/3.6,cornerVelocity=22,brakeStart=.72,brakeEnd=4.23;
const apexDistance=path3.getLengths(4200)[2100],roadLength=path3.getLength();
function metres(t){
 const b=clamp(t-brakeStart,0,brakeEnd-brakeStart),after=Math.max(0,t-brakeEnd);
 return entryVelocity*Math.min(t,brakeStart)+entryVelocity*b+.5*(cornerVelocity-entryVelocity)*b*b/(brakeEnd-brakeStart)+cornerVelocity*after+1.15*Math.min(after,3)**2+6.9*Math.max(0,after-3);
}
function motion(t){
 const d=clamp(apexDistance+metres(t)-metres(apexTime),0,roadLength);
 const u=path3.getUtoTmapping(d/roadLength),p=roadPoint(u),tan=path3.getTangent(u);
 const drift=bell(t,apexTime+.025,.30),yaw=Math.atan2(tan.x,tan.z)-.27*drift+.085*bell(t,apexTime+.46,.17);
 return {p,yaw,u,drift,d};
}
// Two timing beams 10 m apart, both upstream of the braking point.
const trapTime=.58,trapIn=trapTime-10/entryVelocity;
const gateKmh=Math.round((motion(trapTime).d-motion(trapIn).d)*3.6/(trapTime-trapIn));
function contact(m,s,z){return v3(s*.835,0,z).applyAxisAngle(v3(0,1,0),m.yaw).add(m.p)}
function pose(t){
 const load=bell(t,4.19,.25),braking=bell(t,4.06,.27),rebound=bell(t,4.48,.14);
 const m=motion(t);car.position.copy(m.p);car.rotation.y=m.yaw;
 body.position.y=-.062*load+.018*rebound+.006*Math.sin(t*23)*load;
 body.rotation.z=.122*load-.043*rebound;
 body.rotation.x=.072*braking+.018*load-.026*rebound;
 for(const a of axles){
  const steer=.49*bell(t,4.22,.21)-.17*bell(t,4.48,.15);
  a.hub.rotation.y=a.z>0?steer:0;
  const outerFront=a.z>0&&a.s<0?load:0,deflection=.055*outerFront;
  a.hub.scale.set(1+.045*outerFront,1-deflection,1);a.hub.position.y=.402*(1-deflection);
  a.roll.rotation.x=m.d/.398;
 }
 return m;
}
function makeSnow(){
 const rng=random(721),positions=[],velocities=[],props=[],grain=[];
 for(let i=0;i<15000;i++){
 const birth=3.45+rng()*1.55,m=motion(birth),s=rng()>.5?1:-1,z=rng()>.82?1.18:-1.19,p=contact(m,s,z),a=m.yaw;
 const force=.38+m.drift*1.95+bell(birth,4.34,.16)*1.75;
 const lateral=s*(.25+rng()*1.7)*force,back=-(.55+rng()*2.9)*force;
 positions.push(p.x,.07,p.z);
 velocities.push(Math.cos(a)*lateral+Math.sin(a)*back, (.58+rng()*2.15)*force,-Math.sin(a)*lateral+Math.cos(a)*back+bell(birth,4.36,.18)*(3.1+rng()*6.8));
 props.push(birth,.6+rng()*1.55,rng());grain.push(rng());
 }
 const geo=new THREE.BufferGeometry();for(const [name,data,size] of [['position',positions,3],['velocity',velocities,3],['props',props,3],['grain',grain,1]])geo.setAttribute(name,new THREE.Float32BufferAttribute(data,size));
 const uniforms={clock:{value:0},beam:{value:v3(0,0,0)},heading:{value:v3(0,0,1)}};
 const material=new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,vertexShader:`
 uniform float clock; uniform vec3 beam,heading; attribute vec3 velocity,props;attribute float grain;
 varying float opacity, warmth, salt;
 void main(){float age=clock-props.x;float life=clamp(age/props.y,0.,1.);vec3 p=position+velocity*age/(1.+.45*max(age,0.));p.y=max(.025,p.y-1.10*age*age);vec3 delta=p-beam;float dl=length(delta);
 warmth=smoothstep(.70,.97,dot(delta/max(.001,dl),heading))*exp(-dl*.16);
 vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;salt=grain;
 opacity=step(0.,age)*(1.-smoothstep(.42,1.,life))*(.24+.54*grain);
 gl_PointSize=clamp((.015+.095*props.z+life*.33)*1960./max(1.,-mv.z),1.,142.);
 if(age<0.||age>props.y){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;}}
 `,fragmentShader:`varying float opacity,warmth,salt;void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);if(d>1.)discard;float n=sin(q.x*10.+salt*18.)*sin(q.y*13.+salt*16.)*.5+sin(q.y*19.-q.x*6.)*.22;float a=pow(max(0.,1.-d+(.11*n)),2.)*opacity*(.62+.30*n);vec3 col=mix(vec3(.62,.73,.81)+salt*.14,vec3(1.,.82,.54),warmth);gl_FragColor=vec4(col,a);}`});
 const points=new THREE.Points(geo,material);points.frustumCulled=false;scene.add(points);return uniforms;
}
const snow=makeSnow();
// Billboards supply the broad wake. The faster grains above sit in the same air.
function powderWake(){
 const r=random(1904),base=new THREE.PlaneGeometry(1,1),geo=new THREE.InstancedBufferGeometry();
 geo.index=base.index;geo.setAttribute('position',base.attributes.position);geo.setAttribute('uv',base.attributes.uv);
 const emit=[],speed=[],traits=[];for(let i=0;i<880;i++){
  const t=3.73+r()*1.09,m=motion(t),s=r()>.5?1:-1,p=contact(m,s,-1.19),force=.48+m.drift*1.75+bell(t,4.34,.16)*2.1;
  emit.push(p.x,.07,p.z);const sideways=s*(.70+r()*1.5),back=-2.2-r()*2.1;
  speed.push((Math.cos(m.yaw)*sideways+Math.sin(m.yaw)*back)*force,(.65+r()*1.20)*force,(-Math.sin(m.yaw)*sideways+Math.cos(m.yaw)*back)*force+bell(t,4.35,.17)*(3+r()*5.1));
  traits.push(t,.86+r()*1.28,r(),r());
 }
 for(const [k,v,n] of [['birthplace',emit,3],['flow',speed,3],['life',traits,4]])geo.setAttribute(k,new THREE.InstancedBufferAttribute(new Float32Array(v),n));
 const material=new THREE.ShaderMaterial({uniforms:snow,transparent:true,depthWrite:false,vertexShader:`
 uniform float clock;uniform vec3 beam,heading;attribute vec3 birthplace,flow;attribute vec4 life;varying vec2 tile;varying vec3 info;
 void main(){float age=clock-life.x;float u=clamp(age/life.y,0.,1.);vec3 p=birthplace+flow*max(age,0.)/(1.+.27*max(age,0.));p.y=max(.08,p.y-.48*age*age);
 vec3 delta=p-beam;float light=smoothstep(.70,.96,dot(normalize(delta),heading))*exp(-length(delta)*.15);
 vec4 mv=modelViewMatrix*vec4(p,1.);float dim=(.12+u*(1.9+life.z*1.35));mv.xy+=position.xy*vec2(dim*1.48,dim*.76);
 gl_Position=projectionMatrix*mv;if(age<0.||age>life.y)gl_Position=vec4(2.,2.,2.,1.);tile=uv*2.-1.;info=vec3(sin(3.14159*u)*(.24+.44*life.w),light,life.z);}
 `,fragmentShader:`varying vec2 tile;varying vec3 info;
 float hash(vec2 p){return fract(sin(dot(p,vec2(23.1,74.9)))*1728.53);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){vec2 q=tile;float n=noise(q*3.1+info.z*21.)*.7+noise(q*8.+info.z*37.)*.3;float a=1.-smoothstep(.17,.95,length(q)+(.5-n)*.45);if(a<.006)discard;vec3 col=mix(mix(vec3(.48,.60,.69),vec3(.92,.95,.96),smoothstep(-.76,.70,q.y+n*.48)),vec3(1.,.84,.61),info.y);gl_FragColor=vec4(col,info.x*a*(.47+n*.62));}`});
 const cloud=new THREE.Mesh(geo,material);cloud.frustumCulled=false;cloud.renderOrder=1;scene.add(cloud);
}powderWake();