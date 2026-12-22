const V3=THREE.Vector3,M4=THREE.Matrix4,Col=THREE.Color;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
let seed=7;const rnd=()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const rr=(a,b)=>a+(b-a)*rnd(),pick=a=>a[Math.floor(rnd()*a.length)];
const C=h=>{const c=new Col(h);return[c.r,c.g,c.b]},mul=(c,k)=>[c[0]*k,c[1]*k,c[2]*k],jit=(c,a=.08)=>mul(c,1+rr(-a,a));

/* ---------- global uniforms ---------- */
const LB=[-84,-22,216,92];
const U={uT:{value:0},uSun:{value:new V3(0,.2,-1)},uZen:{value:new Col},uMid:{value:new Col},uHor:{value:new Col},uGlow:{value:new Col},uSunC:{value:new Col},
 uLM:{value:null},uNoise:{value:null},uFogK:{value:.0017},uNight:{value:0}};
const SKY=`uniform float uT,uFogK,uNight;uniform vec3 uSun,uZen,uMid,uHor,uGlow,uSunC;uniform sampler2D uLM,uNoise;
vec3 skyC(vec3 d){float y=max(d.y,0.);vec3 c=mix(uHor,uMid,smoothstep(0.,.24,y));c=mix(c,uZen,smoothstep(.1,.8,y));
 vec3 sd=normalize(vec3(uSun.x,max(uSun.y,-.03),uSun.z));float s=max(dot(d,sd),0.);
 return c+uGlow*(pow(s,4.)*.32*exp(-y*4.5)+pow(s,28.)*.34+pow(s,260.)*.8);}`;

/* ---------- textures ---------- */
function canvasTex(w,h,draw,o={}){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);
 if(!o.clamp)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;if(!o.data)t.colorSpace=THREE.SRGBColorSpace;return t}
function noiseTex(){const n=256,a=new Float32Array(n*n),lay=(f,amp)=>{const g=Array.from({length:f*f},rnd);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n*f,v=y/n*f,i=u|0,j=v|0,s=ss(0,1,u-i),t=ss(0,1,v-j),q=(a,b)=>g[(b%f)*f+a%f];
  a[y*n+x]+=amp*lerp(lerp(q(i,j),q(i+1,j),s),lerp(q(i,j+1),q(i+1,j+1),s),t)}};
 for(let f=4,m=.5;f<=128;f*=2,m*=.55)lay(f,m);const b=a.slice(),out=new Uint8Array(n*n*4);let lo=9,hi=-9;for(const v of a){lo=Math.min(lo,v);hi=Math.max(hi,v)}
 for(let i=0;i<n*n;i++){const v=(a[i]-lo)/(hi-lo),x=i%n,y=i/n|0,dx=a[y*n+(x+1)%n]-a[y*n+(x+n-1)%n],dy=a[((y+1)%n)*n+x]-a[((y+n-1)%n)*n+x];out.set([v*255,clamp(.5+dx*2.2)*255,clamp(.5+dy*2.2)*255,rnd()*255],i*4)}
 const t=new THREE.DataTexture(out,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t}
