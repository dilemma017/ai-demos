// ---------- geometry, generated at any level of detail ----------
const keyf=K=>x=>{if(x<=K[0][0])return K[0][1];for(let i=1;i<K.length;i++)if(x<=K[i][0]){const a=K[Math.max(0,i-2)],b=K[i-1],c=K[i],d=K[Math.min(K.length-1,i+1)],h=c[0]-b[0],t=(x-b[0])/h;
  const m0=(c[1]-a[1])/((c[0]-a[0])||1)*h,m1=(d[1]-b[1])/((d[0]-b[0])||1)*h,t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*b[1]+(t3-2*t2+t)*m0+(-2*t3+3*t2)*c[1]+(t3-t2)*m1}return K[K.length-1][1]};
class Mesh{constructor(){this.v=[];this.i=[]}// pos3 nrm3 uv2 id
  grid(nu,nv,f,id,flip,uvf){const b=this.v.length/9,P=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)P.push(f(i/nu,j/nv));const w=nu+1,g=(i,j)=>P[clamp(j,0,nv)*w+clamp(i,0,nu)];
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const a=g(i-1,j),c=g(i+1,j),d=g(i,j-1),e=g(i,j+1),p=g(i,j);let ux=c[0]-a[0],uy=c[1]-a[1],uz=c[2]-a[2],vx=e[0]-d[0],vy=e[1]-d[1],vz=e[2]-d[2];
      let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,l=Math.hypot(nx,ny,nz)||1;if(flip)l=-l;const u=uvf?uvf(i/nu,j/nv):[i/nu,j/nv];this.v.push(p[0],p[1],p[2],nx/l,ny/l,nz/l,u[0],u[1],id)}
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=b+j*w+i;this.i.push(a,a+1,a+w,a+1,a+w+1,a+w)}return this}
  flat(){// split for faceted look
    const v=[],i=[];for(let k=0;k<this.i.length;k+=3){const a=[0,1,2].map(q=>this.v.slice(this.i[k+q]*9,this.i[k+q]*9+9));const u=[a[1][0]-a[0][0],a[1][1]-a[0][1],a[1][2]-a[0][2]],w=[a[2][0]-a[0][0],a[2][1]-a[0][1],a[2][2]-a[0][2]];
      let n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.hypot(...n)||1;const s=[0,1,2].reduce((q,t)=>q+a[0][3+t]*n[t],0)<0?-l:l;for(const p of a){p[3]=n[0]/s;p[4]=n[1]/s;p[5]=n[2]/s;i.push(v.length/9);v.push(...p)}}this.v=v;this.i=i;return this}
  box(x0,x1,y0,y1,z0,z1,id){const F=[[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[0,0,-1]],[[x1,y0,z1],[x0,y0,z1],[x0,y1,z1],[x1,y1,z1],[0,0,1]],[[x0,y0,z1],[x0,y0,z0],[x0,y1,z0],[x0,y1,z1],[-1,0,0]],[[x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0],[1,0,0]],[[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1],[0,1,0]],[[x0,y0,z1],[x1,y0,z1],[x1,y0,z0],[x0,y0,z0],[0,-1,0]]];
    for(const f of F){const b=this.v.length/9;[[0,0],[1,0],[1,1],[0,1]].forEach((u,k)=>this.v.push(...f[k],...f[4],...u,id));this.i.push(b,b+1,b+2,b,b+2,b+3)}return this}
  tube(pts,rad,ns,id){return this.grid(ns,pts.length-1,(a,t)=>{const k=Math.round(t*(pts.length-1)),p=pts[k],q=pts[Math.min(k+1,pts.length-1)],o=pts[Math.max(k-1,0)];let d=[q[0]-o[0],q[1]-o[1],q[2]-o[2]],l=Math.hypot(...d)||1;d=d.map(x=>x/l);let s=Math.abs(d[1])>.8?[1,0,0]:[0,1,0];
    let e=[d[1]*s[2]-d[2]*s[1],d[2]*s[0]-d[0]*s[2],d[0]*s[1]-d[1]*s[0]],m=Math.hypot(...e);e=e.map(x=>x/m);const g=[d[1]*e[2]-d[2]*e[1],d[2]*e[0]-d[0]*e[2],d[0]*e[1]-d[1]*e[0]],c=Math.cos(a*TAU),n=Math.sin(a*TAU),r=typeof rad=='function'?rad(t):rad;return[p[0]+(e[0]*c+g[0]*n)*r,p[1]+(e[1]*c+g[1]*n)*r,p[2]+(e[2]*c+g[2]*n)*r]},id,true)}
  xf(f){for(let k=0;k<this.v.length;k+=9){const r=f(this.v.slice(k,k+3),this.v.slice(k+3,k+6));for(let q=0;q<3;q++){this.v[k+q]=r[0][q];this.v[k+3+q]=r[1][q]}}return this}
  add(m){const b=this.v.length/9;for(const x of m.v)this.v.push(x);for(const x of m.i)this.i.push(x+b);return this}}
