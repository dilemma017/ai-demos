// ---------- arena geometry, crowd, furniture ----------
const WK=.72,RP=.72,RS=.335;
const RX=18.5,RZ=9.5,RC=3, LOWN=10,UPN=13;
const lin=h=>{const n=parseInt(h.slice(1),16);return[n>>16,n>>8&255,n&255].map(x=>Math.pow(x/255,2.2))};
const COURT=lin('#25277a'),SURR=lin('#566a98');
// perimeter of a rounded rectangle grown by o : straights + arcs. returns segments with point(t),normal(t),len
function perim(o){const hx=RX-RC,hz=RZ-RC,R=RC+o,S=[];
  const st=(x0,z0,x1,z1,n)=>S.push({L:Math.hypot(x1-x0,z1-z0),arc:0,f:t=>[lerp(x0,x1,t),lerp(z0,z1,t),n[0],n[1]]});
  const ar=(cx,cz,a0)=>S.push({L:R*PI/2,arc:1,f:t=>{const a=a0+t*PI/2,c=Math.cos(a),s=Math.sin(a);return[cx+c*R,cz+s*R,-c,-s]}});
  st(-hx,-hz-R,hx,-hz-R,[0,1]);ar(hx,-hz,-PI/2);st(hx+R,-hz,hx+R,hz,[-1,0]);ar(hx,hz,0);st(hx,hz+R,-hx,hz+R,[0,-1]);ar(-hx,hz,PI/2);st(-hx-R,hz,-hx-R,-hz,[1,0]);ar(-hx,-hz,PI);return S}