const speck=(g,w,h,n,a)=>{for(let i=0;i<n;i++){g.fillStyle=`rgba(${rnd()<.5?'0,0,0':'255,255,255'},${rnd()*a})`;const s=rr(1,3);g.fillRect(rnd()*w,rnd()*h,s,s)}};
const T={
 plaster:()=>canvasTex(512,512,(g,w,h)=>{g.fillStyle='#ececec';g.fillRect(0,0,w,h);speck(g,w,h,9000,.05);for(let i=0;i<46;i++){const x=rnd()*w,y=rnd()*h,l=rr(40,200),q=g.createLinearGradient(0,y,0,y+l);q.addColorStop(0,'rgba(70,60,50,.10)');q.addColorStop(1,'rgba(70,60,50,0)');g.fillStyle=q;g.fillRect(x,y,rr(3,22),l)}}),
 wood:()=>canvasTex(512,512,(g,w,h)=>{for(let i=0;i<16;i++){const x=i*32;g.fillStyle=`hsl(0,0%,${rr(70,92)}%)`;g.fillRect(x,0,32,h);for(let k=0;k<26;k++){g.fillStyle=`rgba(0,0,0,${rnd()*.13})`;g.fillRect(x+rnd()*30,0,rr(.6,2),h)}g.fillStyle='rgba(0,0,0,.62)';g.fillRect(x,0,2.5,h);g.fillStyle='rgba(255,255,255,.2)';g.fillRect(x+3,0,1.5,h)}speck(g,w,h,3000,.08)}),
 tile:()=>canvasTex(512,512,(g,w,h)=>{for(let y=0;y<8;y++)for(let x=0;x<8;x++){const X=x*64,Y=y*64,b=rr(.78,1),q=g.createLinearGradient(X,0,X+64,0);[[0,.35],[.16,.95],[.34,1],[.55,.7],[.8,.62],[1,.4]].forEach(([p,v])=>q.addColorStop(p,`rgb(${v*b*245|0},${v*b*245|0},${v*b*248|0})`));g.fillStyle=q;g.fillRect(X,Y,64,64);const s=g.createLinearGradient(0,Y,0,Y+64);s.addColorStop(0,'rgba(0,0,0,.6)');s.addColorStop(.2,'rgba(0,0,0,.08)');s.addColorStop(.9,'rgba(255,255,255,.12)');s.addColorStop(1,'rgba(0,0,0,.5)');g.fillStyle=s;g.fillRect(X,Y,64,64)}}),
 conc:()=>canvasTex(512,512,(g,w,h)=>{g.fillStyle='#d8d6d0';g.fillRect(0,0,w,h);speck(g,w,h,16000,.09);for(let i=0;i<60;i++){const q=g.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,'rgba(60,62,52,.13)');q.addColorStop(1,'rgba(60,62,52,0)');g.save();g.translate(rnd()*w,rnd()*h);g.scale(rr(12,60),rr(20,110));g.fillStyle=q;g.fillRect(-1,-1,2,2);g.restore()}g.fillStyle='rgba(0,0,0,.28)';g.fillRect(0,0,w,2);g.fillRect(0,0,2,h)}),
 stone:()=>canvasTex(512,512,(g,w,h)=>{g.fillStyle='#4b4a45';g.fillRect(0,0,w,h);for(let y=0;y<8;y++)for(let x=-1;x<8;x++){const v=rr(130,205),o=y%2*32;g.fillStyle=`rgb(${v},${v*.98|0},${v*.93|0})`;g.beginPath();g.roundRect(x*64+o+3,y*64+3,rr(54,59),rr(54,59),9);g.fill()}speck(g,w,h,9000,.12)}),
 leaf:()=>canvasTex(256,256,(g,w,h)=>{for(let i=0;i<250;i++){const a=rnd()*6.28,r=Math.sqrt(rnd())*104,v=rr(120,255);g.save();g.translate(128+Math.cos(a)*r,128+Math.sin(a)*r);g.rotate(rnd()*6.28);g.fillStyle=`rgb(${v*.95|0},${v|0},${v*.8|0})`;g.beginPath();g.ellipse(0,0,rr(7,15),rr(3,6.5),0,0,7);g.fill();g.restore()}},{clamp:1}),
 win:()=>canvasTex(1024,512,(g)=>{for(let i=0;i<8;i++){const X=i%4*256,Y=(i>>2)*256;g.save();g.beginPath();g.rect(X,Y,256,256);g.clip();g.translate(X,Y);const q=g.createLinearGradient(0,0,0,256);q.addColorStop(0,'#fff');q.addColorStop(1,'#c9b9a2');g.fillStyle=q;g.fillRect(0,0,256,256);
   if(i==0||i==5){g.fillStyle='#fffaf0';g.fillRect(0,0,256,256);g.fillStyle='#7d5c3f';for(let k=0;k<=4;k++){g.fillRect(k*62,0,7,256)}for(let k=0;k<=5;k++)g.fillRect(0,k*49,256,5);g.fillRect(118,0,20,256)}
   if(i==1||i==4){for(let k=0;k<32;k++){const L=128-Math.abs(k-15.5)*4;if(i==4&&k>10&&k<21)continue;g.fillStyle=`hsl(${i==1?38:20},${i==1?45:60}%,${rr(62,88)}%)`;g.fillRect(k*8,0,8,256)}}
   if(i==2||i==6||i==4){g.fillStyle='#6b4c37';g.fillRect(26,150,90,5);g.fillRect(150,96,80,5);for(let k=0;k<9;k++){g.fillStyle=pick(['#8b4b3c','#4c6a63','#b48b46','#5b5470']);g.fillRect(30+k*9,150-rr(18,38),7,38);g.clearRect(0,0,0,0)}g.fillStyle='#3f5a3a';for(let k=0;k<30;k++){g.beginPath();g.ellipse(190+rr(-26,26),78+rr(-26,16),12,5,rnd()*6,0,7);g.fill()}g.fillStyle='#57443a';g.fillRect(0,206,256,50)}
   if(i==3){g.fillStyle='rgba(120,95,70,.55)';for(let k=0;k<22;k++)g.fillRect(0,k*12,256,5)}
   if(i==7){g.fillStyle='rgba(50,40,38,.8)';g.beginPath();g.arc(150,120,24,0,7);g.fill();g.beginPath();g.ellipse(150,215,46,75,0,0,7);g.fill();g.fillStyle='#8a5b45';g.fillRect(20,70,60,46)}
   g.fillStyle='#4a4038';g.fillRect(0,0,256,6);g.fillRect(0,250,256,6);g.fillRect(0,0,6,256);g.fillRect(250,0,6,256);g.fillRect(124,0,8,256);g.restore()}},{clamp:1})};