// car bodies: rear rows [y,halfwidth,z]
const SPEC={
 you:{r:[[.275,.82,-2.0],[.345,.93,-2.18],[.43,.965,-2.25],[.56,.97,-2.24],[.665,.955,-2.165],[.80,.935,-2.15],[.87,.92,-2.235],[.905,.90,-2.25]],
  yS:[[-2.25,.905],[-1.9,.885],[-1.3,.915],[-.5,.845],[.4,.81],[1.3,.815],[1.85,.72],[2.28,.585]],hw:[[-2.25,.97],[-1.35,1.0],[-.3,.935],[.4,.925],[1.35,.975],[1.95,.93],[2.28,.80]],
  cr:[[-2.25,.005],[-1.8,.02],[-1,.0],[.8,.03],[1.35,-.045],[1.9,-.02],[2.28,.02]],H:[[-2.05,-.03],[-1.7,.075],[-1.2,.225],[-.6,.35],[-.15,.388],[.25,.36],[.7,.205],[1.18,-.03]],wb:[[-2.05,.62],[-1.4,.72],[-.6,.80],[.2,.80],[.8,.76],[1.18,.70]],zf:2.28,yf:.17,ax:[-1.46,1.36],wr:.355,tr:.845,win:[-1.72,-.62,.30,1.06,-1.12,.80]},
 sedan:{r:[[.22,.80,-2.15],[.34,.88,-2.29],[.48,.91,-2.34],[.62,.915,-2.33],[.76,.90,-2.28],[.92,.88,-2.27],[1.0,.86,-2.28],[1.03,.84,-2.27]],
  yS:[[-2.3,1.03],[-1.3,1.03],[0,.97],[1.2,.93],[2.0,.80],[2.35,.70]],hw:[[-2.3,.915],[-1.3,.925],[.4,.91],[1.4,.92],[2.0,.88],[2.35,.76]],cr:[[-2.3,.02],[-1.5,.03],[.9,.03],[1.6,.0],[2.35,.02]],
  H:[[-1.75,-.03],[-1.35,.17],[-.85,.39],[-.2,.46],[.3,.42],[.75,.22],[1.2,-.03]],wb:[[-1.75,.70],[-.6,.80],[.4,.80],[1.2,.72]],zf:2.35,yf:.2,ax:[-1.38,1.42],wr:.33,tr:.78,win:[-1.55,-.92,.36,1.1,-1.25,.86]},
 suv:{r:[[.28,.84,-2.12],[.42,.92,-2.25],[.56,.95,-2.29],[.74,.95,-2.26],[.90,.935,-2.22],[1.06,.92,-2.20],[1.14,.91,-2.18],[1.18,.90,-2.15]],
  yS:[[-2.2,1.18],[-1,1.14],[.6,1.06],[1.5,1.0],[2.1,.90],[2.3,.80]],hw:[[-2.2,.95],[0,.95],[1.4,.955],[2,.92],[2.3,.80]],cr:[[-2.2,0],[.9,.03],[2.3,.02]],
  H:[[-2.16,.0],[-2.04,.24],[-1.88,.48],[-1.4,.555],[-.3,.57],[.2,.50],[.7,.26],[1.15,-.03]],wb:[[-2.16,.80],[-.5,.84],[.4,.83],[1.15,.76]],zf:2.3,yf:.26,ax:[-1.36,1.40],wr:.37,tr:.81,win:[-2.14,-1.86,.30,1.05,-1.72,.80]},
 hatch:{r:[[.22,.78,-1.86],[.34,.85,-1.98],[.48,.88,-2.02],[.64,.88,-2.0],[.80,.87,-1.95],[.94,.855,-1.93],[1.0,.845,-1.92],[1.03,.835,-1.90]],
  yS:[[-1.95,1.03],[-.9,1.0],[.5,.95],[1.3,.90],[1.85,.80],[2.03,.70]],hw:[[-1.95,.88],[0,.885],[1.25,.89],[1.75,.85],[2.03,.74]],cr:[[-1.95,0],[.8,.03],[2.03,.02]],
  H:[[-1.90,.0],[-1.74,.22],[-1.5,.42],[-.9,.50],[-.2,.51],[.25,.44],[.7,.22],[1.1,-.03]],wb:[[-1.9,.74],[-.5,.785],[.4,.78],[1.1,.71]],zf:2.03,yf:.2,ax:[-1.2,1.28],wr:.32,tr:.76,win:[-1.86,-1.46,.32,1.0,-1.3,.78]}};