const nearTop=(x,z,y)=>z>12.0&&y>5.2;
function buildArena(){
  const V={a:[],b:[]};
  const quad=(p,n,c,near)=>{const o=near?V.b:V.a;for(const i of[0,1,2,0,2,3])o.push(...p[i],...n,...(Array.isArray(c[0])?c[i]:c))};
  const bx=(x0,y0,z0,x1,y1,z1,c,ao=1,near)=>{const C=[...c,ao],D=[...c,ao*.62];
    quad([[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]],[0,1,0],C,near);
    quad([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],[0,0,1],[D,D,C,C],near);quad([[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]],[0,0,-1],[D,D,C,C],near);
    quad([[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]],[1,0,0],[D,D,C,C],near);quad([[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],[-1,0,0],[D,D,C,C],near)};
  // strips along the perimeter
  const strip=(o0,y0,o1,y1,c0,c1,nf)=>{const A=perim(o0),B=perim(o1);A.forEach((s,i)=>{const n=s.arc?10:8;for(let k=0;k<n;k++){const a=s.f(k/n),b=s.f((k+1)/n),c=B[i].f((k+1)/n),d=B[i].f(k/n);
      const m=[(a[2]+b[2])/2,0,(a[3]+b[3])/2];const N=nf(m);const near=nearTop(0,(a[1]+c[1])/2,Math.max(y0,y1));quad([[a[0],y0,a[1]],[b[0],y0,b[1]],[c[0],y1,c[1]],[d[0],y1,d[1]]],N,[c0,c0,c1,c1],near)}})};
  const inw=m=>[m[0],0,m[2]],upn=()=>[0,1,0],dn=()=>[0,-1,0];
  const wall=lin('#1d2566'),conc=[.235,.235,.245],dark=[.10,.10,.115];
  strip(0,0,0,1.02,[...wall,.6],[...wall,1],inw);strip(0,1.02,0,1.12,[.75,.75,.74,1],[.75,.75,.74,1],inw);strip(0,1.12,.16,1.12,[.55,.55,.56,1],[.55,.55,.56,1],upn);strip(.16,1.12,WK,1.12,[...conc,.6],[...conc,.5],upn);
  for(let r=0;r<LOWN;r++){const o=WK+r*RP,y=1.15+r*RS;strip(o,y-.4,o,y,[...dark,.35],[...conc,.7],inw);strip(o,y,o+RP,y,[...conc,.42],[...dark,.25],upn)}
  const fO=WK+LOWN*RP-.1,fY=1.15+LOWN*RS+.45;
  strip(fO+.12,fY-1.4,fO+.12,fY,[.02,.02,.025,.4],[.02,.02,.025,.4],inw);strip(fO+.1,fY,fO-.55,fY,[.10,.1,.13,.4],[.10,.1,.13,.4],dn);
  strip(fO-.55,fY,fO-.55,fY+.12,[.7,.7,.72,1],[.7,.7,.72,1],inw);strip(fO-.55,fY+.12,fO-.55,fY+2.1,[...lin('#141a45'),1],[...lin('#1b2360'),1],inw);strip(fO-.55,fY+2.1,fO-.4,fY+2.1,[.7,.7,.7,1],[.7,.7,.7,1],upn);
  const uO=fO-.35,uY=fY+2.1;
  for(let r=0;r<UPN;r++){const o=uO+.5+r*RP,y=uY+r*.5;strip(o,y-.55,o,y,[...dark,.3],[...conc,.6],inw);strip(o,y,o+RP,y,[...conc,.4],[...dark,.22],upn)}
  const tO=uO+.5+UPN*RP,tY=uY+UPN*.5;strip(tO,tY-.5,tO,HR,[.05,.055,.07,.5],[.03,.03,.04,.3],inw);
  // roof
  { const X=[-60,60],Z=[-46,46];const c=[.55,.57,.62,.55];const bxr=(x0,z0,x1,z1,near)=>{quad([[x0,HR,z0],[x1,HR,z0],[x1,HR,z1],[x0,HR,z1]],[0,-1,0],c,near);};
    bxr(-60,-46,60,-ZO);bxr(-60,-ZO,-XO,ZO);bxr(XO,-ZO,60,ZO);bxr(-60,ZO,60,46,1);
    bx(-XO,HR-.5,-ZO-.3,XO,HR+.5,-ZO,[.62,.64,.68]);bx(-XO-.3,HR-.5,-ZO,-XO,HR+.5,ZO,[.62,.64,.68]);bx(XO,HR-.5,-ZO,XO+.3,HR+.5,ZO,[.62,.64,.68]);
    for(let x=-54;x<=54;x+=6)bx(x-.15,HR-.75,-46,x+.15,HR-.02,-ZO-.3,[.4,.42,.46],.6);for(let z=-20;z<=20;z+=6){bx(-60,HR-.75,z-.15,-XO,HR-.02,z+.15,[.4,.42,.46],.6);bx(XO,HR-.75,z-.15,60,HR-.02,z+.15,[.4,.42,.46],.6)}}
  // aisles : stairs + seats positions
  const people=[];const rnd=rng(77);
  const isAisle=(s,seg,t,L)=>0;
  const row=(o,y,tier,r)=>{const S=perim(o+.40);S.forEach((s,i)=>{
      // aisles: straights at fixed positions, arcs at both ends
      const base=perim(0)[i];const A=s.arc?[]:(i%4==0?[.06,.37,.63,.94]:[.12,.88]);const half=.52/s.L;
      if(tier==0&&!s.arc)for(const a of A){const p=S[i].f(a),h=.18;const w=.5;const near=nearTop(p[0],p[1],y);const cx=p[0]+p[2]*.40,cz=p[1]+p[3]*.40; // half step
        const tx=Math.abs(p[3])>.5?w:.17,tz=Math.abs(p[3])>.5?.17:w;bx(cx-tx+p[2]*.17,y-RS,cz-tz+p[3]*.17,cx+tx+p[2]*.17,y-RS*.5,cz+tz+p[3]*.17,[.20,.20,.21],.8,near);
        const ex=Math.abs(p[3])>.5?w:.02,ez=Math.abs(p[3])>.5?.02:w;bx(cx-ex+p[2]*.02,y-.03,cz-ez+p[3]*.02,cx+ex+p[2]*.02,y+.012,cz+ez+p[3]*.02,[.36,.355,.32],.9,near)}
      const n=Math.floor(s.L/.475);for(let k=0;k<n;k++){const t=(k+.5)/n;if(A.some(a=>Math.abs(t-a)<half+.0))continue;const p=s.f(t);people.push({x:p[0],y,z:p[1],nx:p[2],nz:p[3],tier,r,near:nearTop(p[0],p[1],y),seg:i})}})};
  for(let r=0;r<LOWN;r++)row(WK+r*RP,1.15+r*RS,0,r);for(let r=0;r<UPN;r++)row(uO+.5+r*RP,uY+r*.5,1,r);
  // umpire chair, benches, net posts, boxes
  const W=[.80,.80,.80],N=lin('#232b78');
  const uz=-7.35;for(const sx of[-.38,.38])for(const sz of[-.32,.32])bx(sx-.035,0,uz+sz-.035,sx+.035,1.75,uz+sz+.035,W);bx(-.46,1.72,uz-.4,.46,1.80,uz+.4,W);bx(-.46,1.8,uz-.42,.46,2.6,uz-.36,N);bx(-.42,.55,uz+.3,.42,.6,uz+.5,W);bx(-.42,1.1,uz+.28,.42,1.15,uz+.42,W);
  bx(-.5,2.05,uz-.35,-.44,2.12,uz+.35,W);bx(.44,2.05,uz-.35,.5,2.12,uz+.35,W);
  for(const s of[-1,1]){const x=s*4.2,z=BENZ;bx(x-1.15,.40,z-.34,x+1.15,.50,z+.34,W);bx(x-1.15,.62,z-.40,x+1.15,1.05,z-.35,N,.9);for(const e of[-1,1]){bx(x+e*.95-.05,0,z-.3,x+e*.95+.05,.42,z+.3,[.35,.35,.37],.7);bx(x+e*.95-.03,.45,z-.40,x+e*.95+.03,1.0,z-.36,[.35,.35,.37],.7)}
    bx(x-s*1.75-.36,0,z-.25,x-s*1.75+.36,.50,z+.25,N);bx(x-s*1.75-.38,.50,z-.27,x-s*1.75+.38,.58,z+.27,W)}
  for(const z of[-6.42,6.42])bx(-.06,0,z-.06,.06,1.1,z+.06,[.05,.05,.06]);
  // net tape : dashes, like the dotted line of the old game
  for(let k=0;k<10;k++){const z0=-6.4+k*1.28;bx(-.11,.86,z0,.11,1.08,z0+.74,[.93,.93,.92])}
  bx(-.012,.95,-6.4,.012,.97,6.4,[.05,.05,.06]);
  const lay=[3,3,4];
  return{main:mesh(new Float32Array(V.a),lay),near:mesh(new Float32Array(V.b),lay),people,fO:fO-.55,fY}
}
const BENZ=-8.0;
const PAL={top:['#f4f4f1','#f1efe9','#ffffff','#fafaf7','#f4f4f1','#ffffff','#1b1d24','#20263c','#e9edf2','#cfdcec','#a9c3e2','#7aa3d4','#3e6fb0','#22406f','#17233f','#1a1c22','#2c2f36','#8b8f96','#c9c6bd','#d9cbb0','#e7d7c2','#e9dcd6','#d9a59c','#f4f4f1','#2b3a5e','#c8372f','#8d2230','#e8b63c','#f1dc86','#2f5d45','#b9c4bd','#d8743b','#5b5470','#dcdbe4','#4a8f9c','#f6f5f0','#39455c','#7d8794','#efeae0','#f7f3ea','#dfe7ee','#b9a48a'],
 bot:['#27304a','#1d2333','#2f3b5c','#3f4f78','#c6b592','#d8cdb6','#e8e4da','#202124','#55585e','#7a6a52','#b9bcc2','#30353f'],hat:['#f7f5ee','#f3f0e6','#e8d9b5','#dcc795','#ffffff','#1f2a4d','#c23a30','#d9e2ea','#efe8d6','#2c2e33','#8fb3d9'],
 skin:['#f0c8a8','#e8b796','#dfa986','#d39b77','#c08760','#a56d49','#80502f','#5d3a24','#f3d2b8','#e2b08e']};
let CROWD;
function buildCrowd(people){const r=rng(4242);const P={};for(const k in PAL)P[k]=PAL[k].map(lin);const pick=a=>a[Math.floor(r()*a.length)];const L=[];
  const add=(x,y,z,f,o={})=>{const mute=(c,k)=>{const l=c[0]*.3+c[1]*.59+c[2]*.11;return c.map(v=>lerp(v,l,k))};const dim=(c,k)=>c.map(v=>v*k);const top=o.top||dim(mute(pick(P.top),.05+.40*r()),.55+.38*r()),bot=o.bot||pick(P.bot),hat=o.hat||dim(pick(P.hat),.6+.35*r()),sk=P.skin[Math.min(9,Math.floor(Math.pow(r(),1.25)*10))];
    let bv=o.bv;if(bv===undefined){const q=r();bv=q<.028?13:[0,0,1,1,2,3,4,4,6,7,8,9,12,12,0,5,2,7,3,4][Math.floor(r()*20)]}
    let hv=o.hv;if(hv===undefined)hv=[0,0,0,1,1,1,2,2,3,4,5,6,7,8,8,9,9,10,11,3][Math.floor(r()*20)];
    L.push({d:[x,y,z,f, bv,hv,o.sp||(bv==13?-1:0),(o.sc||1)*(.93+.14*r()), ...top,r(), ...bot,r(), ...hat,r(), ...sk,r()],x,y,z,near:o.near||0})};
  for(const p of people){const f=Math.atan2(p.nx,p.nz)+(r()-.5)*.16;const j=(r()-.5)*.17,jd=(r()-.5)*.20;add(p.x+p.nz*j+p.nx*jd,p.y,p.z-p.nx*j+p.nz*jd,f,{near:p.near,row:p.r})}
  const navy=lin('#1c2550'),cream=lin('#e9e2cf');
  add(0,1.33,-7.5,0,{sp:60,bv:0,hv:2,top:lin('#f4f1e6'),bot:navy,hat:cream}); // umpire
  for(const[x,z,f]of[[-17.7,-4.1,PI/2],[-17.7,4.1,PI/2],[17.7,-4.1,-PI/2],[17.7,4.1,-PI/2],[-17.6,0,PI/2],[17.6,0,-PI/2]])add(x,0,z,f,{sp:100+(Math.abs(z)<9&&z!=0?6:7),bv:0,hv:r()<.5?10:2,top:lin('#cfe0ee'),bot:navy,hat:cream});
  // photographers along the far wall ends
  const N=L.length,data=new Float32Array(N*24);const vao=gl.createVertexArray(),buf=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
  for(let i=0;i<6;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,96,i*16);gl.vertexAttribDivisor(i,1)}gl.bindVertexArray(null);
  CROWD={L,data,vao,buf,n:0,key:null};
}
function sortCrowd(cam,hideNear,keep=1){const C=CROWD;const k=cam.pos.map(v=>Math.round(v*1.2)).join()+cam.f.map(v=>Math.round(v*25)).join()+Math.round(cam.hfov)+hideNear+keep;if(C.key===k)return;C.key=k;
  const A=[];const f=cam.f,sx=cam.tx,sy=cam.ty;C.L.forEach((p,i)=>{if(hideNear&&p.near)return;if(keep<1&&(i*.61803%1)>keep&&p.d[6]<50)return;const d=[p.x-cam.pos[0],p.y+.8-cam.pos[1],p.z-cam.pos[2]];const w=vdot(d,f);if(w<.4)return;const m=1.8;if(Math.abs(vdot(d,cam.r))>w*sx*1.12+m||Math.abs(vdot(d,cam.u))>w*sy*1.12+m)return;p.w=w;A.push(p)});
  A.sort((a,b)=>b.w-a.w);A.forEach((p,i)=>C.data.set(p.d,i*24));C.n=A.length;gl.bindBuffer(gl.ARRAY_BUFFER,C.buf);gl.bufferSubData(gl.ARRAY_BUFFER,0,C.data,0,Math.max(24,C.n*24))}