/* ---------- materials ---------- */
function patch(m,o={}){m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aOn;varying float vOn;varying vec3 vW,vWN;uniform float uT;'+(o.vdecl||''))
  .replace('#include <begin_vertex>','#include <begin_vertex>\n'+(o.vert||''))
  .replace('#include <project_vertex>',`#include <project_vertex>
  vec4 w_=vec4(transformed,1.);vec3 n_=objectNormal;
  #ifdef USE_INSTANCING
  w_=instanceMatrix*w_;n_=mat3(instanceMatrix)*n_;
  #endif
  vW=(modelMatrix*w_).xyz;vWN=normalize(mat3(modelMatrix)*n_);vOn=${o.on?'aOn':'0.'};`);
 let f=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vOn;varying vec3 vW,vWN;\n'+SKY+(o.fdecl||''))
  .replace('#include <color_fragment>','#include <color_fragment>\n'+(o.color||''))
  .replace('#include <opaque_fragment>',`{
   vec3 wn=normalize(vWN);vec3 vd=normalize(vW-cameraPosition);
   vec2 luv=(vW.xz+wn.xz*.8-vec2(${LB[0]}.,${LB[1]}.))/vec2(${LB[2]}.,${LB[3]}.);vec4 L=texture2D(uLM,luv);
   float ly=L.a/(dot(L.rgb,vec3(.3333))+1e-4),dy=vW.y-ly;float at=dy>0.?exp(-dy*1.1):exp(dy*.09);
   float nf=wn.y>.5?.95:(wn.y<-.5?.45:.62);
   outgoingLight+=diffuseColor.rgb*L.rgb*at*nf;
   float el=uT-vOn,on=smoothstep(0.,.12,el);if(el<.8&&vOn>0.)on*=step(.45,fract(sin(floor(el*15.)*91.7+floor(vOn*37.))*4375.5));
   ${o.light||''}
  }
  #include <opaque_fragment>`)
  .replace('#include <fog_fragment>',`{vec3 fv=vW-cameraPosition;float fd=length(fv);fv/=fd;float fk=1.-exp(-fd*uFogK*(1.+.6*exp(-max(vW.y,0.)*.05)));gl_FragColor.rgb=mix(gl_FragColor.rgb,skyC(normalize(vec3(fv.x,max(fv.y,.035),fv.z))),fk);}`);
 if(o.round)f=f.replace('#include <normal_fragment_begin>',THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0','1.0'));
 s.fragmentShader=f};m.customProgramCacheKey=()=>JSON.stringify(o);return m}
const std=(p,o)=>patch(new THREE.MeshStandardMaterial({roughness:.88,vertexColors:true,...p}),o);
let MAT={},signTex,signCtx,shelf=[0,0,0];
const SG=2048;
function sign(w,h,draw){let[x,y,r]=shelf;if(x+w>SG){x=0;y+=r+4;r=0}signCtx.save();signCtx.translate(x,y);signCtx.beginPath();signCtx.rect(0,0,w,h);signCtx.clip();draw(signCtx,w,h);signCtx.restore();shelf=[x+w+4,y,Math.max(r,h)];return[(x+1)/SG,1-(y+h-1)/SG,(x+w-1)/SG,1-(y+1)/SG]}
function makeMats(){
 U.uNoise.value=noiseTex();const t={};for(const k in T)t[k]=T[k]();
 const sc=document.createElement('canvas');sc.width=sc.height=SG;signCtx=sc.getContext('2d');signTex=new THREE.CanvasTexture(sc);signTex.colorSpace=THREE.SRGBColorSpace;signTex.anisotropy=8;
 MAT={plaster:std({map:t.plaster}),wood:std({map:t.wood,bumpMap:t.wood,bumpScale:1.2}),tile:std({map:t.tile,bumpMap:t.tile,bumpScale:3,roughness:.55}),conc:std({map:t.conc}),stone:std({map:t.stone,bumpMap:t.stone,bumpScale:2}),
  flat:std({roughness:.75}),gloss:std({roughness:.32,metalness:.05},{light:'vec3 R=reflect(vd,wn);outgoingLight+=skyC(R)*(.035+.5*pow(1.-max(dot(-vd,wn),0.),5.));'}),
  cloth:std({side:THREE.DoubleSide},{vert:'transformed.x+=sin(uT*1.7+position.x*3.+position.z*2.)*.03*fract(position.y*.37);'}),
  leaf:std({map:t.leaf,alphaTest:.42,side:THREE.DoubleSide,alphaToCoverage:true},{round:1,vert:'float sw=sin(uT*1.25+position.x*.7+position.z*.9);transformed.x+=sw*.055;transformed.y+=sin(uT*2.1+position.x*2.)*.02;',light:'outgoingLight+=diffuseColor.rgb*uSunC*pow(max(dot(vd,uSun),0.),3.)*.16;'}),
  win:std({map:t.win,roughness:.2},{on:1,light:'vec3 R=reflect(vd,wn);float fr=.12+.88*pow(1.-max(dot(-vd,wn),0.),4.);outgoingLight=mix(mix(vec3(dot(outgoingLight,vec3(.33))),outgoingLight,.38)*.4+skyC(R)*fr*.85,outgoingLight*.3+skyC(R)*fr*.3+diffuseColor.rgb*(1.05+.35*sin(vOn*9.)),on);'}),
  sign:std({map:signTex},{on:1,light:'outgoingLight+=diffuseColor.rgb*on*.62;'}),
  lit:std({map:signTex},{on:1,light:'outgoingLight=outgoingLight*mix(1.,.55,on)+diffuseColor.rgb*on*.95;'}),
  glow:std({},{on:1,light:'outgoingLight=outgoingLight*.5+diffuseColor.rgb*on*5.;'})};
 return t}