const LOD=[{t:56,q:16,r:12,x:28,cz:36,cp:16,w:36},{t:28,q:9,r:6,x:14,cz:18,cp:9,w:20},{t:14,q:6,r:3,x:8,cz:9,cp:5,w:12},{t:6,q:3,r:1,x:2,cz:5,cp:2,w:6}];
function wheelMesh(m,x,y,z,r,w,seg,side,simple){const prof=simple?[[-.5,.0],[-.5,1],[.5,1],[.5,.0]]:[[-.5,.70],[-.5,.90],[-.42,.985],[-.25,1],[.25,1],[.42,.985],[.5,.90],[.47,.72],[.40,.69],[.30,.62],[.33,.2],[.35,0]];const n=prof.length-1;
  m.grid(seg,n,(a,t)=>{const p=prof[Math.round(t*n)];return[x+side*p[0]*w,y+Math.sin(a*TAU)*p[1]*r,z+Math.cos(a*TAU)*p[1]*r]},4,side>0,(a,t)=>[a,prof[Math.round(t*n)][1]])}
function mir(m,s,x,y,z){m.grid(12,8,(a,t)=>{const p=a*TAU,q=t*PI,c=Math.sin(q);const e=v=>Math.sign(v)*Math.pow(Math.abs(v),.62);return[s*x+e(c*Math.cos(p))*.105,y+e(Math.cos(q))*.066,z+c*Math.sin(p)*(Math.sin(p)>0?.12:.045)]},7,true);m.box(s*x-(s>0?.16:-.02),s*x+(s>0?-.02:.16),y-.075,y-.045,z,z+.07,5)}
function carMesh(name,lod){const m=new Mesh,Q=LOD[lod];
  if(name=='truck'){// cab-over box truck
    m.box(-1.22,1.22,.95,3.45,-4.1,1.95,6);m.grid(lod>2?2:14,lod>2?3:12,(a,t)=>{const x=(a*2-1)*1.18,y=.55+t*2.15,rx=Math.pow(Math.abs(a*2-1),6)*.22;return[x,y,4.05-rx-Math.max(0,t-.45)*.32]},2,false);
    m.box(-1.18,1.18,.55,2.68,2.2,3.80,7);m.box(-1.1,1.1,.5,.95,-4.05,2.2,5);m.box(-1.2,1.2,.52,.72,-4.12,-4.0,8);
    for(const z of[-3.0,-2.0,2.95])for(const s of[-1,1])wheelMesh(m,s*.98,.48,z,.48,.34,Q.w>>1,s,lod>2);return m}
  const S=SPEC[name],R=S.r,nR=R.length-1,yS=keyf(S.yS),hw=keyf(S.hw),cr=keyf(S.cr),H=keyf(S.H),wb=keyf(S.wb),y0=R[0][0],y1=R[nR][0];
  const rowY=keyf(R.map((r,i)=>[i/nR,r[0]])),rowW=keyf(R.map((r,i)=>[i/nR,r[1]])),rowZ=keyf(R.map((r,i)=>[i/nR,r[2]]));
  const hwR=Math.max(...R.map(r=>r[1])),rearZ=(e,q)=>rowZ(q)+Math.pow(Math.abs(e),4.5)*.36*(1-.35*sst(.7,1,q))+Math.pow(Math.abs(e),2)*.05;
  const fz=keyf([[0,-.13],[.2,-.02],[.42,0],[.7,-.07],[1,-.30]]),frontZ=(e,q)=>S.zf+fz(q)-Math.pow(Math.abs(e),2.6)*.46,fp=keyf([[0,.88],[.3,1],[.6,.985],[1,.90]]),sp=keyf([[0,.90],[.10,.95],[.45,1],[.66,.985],[.86,.955],[1,.90]]);
  const len=S.zf-R[3][2],z0=R[3][2],Z=t=>z0+t*len;
  const qOf=q=>(rowY(q)-y0)/(y1-y0); // row -> height fraction
  const side=(t,q)=>{const z=Z(t),h=qOf(q),b=lerp(S.yf,y0,sst(.5,0,t)),y=lerp(b,yS(z),h),a=sst(0,.16,t),f=sst(.84,1,t),pr=lerp(lerp(rowW(q)/hwR,sp(h),a),fp(h),f);const bulge=.028*(Math.exp(-Math.pow((z-S.ax[0])/.42,2))+Math.exp(-Math.pow((z-S.ax[1])/.40,2)))*sst(.1,.5,h)*sst(1.05,.75,h);
    return[hw(z)*pr+bulge,y,lerp(rearZ(1,q),frontZ(1,h),t)]};
  const wmid=Q.t>>1;
  for(const s of[-1,1]){m.grid(Q.t,Q.q,(t,q)=>{const p=side(t,q);return[s*p[0],p[1],p[2]]},0,s<0,(t,q)=>[t,qOf(q)]);
    m.grid(Q.t,Q.r,(t,r)=>{const e=side(t,1),z=Z(t),k=1-r;const x=e[0]*k;return[s*x,e[1]+cr(z)*(1-k*k)+.012*(1-Math.pow(k,8)),lerp(rearZ(k,1),frontZ(k,1),t)]},0,s<0,(t,r)=>[t,1+r]);
    if(1)m.grid(Q.t,1,(t,r)=>{const e=side(t,0);return[s*e[0]*(1-r),e[1],e[2]]},5,s>0)}
  m.grid(Q.x,Q.q+4>>0,(a,q)=>{const e=a*2-1;return[e*side(0,q)[0],rowY(q),rearZ(e,q)]},1,true,(a,q)=>[a*2-1,qOf(q)]);
  m.grid(Q.x,Q.q,(a,q)=>{const e=a*2-1,p=side(1,q),h=qOf(q);return[e*p[0],p[1]+cr(S.zf)*(1-e*e)*(q>.99?1:0),frontZ(e,h)]},2,false,(a,q)=>[a*2-1,qOf(q)]);
  // cabin: superellipse shell
  const c0=S.H[0][0],c1=S.H[S.H.length-1][0];m.grid(Q.cp*2,Q.cz,(a,t)=>{const z=lerp(c0,c1,t),ph=a*PI,c=Math.cos(ph),n=Math.sin(ph),x=wb(z)*Math.sign(c)*Math.pow(Math.abs(c),.62),b=yS(z)+cr(z)*.6-.05;return[-x,b+(H(z)+.05)*Math.pow(n,.70),z]},3,false,(a,t)=>[1-Math.abs(a*2-1),t]);
  for(const z of S.ax)for(const s of[-1,1])wheelMesh(m,s*S.tr,S.wr,z,S.wr,.285,Q.w,s,lod>2);
  if(name=='you'&&lod<3){for(const s of[-1,1]){m.tube([[s*.46,.335,-2.32],[s*.46,.335,-2.27],[s*.46,.335,-2.05]],.052,Q.w>>1,8);mir(m,s,.90,.935,.46)}for(let k=-3;k<=3;k++)m.box(k*.135-.006,k*.135+.006,.25,.34,-2.20,-1.9,5)}
  else if(lod<3)for(const s of[-1,1])mir(m,s,wb(.6)+.16,yS(.6)+.13,.60);
  return m}