// rounded box mesh
function rbox(hx,hy,hz,r,n=5){const V=[],I=[];const h=[hx,hy,hz];
  for(let ax=0;ax<3;ax++)for(const s of[-1,1]){const u=(ax+1)%3,v=(ax+2)%3;const co=[];for(let i=0;i<=n;i++)co.push({c:-1,o:-(1-i/n)});for(let i=0;i<=n;i++)co.push({c:1,o:i/n});
    const b=V.length/6,m=co.length;for(const a of co)for(const c of co){const e=[0,0,0];e[ax]=s;e[u]=a.o;e[v]=c.o;const q=vnorm(e);const p=[0,0,0];p[ax]=s*(h[ax]-r);p[u]=a.c*(h[u]-r);p[v]=c.c*(h[v]-r);V.push(p[0]+q[0]*r,p[1]+q[1]*r,p[2]+q[2]*r,...q)}
    for(let i=0;i<m-1;i++)for(let j=0;j<m-1;j++){const k=b+i*m+j;const t=[k,k+m,k+m+1,k,k+m+1,k+1];if(s<0)t.reverse();I.push(...t)}}
  return mesh(new Float32Array(V),[3,3],new Uint32Array(I))}
function towelMesh(){ // lies over the top edge of a player (thickness along x), hangs on both faces
  const V=[],I=[],nu=56,nv=90,W=.80,T=.215;const P=(a,b)=>{ // a -.5...5 across z, b arc length -.63...63
    const L=b;const flat=T;let x,y,nx=0;const s=Math.sign(L)||1,m=Math.abs(L);const rr=.035;
    const hang=Math.max(0,m-flat);const fold=(Math.sin(a*15+1.3)*.5+Math.sin(a*26+s*2)*.28+Math.sin(a*7-s)*.5);
    if(m<flat){x=L;y=.012+.006*fold}else{x=s*(T+.012+Math.min(hang*.22,.022)+fold*.013*clamp(hang*5)+.012*clamp(hang*3));y=.012-hang}
    const z=a*W*(1-.05*clamp(hang*1.5))+ .02*Math.sin(b*5)+ .012*s*hang*4*a;y+=-.03*clamp(hang*4)*Math.abs(a)*2*(s>0?1:.4)+.012*Math.sin(a*9)*clamp(hang*4);return[x,y,z]};
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const a=i/nu-.5,b=(j/nv-.5)*1.25;const p=P(a,b),e=.004,u=vsub(P(a+e,b),P(a-e,b)),v=vsub(P(a,b+e),P(a,b-e));V.push(...p,...vnorm(vcross(u,v)),a*.8,b)}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const k=j*(nu+1)+i;I.push(k,k+1,k+nu+2,k,k+nu+2,k+nu+1)}
  return mesh(new Float32Array(V),[3,3,2],new Uint32Array(I))}