/* ---------- merged geometry builder ---------- */
const _v=new V3,_n=new V3,_nm=new THREE.Matrix3;
const at=(M,x,y,z,ry=0,rx=0,rz=0)=>new M4().multiplyMatrices(M,new M4().makeRotationFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')).setPosition(x,y,z));
class Batch{
 constructor(chunk=44){this.b={};this.chunk=chunk}
 g(mat,x){const k=mat+'|'+(this.chunk?Math.floor(x/this.chunk):0);return this.b[k]||(this.b[k]={mat,p:[],n:[],u:[],c:[],o:[],i:[]})}
 quad(mat,M,a,b,c,d,col,uv=[0,0,1,1],on=0,nrm){const e1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],e2=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];
  _n.set(e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]);if(nrm)_n.set(...nrm);_n.normalize().transformDirection(M);
  let G;[a,b,c,d].forEach((q,i)=>{_v.set(q[0],q[1],q[2]).applyMatrix4(M);if(!i){G=this.g(mat,_v.x);G.k=G.p.length/3}G.p.push(_v.x,_v.y,_v.z);G.n.push(_n.x,_n.y,_n.z);G.c.push(col[0],col[1],col[2]);G.o.push(on)});
  G.u.push(uv[0],uv[1],uv[2],uv[1],uv[2],uv[3],uv[0],uv[3]);const k=G.k;G.i.push(k,k+1,k+2,k,k+2,k+3)}
 box(mat,M,x,y,z,w,h,d,col,o={}){const X=w/2,Y=h/2,Z=d/2,s=o.s||.5,on=o.on||0,sk=o.skip||'';const m=(o.rx||o.ry||o.rz)?at(M,x,y,z,o.ry||0,o.rx||0,o.rz||0):null;const Q=m||M,ox=m?0:x,oy=m?0:y,oz=m?0:z;
  const P=(a,b,c)=>[ox+a*X,oy+b*Y,oz+c*Z],uv=(a,b)=>[0,0,a*s,b*s];
  if(!sk.includes('f'))this.quad(mat,Q,P(-1,-1,1),P(1,-1,1),P(1,1,1),P(-1,1,1),col,uv(w,h),on);
  if(!sk.includes('b'))this.quad(mat,Q,P(1,-1,-1),P(-1,-1,-1),P(-1,1,-1),P(1,1,-1),col,uv(w,h),on);
  if(!sk.includes('r'))this.quad(mat,Q,P(1,-1,1),P(1,-1,-1),P(1,1,-1),P(1,1,1),col,uv(d,h),on);
  if(!sk.includes('l'))this.quad(mat,Q,P(-1,-1,-1),P(-1,-1,1),P(-1,1,1),P(-1,1,-1),col,uv(d,h),on);
  if(!sk.includes('t'))this.quad(mat,Q,P(-1,1,1),P(1,1,1),P(1,1,-1),P(-1,1,-1),col,uv(w,d),on);
  if(!sk.includes('d'))this.quad(mat,Q,P(-1,-1,-1),P(1,-1,-1),P(1,-1,1),P(-1,-1,1),col,uv(w,d),on)}
 geo(mat,M,geo,col,on=0){const p=geo.attributes.position,n=geo.attributes.normal,u=geo.attributes.uv;_nm.getNormalMatrix(M);_v.setFromMatrixPosition(M);const G=this.g(mat,_v.x),k=G.p.length/3;
  for(let i=0;i<p.count;i++){_v.fromBufferAttribute(p,i).applyMatrix4(M);_n.fromBufferAttribute(n,i).applyMatrix3(_nm).normalize();G.p.push(_v.x,_v.y,_v.z);G.n.push(_n.x,_n.y,_n.z);G.u.push(u?u.getX(i):0,u?u.getY(i):0);G.c.push(col[0],col[1],col[2]);G.o.push(on)}
  if(geo.index)for(const i of geo.index.array)G.i.push(k+i);else for(let i=0;i<p.count;i++)G.i.push(k+i)}
 cyl(mat,M,x,y,z,r0,r1,h,col,o={}){this.geo(mat,at(M,x,y+(o.c?0:h/2),z,o.ry||0,o.rx||0,o.rz||0),cylG(r1,r0,h,o.n||8),col,o.on||0)}
 ball(mat,M,x,y,z,sx,sy,sz,col,on=0,d=1){this.geo(mat,at(M,x,y,z).multiply(new M4().makeScale(sx,sy,sz)),d>1?ballG2:ballG,col,on)}
 build(parent,o={}){const out=[];for(const k in this.b){const b=this.b[k],g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(b.u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(b.c,3));g.setAttribute('aOn',new THREE.Float32BufferAttribute(b.o,1));g.setIndex(b.i);
   const m=new THREE.Mesh(g,MAT[b.mat]);m.castShadow=o.cast!==false&&b.mat!=='glow';m.receiveShadow=true;parent.add(m);out.push(m)}this.b={};return out}
}
const cg={},cylG=(a,b,h,n)=>cg[[a,b,h,n]]||(cg[[a,b,h,n]]=new THREE.CylinderGeometry(a,b,h,n));
const smooth=(g)=>{const p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<p.count;i++){_v.fromBufferAttribute(p,i).normalize();n.setXYZ(i,_v.x,_v.y,_v.z)}return g};
const ballG=smooth(new THREE.IcosahedronGeometry(1,1)),ballG2=smooth(new THREE.IcosahedronGeometry(1,3));