function palmMesh(lod){const m=new Mesh,R=rng(77),nT=[12,7,4,2][lod],ns=[10,7,5,3][lod],nf=[25,16,10,9][lod],fs=[8,5,3,3][lod],H=8.6;const P=[];for(let i=0;i<=nT;i++){const t=i/nT;P.push([.9*t*t,H*t,.25*Math.sin(t*2)])}
  m.tube(P,t=>.20*(1-.42*t)+.13*Math.exp(-t*14)+(lod?0:.012*Math.sin(t*170)),ns,0);const T=P[nT];
  for(let k=0;k<nf;k++){const az=k*2.39996+R()*.3,e=k/nf,up=lerp(1.25,-.62,Math.pow(e,.9))+R()*.15,len=lerp(2.5,3.35,Math.min(1,e*1.6))*(.9+R()*.2),wd=.70;const C=[];let p=[T[0],T[1]-.05,T[2]],a=up;for(let i=0;i<=fs;i++){C.push([p.slice(),a]);const d=len/fs;p=[p[0]+Math.cos(az)*Math.cos(a)*d,p[1]+Math.sin(a)*d,p[2]+Math.sin(az)*Math.cos(a)*d];a-=(1.35+.5*e)/fs}
    const sx=-Math.sin(az),sz=Math.cos(az);m.grid(lod<2?2:1,fs,(u,t)=>{const c=C[Math.round(t*fs)],w=(u*2-1)*wd*(lod==3?[.18,.62,.50,.04][Math.round(t*3)]:.55+.45*Math.sin(Math.min(1,t*1.4+.25)*PI*.5)),dr=lod<2?-Math.abs(u*2-1)*.30*wd:0;return[c[0][0]+sx*w,c[0][1]+dr,c[0][2]+sz*w]},1,false,(u,t)=>[u*.375,1-t*.985])}
  if(lod<2)for(let k=0;k<9;k++){const az=k*.7+.2;m.grid(1,2,(u,t)=>{const r=.28+.35*t,w=(u-.5)*1.0;return[T[0]+Math.cos(az)*r-Math.sin(az)*w,T[1]-.25-t*1.7,T[2]+Math.sin(az)*r+Math.cos(az)*w]},2,false,(u,t)=>[u*.375,.75-t*.6])}
  return m}
