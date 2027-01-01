// Close-focus lens. The toe and the sole share a continuous rim. The
// previous ellipsoids are kept for the original middle- and wide-angle rig.
function detailedShoe(shoe){
 const standard=shoe.children.slice(),root=group(shoe),support=[]
 const edge=-.054,half=.144,mid=.049
 const mass=(v)=>.066*(1+.103*v)
 const width=t=>mass(sin(t))*Math.pow(abs(cos(t)),.795)
 const upper=(s,u)=>{
  const t=(s-.5)*PI,a=PI*u,z=mid+half*sin(t)
  const height=(.079-.018*sin(t)+.009*exp(-(((z-.012)/.029)**2)))*Math.pow(Math.max(0,cos(t)),.76)
  return V(width(t)*cos(a),edge+height*sin(a),z)
 }
 const welt=(angle,y,gain)=>{
  const v=sin(angle),c=cos(angle)
  return V(Math.sign(c)*mass(v)*Math.pow(abs(c),.795)*gain,y,mid+half*v*gain)
 }
 function patch(material,n,m,point,flip=false){
  const pos=[],uv=[],indices=[]
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const v=point(j/m,i/n,j)
   pos.push(v.x,v.y,v.z);uv.push(i/n,j/m)
   const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1
   if(i<n&&j<m){
    if(flip)indices.push(a,c,b,b,c,d)
    else indices.push(a,b,c,b,d,c)
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices);geo.computeVertexNormals()
  return mesh(root,geo,material)
 }
 const split=.576
 patch(wood,96,112,(v,u)=>upper(split*v,u))
 patch(ivory,96,112,(v,u)=>upper(split+(1-split)*v,u))
 const lower=[[-.0907,0],[-.0907,.47],[-.0907,.73],[-.0901,.796],[-.0886,.857],[-.0864,.902],[-.0834,.943],[-.08,.975],[-.0766,.992],[-.073,1.005],[-.068,1.009],[-.063,1.007],[-.058,1.002],[edge,1]]
 patch(jet,384,lower.length-1,(_,u,i)=>{
  const p=welt(u*TAU,...lower[i])
  support.push(p)
  return p
 },true)
 function trim(closed,material,radius,point,segments){
  const points=Array.from({length:segments+(closed?0:1)},(_,i)=>point(i/segments))
  const spline=new T.CatmullRomCurve3(points,closed)
  mesh(root,new T.TubeGeometry(spline,segments,radius,12,closed),material)
 }
 trim(true,gold,.00211,v=>welt(TAU*v,edge,1),240)
 trim(true,gold,.00274,v=>welt(TAU*v,-.07165,1.01),240)
 trim(true,bronze,.00081,v=>welt(TAU*v,-.08011,.975),240)
 // Parallel piping echoes the gold ridges on the torso.
 trim(false,gold,.00158,u=>upper(split,u),112)
 trim(false,gold,.00062,u=>upper(split+.018,u),112)
 root.visible=false
 return {shoe,root,standard,support}
}
let macroBoots
function focusDetail(t){
 const on=take(t)===9
 if(!macroBoots&&on)macroBoots=lead.shoes.map(detailedShoe)
 if(!macroBoots)return
 for(const {shoe,root,standard,support} of macroBoots){
  for(const item of standard)item.visible=!on
  root.visible=on
  if(on){
   // Move vertically with the rolling contact patch. The heel never
   // penetrates the mirrored floor and the toe lifts on the off-beat.
   const normal=Y.clone().applyQuaternion(shoe.quaternion.clone().invert())
   let min=0
   for(const p of support)min=Math.min(min,p.dot(normal))
   shoe.position.y=.0001-min
   shoe.updateMatrixWorld(true)
  }
 }
}
function macroShutter(t){
 switch(take(t)){
  case 7:return {samples:19,angle:.236}
  case 9:return {samples:7,angle:.185}
 }
 return null
}
