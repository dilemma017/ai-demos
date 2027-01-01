// An illuminated colonnade, inlaid balconies and the crown relief above the
// stage. All the carvings use actual 3D surfaces so the camera orbit and
// the reverse camera see the same rails, pipes, pendants and miniature lamps.
const gallery=(()=>{
 const frame=new T.Group(),rods=[],stones=[],lights=[],track={value:0},gleam={value:0},golden={value:0}
 scene.add(frame)
 const upAxis=V(0,1,0),q=new T.Quaternion(),sc=V(),tr=new T.Matrix4(),ctr=V(),vec=V()
 function rail(a,b,r,shade=1){
  const delta=vec.subVectors(b,a),d=delta.length()
  if(d<1e-5)return
  ctr.lerpVectors(a,b,.5);q.setFromUnitVectors(upAxis,delta.normalize());sc.set(r,d,r)
  rods.push({mat:tr.compose(ctr,q,sc).clone(),shade})
 }
 function bead(v,x,y,z,shade=1){
  stones.push({mat:tr.compose(v,q.identity(),sc.set(x,y,z)).clone(),shade})
 }
 function curve(arc,n,width,mode=1){
  let a=arc(0)
  for(let i=1;i<=n;i++){let b=arc(i/n);rail(a,b,width,mode);a=b}
 }
 function lamp(v,size,delay,power=.5){
  lights.push({v,size,delay,power})
 }
 const z=-9.45
 // Tall fluted pilasters enclose the black velvet behind the orchestra.
 for(let s of [-1,1]){
  const x=s*2.88
  for(let j=-1;j<=1;j++){
   let x1=x+j*.162*s,z1=z-.023+Math.abs(j)*.067
   rail(V(x1,.087,z1),V(x1,5.63,z1),j?.061:.085,j?.314:.42)
   for(let h of [.119,.18,.238,1.341,3.966,5.32,5.403,5.513]){
    rail(V(x1,h,z1),V(x1,h+.039,z1),j?.074:.105,.74)
   }
  }
  for(let i=0;i<22;i++){
   let y=.46+i*.221
   lamp(V(x,y,z+.124),.074,Math.abs(y-.7)*.207+.18,.795)
   bead(V(x,y,z+.086),.033,.079,.03,.62)
  }
  for(let j=0;j<20;j++){
   const k=j/20,xx=s*(.084+2.55*k)
   let h=.17+2.02*Math.sin(.411+k*1.14)+.18*Math.cos(21.3*k)
   let z1=z-.131+.234*k*k
   rail(V(xx,.057,z1),V(xx,h,z1),.05,.188)
   for(let yy of [h-.22,h-.21,h-.052,h-.021])rail(V(xx,yy,z1),V(xx,yy+.018,z1),.056,.432)
  }
 }
 // The central gilt sunrise borrows the spacing of the headpiece.
 const relief=(a,r,front=0)=>V(r*sin(a),2.479+r*cos(a),z+.14+front)
 for(let [r,thick,c] of [[.391,.019,.34],[.453,.014,.61],[.51,.007,.28],[2.358,.016,.43],[2.47,.019,.76],[2.552,.009,.59],[2.64,.015,.48]]){
  curve(u=>relief((u-.5)*PI*1.043,r),113,thick,c)
 }
 for(let i=-21;i<=21;i++){
  const phi=i*.0714,r=2.156+.194*cos(i*PI*.3333)
  rail(relief(phi,.488),relief(phi,r),i%3?.009:.016,i%3?.263:.518)
  bead(relief(phi,r-.082,.01),.027,.073,.028,.616)
  lamp(relief(phi,r+.024,.06),i%3?.078:.123,.812+abs(i)*.014,.56)
  if(i%3===0)for(let s of [-1,1])curve(u=>relief(phi+s*.068*sin(PI*u),.69+u*1.354,.04),12,.008,.28)
 }
 for(let i=0;i<98;i++)lamp(relief((i/97-.5)*PI,2.565,.049),.066,.74+.004*abs(48-i),.383)
 for(let i=0;i<4;i++){
  let h=2.64+i*.038
  for(let s of [-1,1])rail(V(h*s,.06,z+.112),V(h*s,2.469,z+.112),.012,.349)
 }
 for(let i=-3;i<=3;i++)for(let s of [-1,1]){
  curve(u=>V(s*(2.88-(1.14-.028*i)*u),4.3+i*.052+1.339*sin(1.47*u),z+.114),28,.009,.424)
 }
 // Carved balcony lips project forward from the distant auditorium wall.
 // Bulbs ignite in travelling ranks from the proscenium to the outer boxes.
 function balcony(s,j,i,dr=0,dy=0){
  let a=.323+i*.13904,R=10.247+dr,h=.116+.9632*j+.00544*i*i
  return V(s*R*sin(a),h+dy,-R*cos(a))
 }
 for(let s of [-1,1]){
  for(let j=0;j<6;j++){
   for(let i=0;i<14;i++){
    const balconyPos=(f,r,h)=>balcony(s,j,i+f,r,h)
    if(balconyPos(.98,0,.026).y>5.721)continue
    for(let [dr,dy,r,c] of [[-.118,.014,.026,.29],[-.13,.061,.014,.52],[-.142,.158,.024,.72],[-.14,.189,.011,.59]]){
     curve(f=>balconyPos(f,dr,dy),4,r,c)
    }
    for(let k=0;k<11;k++){
     const a=(k+.5)/11
     let zz=balconyPos(a,-.187,.125)
     bead(zz,.014,.024,.014,.456)
     lamp(zz,.052+.021*(k%2),.075+.117*j+.065*(i+a),.511)
    }
    let capital=balconyPos(0,-.038,.251)
    rail(capital,balconyPos(0,-.038,.929),.018,.62)
    for(let h of [.247,.295,.813,.872]){
     rail(balconyPos(0,-.042,h),balconyPos(0,-.042,h+.021),.032,.84)
    }
    for(let dz of [0,.061]){
     curve(f=>balconyPos(.5-.468*cos(PI*f),-.034,.538+.316*sin(PI*f)+dz),18,.011,.317)
    }
    for(let k=0;k<7;k++){
     const a=(k+1)/8
     const zz=balconyPos(.5-.458*cos(PI*a),-.046,.54+.338*sin(PI*a))
     lamp(zz,.052,.21+.115*j+.069*(i+a),.244)
    }
   }
  }
 }
 function batch(array,geometry){
  let mat=new T.ShaderMaterial({uniforms:{track,gleam,golden},vertexShader:`
    attribute float tint;varying float shade;
    varying vec3 vPos,vNorm;
    void main(){
      vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);
      shade=tint;
      vPos=w.xyz;
      vNorm=normalize(mat3(instanceMatrix)*normal);
      gl_Position=projectionMatrix*viewMatrix*w;
    }`,fragmentShader:`
    uniform float track,gleam,golden;varying float shade;
    varying vec3 vPos,vNorm;
    void main(){
     float x=vPos.x;
     float time=track-48.42-.123*vPos.y-.048*abs(x);
     float power=(.16+.84*smoothstep(-.1,.571,time))*gleam;
     vec3 L=normalize(vec3(.172,.708,.604)),V=normalize(cameraPosition-vPos);
     vec3 N=normalize(vNorm);
     float spec=pow(max(0.,dot(N,normalize(V+L))),18.);
     float key=.5+.5*dot(L,N);
     vec3 gold=vec3(.562,.199,.043);
     vec3 natural=vec3(.008,.010,.022);
     vec3 c=natural+gold*(.07+.644*key*key+spec*1.18)*shade;
     c+=vec3(.64,.361,.114)*(.52*golden+exp(-pow(abs(time)*4.,2.)))*shade;
     gl_FragColor=vec4(c*power,power);
    }`})
  geometry.setAttribute('tint',new T.InstancedBufferAttribute(new Float32Array(array.map(a=>a.shade)),1))
  const o=new T.InstancedMesh(geometry,mat,array.length)
  for(let i=0;i<array.length;i++)o.setMatrixAt(i,array[i].mat)
  o.frustumCulled=false;frame.add(o)
 }
 batch(rods,new T.CylinderGeometry(1,1,1,10,1,true))
 batch(stones,new T.SphereGeometry(1,8,6))
 const glass=new T.BufferGeometry()
 glass.setAttribute('position',new T.Float32BufferAttribute(lights.flatMap(o=>o.v.toArray()),3))
 glass.setAttribute('sparkParams',new T.Float32BufferAttribute(lights.flatMap((o,i)=>[o.size,o.delay,o.power,.5+.5*sin(i*234.211)]),4))
 const glow=new T.Points(glass,new T.ShaderMaterial({...emission,uniforms:{track,gleam,golden,H0:{value:H}},
  vertexShader:`
    attribute vec4 sparkParams;
    uniform float H0,track,gleam,golden;
    varying vec3 rgb;
    void main(){
     vec4 v=projectionMatrix*modelViewMatrix*vec4(position,1.);
     gl_Position=v;
     gl_PointSize=clamp(H0*sparkParams.x/max(v.w,.1),1.31,66.);
     float age=track-48.318-sparkParams.y;
     float spark=.78+.22*sin(track*6.38+sparkParams.w*7.7);
     float wave=1.86*exp(-abs(age)*5.9);
     vec3 hue=mix(vec3(1.,.352,.068),vec3(1.,.742,.272),sparkParams.w);
     hue=mix(hue,vec3(1.,.662,.225),.561*golden);
     rgb=hue*gleam*sparkParams.z*(spark+wave+.61*golden)*smoothstep(-.09,.17,age);
    }`,fragmentShader:`
     varying vec3 rgb;
     void main(){vec2 p=gl_PointCoord-.5;float r=dot(p,p);gl_FragColor=vec4(rgb*(2.8*exp(-121.*r)+.386*exp(-22.*r)),0.);}
    `}))
 glow.frustumCulled=false;frame.add(glow)
 console.log('Ornaments',rods.length,stones.length,'lamps',lights.length)
 return {frame,track,gleam,golden}
})()
function gild(m){
 gallery.frame.visible=m.chorus>.90
 gallery.track.value=m.t
 gallery.gleam.value=ease(.9,1,m.chorus)*.874
 gallery.golden.value=m.chord
 // Complete the cap of the arch with one luminous continuous stroke.
 const cap=windowAt(54.374,54.674,55.167,55.766,m.t)
 if(cap>.007)stroke(m.t,amber,cap*1.48,.126,f=>{
   const a=PI*(f-.5)
   return V(1.61*sin(a),.747+2.135*cos(a),.271-1.024*cos(a))
 },.67,3)
}