/* ---------- 2D light field: hundreds of lamps for the price of one texture lookup ---------- */
const lights=[];const addLight=(x,y,z,r,c,i,on)=>{const l={x,y,z,r,c:typeof c==='string'?C(c):c,i,on};lights.push(l);return l};
let lmRT,lmScene,lmCam,lmGeo;
const FLICK='if(el<.8&&TT>0.)on*=step(.45,fract(sin(floor(el*15.)*91.7+floor(TT*37.))*4375.5));';
function makeLightField(){lmRT=new THREE.WebGLRenderTarget(1296,552,{type:THREE.HalfFloatType,depthBuffer:false});U.uLM.value=lmRT.texture;lmScene=new THREE.Scene;lmCam=new THREE.Camera;
 lmGeo=new THREE.InstancedBufferGeometry;lmGeo.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));lmGeo.setIndex([0,1,2,0,2,3]);const n=lights.length;
 lmGeo.setAttribute('iP',new THREE.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(THREE.DynamicDrawUsage));lmGeo.setAttribute('iC',new THREE.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(THREE.DynamicDrawUsage));lmGeo.instanceCount=n;
 const m=new THREE.Mesh(lmGeo,new THREE.ShaderMaterial({uniforms:{uT:U.uT},side:THREE.DoubleSide,depthTest:false,depthWrite:false,transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneFactor,
  vertexShader:`attribute vec4 iP,iC;varying vec2 q;varying vec4 c;varying float y;uniform float uT;void main(){q=position.xy;y=iP.y;float el=uT-iC.w,on=smoothstep(0.,.12,el);${FLICK.replaceAll('TT','iC.w')}c=vec4(iC.rgb*on,1.);vec2 p=(iP.xz+q*iP.w-vec2(${LB[0]}.,${LB[1]}.))/vec2(${LB[2]}.,${LB[3]}.);gl_Position=vec4(p*2.-1.,0.,1.);}`,
  fragmentShader:`varying vec2 q;varying vec4 c;varying float y;void main(){float r=dot(q,q);if(r>1.)discard;float f=(1.-r);f=f*f*(.35+.65*f*f);gl_FragColor=vec4(c.rgb*f,dot(c.rgb,vec3(.3333))*f*y);}`}));m.frustumCulled=false;lmScene.add(m);writeLights(0)}
function writeLights(from){const P=lmGeo.attributes.iP,K=lmGeo.attributes.iC;for(let i=from;i<lights.length;i++){const l=lights[i];P.setXYZW(i,l.x,l.y,l.z,l.r);K.setXYZW(i,l.c[0]*l.i,l.c[1]*l.i,l.c[2]*l.i,l.on)}P.needsUpdate=K.needsUpdate=true}

