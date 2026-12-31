'use strict';
Object.assign(TJ,(()=>{
const T=THREE,{PI,sin,cos,min,max,abs}=Math;
function texture(w,h,paint,repeat=true){
 const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
 if(repeat)tex.wrapS=tex.wrapT=T.RepeatWrapping;
 tex.anisotropy=4;return tex
}
function patina(g,n,seed,kind){
 const r=TJ.random(seed),data=g.createImageData(n,n),d=data.data;
 const waves=[];
 for(let size=2;size<=n;size*=2){
  const grid=Float32Array.from({length:size*size},()=>r()-.5);
  waves.push([size,grid])
 }
 const noise=new Float32Array(n*n);
 for(const [m,v] of waves){
  const a=kind==='grit'?22:21;
  for(let y=0;y<n;y++){
    let yy=y*m/n,j=yy|0,f=yy-j,row=j*m,next=((j+1)%m)*m;
    for(let x=0;x<n;x++){
     let xx=x*m/n,i=xx|0,k=(i+1)%m,b=xx-i;
     noise[y*n+x]+=a*((1-f)*((1-b)*v[row+i]+b*v[row+k])+f*((1-b)*v[next+i]+b*v[next+k]))
    }
  }
 }
 for(let i=0;i<noise.length;i++){
  const t=noise[i],q=kind==='steel'?t<-37?100:0:0,L=(kind==='grit'?208:225)+t+25*(r()-.5);
  d[i*4]=L-q*.25;d[i*4+1]=L-q*.81;d[i*4+2]=L-q;d[i*4+3]=255
 }
 g.putImageData(data,0,0);
 for(let i=0;i<(kind==='grit'?3400:750);i++){
  const x=r()*n,y=r()*n,len=(r()**5)*(kind==='grit'?5:39)+.45;
  g.fillStyle=r()<.45?'rgba(255,244,208,.42)':'rgba(34,22,12,.34)';
  g.save();g.translate(x,y);g.rotate(r()*3);g.fillRect(0,0,len,.4+r()*1.25);g.restore()
 }
 if(kind==='grit'){
  for(let i=0;i<8;i++){
   let x=r()*n,y=r()*n;g.beginPath();g.moveTo(x,y);
   for(let j=0;j<20;j++){x+=r()*9;y+=r()*13-5;g.lineTo(x,y)}
   g.strokeStyle='rgba(36,26,20,.36)';g.lineWidth=.85;g.stroke()
  }
 }
}
function masonry(g,w,h){
 let r=TJ.random(711);g.fillStyle='#998778';g.fillRect(0,0,w,h);
 for(let y=0;y<32;y++)for(let x=-1;x<16;x++){
  let b=86+r()*61;g.fillStyle='rgb('+b+','+b*.59+','+b*.43+')';
  g.fillRect(x*32+(y%2)*16+.6,y*16+.7,31,14.7)
 }
 for(let i=0;i<13500;i++){g.fillStyle=r()<.5?'#23160e25':'#ffedde20';g.fillRect(r()*w,r()*h,1+r()*4,1+r()*2)}
}
function resources(quality='Ultra'){
 const size=quality==='Mobile'?256:512,first=quality==='start';
 const paint=first?null:texture(size,size,(g,n)=>patina(g,n,14,'steel'));
 const grit=first?null:texture(size,size,(g,n)=>patina(g,n,718,'grit'));
 const brick=first?null:texture(512,512,masonry);
 const mat=(map,metalness,roughness,extra)=>first?new T.MeshLambertMaterial({vertexColors:true}):new T.MeshStandardMaterial({map,vertexColors:true,metalness,roughness,...extra});
 const M={
  steel:mat(paint,.4,.53,{bumpMap:paint,bumpScale:.032}),
  alloy:mat(paint,.66,.36),stone:mat(grit,.03,.87,{bumpMap:grit,bumpScale:.042}),
  brick:mat(brick,.02,.94,{bumpMap:brick,bumpScale:.045}),black:mat(null,.15,.65),
  glass:mat(null,.55,.18),lit:new T.MeshBasicMaterial({vertexColors:true}),
  wet:mat(grit,.12,.48,{bumpMap:grit,bumpScale:.042}),
  signs:new Map()
 };
 M.shaft=new T.MeshBasicMaterial({color:0xffe6aa,transparent:true,opacity:.115,depthWrite:false,blending:T.AdditiveBlending,vertexColors:true,
   map:texture(128,128,(g,n)=>{
    const a=g.createLinearGradient(0,0,n,0);
    for(const [x,c] of [[0,'#ffffff00'],[.11,'#ffffff99'],[.42,'#ffffffcc'],[.95,'#ffffff05'],[1,'#ffffff00']])a.addColorStop(x,c);
    g.fillStyle=a;g.fillRect(0,0,n,n);g.globalCompositeOperation='destination-in';const l=g.createLinearGradient(0,0,0,n);
    l.addColorStop(0,'#ffffff00');l.addColorStop(.24,'#ffffffba');l.addColorStop(.74,'#ffffffda');l.addColorStop(1,'#ffffff00');g.fillStyle=l;g.fillRect(0,0,n,n)
   },false)});
 M.shadow=new T.MeshBasicMaterial({map:texture(96,96,(g,w,h)=>{
   const a=g.createRadialGradient(48,48,3,48,48,48);a.addColorStop(0,'#1c130eff');a.addColorStop(.57,'#1b140cba');a.addColorStop(1,'#130d0400');g.fillStyle=a;g.fillRect(0,0,w,h)
 }),transparent:true,opacity:.8,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
 // Variation in aggregate and water depth across the dock. A thin wet layer
 // both absorbs diffuse light and reflects the sky with a narrower lobe.
 if(first){M.brick.color.setHex(0x884735);M.wet.color.setHex(0xbab5a8);return M}
 M.wet.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    float bed=texture2D(map,vMapUv*0.193).g*0.60+texture2D(map,vMapUv*.413).r*.29+texture2D(map,vMapUv*1.43).r*.11;
    float rain=1.-smoothstep(.515,.56,bed);
    float damp=1.-smoothstep(.53,.69,bed);
    roughnessFactor=mix(.82,.35,damp);
    roughnessFactor=mix(roughnessFactor,.093,rain);
    diffuseColor.rgb*=1.08-.42*damp-.28*rain;
   `).replace('#include <normal_fragment_maps>',`vec3 underSurface=normal;
     #include <normal_fragment_maps>
     normal=normalize(mix(normal,underSurface,rain*.97));`).replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
      metalnessFactor+=rain*.37;`)
 };
 return M
}
const cube=new T.BoxGeometry(),cylinders=new Map(),tmp=new T.Vector3(),rot=new T.Quaternion(),E=new T.Euler(),tint=new T.Color();
const tube=(n,ratio=1)=>{
 const key=n+'/'+ratio;
 if(!cylinders.has(key))cylinders.set(key,new T.CylinderGeometry(ratio,1,1,n));
 return cylinders.get(key)
};
class Pack{
 constructor(M){this.M=M;this.parts=new Map()}
 part(k){
  if(!this.parts.has(k))this.parts.set(k,{p:[],n:[],c:[],uv:[],i:[]});
  return this.parts.get(k)
 }
 shape(geo,x,y,z,w,h,d,col,kind='steel',rx=0,ry=0,rz=0){
  const B=this.part(kind),N=B.p.length/3,att=geo.attributes,p=att.position,no=att.normal;
  const scale=kind==='brick'?1/6:kind==='stone'||kind==='wet'?.19:kind==='steel'? .51:.42;
  rot.setFromEuler(E.set(rx,ry,rz,'YXZ'));tint.set(col);
  for(let i=0;i<p.count;i++){
   tmp.set(p.getX(i)*w,p.getY(i)*h,p.getZ(i)*d).applyQuaternion(rot);
   const X=x+tmp.x,Y=y+tmp.y,Z=z+tmp.z;B.p.push(X,Y,Z);
   tmp.set(no.getX(i)/w,no.getY(i)/h,no.getZ(i)/d).normalize().applyQuaternion(rot);
   B.n.push(tmp.x,tmp.y,tmp.z);
   const s=(1+.087*tmp.y)*(.66+.34*(p.getY(i)+.5));
   B.c.push(tint.r*s,tint.g*s,tint.b*s);
   if(kind==='shaft')B.uv.push(att.uv.getX(i),att.uv.getY(i));
   else if(abs(tmp.y)>.68)B.uv.push(X*scale,Z*scale);
   else B.uv.push((abs(tmp.x)>.68?Z:X)*scale,Y*scale)
  }
  if(geo.index){for(let i of geo.index.array)B.i.push(i+N)}
  else for(let j=0;j<p.count;j++)B.i.push(N+j);
  return this
 }
 box(x,y,z,w,h,d,col,k='steel',rx=0,ry=0,rz=0){return this.shape(cube,x,y,z,w,h,d,col,k,rx,ry,rz)}
 cyl(x,y,z,r,h,col,k='steel',axis='y',n=12,ratio=1){
  return this.shape(tube(n,ratio),x,y,z,r,h,r,col,k,axis==='z'?PI/2:0,0,axis==='x'?PI/2:0)
 }
 rod(a,b,r,col,k='steel',n=7){
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],L=Math.hypot(x,y,z)||.01;
  return this.shape(tube(n),a[0]+x/2,a[1]+y/2,a[2]+z/2,r,L,r,col,k,Math.atan2(Math.hypot(x,z),y),Math.atan2(x,z))
 }
 // A beveled armored casting between stacked chamfered rectangles.
 plate(x,y,z,rings,col,kind='steel'){
  let B=this.part(kind),rows=[];
  for(let [dy,w,d,a,oz=0] of rings){
   w/=2;d/=2;
   rows.push([[-w+a,-d],[w-a,-d],[w,-d+a],[w,d-a],[w-a,d],[-w+a,d],[-w,d-a],[-w,-d+a]].map(([X,Z])=>new T.Vector3(x+X,y+dy,z+Z+oz)))
  }
  tint.set(col);
  function face(v,strength){
    const normal=new T.Vector3().subVectors(v[1],v[0]).cross(new T.Vector3().subVectors(v[2],v[0])).normalize();
    const start=B.p.length/3;
    for(let p of v){B.p.push(p.x,p.y,p.z);B.n.push(normal.x,normal.y,normal.z);
     B.c.push(tint.r*strength,tint.g*strength,tint.b*strength);B.uv.push((p.x+p.y*.46)*.51,(p.z+p.y*.73)*.51)}
    for(let i=1;i<v.length-1;i++)B.i.push(start,start+i,start+i+1)
  }
  face(rows[0],.49);
  for(let j=1;j<rows.length;j++)for(let i=0;i<8;i++){
   let q=(i+1)%8;face([rows[j-1][i],rows[j][i],rows[j][q],rows[j-1][q]],j===rows.length-1?1.26:.85)
  }
  face(rows.at(-1).slice().reverse(),1);return this
 }
 bake(parent,shadows=true){
  const out=new T.Group();
  for(let [kind,q] of this.parts){
   const geo=new T.BufferGeometry();
   for(let [name,v,n] of [['position',q.p,3],['normal',q.n,3],['color',q.c,3],['uv',q.uv,2]])geo.setAttribute(name,new T.Float32BufferAttribute(v,n));
   geo.setIndex(q.i);geo.computeBoundingSphere();
   const mesh=new T.Mesh(geo,this.M[kind]);mesh.castShadow=shadows&&kind!=='lit'&&kind!=='shaft';mesh.receiveShadow=kind!=='lit';out.add(mesh)
  }
  this.parts.clear();if(parent)parent.add(out);return out
 }
}
function decal(M,parent,label,x,y,z,width,height,angle=0,bg='',fg='#f2e7ca',flat=false){
 const key=label+'|'+bg+fg;
 let mat=M.signs.get(key);
 if(!mat){
  const map=texture(512,128,(g,w,h)=>{
   const r=TJ.random(label.length*31);
   if(bg){g.fillStyle=bg;g.fillRect(0,0,w,h);g.strokeStyle=fg;g.lineWidth=3;g.strokeRect(6,6,w-12,h-12)}
   if(label==='lift-mark'){
    g.scale(w/80,h/54);g.fillStyle=fg;g.fill(new Path2D('M1 33h14l-2 4H0zm3 8h13l-2 4H3zM27 21l8-10h18l3 5h23v5H57l-4 3z M13 30l49-7 6 6-7 12-36 8-7-3-3-7 6-1 6 5 30-7 3-6-44 7z'));g.resetTransform()
   }else{
   g.font='900 100px Impact, Arial Black, Arial';g.textAlign='center';g.textBaseline='middle';
   g.fillStyle=fg;g.translate(256,67);g.transform(1,0,-.09,1,0,0);g.scale(458/g.measureText(label).width,1);g.fillText(label,0,0);g.resetTransform()
   }
   for(let i=0;i<1250;i++)g.clearRect(r()*w,r()*h,r()*4,r()*2.2)
  },false);
  mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,opacity:.91});
  M.signs.set(key,mat)
 }
 let q=new T.Mesh(new T.PlaneGeometry(width,height),mat);q.position.set(x,y,z);q.rotation.set(flat?-PI/2:0,angle,0,'YXZ');parent.add(q);return q
}
function shade(M,parent,x,y,z,w,d){
 let o=new T.Mesh(new T.PlaneGeometry(w,d),M.shadow);o.position.set(x,y,z);o.rotation.x=-PI/2;parent.add(o);return o
}
function dispose(root){
 root?.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry&&!o.userData.shared)o.geometry.dispose()});
 root?.removeFromParent()
}
return {Pack,texture,resources,decal,shade,dispose}
})());