function cardMesh(kind,lod){const m=new Mesh,R=rng(5),B=kind=='bush',uv=B?[.385,.995,.01,.545]:[.385,.995,.585,.999];const n=B?[6,3,2,1][lod]:[3,2,2,1][lod];for(let k=0;k<n;k++){const a=k*PI/n+(lod==3?0:.3),t=B&&lod<2?(R()-.5)*.5:0,o=B&&lod<2?(R()-.5)*.7:0;const w=B?1.25:1.0,h=B?1.75:1.05;
    m.grid(1,1,(u,v)=>{const x=(u*2-1)*w,y=v*h-(B?.12:.04);return[Math.cos(a)*x+Math.sin(a)*(o+y*t),y,Math.sin(a)*x-Math.cos(a)*(o+y*t)]},B?1:3,false,(u,v)=>[lerp(uv[0],uv[1],k&1?1-u:u),lerp(uv[3],uv[2],v)])}
  for(let k=0;k<m.v.length;k+=9){const x=m.v[k],y=m.v[k+1]-.5,z=m.v[k+2],l=Math.hypot(x,y+.4,z)||1;m.v[k+3]=x/l;m.v[k+4]=(y+.4)/l;m.v[k+5]=z/l}return m}
function rockMesh(lod){const m=new Mesh,s=[14,8,5,3][lod];m.grid(s*2,s,(a,t)=>{const p=a*TAU,q=t*PI,x=Math.sin(q)*Math.cos(p),y=Math.cos(q),z=Math.sin(q)*Math.sin(p);const k=(i,f)=>Math.sin(x*f+i)*Math.sin(y*f*1.1+i*2)*Math.sin(z*f+i*3);let r=1+.28*k(1,2.1)+.17*k(4,4.3)+.08*k(2,8.7);r=Math.min(r,1.02);return[x*r*1.15,y*r*.72+.2,z*r]},4,true);return m}
function lampMesh(lod){const m=new Mesh,n=[9,6,5,3][lod];const P=[[0,0,0],[0,3,0],[0,6.4,0],[.12,7.4,0],[.55,7.95,0],[1.5,8.15,0],[2.4,8.2,0]];if(lod>2){m.box(-.09,.09,0,8,-.09,.09,5);m.box(0,2.5,7.95,8.15,-.09,.09,5);m.box(1.7,2.6,7.85,7.97,-.16,.16,9);return m}
  m.tube(P,t=>.085-.04*t,n,5);m.box(2.05,2.95,8.12,8.24,-.15,.15,5);m.box(2.12,2.88,8.085,8.125,-.11,.11,9);m.box(-.16,.16,0,.5,-.16,.16,5);return m}