/* ---------- time of day ---------- */
const DAY=[ // t, elevation deg, zenith, mid, horizon, glow, sun colour, sun power, hemisphere sky, ground, power, exposure
 [0,13,'#2a6db8','#78aed0','#f6cf98','#ffab50','#ffc582',7.6,'#a9c4e6','#a88e70',2.9,.9],
 [11,8.2,'#3166aa','#a3adb8','#ffc27c','#ff9a45','#ffaa5e',8,'#b0bfe2','#a88468',3.3,.98],
 [20,4.0,'#30559a','#c08f94','#ff9a58','#ff7a34','#ff8644',7.4,'#b8aed8','#a07864',3.4,1.06],
 [27,1.0,'#29437f','#a86d92','#ff7d4c','#ff5a2c','#ff6236',4,'#a098d0','#80626c',3,1.1],
 [32,-1.4,'#1d3270','#6d5b97','#f2835f','#e2502f','#ff5530',.5,'#7f8dd4','#5a5678',2.6,1.18],
 [38,-4.2,'#12235c','#37488f','#b57a8d','#7a3040','#7088d8',0,'#6480d6','#44507c',2.3,1.25],
 [50,-8,'#0b1743','#1f3578','#53659f','#221c34','#7088d8',0,'#5470c8','#34426e',2.0,1.28]];
DAY.forEach(k=>[2,3,4,5,6,8,9].forEach(i=>k[i]=new Col(k[i])));
let sunL,hemi,expo=1;
function setDay(t){let i=0;while(i<DAY.length-2&&t>DAY[i+1][0])i++;const a=DAY[i],b=DAY[i+1],f=clamp((t-a[0])/(b[0]-a[0])),c=(k,o)=>o.copy(a[k]).lerp(b[k],f),n=k=>lerp(a[k],b[k],f);
 const e=n(1)*Math.PI/180,az=.5+t*.0025;U.uSun.value.set(Math.sin(az)*Math.cos(e),Math.sin(e),-Math.cos(az)*Math.cos(e));c(2,U.uZen.value);c(3,U.uMid.value);c(4,U.uHor.value);c(5,U.uGlow.value);
 c(6,sunL.color);sunL.intensity=n(7);U.uSunC.value.copy(sunL.color).multiplyScalar(sunL.intensity);c(8,hemi.color);c(9,hemi.groundColor);hemi.intensity=n(10);expo=n(11);U.uNight.value=ss(24,40,t)}

function makeSky(scene){const m=new THREE.Mesh(new THREE.SphereGeometry(900,48,32),new THREE.ShaderMaterial({uniforms:U,side:THREE.BackSide,depthWrite:false,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:SKY+`varying vec3 d;
 float fb(vec2 p){return texture2D(uNoise,p).r*.55+texture2D(uNoise,p*2.3+.31).r*.28+texture2D(uNoise,p*5.7+.7).r*.17;}
 void main(){vec3 r=normalize(d);vec3 c=skyC(r);float y=r.y;
  if(y>0.){vec2 p=r.xz/(y+.16);vec2 w=vec2(uT*.0011,uT*.0004);
   float a=fb(p*vec2(.055,.13)+w);float cir=smoothstep(.47,.78,a)*smoothstep(.02,.2,y);
   float b=fb(p*.085+w*1.6+.4),b2=fb(p*.085+w*1.6+.4+normalize(uSun.xz)*.016);float cum=smoothstep(.54,.7,b)*smoothstep(.015,.12,y)*(1.-smoothstep(.45,.8,y));
   float lit=clamp(.5+(b-b2)*6.,0.,1.);vec3 hi=mix(uHor*1.05+uGlow*.28,uMid*1.2+uGlow*.1,smoothstep(.05,.6,y)),lo=mix(uZen,uMid,.6)*.86;
   c=mix(c,mix(lo,hi,lit),cum*.82);c=mix(c,hi*1.05,cir*.5);
   vec2 s=floor(r.xz/(y+.4)*190.);float h=fract(sin(dot(s,vec2(12.98,78.23)))*43758.5);c+=step(.9975,h)*(.6+.4*sin(uT*3.+h*900.))*smoothstep(33.,45.,uT)*smoothstep(.12,.5,y)*.8*(1.-cum);}
  vec3 sd=normalize(uSun);float s=dot(r,sd);c+=uSunC*.9*smoothstep(.99965,.99985,s)*step(-.002,y);
  vec3 mo=normalize(vec3(.55,.42,-.6));float m1=smoothstep(.99990,.99993,dot(r,mo)),m2=smoothstep(.99988,.99992,dot(r,normalize(mo+vec3(.006,.006,0.))));c+=vec3(1.,.95,.82)*max(m1-m2,0.)*(.3+uNight*1.6);
  gl_FragColor=vec4(c,1.);}`}));m.frustumCulled=false;m.renderOrder=-5;scene.add(m);return m}

