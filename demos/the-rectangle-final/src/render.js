// ---------- renderer ----------
const KS=.26;
let W=1920,H=1080,A,M={},T={},RT={},opts={dofTaps:30,crowd:1,sharp:.12};
async function loadBin(id){const b=document.getElementById(id).textContent.trim();const u=await fetch('data:image/webp;base64,'+b).then(r=>r.blob());return createImageBitmap(u,{premultiplyAlpha:'none',colorSpaceConversion:'none'})}
async function initGL(canvas){gl=canvas.getContext('webgl2',{antialias:false,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});if(!gl)throw new Error('WebGL2 is needed');
  gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float');initShaders();
  const[a,b]=await Promise.all([loadBin('at-id'),loadBin('at-li')]);T.id=tex(0,0,a,{mip:1,maxl:3});T.li=tex(0,0,b,{mip:1,maxl:3});
  T.noise=noiseTex();T.marks=marksTex();T.scuff=scuffTex();T.black=tex(1,1,new Uint8Array([0,0,0,255]));
  A=buildArena();buildCrowd(A.people);
  M.player=rbox(PT,PH,PWH,.055,5);M.ball=rbox(BS,BS,BS,.035,3);M.kid=rbox(KS,KS,KS,.04,4);M.towel=towelMesh();M.bottle=bottleMesh();
  {const v=[],n=24;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const X=i=>-44+88*i/n,Z=j=>-34+68*j/n;for(const[p,q]of[[0,0],[1,1],[1,0],[0,0],[0,1],[1,1]])v.push(X(i+p),0,Z(j+q))}M.ground=mesh(new Float32Array(v),[3])}
  {const v=[];for(const[y,z]of[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]])v.push(0,y*.93+.02,-6.4+12.8*z);M.net=mesh(new Float32Array(v),[3])}
  M.empty=gl.createVertexArray();
  M.dustB=gl.createBuffer();M.dust=gl.createVertexArray();gl.bindVertexArray(M.dust);gl.bindBuffer(gl.ARRAY_BUFFER,M.dustB);gl.bufferData(gl.ARRAY_BUFFER,400*32,gl.DYNAMIC_DRAW);for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16);gl.vertexAttribDivisor(i,1)}gl.bindVertexArray(null);
  T.board=null;boardC=mkC(1024,160);{const y0=A.fY+.12,h=1.98,w=h*6.4,z=-(RZ+A.fO)+.03;const v=[],v2=[];const q=(P)=>{for(const i of[0,1,2,0,2,3])v.push(...P[i])};
    q([[-w/2,y0,z,0,1],[w/2,y0,z,1,1],[w/2,y0+h,z,1,0],[-w/2,y0+h,z,0,0]]);const X=RX+A.fO-.03;q([[-X,y0,w/2,0,1],[-X,y0,-w/2,1,1],[-X,y0+h,-w/2,1,0],[-X,y0+h,w/2,0,0]]);q([[X,y0,-w/2,0,1],[X,y0,w/2,1,1],[X,y0+h,w/2,1,0],[X,y0+h,-w/2,0,0]]);M.board=mesh(new Float32Array(v),[3,2])}
  hudC=mkC(1920,1080);T.hud=tex(1920,1080,null);
}
let boardC,hudC,boardKey='',hudKey='';
const DIG=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001001001001','111101111101111','111101111001111'];
function setBoard(l,r,flash){const k=l+'|'+r+'|'+flash;if(k===boardKey)return;boardKey=k;const g=boardC.getContext('2d');g.fillStyle='#0a0c14';g.fillRect(0,0,1024,160);
  const d=(n,x)=>{g.fillStyle='#f6f6ee';const s=24;[...DIG[n]].forEach((c,i)=>{if(c==='1')g.fillRect(x+(i%3)*s,20+Math.floor(i/3)*s,s,s)})};if(flash!==1)d(l,300);if(flash!==2)d(r,652);g.fillStyle='#f6f6ee';for(let i=0;i<6;i++)g.fillRect(506,8+i*26,12,14);
  if(T.board)gl.deleteTexture(T.board);T.board=tex(0,0,boardC,{mip:1})}
function resize(w,h){W=w;H=h;for(const k in RT){const r=RT[k];gl.deleteTexture(r.c);if(r.d)gl.deleteTexture(r.d);gl.deleteFramebuffer(r.f)}
  RT.hdr=target(w,h,{hdr:1,depth:1});RT.half=target(w>>1,h>>1,{hdr:1});RT.dof=target(w>>1,h>>1,{hdr:1});RT.q1=target(w>>2,h>>2,{hdr:1});RT.q2=target(w>>2,h>>2,{hdr:1});RT.ldr=target(w,h)}