function signMesh(){const m=new Mesh;m.box(-.05,.05,0,1.0,-.03,.03,5);m.box(-.42,.42,.85,1.75,-.05,-.02,10);return m}
function houseMesh(){const m=new Mesh;m.box(-5,5,-4,5.6,-4,4,11);m.box(-5.4,5.4,5.6,5.95,-4.4,4.4,12);m.box(1,9,-4,3.0,-3.2,3.6,11);m.box(.8,9.3,3.0,3.3,-3.5,3.9,12);m.box(-3.6,-.8,5.95,8.0,-1.6,1.8,11);m.box(-3.9,-.5,8.0,8.25,-1.9,2.1,12);return m}
// strips along the road, per chunk
const CH=100,NCH=L/CH;
const LATS=[[-330,-240,-180,-135,-102,-80,-64,-52,-43,-36,-31,-27,-23.5,-20.5,-18,-16.2,-14.8,-13.6,-12.6,-11.7,-10.9,-10.2,-9.5,-8.5],[8.5,9.5,10.4,11.6,13,14.6,16.4,18.5,21,23.8,27,30.5,34.5,39,44,50,58]],
 LATM=[[-330,-200,-135,-90,-64,-46,-34,-26,-20,-16,-13.4,-11.4,-9.8,-8.5],[8.5,9.8,12,15,19,24,30,37,46,58]],LATL=[[-240,-120,-60,-30,-17,-12,-8.5],[8.5,11,17,26,38,56]];
function terrainStrip(z0,lod){const D=[2.5,5,10,20][lod],n=CH/D,La=lod<1?LATS:lod<3?LATM:LATL,m=new Mesh;for(let s=0;s<2;s++){const U=La[s];m.grid(U.length-1,n,(a,t)=>{const u=U[Math.round(a*(U.length-1))],z=z0+t*CH;let y=ground(z,u);return[cx(z)+u,y,z]},20+s,s==0?false:false,(a,t)=>[U[Math.round(a*(U.length-1))],z0+t*CH])}
  // true normals
  for(let k=0;k<m.v.length;k+=9){const u=m.v[k+6],z=m.v[k+7],e=lod?1.6:.8,gx=(ground(z,u+e)-ground(z,u-e))/(2*e),gz=(ground(z+e,u)-ground(z-e,u))/(2*e)-gx*dcx(z),l=Math.hypot(gx,1,gz);m.v[k+3]=-gx/l;m.v[k+4]=1/l;m.v[k+5]=-gz/l}return m}
function roadStrip(z0,lod){const D=[4,5,10,5][lod],n=CH/D,w=[8,4,2,6][lod],m=new Mesh;m.grid(w,n,(a,t)=>{const z=z0+t*CH,u=lerp(-8.55,8.55,a);return[cx(z)+u,cy(z)+(lod==3?0:-.0006*u*u+.02),z]},30,false,(a,t)=>[lerp(-8.55,8.55,a),z0+t*CH]);
  for(let k=0;k<m.v.length;k+=9){const z=m.v[k+7],u=m.v[k+6],gy=dcy(z),l=Math.hypot(.0012*u,1,gy);m.v[k+3]=(.0012*u)/l;m.v[k+4]=1/l;m.v[k+5]=-gy/l}return m}
function railStrip(z0,lod){const D=[4,5,10,20][lod],n=CH/D,m=new Mesh;const P=lod<2?[[0,.44],[.035,.47],[.045,.52],[0,.56],[0,.62],[.045,.66],[.035,.71],[0,.74]]:[[0,.44],[0,.74]];for(const s of[-1,1]){m.grid(P.length-1,n,(a,t)=>{const p=P[Math.round(a*(P.length-1))],z=z0+t*CH;return[cx(z)+s*(8.95-p[0]),cy(z)+p[1],z]},13,s>0,(a,t)=>[a,z0+t*CH]);
    const st=lod>2?10:4;for(let z=z0;z<z0+CH;z+=st)m.box(cx(z)+s*9.0-.05,cx(z)+s*9.0+.05,cy(z)-.3,cy(z)+.72,z-.07,z+.07,5)}return m}