function bottleMesh(){const V=[];const prof=[[0,0],[.045,0],[.05,.01],[.05,.17],[.046,.19],[.03,.215],[.018,.23],[.018,.245],[.024,.246],[.024,.275],[0,.276]];const n=20;const col=y=>y>.24?[.85,.86,.88,1]:y>.05&&y<.15?[...lin('#e9e9f4'),1]:[...lin('#5b8fd8'),1];
  for(let i=0;i<prof.length-1;i++)for(let k=0;k<n;k++){const a=k/n*TAU,b=(k+1)/n*TAU;const[r0,y0]=prof[i],[r1,y1]=prof[i+1];const N=vnorm([y1-y0,r0-r1]);const q=(r,y,t)=>[r*Math.cos(t),y,r*Math.sin(t)],nn=t=>[N[0]*Math.cos(t),N[1],N[0]*Math.sin(t)];const c=col((y0+y1)/2);
    const A=[[q(r0,y0,a),nn(a)],[q(r0,y0,b),nn(b)],[q(r1,y1,b),nn(b)],[q(r1,y1,a),nn(a)]];for(const j of[0,1,2,0,2,3])V.push(...A[j][0],...A[j][1],...c)}
  return mesh(new Float32Array(V),[3,3,4])}
// ---------- procedural textures ----------
function noiseTex(){const N=256,d=new Uint8Array(N*N*4);for(let c=0;c<4;c++){const r=rng(11+c*7);const acc=new Float32Array(N*N);let amp=1,tot=0;for(let f=4;f<=128;f*=2){const g=new Float32Array(f*f).map(()=>r());for(let y=0;y<N;y++)for(let x=0;x<N;x++){const X=x/N*f,Y=y/N*f,i=X|0,j=Y|0,u=X-i,v=Y-j,su=u*u*(3-2*u),sv=v*v*(3-2*v),q=(a,b)=>g[(b%f)*f+a%f];acc[y*N+x]+=amp*lerp(lerp(q(i,j),q(i+1,j),su),lerp(q(i,j+1),q(i+1,j+1),su),sv)}tot+=amp;amp*=c==1?.75:.62}
    let mn=9,mx=-9;for(const v of acc){mn=Math.min(mn,v);mx=Math.max(mx,v)}for(let i=0;i<N*N;i++)d[i*4+c]=(acc[i]-mn)/(mx-mn)*255}
  return tex(N,N,d,{rep:1,mip:1,aniso:8})}