function hullOf(Mx,h,cap){const P=[];for(let i=0;i<8;i++){const c=mP(Mx,[(i&1?1:-1)*h[0],(i&2?1:-1)*h[1],(i&4?1:-1)*h[2]]);const k=Math.max(0,c[1])/SUN[1];P.push([c[0]-SUN[0]*k,c[2]-SUN[2]*k])}
  P.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);const lo=[],up=[];for(const p of P){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],p)<=1e-7)lo.pop();lo.push(p)}for(const p of P.slice().reverse()){while(up.length>1&&cr(up[up.length-2],up[up.length-1],p)<=1e-7)up.pop();up.push(p)}
  lo.pop();up.pop();const q=lo.concat(up);let cx=0,cz=0;for(const p of q){cx+=p[0]/q.length;cz+=p[1]/q.length}let R=0;for(const p of q)R=Math.max(R,Math.hypot(p[0]-cx,p[1]-cz));const E=[];for(let i=0;i<6;i++){if(i>=q.length){E.push(0,0,1e3);continue}const a=q[i],b=q[(i+1)%q.length];const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;const nx=-dz/l,nz=dx/l;E.push(nx,nz,-(nx*a[0]+nz*a[1]))}
  return{b:[cx,cz,R+1.1,0],E}}
/* S: {cam, t, p:[2 players {..,towel,sweat}], b:ball, kids:[{x,y,z,yaw,th,ph}], bottles:[{x,y,z,rz}], marks, dust:[[x,y,z,size,alpha,,,seed]], ballHist, cheer,cheerT,tense,app, foc:{d,s,m}|null, hideNear, cg, review, exp, fade, extra } */
function render(S){const cam=S.cam;const cg=S.cg?1:0;
  const com={uVP:cam.VP,uEye:cam.pos,uCG:cg,uTime:S.t,uNoise:T.noise,uR:cam.r,uU:cam.u};
  gl.bindFramebuffer(gl.FRAMEBUFFER,RT.hdr.f);gl.viewport(0,0,W,H);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.disable(gl.CULL_FACE);
  const boxes=[];
  S.p.forEach((p,i)=>{if(p&&!p.hide){const Mx=playerM(p);boxes.push({M:Mx,h:[PT,PH,PWH],m:M.player,kind:0,p,refl:1,alb:[.70,.70,.69],floor:p.y||0})}});
  const b=S.b;if(b&&b.vis)boxes.push({M:mMul(mT(b.x,b.y,b.z),b.R),h:[BS,BS,BS],m:M.ball,kind:1,refl:1,alb:[.93,.94,.90],floor:0});
  for(const k of S.kids||[]){const Mx=mMul(mT(k.x,k.y||0,k.z),mMul(mRy(k.yaw||0),mMul(mMul(mT(0,0,Math.sign(k.th||1)*KS),mRx(k.th||0)),mT(0,KS,-Math.sign(k.th||1)*KS))));boxes.push({M:Mx,h:[KS,KS,KS],m:M.kid,kind:0,p:k,refl:0,alb:[.72,.72,.71],floor:0})}
  // ground
  const HB=new Float32Array(48),HE=new Float32Array(216),BI=new Float32Array(192),BH=new Float32Array(48),DM=new Float32Array(48);
  const sh=boxes.slice();if(!cg)for(const s of[-1,1]){sh.push({M:mT(s*4.2,.46,BENZ),h:[1.15,.05,.34]})}if(!cg)sh.push({M:mT(0,2.0,-7.45),h:[.42,.55,.30]});
  const hn=Math.min(12,sh.length);sh.slice(0,12).forEach((o,i)=>{const q=hullOf(o.M,o.h);HB.set(q.b,i*4);HE.set(q.E,i*18);BI.set(mInvR(o.M),i*16);BH.set([...o.h,o.refl?1:0],i*4)});
  (S.marks||[]).slice(-12).forEach((m,i)=>DM.set(m,i*4));
  const bounce=cg?[0,0,0]:COURT.map((c,i)=>lerp(c,SURR[i],.45));
  use('ground',{...com,uMarks:T.marks,uCourt:COURT,uSurr:SURR,uHN:hn,uHB:HB,uHE:HE,uBI:BI,uBH:BH,uDM:DM,uReview:S.review||0});gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1,1);drawM(M.ground);gl.disable(gl.POLYGON_OFFSET_FILL);
  if(!cg){use('lit',{...com,uM:mI()});drawM(A.main);if(!S.hideNear)drawM(A.near);
    for(const q of S.bottles||[]){use('lit',{...com,uM:mMul(mT(q.x,q.y,q.z),mMul(mRz(q.rz||0),mS(1.25,1.25,1.25)))});drawM(M.bottle)}
    use('screen',{...com,uT:T.board});drawM(M.board)}
  for(const o of boxes){const p=o.p||{};const U={...com,uM:o.M,uH:o.h,uAlb:o.kind==1&&cg?[1,1,1]:o.alb,uBounce:bounce,uKind:o.kind,uShell:0,uShellN:0,uSweat:p.sweat||0,uTowel:p.towel?1:0,uGround:1,uFloor:o.floor,uScuff:T.scuff};if(p.drops)U.uDrop=p.drops;use('box',U);drawM(o.m);
    if(o.kind==1&&S.fuzz&&!cg)for(let k=1;k<=9;k++){use('box',{...U,uShell:k*.0032,uShellN:k/9});drawM(o.m)}
    if(p.towel){use('towel',{...com,uM:mMul(o.M,mT(0,PH,-.02)),uTow:lin('#e8702f')});drawM(M.towel)}}
  for(const g of S.ghosts||[]){use('box',{...com,uM:mMul(mT(g[0],g[1],g[2]),mS(g[3],g[3],g[3])),uH:[BS,BS,BS],uAlb:g[4],uBounce:bounce,uKind:1,uShell:0,uShellN:0,uSweat:0,uTowel:0,uGround:0,uFloor:0,uScuff:T.scuff});drawM(M.ball)}
  gl.depthFunc(gl.LEQUAL);use('sky',{...com,uCF:cam.f,uCR:vmul(cam.r,cam.tx),uCU:vmul(cam.u,cam.ty)});gl.bindVertexArray(M.empty);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);gl.depthMask(false);
  if(!cg){sortCrowd(cam,S.hideNear,opts.crowd);const an=new Float32Array(66);PEOPLE.anch.forEach((a,i)=>an.set(a,i*3));
    use('crowd',{...com,uF:cam.f,uId:T.id,uLi:T.li,uBall:S.ballHist,uElo:cam.f[1]<-.27?0:1,uCheer:S.cheer||0,uCheerT:S.cheerT??-9,uTense:S.tense||0,uApp:S.app||0,uFade:S.nearClip||3,uAnch:an,uBias:S.bias||0,uSoftZ:S.softZ??99});gl.bindVertexArray(CROWD.vao);gl.drawArraysInstanced(gl.TRIANGLES,0,12,CROWD.n);
    if(!S.noNet){use('net',com);drawM(M.net)}
    if(S.dust&&S.dust.length){const n=Math.min(400,S.dust.length),d=new Float32Array(n*8);S.dust.slice(-400).forEach((q,i)=>d.set(q,i*8));gl.bindBuffer(gl.ARRAY_BUFFER,M.dustB);gl.bufferSubData(gl.ARRAY_BUFFER,0,d);use('dust',{...com,uDust:[.66,.66,.72]});gl.bindVertexArray(M.dust);gl.drawArraysInstanced(gl.TRIANGLES,0,6,n)}}
  gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(M.empty);
  const pass=(n,rt,u)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,rt?rt.f:null);gl.viewport(0,0,rt?rt.w:gl.drawingBufferWidth,rt?rt.h:gl.drawingBufferHeight);use(n,u);gl.drawArrays(gl.TRIANGLES,0,3)};
  const dof=S.foc&&!cg?1:0;const hp=[1/RT.half.w,1/RT.half.h];
  if(dof){const k=H/1080;pass('half',RT.half,{uC:RT.hdr.c,uD:RT.hdr.d,uPx:[1/W,1/H],uFoc:[S.foc.d,S.foc.s*k,(S.foc.m||16)*k,S.foc.r||0],uNF:[cam.n,cam.fr]});pass('dof',RT.dof,{uC:RT.half.c,uPx:hp,uTap:opts.dofTaps})}
  if(!cg){pass('down',RT.q1,{uC:RT.hdr.c,uPx:[2/W,2/H],uTh:1.15});pass('blur',RT.q2,{uC:RT.q1.c,uD:[1/RT.q1.w,0]});pass('blur',RT.q1,{uC:RT.q2.c,uD:[0,1/RT.q1.h]})}
  pass('tone',RT.ldr,{uC:RT.hdr.c,uB:RT.dof.c,uBl:RT.q1.c,uDof:dof,uExp:S.exp||.92,uCG:cg});
  pass('fin',null,{uC:RT.ldr.c,uHud:T.hud,uPx:[1/W,1/H],uSeed:(S.t*60|0)%97*.137,uHudA:1,uFadeK:S.fade??1,uCG:cg,uSharp:opts.sharp});
}