// Resolve the sky directly at display-pixel precision. The broad diffuse colour
// uses a low-frequency mip, with fresh subpixel stars and diffraction spikes.
const nightPass=`
mat2 drift(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
float strata(vec2 x){
 float n=.516*noise(x);
 mat2 m=mat2(1.81,1.05,-1.05,1.81);
 x=m*x+5.33;n+=.257*noise(x);
 x=m*x-13.5;n+=.127*noise(x);
 x=m*x+7.13;n+=.068*noise(x);
 x=m*x+17.6;n+=.032*noise(x);
 return n;
}
vec3 skyLights(vec2 coord,float scale,float threshold,float magnitude,float pointed){
 vec2 p=coord*scale,id=floor(p);
 float seed=hash(id+2.17);
 float level=smoothstep(threshold,min(1.,threshold+.125),seed);
 vec2 center=vec2(hash(id+.711),hash(id-.291));
 vec2 q=fract(p)-(.194+.612*center);
 float power=hash(id+3.777);
 float k=magnitude*mix(.58,1.426,power);
 float kernel=max(.74*scale/res.y,.000002);
 float sig=sqrt(k*k+kernel*kernel);
 vec2 d=q/sig;
 float r=dot(d,d);
 float e=exp(-r*1.6)+.121*exp(-r*.103);
 float chips=0.;
 if(pointed>.5){
   vec2 v=drift(.096)*d;
   chips=exp(-3.78*abs(v.x)-.232*abs(v.y))+exp(-2.87*abs(v.y)-.363*abs(v.x));
   e+=.723*chips+.046*exp(-sqrt(r)*.228);
 }
 float pulse=.851+.149*sin(when*(2.15+1.91*power)+37.*seed);
 vec3 hue=mix(vec3(.39,.694,1.),vec3(.871,.916,1.),center.y);
 hue=mix(hue,vec3(1.,.693,.393),smoothstep(.84,.96,center.x));
 return hue*e*level*pulse*(k*k/(sig*sig))*(.71+1.27*power);
}
vec3 beyond(vec3 dir){
 vec2 tex=vec2(atan(dir.x,-dir.z)*.15915494+.526+.002*(when-50.),asin(clamp(dir.y,-1.,1.))*.318309886+.5);
 vec3 broad=textureLod(night,tex,2.53).rgb;
 vec2 p=vec2(atan(dir.x,-dir.z),asin(clamp(dir.y,-1.,1.))-.591);
 p.x+=.00673*(when-50.);
 vec2 uv=drift(.213)*p;
 float driftA=strata(uv*vec2(4.,8.)+vec2(10.43,4.76));
 float driftB=strata(uv*vec2(9.,14.)+vec2(5.43,12.76)+.73*driftA);
 float starCloud=strata(uv*vec2(29.,53.)+vec2(17.6,8.95)+2.*driftB);
 float ribbon=uv.y+.105*sin(uv.x*3.1)+.19*(driftA-.5)+.095*(driftB-.5);
 float MilkyWay=exp(-sq(ribbon*6.66));
 float vein=exp(-sq((ribbon+.029*(driftB-.5))*36.));
 float density=MilkyWay*(.29+1.46*driftA*driftB+.37*starCloud);
 vec3 vapor=mix(vec3(.083,.043,.272),vec3(.167,.361,.574),smoothstep(.31,.79,driftB));
 vec3 base=vec3(.0019,.004,.021)+vec3(.012,.036,.091)*driftA;
 base+=broad*(.232+.374*driftB)+vapor*sq(density)*(.32+.7*starCloud);
 base=mix(base,base*vec3(.32,.273,.381),vein*smoothstep(.16,.76,starCloud));
 base+=vec3(.251,.136,.173)*max(0.,density-.59)*(.27+.77*driftB);
 vec3 bright=skyLights(p+17.31,23.1,.817,.0217,1.);
 vec3 medium=skyLights(p+7.17,66.4,.74,.032,0.);
 vec3 small=skyLights(p,169.,.708,.039,0.);
 vec3 fine=skyLights(p+39.76,351.,.77,.0353,0.);
 return base+bright*2.821+medium*.973+(small*1.072+.589*fine)*(.37+1.51*density);
}
`
const oldSource=finalMat.fragmentShader
finalMat.fragmentShader=oldSource.replace('vec3 oculus(',nightPass+'\nvec3 oculus(').replace('vec3 galaxy=skyDome(r);','vec3 galaxy=beyond(r);')
if(!finalMat.fragmentShader.includes('vec3 galaxy=beyond(r);'))throw Error('Missing night pass')
finalMat.needsUpdate=true