const mkC=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function marksTex(){const W=2048,H=1128,c=mkC(W,H),g=c.getContext('2d',{willReadFrequently:true}),r=rng(5);g.fillStyle='#000';g.fillRect(0,0,W,H);const S=W/40;g.globalCompositeOperation='lighter';
  const sq=(x,z,s,a,col,rot)=>{g.save();g.translate((x+20)*S,(z+11)*S);g.rotate(rot);g.fillStyle=`rgba(${col},${a})`;g.fillRect(-s*S/2,-s*S/2,s*S,s*S);g.restore()};
  for(let i=0;i<200;i++){const e=r()<.7;const x=(e?(7+6*Math.sqrt(r())*.85):12*r())*(r()<.5?-1:1);sq(x,(r()*2-1)*(r()<.4?5.4:4.4),.30+.06*r(),.015+.10*r()*r()*r(),'255,0,0',(r()-.5)*.5)}
  for(let i=0;i<170;i++){const x=(12.4+1.1*r()+(r()<.2?1.5*r():0))*(r()<.5?-1:1),z=(r()+r()-1)*5.4,L=.5+2.6*r()*r();g.lineCap='round';g.lineWidth=(.04+.10*r())*S;g.strokeStyle=r()<.55?`rgba(0,255,0,${.10+.25*r()})`:`rgba(255,0,0,${.08+.18*r()})`;g.beginPath();g.moveTo((x+20)*S,(z+11)*S);g.lineTo((x+20+(r()-.5)*.12)*S,(z+L+11)*S);g.stroke()}
  for(let i=0;i<500;i++){sq((r()*2-1)*17,(r()*2-1)*9,.03+.05*r(),.25*r(),r()<.5?'255,0,0':'0,255,0',r()*3)}
  return tex(0,0,c,{mip:1,aniso:8})}
function scuffTex(){const W=512,H=832,c=mkC(W,H),g=c.getContext('2d',{willReadFrequently:true}),r=rng(9);g.fillStyle='#000';g.fillRect(0,0,W,H);g.globalCompositeOperation='lighter';
  for(let i=0;i<26;i++){const x=r()*W,y=r()*H,a=(r()-.5)*1.2+(r()<.5?PI/2:0),L=12+90*r()*r();g.lineWidth=.8+2.4*r();g.strokeStyle=`rgba(255,0,0,${.10+.35*r()})`;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(a)*L*.5+(r()-.5)*9,y+Math.sin(a)*L*.5,x+Math.cos(a)*L,y+Math.sin(a)*L);g.stroke()}
  for(let i=0;i<9;i++){const x=60+r()*(W-120),y=H*(.35+.4*r()),s=40+16*r();g.strokeStyle=`rgba(0,255,0,${.10+.22*r()})`;g.lineWidth=7;g.save();g.translate(x,y);g.rotate((r()-.5)*.5);g.strokeRect(-s,-s,s*2,s*2);g.restore()}
  return tex(0,0,c,{mip:1,rep:1,aniso:4,flip:0})}