function makeSea(scene){const g=new THREE.PlaneGeometry(1700,860,1,1);g.rotateX(-Math.PI/2);const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:U,vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
 fragmentShader:SKY+`varying vec3 w;vec2 nn(vec2 p){return texture2D(uNoise,p).gb-.5;}
 void main(){vec3 v=w-cameraPosition;float d=length(v);v/=d;vec2 p=w.xz;float k=1./(1.+d*.012);
  vec2 n=nn(p*vec2(.012,.02)+vec2(uT*.006,uT*.011))*.9+nn(p*vec2(.045,.07)+vec2(-uT*.013,uT*.02))*.8*mix(.55,1.,k)+nn(p*.19+vec2(uT*.03,uT*.04))*.62*k+nn(p*.6+uT*.07)*.4*k*k;
  vec3 N=normalize(vec3(n.x*.42,1.,n.y*.62));vec3 R=reflect(v,N);R.y=abs(R.y)+.012;vec3 R2=normalize(vec3(R.x,R.y+.2,R.z));R=normalize(R);
  float f=.03+.97*pow(1.-max(dot(-v,N),0.),5.);f=min(f,.56+.1*uNight);
  vec3 deep=mix(vec3(.008,.125,.23),vec3(.01,.035,.1),uNight)*(.6+1.1*dot(uMid,vec3(.33)));float sh=smoothstep(-58.,-27.,p.y)*smoothstep(75.,45.,p.x);deep=mix(deep,vec3(.05,.24,.24)*(.35+dot(uMid,vec3(.4))),sh*.75);
  vec3 c=mix(deep,mix(skyC(R2),skyC(R),.3+.5*uNight),f);
  float s=max(dot(R,normalize(vec3(uSun.x,max(uSun.y,.02),uSun.z))),0.);c+=uSunC*(pow(s,900.)*1.7+pow(s,120.)*.11)*step(-.03,uSun.y);
  float sw=sin(uT*.62+p.x*.045+texture2D(uNoise,vec2(p.x*.006,.2)).r*6.);float line=-30.5+sw*1.7+(texture2D(uNoise,vec2(p.x*.02,uT*.004)).r-.5)*4.;
  float fo=texture2D(uNoise,p*.09+vec2(uT*.01,-uT*.03)).r;float e=smoothstep(line-3.8,line,p.y);float foam=e*smoothstep(.42,.62,fo+e*.34);
  float l2=line-9.-sin(uT*.5+p.x*.03)*2.;foam=max(foam,smoothstep(1.3,0.,abs(p.y-l2))*smoothstep(.45,.68,fo)*.8);
  c=mix(c,(uHor*.6+uMid*.55+.05)*.95,foam*.85*smoothstep(90.,50.,abs(p.x-10.)));
  float fk=1.-exp(-d*uFogK*.3);c=mix(c,skyC(normalize(vec3(v.x,.03,v.z))),fk*.8);gl_FragColor=vec4(c,1.);}`}));m.position.set(40,-2.55,-446);scene.add(m);return m}

