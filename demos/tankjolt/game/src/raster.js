'use strict';
// The first playable frames don't depend on the GPU process. Project the live low-detail
// meshes into a depth buffer, including the edge of the dock and the moving turrets.
TJ.paintStart=function(scene,canvas){
 const elem=document.createElement('canvas');
 elem.id='first-view';elem.style.pointerEvents='none';elem.setAttribute('aria-hidden','true');
 canvas.after(elem);
 const ctx=elem.getContext('2d',{alpha:false,willReadFrequently:true});
 const matrix=new THREE.Matrix4(),{min,max,ceil,sqrt}=Math;
 let W,H,halfX,halfY,bitmap,pixels,depth;
 const near=.16;
 function triangle(x0,y0,z0,x1,y1,z1,x2,y2,z2,color){
  const area=(x1-x0)*(y2-y0)-(y1-y0)*(x2-x0);
  if(Math.abs(area)<.06)return;
  if(y1<y0){let a=x1,b=y1,c=z1;x1=x0;y1=y0;z1=z0;x0=a;y0=b;z0=c}
  if(y2<y0){let a=x2,b=y2,c=z2;x2=x0;y2=y0;z2=z0;x0=a;y0=b;z0=c}
  if(y2<y1){let a=x2,b=y2,c=z2;x2=x1;y2=y1;z2=z1;x1=a;y1=b;z1=c}
  const low=max(0,ceil(y0)),high=min(H,ceil(y2));
  if(low>=high)return;
  const inv=1/(y2-y0);
  const ax=(x2-x0)*inv,az=(z2-z0)*inv;
  const dx=(z1-z0-az*(y1-y0))/(x1-x0-ax*(y1-y0));
  const top=(x1-x0)/(y1-y0||1),bottom=(x2-x1)/(y2-y1||1);
  for(let y=low;y<high;y++){
   const a=x0+ax*(y-y0),b=x1+(y-y1)*(y<y1?top:bottom);
   const from=max(0,ceil(min(a,b))),to=min(W,ceil(max(a,b)));
   let z=z0+az*(y-y0)+(from-a)*dx;
   for(let p=y*W+from,e=y*W+to;p<e;p++,z+=dx){
    if(z>depth[p]){depth[p]=z;pixels[p]=color}
   }
  }
 }
 // Handle vertices behind the eye, particularly large ground quads.
 function clipped(x,y,d,i,j,k,col){
  const poly=[];
  for(const [a,b] of [[i,j],[j,k],[k,i]]){
   if(d[a]>=near)poly.push([x[a],y[a],d[a]]);
   if((d[a]<near)!==(d[b]<near)){
    const u=(near-d[a])/(d[b]-d[a]);
    poly.push([x[a]+(x[b]-x[a])*u,y[a]+(y[b]-y[a])*u,near])
   }
  }
  for(const v of poly){v[0]=halfX+v[0]/v[2];v[1]=halfY+v[1]/v[2];v[2]=1/v[2]}
  for(let k=2;k<poly.length;k++)triangle(...poly[0],...poly[k-1],...poly[k],col)
 }
 function render(camera){
  const width=Math.min(innerWidth,960),height=Math.round(width/camera.aspect);
  if(!bitmap||W!==width||H!==height){
   W=elem.width=width;H=elem.height=height;halfX=.5*W;halfY=.5*H;
   bitmap=ctx.createImageData(W,H);pixels=new Uint32Array(bitmap.data.buffer);depth=new Float32Array(W*H)
  }
  for(let y=0;y<H;y++){
   const f=Math.min(1,y/(H*.43)),red=143+108*f,green=185+40*f,blue=201-16*f;
   pixels.fill(0xff000000|blue<<16|green<<8|red,y*W,(y+1)*W)
  }
  depth.fill(0);scene.updateMatrixWorld(true);
  const scale=halfY*camera.projectionMatrix.elements[5];
  scene.traverseVisible(mesh=>{
    if(!mesh.isMesh)return;
    const geo=mesh.geometry,{position,normal,color}=geo.attributes,idx=geo.index.array;
    const vertex=position.array,N=normal.array,tint=color.array;
    const L=mesh.matrixWorld.elements,E=matrix.multiplyMatrices(camera.matrixWorldInverse,mesh.matrixWorld).elements;
    const n=position.count,proj=mesh.userData.software??=Array.from({length:6},()=>new Float32Array(n));
    const [x,y,d,X,Y,Z]=proj;
    for(let i=0,v=0;i<n;i++,v+=3){
     const u=vertex[v],b=vertex[v+1],c=vertex[v+2];
     x[i]=(E[0]*u+E[4]*b+E[8]*c+E[12])*scale;
     y[i]=-(E[1]*u+E[5]*b+E[9]*c+E[13])*scale;
     d[i]=-(E[2]*u+E[6]*b+E[10]*c+E[14]);Z[i]=1/d[i];
     X[i]=halfX+x[i]*Z[i];Y[i]=halfY+y[i]*Z[i]
    }
    for(let a=0;a<idx.length;a+=3){
     const i=idx[a],j=idx[a+1],k=idx[a+2],zmax=max(d[i],d[j],d[k]);
     if(zmax<near)continue;
     const clip=min(d[i],d[j],d[k])<near;
     if(!clip&&(max(X[i],X[j],X[k])<0||min(X[i],X[j],X[k])>=W||max(Y[i],Y[j],Y[k])<0||min(Y[i],Y[j],Y[k])>=H))continue;
     const v=i*3,xx=N[v],yy=N[v+1],zz=N[v+2];
     const nx=L[0]*xx+L[4]*yy+L[8]*zz,ny=L[1]*xx+L[5]*yy+L[9]*zz,nz=L[2]*xx+L[6]*yy+L[10]*zz;
     const sun=max(0,-.52*nx+.59*ny-.61*nz),shine=.53+ny*.16+.79*sun;
     const fog=min(.78,max(0,min(d[i],d[j],d[k])-27)*.006);
     const r=min(255,255*sqrt(tint[v]*shine)*(1-fog)+245*fog);
     const g=min(255,249*sqrt(tint[v+1]*shine)*(1-fog)+222*fog);
     const b=min(255,238*sqrt(tint[v+2]*shine)*(1-fog)+192*fog);
     const col=0xff000000|b<<16|g<<8|r;
     if(clip)clipped(x,y,d,i,j,k,col);
     else triangle(X[i],Y[i],Z[i],X[j],Y[j],Z[j],X[k],Y[k],Z[k],col)
    }
  });
  ctx.putImageData(bitmap,0,0)
 }
 return {render,elem}
};
