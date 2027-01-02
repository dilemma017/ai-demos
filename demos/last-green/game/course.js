(function(G,T){
'use strict';
const {sin,cos,hypot,PI,max,min,abs,pow}=Math;
const seaLevel=G.TEE, pin=G.FLAG;
const vv=(...v)=>new T.Vector3(...v);
function ground(x,z){return G.height(x,-z)}
function surfaceGeometry(pos,indices,col,aux){
  const g=new T.BufferGeometry();
  const attr=data=>new T.BufferAttribute(data instanceof Float32Array?data:new Float32Array(data),3);
  g.setAttribute('position',attr(pos));
  if(indices)g.setIndex(indices);
  if(col)g.setAttribute('paint',attr(col));
  if(aux)g.setAttribute('extra',attr(aux));
  return g;
}
async function makeCourse(scene,sf,low){
 // Keep input responsive during mesh generation. Only yield at whole batches of vertices.
 let resumed=performance.now();
 const busy=()=>performance.now()-resumed>=6;
 async function pause(){
   if(globalThis.scheduler?.yield)await globalThis.scheduler.yield();
   else await new Promise(resolve=>setTimeout(resolve,0));
   resumed=performance.now();
 }
 const {add,mat,uniforms:U}=sf,rnd=G.seedRandom(9006),r=(a,b)=>a+(b-a)*rnd();
 const shad=`
  float softShadow(vec3 p){
   vec3 dif=p-ballPos;
   float gap=max(.0,-dif.y-.020);
   vec2 v=dif.xz-(dif.y/sun.y)*sun.xz;
   float distanceS=length(v);
   float dark=(1.-smoothstep(.013,.029+gap*.07,distanceS))*exp(-gap*.16);
   dark+=.76*exp(-dot(dif.xz,dif.xz)*2030.-gap*107.);
   dark+=.89*exp(-dot(dif.xz,dif.xz)*9530.-gap*236.);
   dark*=1.-smoothstep(-.019,.001,dif.y);
   vec2 delta=p.xz-vec2(0.,-155.);
   float lean=clamp(dot(delta,-sun.xz)/dot(sun.xz,sun.xz),0.,3.57);
   float pole=length(delta+lean*sun.xz);
   float aa=max(.003,fwidth(pole));
   dark+=.72*(1.-smoothstep(.006-aa,.012+aa+.005*lean,pole));
   if(p.y<5.&&length(delta)<4.5){
     vec2 flapDir=normalize(breeze+vec2(.01,0.))*.81-sun.xz/sun.y*.16;
     vec2 down=sun.xz/sun.y*.61,off=delta+sun.xz/sun.y*2.424;
     float det=flapDir.x*down.y-flapDir.y*down.x;
     float u=(off.x*down.y-off.y*down.x)/(det+.00001);
     float v=(off.y*flapDir.x-off.x*flapDir.y)/(det+.00001)+.075*u*sin(clock*7.-u*8.);
     dark+=.56*smoothstep(.04,.23,abs(det))*(1.-smoothstep(.41,.57,abs(u-.5)))*(1.-smoothstep(.44,.55,abs(v+.21*u-.5)+.19*u));
   }
   vec2 a=p.xz-headPos.xz+(headPos.y-p.y)/sun.y*sun.xz;
   float h=length(vec2(a.x*.5,a.y));
   if(p.y>59.)dark+=(1.-smoothstep(.014,.048,h))*exp(-max(.0,headPos.y-p.y-.032)*10.);
   return 1.-.51*sat(dark)-.19*sat(dark-1.08);
  }
 `;
 const sod=mat(null,`
  varying vec3 posW,normW;
  ${shad}
  void main(){
   vec2 p=posW.xz;
   bool tee=posW.y>50.;
   float d=distance(posW,cameraPosition);
   vec2 local=tee?p:p+vec2(0.,155.);
   float rr=length(local);
   float a=atan(local.y,local.x);
   float cutEdge=.44*sin(3.*a+1.6)+.19*sin(7.*a+.37)+.086*cos(13.*a+.19);
   float fleck=noise(175.*p),blade=noise(630.*p);
   float region=fractal(1.46*p+13.5);
   float cut=tee?smoothstep(.35,.91,abs(p.x)*1.3+max(.0,-p.y-.18)*2.+.19*region):smoothstep(9.75,10.16,rr+.24*region+.74*cutEdge);
   float mowing=sin(p.x*3.1-p.y*.68+.091*p.x*p.x*.16);
   float grainy=noise(53.*p)*.22+noise(86.*p)*.21+fleck*.32+blade*.25;
   vec3 main=mix(vec3(.242,.441,.098),vec3(.604,.772,.314),sat(.26+region*.49+.049*mowing));
   main=mix(main,vec3(.165,.348,.084),cut*.71);
   float stripe=noise(p*vec2(128.,73.)+vec2(fleck,blade)*.5);
   float clippings=texture2D(turfMap,mat2(.84,-.54,.54,.84)*p*1.67).r-.5;
   float tips=texture2D(turfMap,p*2.317+vec2(.24,.57)).r-.5;
   vec3 color=main*(.59+grainy*.49+.12*fractal(12.*p)+.24*stripe);
   color*=1.+turfDetail*(.70*clippings+.31*tips);
   color+=vec3(.029,.031,.009)*smoothstep(.21,.91,region);
   if(!tee)color*=1.-.37*(1.-smoothstep(.054,.070,rr));
   if(tee)color=mix(color,vec3(.141,.332,.076),.16+.38*cut)+.027*smoothstep(-.16,.075,-p.y);
   float shadow=softShadow(posW);
   color=mix(color*vec3(.63,.78,1.05),color,shadow)*shadow;
   if(!tee)color*=.95+.045*smoothstep(-.12,.15,mowing);
   gl_FragColor=vec4(haze(color,d),1.);
  }`,{},{side:T.DoubleSide});
 // The centre is a true opening. The playable rim and the collision boundary coincide.
 const land=[],ix=[],rings=[G.CUP,.060,.074,.1,.15,.25,.35];
 for(let i=1;i<=68;i++)rings.push(.35+(G.RIM-.35)*i/68);
 const n=low?128:224;
 for(const [j,rad] of rings.entries()){
  if(j%8===0&&busy())await pause();
  for(let i=0;i<n;i++){
   const a=i*2*PI/n,r=rad+(G.rim(cos(a),pin-sin(a))-12)*G.smooth(7,12,rad),x=r*cos(a),z=-pin+r*sin(a);land.push(x,ground(x,z)-(j===0?.003:0),z);
   let k=j*n+i,l=j*n+(i+1)%n;if(j)ix.push(k-n,k,l,l,l-n,k-n);
  }
 }
 add(surfaceGeometry(land,ix),sod);
 if(busy())await pause();
 function lip(x){return -.245-.045*sin(3.43*x+.42)+.019*sin(x*17+.19)+.011*cos(x*38)+.073*sin(x*1.7)-.41*G.smooth(.16,.95,abs(x))}
 let top=[],idx=[];
 for(let i=0;i<=180;i++){
   const x=-9+.1*i;top.push(x,60,lip(x),x,60,11);
   const v=i*2;if(i)idx.push(v-2,v-1,v,v,v-1,v+1);
 }
 add(surfaceGeometry(top,idx),sod);
 // The cut lip shades a recessed, off-white liner. Its opening matches the simulation.
 const interior=add(new T.CylinderGeometry(G.CUP,G.CUP-.001,.135,64,1,true),mat(null,`
   varying vec3 posW,normW;
   void main(){
     float d=2.45-posW.y;
     vec2 local=posW.xz+vec2(.0,155.);
     vec3 n=normalize(-normW);
     vec2 uv=vec2(atan(local.x,local.y)*4.5,d*715.);
     float grit=fractal(uv*.81+23.4);
     vec3 earth=mix(vec3(.108,.083,.049),vec3(.409,.337,.207),grit);
     float grass=smoothstep(.01,.019,.019-d+.008*(grit-.45));
     earth=mix(earth,vec3(.21,.341,.084)*(.64+.67*grit),grass);
     float light=.49+.47*max(.0,dot(n,sun))+.043*noise(uv*1.74);
     vec3 liner=vec3(.89,.874,.773)*light*exp(-max(.0,d-.02)*18.);
     liner*=.78+.22*smoothstep(.022,.024,d);
     vec3 colour=mix(earth*(.69+.38*light),liner,smoothstep(.021,.022,d));
     gl_FragColor=vec4(colour,1.);
   }`,{},{side:T.DoubleSide}));
 interior.position.set(0,2.38,-pin);
 const bottom=add(new T.CircleGeometry(G.CUP,44),new T.MeshBasicMaterial({color:0x191f16}));
 bottom.position.set(0,2.326,-pin);bottom.rotation.x=-PI/2;
 const shaftMat=mat(null,`
   varying vec3 posW,normW;
   void main(){
    float h=posW.y-2.45;
    vec3 pale=vec3(.993,.961,.84),dark=vec3(.115,.151,.117);
    vec3 color=mix(dark,pale,step(.30,h));
    if(h>1.3 && h<1.375)color=vec3(.79,.19,.075);
    vec3 n=normalize(normW),eye=normalize(cameraPosition-posW);
    float sunlit=dot(n,sun);
    float glint=pow(max(0.,dot(normalize(vec3(n.x,0.,n.z)),normalize(vec3(eye.x+sun.x,0.,eye.z+sun.z)))),32.);
    color+=vec3(.16,.185,.193)*glint+.067*(1.-abs(dot(n,eye)));
    color*=.74+.26*smoothstep(.0,.034,h);
    gl_FragColor=vec4(haze(color*(.79+.24*sunlit),distance(posW,cameraPosition)),1.);
   }`);
 const pole=add(new T.CylinderGeometry(G.POLE,G.POLE,2.55,20),shaftMat);
 pole.position.set(0,2.45+1.165,-pin);
 const clothGeo=new T.PlaneGeometry(1,1,24,10);
 const flag=add(clothGeo,mat(`
   varying vec2 coord;varying vec3 pw;
   uniform float farScale;
   void main(){
    coord=uv;
    float u=uv.x,v=uv.y;vec2 side=normalize(breeze+vec2(.02,.001));
    float wind=sat(length(breeze)*.165);
    float flap=sin(u*8.4-clock*(4.75+wind*3.)+v*1.36);
    float tail=sin(u*15.-clock*7.7+v*.65)*.038;
    vec2 shift=side*(.015+u*(.65+.257*wind))+vec2(side.y,-side.x)*(flap*.131+tail)*u;
    float h=(v-1.)*.61*(1.-.38*u)-.23*u*(1.-wind)-u*.115+u*.049*flap;
    pw=vec3(shift.x,h,shift.y)*farScale+vec3(0.,4.875,-155.);
    gl_Position=projectionMatrix*viewMatrix*vec4(pw,1.);
   }
  `,`
   varying vec2 coord; varying vec3 pw;
   void main(){
     vec3 norm=normalize(cross(dFdx(pw),dFdy(pw)));
     float f=abs(dot(norm,sun));
     vec3 color=mix(vec3(.78,.013,.018),vec3(1.,.191,.061),.53+.47*f);
     color+=vec3(.055,.058,.031)*smoothstep(.97,.982,coord.y);
     if(coord.x<.025)color=vec3(.976,.897,.677);
     gl_FragColor=vec4(haze(color,distance(pw,cameraPosition)),1.);
   }
  `,{farScale:{value:1}},{side:T.DoubleSide}));
 flag.frustumCulled=false;
 // A surface of triangular blades. Tips lean in the same gusts as the projectile.
 const bladeMat=mat(`
  attribute vec3 paint;attribute vec3 extra;
  varying vec3 tone;varying vec3 pw;
  void main(){
   vec3 p=position;
   vec2 w=p.y>50.?gust:breeze;
   float g=sin(clock*3.8-.64*p.x+2.35*p.z+extra.z*.87)+.46*sin(8.35*clock+p.x*4.+extra.z);
   float sway=extra.x*extra.x*extra.y*(.061+.022*g);
   p.xz+=w*sway;
   p.y-=length(w)*sway*.145;
   pw=p;tone=paint*((extra.y<.014?.85:.57)+.45*extra.x+.085*extra.x*g);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,`
   varying vec3 pw,tone;
   ${shad}
   void main(){
    float k=softShadow(pw);
    float vein=.96+.11*noise(vec2(pw.x*107.,pw.y*32.)+pw.z*144.);
    gl_FragColor=vec4(tone*vein*k*mix(vec3(.64,.77,1.07),vec3(1.),k),1.);
   }`,{},{side:T.DoubleSide});
 const bladePatch=async(count,isTee)=>{
  const p=new Float32Array(count*9),tone=new Float32Array(count*9),attrs=new Float32Array(count*9);
  let at=0;
  for(let i=0;i<count;i++){
    if(i%2048===0&&busy())await pause();
    let x,z,base,rough,h;
    if(isTee){
      x=r(-1.35,1.35);z=r(-.69,.55);
      if(rnd()<.54){x*=.56;z*=.70}
      if(z<lip(x))continue;
      base=60;
      rough=G.smooth(.33,.96,abs(x)*1.06+max(0,.14-z)*.34)+.42*G.smooth(.089,0,z-lip(x));
      h=(.005+rough*rough*.063)*r(.47,1.46);
      if(abs(x)<.14&&abs(z)<.18)h*=.61;
    }else{
      const angle=r(-PI,PI),limit=G.rim(cos(angle),pin-sin(angle));
      const rad=i%5===0?r(.06,1.2):i%2===0?r(limit-.13,limit):r(10.12,limit);
      x=cos(angle)*rad;z=sin(angle)*rad-pin;base=ground(x,z);
      rough=rad<8?0:G.smooth(limit-.83,limit,rad)*.64;
      h=(.003+rough*.048)*r(.46,1.35);
    }
    const a=PI*2*rnd(),width=min(.0036,.00083+h*.023),wx=cos(a)*width,wz=sin(a)*width;
    const dx=h*r(-.34,.34),dz=h*r(-.3,.33);
    const tint=.69+.39*rnd()+.084*sin(31*x-11*z)+.045*cos(32*z);
    const green=mixGrass(rough,tint,rnd());
    let phase=sin(14*x)+sin(18*z)+rnd()*.46;
    p[at]=x-wx;p[at+1]=base-.0008;p[at+2]=z-wz;
    p[at+3]=x+wx;p[at+4]=base-.0008;p[at+5]=z+wz;
    p[at+6]=x+dx;p[at+7]=base+h;p[at+8]=z+dz;
    for(let j=0;j<3;j++){
      tone[at]=green[0];tone[at+1]=green[1];tone[at+2]=green[2];
      attrs[at]=j===2?1:0;attrs[at+1]=h;attrs[at+2]=phase;at+=3;
    }
  }
  return add(surfaceGeometry(p.subarray(0,at),null,tone.subarray(0,at),attrs.subarray(0,at)),bladeMat);
 };
 function mixGrass(rough,tint,v){
  return [(.31+.32*v-.12*rough)*tint,(.52+.198*v-.067*rough)*tint,(.111+.099*v-.032*rough)*tint];
 }
 const blades=await bladePatch(low?13300:48200,true),fringe=await bladePatch(low?7100:28800,false);
 if(busy())await pause();
 // Eroded coastal strata, with separate undercut at water level and scattered stacks.
 const stone=mat(`
  attribute vec3 paint;varying vec3 pw,col,vn;
  void main(){pw=position;col=paint;vn=normal;gl_Position=projectionMatrix*viewMatrix*vec4(pw,1.);}
 `,`
  varying vec3 pw,col,vn;
  void main(){
   vec3 face=normalize(cross(dFdx(pw),dFdy(pw)));
   vec3 norm=normalize(mix(face,normalize(vn)*sign(dot(vn,face)),.68));
   vec3 weights=pow(abs(norm),vec3(3.))+vec3(.001);
   weights/=weights.x+weights.y+weights.z;
   vec2 x=pw.zy*.27,y=pw.xz*.25,z=pw.xy*.27;
   vec3 rock=texture2D(rockMap,x).rgb*weights.x+texture2D(rockMap,y).rgb*weights.y+texture2D(rockMap,z).rgb*weights.z;
   vec3 bump=texture2D(bumpMapRaw,x).rgb*weights.x+texture2D(bumpMapRaw,y).rgb*weights.y+texture2D(bumpMapRaw,z).rgb*weights.z;
   vec3 n=normalize(norm+vec3(bump.xy-.5,.2*(bump.z-1.))*.9*reveal);
   float lum=dot(rock,vec3(.34,.48,.18));
   float wet=smoothstep(.04,1.05,pw.y+.17*noise(pw.xz*4.));
   vec2 rockUV=vec2(pw.x+.45*pw.z,pw.y*1.93+.079*pw.x+.023*pw.z);
   float layers=.69+.31*fractal(rockUV*.89)+.19*fractal(rockUV*.36+17.);
   vec3 paint=col*mix(vec3(.84),(.37+rock*1.89+lum*.22)*layers,reveal);
   float l=max(.0,dot(n,sun));
   float barnacle=1.-smoothstep(.055,.21,abs(pw.y-.24+.18*fractal(pw.xz)));
   vec3 color=paint*mix(vec3(.36,.48,.61),vec3(1.39,1.27,1.11),sat(l+.13*n.y+.05));
   color*=mix(.53,1.,wet);
   color+=vec3(.075,.104,.085)*(1.-wet)+vec3(.13,.135,.11)*barnacle;
   float m=fractal(pw.xz*.32+pw.y*.04)*.55+.45*fractal(rockUV*1.69);
   float moss=smoothstep(.15,.55,norm.y+1.3*(m-.46))*smoothstep(1.8,5.1,pw.y)*smoothstep(.15,.61,m);
   color=mix(color,mix(vec3(.041,.122,.082),vec3(.29,.466,.145),sat(m*1.45+l*.47-.4))*(.45+m+.55*l),moss);
   if(length(pw.xz+vec2(0.,155.))<14.){
     vec2 uv=vec2(pw.x+.827*pw.z+.13*pw.y,pw.y*2.82+.4*pw.z);
     float veins=fractal(uv*.76)+.42*fractal(uv*5.6);
     float seams=abs(fract(uv.y*.73+veins*.89)-.5);
     float damp=smoothstep(.31,.9,veins);
     color+=vec3(.089,.078,.062)*damp+vec3(.023,.037,.05)*smoothstep(.2,.8,m);
     color*=.81+.22*smoothstep(.022,.17,seams)+.27*(veins-.54);
     color=mix(color,vec3(.08,.15,.043)*(.63+veins),.54*smoothstep(2.04,2.41,pw.y+veins*.11));
   }
   gl_FragColor=vec4(haze(color,distance(pw,cameraPosition)),1.);
  }`,{},{side:T.DoubleSide});
 let rock=[],mesh=[],pal=[];
 const shoals=[];
 
 function cliff(x0,z0,rx,rz,H,parts,segments,main=false){
   const offset=rock.length/3,phase=r(-PI,PI),hue=r(.87,1.11);
   if(!main&&Math.hypot(x0,z0+pin)>22)shoals.push([x0,z0,rx,rz]);
   for(let j=0;j<=parts;j++){
    const t=j/parts;
    for(let i=0;i<segments;i++){
     const a=PI*2*i/segments,g=cos(a),u=sin(a);
     let d=sin(a*5+phase)*.091+sin(a*11)*.047+cos(7*a+.35)*.061;
     let ridge=.8*sin(16*a+phase)+.28*sin(23*a+phase)+.19*sin(31*a);
     let scale=(1.-pow(t,5)*.47)*(.97-.13*t+d+.075*ridge+r(-.043,.043)+.035*sin(t*34+phase+a*4.));
     let h=-1.98+(H+1.98)*t;
     if(main){
       const rim=G.rim(g,pin-u);
       const crust=.104*sin(23*a+2.7*t)+.087*sin(41*a-1.5*t)+.044*sin(61*a+t*7.1);
       const exposed=.112*sin(t*55+3*a+sin(11*a))+.057*cos(t*22.+7*a);
       const undercut=G.smooth(.0,.13,1.-t);
       scale=(rim+undercut*Math.min(-.025,-.318+crust+exposed+r(-.065,.07)))/12;
       h=-1.3+(G.height(rim*g,pin-rim*u)+1.3)*t;
     }else{
       h+=(.132*H*sin(3*a+phase)+H*.071*sin(7*a+2)+r(-.033,.033)*H)*t*(1.-pow(t,6));
       scale*=1.-.19*t;
     }
     if(j===parts&&!main){h=H*1.01;scale=.0004}
     if(!main&&H<1.6){
       // A broad cap is still visible above the surf on low reefs.
       h=-.19+(H+.19)*(t+.064*sin(4*a+phase)*t*(1.-t)+.017*sin(22*t+5*a));
       scale=Math.sqrt(max(.0,1.-t*t))*(.96+d+.1*ridge+.06*sin(17*t+4*a));
       if(j===parts){h=H;scale=0}
     }
     rock.push(x0+g*scale*rx,h,z0+u*scale*rz);
     const f=(.72+.24*t+r(-.086,.164))*hue*(main?1.32:1);
     pal.push(.418*f,.38*f,.336*f);
     let at=offset+j*segments+i,next=offset+j*segments+(i+1)%segments;
     if(j)mesh.push(at-segments,next-segments,at,next-segments,next,at);
    }
   }
 }
 cliff(0,-pin,12,12,2.4,low?13:24,n,true);
 // Both shoulders of the launch cliff remain open along the entire shot cone.
 cliff(0,22,22,22,58.4,15,68);
 cliff(-23,6,12,18,45.1,13,51);cliff(23,20,19,32,49.5,12,42);
 for(const [x,z,radius,h,num] of [[-51,-99,5.4,6.8,5],[64,-193,8,7.3,5],[-95,-258,18,26,14],[-139,-292,22,17,6],[-198,-304,42,38,10],[173,-338,19,18,6],[228,-359,39,27,9],[385,-573,66,34,7],[-200,75,31,19,4]]){
  if(busy())await pause();
  cliff(x,z,radius,radius*.82,h,low?10:17,low?36:66);
  for(let i=0;i<num;i++){
    const a=PI*2*rnd(),d=radius*r(.65,1.55),l=radius*r(.19,.62);
    cliff(x+d*cos(a),z+d*sin(a),l,l*r(.6,1.4),h*r(.06,.82),low?6:9,low?17:28);
  }
 }
 for(let i=0;i<142;i++){
   const a=r(0,PI*2),dist=G.rim(cos(a),pin-sin(a))+r(1.65,2.52)+1.9*pow(.5+.5*sin(a*5),3),l=r(.13,.82);
   if(sin(a*5)>.25||rnd()<.09)cliff(dist*cos(a),-pin+dist*sin(a),l,l*r(.7,1.13),r(.045,.58),7,17);
 }
 if(busy())await pause();
 const geo=surfaceGeometry(rock,mesh,pal);geo.computeVertexNormals();
 const crags=add(geo,stone);
 if(busy())await pause();
 sf.setShoals(shoals);
 // Wind-combed palms and small crowns give the offshore stacks a human scale.
 const treeRng=G.seedRandom(8024),pick=(lo,hi)=>lo+(hi-lo)*treeRng();
 const tp=[],tc=[],tx=[];
 function point(p,c,k=1){
   tp.push(...p);tc.push(c[0]*k,c[1]*k,c[2]*k);
   return tp.length/3-1;
 }
 function canopy(x,y,z,rad,f){
   const start=tp.length/3,rows=low?3:5,sides=low?7:10;
   const color=[.159*f,.332*f,.083*f],phase=pick(-PI,PI);
   for(let j=0;j<=rows;j++){
     let t=j/rows;
     for(let i=0;i<sides;i++){
       let a=i*PI*2/sides+phase;
       let rr=rad*(.15+.86*sin((.12+.88*t)*PI))*pick(.87,1.21);
       const dx=cos(a),dz=sin(a);
       const sun=max(0.,-.64*dx-.2*dz+.62*t);
       const h=y+rad*((t-.65)*1.44+pick(-.13,.14));
       const k=point([x+rr*dx,h,z+rr*dz],color,pick(.74,1.2)*(.31+.53*t+.57*sun));
       const next=start+j*sides+(i+1)%sides;
       if(j)tx.push(k-sides,next-sides,k,next-sides,next,k);
     }
   }
 }
 function palm(x,y,z,h,base,w){
   const bow=pick(-.31,.32),lean=pick(-.22,.19),tilt=pick(.051,.24);
   const stem=[.226,.184,.128];let tip;
   const first=tp.length/3;
   for(let j=0;j<=6;j++){
     const u=j/6,ix=x+h*bow*u,iz=z+h*lean*u,iy=G.mix(base,y+h,u);
     const trunk=.11+.06*(1.-u)+.09*(1-u)**7;
     const bx=ix+u*u*tilt*h;
     tip=[bx,iy,iz];
     for(let i=0;i<5;i++){
       let a=i*PI*2/5,k=point([bx+trunk*cos(a),iy,iz+trunk*sin(a)],stem,.88-.27*cos(a));
       let m=first+j*5+(i+1)%5;
       if(j)tx.push(k-5,m-5,k,m-5,m,k);
     }
   }
   const count=low?8:14;
   for(let i=0;i<count;i++){
     let a=2.399*i+pick(-.18,.18),u=i/(count-1),dx=cos(a),dz=sin(a);
     let shade=pick(.58,1.25)*(.8-.22*dx+.15*u),len=(2.54+.71*sin(4*u))*w;
     let prev;
     const tone=[.182*shade,.337*shade,.088*shade];
     for(let j=0;j<=8;j++){
       const t=j/8,span=(t*.84+t*t*.16)*len*(1.-u*.24);
       let X=tip[0]+span*dx+t*t*.29,Y=tip[1]+len*((u-.64)*t+3.1*t*(1-t)*(.26+.36*u)),Z=tip[2]+span*dz;
       let b=pick(.24,.43)*sin(t*PI)**.63*w;
       const k=point([X-dz*b,Y-b*.72,Z+dx*b],tone,.77);
       point([X,Y,Z],tone,1.24);
       point([X+dz*b,Y-b*.93,Z-dx*b],tone,.71);
       if(j)tx.push(prev,k,prev+1,prev+1,k,k+1,prev+1,k+1,prev+2,prev+2,k+1,k+2);
       prev=k;
     }
   }
 }
 for(const [x,z,r0,h,trees] of [[-51,-99,5.4,6.8,2],[64,-193,8,7.3,4],[-95,-258,18,26,6],[-139,-292,22,17,5],[-198,-304,42,38,9],[173,-338,19,18,4],[228,-359,39,27,6]]){
   if(busy())await pause();
   const count=Math.floor(r0*(low?.82:2.0));
   for(let i=0;i<count;i++){
     let a=pick(-PI,PI),rad=pick(.04,.44)*r0;
     const k=pick(.86,1.53)*Math.min(2.22,Math.sqrt(r0)*.46);
     canopy(x+rad*cos(a),h*.988-.088*h*(rad/r0)+k*.38,z+rad*sin(a)*.78,k,pick(.71,1.12));
   }
   for(let i=0;i<trees;i++){
     const s=pick(.71,1.18)*Math.min(1.13,.56+r0*.042);
     const a=pick(-PI,PI),r=pick(.04,.32)*r0;
     palm(x+cos(a)*r,h,z+.76*sin(a)*r,pick(3.76,8.35)*s,h*.74,s);
   }
 }
 if(busy())await pause();
 const treetops=add(surfaceGeometry(tp,tx,tc),mat(`
    attribute vec3 paint;varying vec3 pw,col;
    void main(){
      pw=position;
      pw.xz+=.012*gust*sin(.72*pw.z+.9*pw.y+clock*1.22);
      col=paint;gl_Position=projectionMatrix*viewMatrix*vec4(pw,1.);
    }
 `,`
    varying vec3 pw,col;
    void main(){
      float leaf=fractal(pw.xz*1.04+pw.y*vec2(1.69,.55));
      vec3 tone=col*(.61+leaf*.81);
      gl_FragColor=vec4(haze(tone,distance(pw,cameraPosition)),1.);
    }
 `,{},{side:T.DoubleSide}));
 // Foreground wild grass and flexible clumps of strap leaves.
 let leaves=[],tones=[],aux=[];
 const leaf=(x,y,z,phi,span,lift,width,color,arch)=>{
   let prev;
   const n=9;
   for(let j=0;j<=n;j++){
     let t=j/n,r=span*t*t*.6+span*t*.4,w=width*(.03+pow(sin(PI*(t*.92+.08)),.75));
     const p=[x+r*cos(phi),y+t*lift+arch*4*t*(1-t),z+r*sin(phi)];
     const a=[p[0]-sin(phi)*w,p[1]+w*.34,p[2]+cos(phi)*w],b=[p[0]+sin(phi)*w,p[1]+w*.34,p[2]-cos(phi)*w];
     if(prev)for(const [v,o,f] of [[prev[0],0,.84],[prev[1],0,.76],[a,1,1.04],[a,1,1.04],[prev[1],0,.76],[p,1,.89],[p,1,.89],[prev[1],0,1.],[b,1,.83],[b,1,.83],[prev[1],0,1.],[prev[2],0,.91]]){
       leaves.push(v[0],v[1],v[2]);tones.push(color[0]*f,color[1]*f,color[2]*f);aux.push((j-1+o)/n,span*.48,phi);
     }
     prev=[a,p,b];
   }
 };
 for(const side of [-1,1])for(let i=0;i<17;i++){
   if(i%4===0&&busy())await pause();
   const x=r(.62,1.24)*side,z=r(-.38,.13),y=59.996;
   for(let j=0;j<(low?7:13);j++){
     const green=r(.38,.65),a=r(0,2*PI);
     leaf(x,y,z,a,r(.076,.29),r(.043,.194),r(.0024,.0084),[green*r(.37,.84),green,r(.043,.19)],r(.015,.081));
   }
 }
 // Tiny spearheads of straw catch backlight on the outer shoulders.
 for(let i=0;i<(low?47:115);i++){
   if(i%24===0&&busy())await pause();
   const side=rnd()<.5?-1:1,x=side*r(.38,1.14),z=max(lip(x)+.016,r(-.39,.24)),h=r(.06,.205),a=r(-PI,PI);
   leaf(x,60,z,a,.036,h,.0016,[.66,.68,.221],.005);
   leaf(x+.036*cos(a),60+h,z+.036*sin(a),a,.007,.023,.0022,[.957,.839,.477],.001);
 }
 const plants=add(surfaceGeometry(leaves,null,tones,aux),bladeMat);
 function update(c,camera){
   const d=camera.position.distanceTo(pole.position);
   const scale=1+G.smooth(22,151,d)*1.12;
   flag.material.uniforms.farScale.value=scale;
   pole.scale.x=pole.scale.z=max(1,d*.079);
   blades.visible=plants.visible=camera.position.z>-5;
   fringe.visible=d<54;
 }
 return {update};
}
G.makeCourse=makeCourse;
})(Green,THREE);