/* ---------- post: AO, bloom, light shafts, grade ---------- */
function makePost(R,W,H){
 const hf={type:THREE.HalfFloatType,depthBuffer:false},main=new THREE.WebGLRenderTarget(W,H,{type:THREE.HalfFloatType,samples:4});main.depthTexture=new THREE.DepthTexture(W,H,THREE.UnsignedIntType);
 const ao=new THREE.WebGLRenderTarget(W>>1,H>>1,{depthBuffer:false}),ray=new THREE.WebGLRenderTarget(W>>2,H>>2,hf),mips=[];for(let i=1;i<=6;i++)mips.push(new THREE.WebGLRenderTarget(Math.max(2,W>>i),Math.max(2,H>>i),hf));
 const cam=new THREE.Camera,sc=new THREE.Scene,tri=new THREE.Mesh(new THREE.BufferGeometry);tri.geometry.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));tri.frustumCulled=false;sc.add(tri);
 const mk=(fs,u,o={})=>new THREE.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,...o,vertexShader:'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 v;'+fs});
 const px={value:new THREE.Vector2},src={value:null},inv={value:new M4},prj={value:new M4},sun={value:new V3},ex={value:1},fade={value:0};
 const mAO=mk(`uniform sampler2D z;uniform mat4 inv,prj;uniform vec2 px;vec3 P(vec2 u){vec4 p=inv*vec4(vec3(u,texture2D(z,u).r)*2.-1.,1.);return p.xyz/p.w;}
  void main(){float d=texture2D(z,v).r;if(d>.99999){gl_FragColor=vec4(1.);return;}vec3 p=P(v);vec3 a=P(v+vec2(px.x,0.))-p,b=p-P(v-vec2(px.x,0.)),c=P(v+vec2(0.,px.y))-p,e=p-P(v-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
   float o=0.,ph=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283;float rad=.75;float sr=rad*prj[1][1]*.5/max(-p.z,.6);sr=min(sr,.16);
   for(int i=0;i<12;i++){float f=(float(i)+.5)/12.,an=ph+float(i)*2.4;vec2 q=v+vec2(cos(an)*.5625,sin(an))*sr*f;vec3 w=P(q)-p;float l=length(w)+1e-5;o+=max(dot(w/l,n)-.09,0.)*smoothstep(rad*1.6,rad*.2,l);}
   gl_FragColor=vec4(clamp(1.-o/12.*2.6,0.,1.));}`,{z:{value:main.depthTexture},inv,prj,px});
 const mDn=mk(`uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 c=texture2D(t,v).rgb*4.;c+=texture2D(t,v+px).rgb+texture2D(t,v+px*vec2(-1.,1.)).rgb+texture2D(t,v+px*vec2(1.,-1.)).rgb+texture2D(t,v-px).rgb;c/=8.;
   if(th>0.){c=min(c,vec3(14.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(th,th*2.2,l);}gl_FragColor=vec4(c,1.);}`,{t:src,px,th:{value:0}});
 const mUp=mk(`uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,v).rgb*4.;c+=(texture2D(t,v+px*vec2(1.,0.)).rgb+texture2D(t,v-px*vec2(1.,0.)).rgb+texture2D(t,v+px*vec2(0.,1.)).rgb+texture2D(t,v-px*vec2(0.,1.)).rgb)*2.;c+=texture2D(t,v+px).rgb+texture2D(t,v-px).rgb+texture2D(t,v+px*vec2(1.,-1.)).rgb+texture2D(t,v+px*vec2(-1.,1.)).rgb;gl_FragColor=vec4(c/16.*.82,1.);}`,{t:src,px},{transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor});
 const mRay=mk(`uniform sampler2D t,z;uniform vec3 sun;void main(){vec2 u=v,s=(sun.xy-v)/26.*.8;float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));u+=s*j;vec3 c=vec3(0.);float w=1.;for(int i=0;i<26;i++){float d=texture2D(z,u).r;c+=min(texture2D(t,u).rgb,vec3(3.))*step(.99999,d)*w;w*=.94;u+=s;}
   gl_FragColor=vec4(c/26.*sun.z*smoothstep(1.1,.0,length((sun.xy-v)*vec2(1.6,1.))),1.);}`,{t:{value:main.texture},z:{value:main.depthTexture},sun});
 const mOut=mk(`uniform sampler2D t,b,a,r;uniform vec2 px;uniform float ex,fade;void main(){vec3 c=texture2D(t,v).rgb;float o=0.;for(int i=0;i<4;i++)for(int j=0;j<4;j++)o+=texture2D(a,v+(vec2(float(i),float(j))-1.5)*px*2.).r;o/=16.;float l=dot(c,vec3(.3,.6,.1));
   c*=mix(mix(vec3(.30,.27,.36),vec3(1.),o),vec3(1.),smoothstep(1.,2.6,l));c+=texture2D(b,v).rgb*.2;c+=texture2D(r,v).rgb*.55;c*=ex;
   c*=1.-.3*pow(length((v-.5)*vec2(1.1,1.))*1.25,2.6);
   c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);c=clamp(c,0.,1.);float g=dot(c,vec3(.3,.59,.11));c=mix(vec3(g),c,1.1);c=clamp(mix(c,c*c*(3.-2.*c),.18),0.,1.);c+=vec3(.010,.006,.018)*(1.-g);
   c=mix(c,vec3(.012,.014,.03),fade);c=mix(c*12.92,1.055*pow(max(c,vec3(1e-4)),vec3(1./2.4))-.055,step(.0031308,c));c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.)-.5)/255.*1.5;gl_FragColor=vec4(c,1.);}`,{t:{value:main.texture},b:{value:mips[0].texture},a:{value:ao.texture},r:{value:ray.texture},px,ex,fade});
 const pass=(m,t,clear=true)=>{tri.material=m;R.setRenderTarget(t);R.autoClear=clear;R.render(sc,cam)};
 return{fade,render(scene,camera){R.autoClear=true;R.setRenderTarget(main);R.render(scene,camera);
  inv.value.copy(camera.projectionMatrixInverse);prj.value.copy(camera.projectionMatrix);px.value.set(1/W,1/H);pass(mAO,ao);
  const s=U.uSun.value.clone().multiplyScalar(500).add(camera.position).project(camera),fw=new V3;camera.getWorldDirection(fw);const fd=fw.dot(U.uSun.value);sun.value.set(s.x*.5+.5,s.y*.5+.5,ss(.35,.8,fd)*ss(-.03,.02,U.uSun.value.y));pass(mRay,ray);
  let p=main;mips.forEach((m,i)=>{src.value=p.texture;px.value.set(1/p.width,1/p.height);mDn.uniforms.th.value=i?0:1.15;pass(mDn,m);p=m});
  for(let i=mips.length-1;i>0;i--){src.value=mips[i].texture;px.value.set(1/mips[i].width,1/mips[i].height);pass(mUp,mips[i-1],false)}
  px.value.set(1/W,1/H);ex.value=expo;pass(mOut,null);R.autoClear=true},
  resize(w,h){W=w;H=h;main.setSize(w,h);ao.setSize(w>>1,h>>1);ray.setSize(w>>2,h>>2);mips.forEach((m,i)=>m.setSize(Math.max(2,w>>(i+1)),Math.max(2,h>>(i+1))))}}}
