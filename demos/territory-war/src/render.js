/* ===== RENDER: draws any recording at any fractional tick ===== */
const COL=['#2e6bff','#ff5130'],LIGHT=['#a9c6ff','#ffc0a8'],DEEP=['#10235c','#5c160c'];
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const VW=1920,VH=900,TOP=130,CELL=20;
const glc=$('gl'),gl=glc.getContext('webgl2',{antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
const hud=$('hud'),g2=hud.getContext('2d');
if(!gl)document.body.innerHTML='<p style="color:#fff;font:24px sans-serif;padding:40px">Territory War needs WebGL2, which this browser does not provide.</p>';
function program(vs,fs){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const o=gl.createShader(t);gl.shaderSource(o,'#version 300 es\nprecision highp float;\n'+s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));gl.attachShader(p,o)}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const n=gl.getActiveUniform(p,i).name;u[n]=gl.getUniformLocation(p,n)}return{p,u}}
const FULL='out vec2 q;void main(){q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;gl_Position=vec4(q*2.-1.,0,1);}';
const CAM='uniform vec3 cam;vec4 place(vec2 w){vec2 s=(w-cam.xy)*cam.z/vec2(48.,22.5);return vec4(s.x,-s.y,0,1);}';
const pMap=program(FULL,`in vec2 q;out vec4 o;uniform vec3 cam,cA,cB;uniform sampler2D terr,ctl;uniform float time;uniform int fog;
 float ct(vec2 p){vec2 u=p/vec2(96.,45.),d=.55/vec2(96.,45.);return((texture(ctl,u).r*2.+texture(ctl,u+d).r+texture(ctl,u-d).r+texture(ctl,u+vec2(d.x,-d.y)).r+texture(ctl,u+vec2(-d.x,d.y)).r)/6.*255.-128.)/127.;}
 void main(){vec2 p=cam.xy+vec2(q.x*2.-1.,1.-q.y*2.)*vec2(48.,22.5)/cam.z;vec4 t=texture(terr,p/vec2(96.,45.));float c=ct(p),a=abs(c);vec3 k=c>0.?cA:cB;
 float m=smoothstep(.14,.24,a)*t.a,L=dot(t.rgb,vec3(.3,.5,.2));float st=smoothstep(.42,.5,abs(fract((p.x+(c>0.?p.y:-p.y))*.55)-.5));
 vec3 land=mix(t.rgb,k*(.34+.62*L)+.05,.66*m);land+=k*st*.045*m;
 float w=fwidth(c)+.0015,e=1.-smoothstep(0.,2.2*w,abs(a-.19));float glow=exp(-max(a-.19,0.)*5.)*m;land+=k*glow*.28;land=mix(land,mix(k,vec3(1.),.62),e*.85*t.a);
 if(t.a<.02&&t.b>t.r*1.25){float r=sin(p.x*2.1+sin(p.y*1.7+time*.7)*1.4+time*.6)*sin(p.y*2.6-time*.45);land+=smoothstep(.55,1.,r)*.09;}
 if(fog>0){float v=fog==1?texture(ctl,p/vec2(96.,45.)).g:texture(ctl,p/vec2(96.,45.)).b;land=mix(land*vec3(.3,.32,.4),land,smoothstep(.2,.8,v));}
 o=vec4(land,1);}`);
const pUnit=program(`${CAM}layout(location=0)in vec4 a;layout(location=1)in vec2 b;out vec2 q;flat out float team,hit;uniform float shade;void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;q=c*.36;team=b.x;hit=b.y;vec2 d=a.zw,w=a.xy+(d*q.x+vec2(-d.y,d.x)*q.y)+shade*vec2(.09,.15);gl_Position=place(w);}`,
 `in vec2 q;flat in float team,hit;out vec4 o;uniform float shade;uniform vec3 cA,cB,lA,lB,dA,dB;void main(){float x=abs(q.x)-.1;float s=length(vec2(max(x,0.),q.y))-.135;float w=fwidth(s);
 if(shade>0.){o=vec4(0,0,0,.34*(1.-smoothstep(-.03,.06,s)));return;}
 vec3 l=team<.5?lA:lB,d=team<.5?dA:dB,k=team<.5?cA:cB;float body=1.-smoothstep(0.,w*1.4,s+.035);float al=1.-smoothstep(0.,w*1.4,s-.028);
 vec3 c=mix(d,mix(k,l,.75-q.y*1.4),body);float hd=length(q-vec2(.1,0.))-.062;c=mix(c,vec3(1.),(1.-smoothstep(0.,w*1.5,hd))*.95);c=mix(c,vec3(1.,.95,.7),hit*.7*body);o=vec4(c*al,al);}`);
const pFx=program(`${CAM}layout(location=0)in vec4 a;layout(location=1)in vec4 b;out vec2 q;flat out vec4 v;void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;q=c;v=b;vec2 w;if(b.x<.5){vec2 d=a.zw-a.xy;float L=max(length(d),.01);d/=L;float h=min(1.,b.y*1.25),t=max(0.,h-.45);vec2 s=mix(a.xy,a.zw,t),e=mix(a.xy,a.zw,h);w=mix(s,e,c.x*.5+.5)+vec2(-d.y,d.x)*c.y*.11;}else w=a.xy+c*a.z;gl_Position=place(w);}`,
 `in vec2 q;flat in vec4 v;out vec4 o;uniform vec3 cA,cB,lA,lB;void main(){vec3 k=v.z<.5?cA:cB,l=v.z<.5?lA:lB;float t=v.y;if(v.x<.5){float a=(1.-q.y*q.y)*smoothstep(-1.,.9,q.x)*(1.-smoothstep(.8,1.,t));o=vec4(mix(l,vec3(1.,.95,.7),.5)*a*.6,a*.5);}
 else if(v.x<1.5){float r=length(q);float ring=smoothstep(.22,.0,abs(r-.25-.65*t))*(1.-t);float core=smoothstep(.45,.0,r)*max(0.,1.-t*2.6);o=vec4(mix(k,vec3(1.),.35)*ring*.75*.8+vec3(1.,.8,.45)*core*.45,ring*.5+core*.4);}
 else{float r=length(q);float ring=smoothstep(.07,.0,abs(r-.12-.84*sqrt(t)))*(1.-t);float f=smoothstep(1.,0.,r)*(1.-t)*(1.-t)*.35;o=vec4(mix(k,vec3(1.),.45)*ring+k*f,ring*.5);}}`);
const pBlur=program(FULL,'in vec2 q;out vec4 o;uniform sampler2D s;uniform vec2 d;uniform float cut;void main(){vec3 c=vec3(0);float w[5]=float[5](.227,.194,.121,.054,.016);for(int i=-4;i<5;i++){vec3 t=texture(s,q+d*float(i)*1.4).rgb;if(cut>0.)t=max(t-cut,0.)*1.1;c+=t*w[abs(i)];}o=vec4(c,1);}');
const pOut=program(FULL,'in vec2 q;out vec4 o;uniform sampler2D s,b;uniform float flash;void main(){vec3 c=texture(s,q).rgb+texture(b,q).rgb*.75;vec2 e=q-.5;c*=1.-dot(e,e)*.55;c=mix(c,c*c*(3.-2.*c),.25);o=vec4(mix(c,vec3(1),flash),1);}');
const tex=(w,h,f)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,f],[gl.TEXTURE_MAG_FILTER,f],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);if(w)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);return t};
const target=(w,h)=>{const t=tex(w,h,gl.LINEAR),f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,f,w,h}};
const scene=target(VW,VH),b1=target(480,225),b2=target(480,225),terrTex=tex(0,0,gl.LINEAR),ctlTex=tex(W,H,gl.LINEAR);
const empty=gl.createVertexArray(),inst=(buf,sizes)=>{const v=gl.createVertexArray();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,buf);const st=sizes.reduce((a,b)=>a+b)*4;let o=0;sizes.forEach((n,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,st,o);gl.vertexAttribDivisor(i,1);o+=n*4});return v};
const uBuf=gl.createBuffer(),uVao=inst(uBuf,[4,2]),uDat=new Float32Array(TOTAL*6),fBuf=gl.createBuffer(),fVao=inst(fBuf,[4,4]),fDat=new Float32Array(9000*8),cDat=new Uint8Array(N*4);
const use=(p,col=[0,1])=>{gl.useProgram(p.p);for(const[n,l]of[['cA',COL],['lA',LIGHT],['dA',DEEP]])if(p.u[n]){gl.uniform3fv(p.u[n],rgb(l[col[0]]));gl.uniform3fv(p.u[n[0]+'B'],rgb(l[col[1]]))}return p.u};
const bind=(u,n,t)=>{gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(u,n)};

/* hand-painted terrain, generated once per map. alpha = how much territory colour it takes */
let terrFor=null;
function paintTerrain(map){
  if(terrFor===map)return;terrFor=map;const S=30,c=document.createElement('canvas');c.width=W*S;c.height=H*S;const g=c.getContext('2d'),r=mulberry(map.seed+99),T=map.T,at=(x,y)=>x<0||y<0||x>=W||y>=H?-1:T[y*W+x];
  g.fillStyle='#b5a581';g.fillRect(0,0,c.width,c.height);
  for(let i=0;i<900;i++){const x=r()*c.width,y=r()*c.height,s=30+r()*110,q=g.createRadialGradient(x,y,0,x,y,s),d=r()<.5;q.addColorStop(0,d?'rgba(120,104,74,.13)':'rgba(222,207,166,.13)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(x-s,y-s,s*2,s*2)}
  for(let i=0;i<9000;i++){g.fillStyle=r()<.5?'rgba(80,68,46,.2)':'rgba(255,244,210,.16)';const s=1+r()*3;g.fillRect(r()*c.width,r()*c.height,s*1.6,s)}
  const region=(ty,grow)=>{const p=new Path2D();for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(at(x,y)===ty){p.roundRect(x*S-grow,y*S-grow,S+grow*2,S+grow*2,12+grow);for(const[dx,dy]of[[1,0],[0,1]])if(at(x+dx,y+dy)===ty)p.rect(x*S-grow+(dx?S/2:0),y*S-grow+(dy?S/2:0),S+grow*2,S+grow*2);if([[1,0],[0,1],[1,1]].every(([a,b])=>at(x+a,y+b)===ty))p.rect(x*S+S/2,y*S+S/2,S,S)}return p};
  const w0=region(2,7),w1=region(2,0),w2=region(2,-6);g.fillStyle='#7d6c4c';g.fill(w0);g.fillStyle='#2b4b57';g.fill(w1);g.fillStyle='#355f6c';g.fill(w2);
  g.fillStyle='rgba(60,72,38,.5)';g.fill(region(3,4));
  g.save();g.translate(7,12);g.fillStyle='rgba(30,22,12,.45)';g.fill(region(1,2));g.restore();g.fillStyle='#453f3a';g.fill(region(1,1));
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(at(x,y)===1)for(let k=0;k<3;k++){const px=(x+.15+r()*.7)*S,py=(y+.1+r()*.6)*S,s=9+r()*11,h=1+r()*.5,sh=62+r()*34|0;g.fillStyle=`rgb(${sh},${sh-5},${sh-11})`;g.beginPath();g.moveTo(px-s,py+s*.5);g.lineTo(px-s*.55,py-s*.6*h);g.lineTo(px+s*.35,py-s*.75*h);g.lineTo(px+s,py+s*.3);g.lineTo(px+s*.2,py+s*.8);g.fill();g.fillStyle=`rgb(${sh+58},${sh+50},${sh+38})`;g.beginPath();g.moveTo(px-s*.55,py-s*.6*h);g.lineTo(px+s*.35,py-s*.75*h);g.lineTo(px+s*.05,py-s*.05);g.lineTo(px-s*.7,py+s*.05);g.fill()}
  const trees=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(at(x,y)===3)for(let k=0;k<2;k++)trees.push([(x+r())*S,(y+r())*S,7+r()*6,r()]);trees.sort((a,b)=>a[1]-b[1]);
  for(const[x,y,s]of trees){g.fillStyle='rgba(25,28,12,.4)';g.beginPath();g.ellipse(x+5,y+7,s,s*.75,0,0,7);g.fill()}
  for(const[x,y,s,k]of trees){g.fillStyle=`rgb(${48+k*26|0},${70+k*26|0},${34+k*12|0})`;g.beginPath();g.arc(x,y,s,0,7);g.fill();g.fillStyle='rgba(190,205,120,.26)';g.beginPath();g.arc(x-s*.3,y-s*.35,s*.5,0,7);g.fill()}
  const im=g.getImageData(0,0,c.width,c.height),d=im.data;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){const t=T[(y/S|0)*W+(x/S|0)];d[(y*c.width+x)*4+3]=t===0?255:t===3?165:t===1?18:1}
  gl.bindTexture(gl.TEXTURE_2D,terrTex);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,c.width,c.height,0,gl.RGBA,gl.UNSIGNED_BYTE,d);
}

const Q=1/600;
/* t: fractional tick. cam: [x,y,zoom]. speed: ticks per wall second, keeps effects readable at any pace */
function drawWorld(rec,t,cam,speed,fog,flash,wall){
  paintTerrain(rec.map);const n=rec.n;t=clamp(t,0,n-1.001);const i0=Math.floor(t),i1=Math.min(n-1,i0+1),f=t-i0,A=rec.frames[i0],B=rec.frames[i1],P=rec.frames[Math.max(0,i0-2)],F=rec.frames[Math.min(n-1,i0+3)],col=[rec.left,1-rec.left];
  const ca=rec.ctl[i0],cb=rec.ctl[i1],v=rec.vis[i0];for(let c=0;c<N;c++){cDat[c*4]=128+ca[c]+(cb[c]-ca[c])*f;cDat[c*4+1]=v[c]&1?255:0;cDat[c*4+2]=v[c]&2?255:0}
  gl.bindFramebuffer(gl.FRAMEBUFFER,scene.f);gl.viewport(0,0,VW,VH);gl.disable(gl.BLEND);
  let u=use(pMap,col);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,ctlTex);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,cDat);gl.uniform1i(u.ctl,1);bind(u.terr,0,terrTex);gl.uniform3fv(u.cam,cam);gl.uniform1f(u.time,wall);gl.uniform1i(u.fog,fog);gl.bindVertexArray(empty);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  let m=0;const flashSet=rec.fire[i0];
  for(let i=0;i<TOTAL;i++){const a=A[i*2],b=B[i*2];if(a===65535&&b===65535)continue;const k=i<SLOTS?0:1;let x,y;
    if(a===65535){if(f<.5)continue;x=b*Q;y=B[i*2+1]*Q}else if(b===65535){if(f>.5)continue;x=a*Q;y=A[i*2+1]*Q}else{x=(a+(b-a)*f)*Q;y=(A[i*2+1]+(B[i*2+1]-A[i*2+1])*f)*Q}
    if(fog&&!(v[Math.min(H-1,y|0)*W+Math.min(W-1,x|0)]&fog)&&k!==fog-1)continue;
    let dx=k?-.09:.09,dy=0;if(P[i*2]!==65535&&F[i*2]!==65535){dx+=(F[i*2]-P[i*2])*Q;dy+=(F[i*2+1]-P[i*2+1])*Q}const l=Math.sqrt(dx*dx+dy*dy)||1;
    const o=m++*6;uDat[o]=x;uDat[o+1]=y;uDat[o+2]=dx/l;uDat[o+3]=dy/l;uDat[o+4]=k;uDat[o+5]=flashSet[i>>3]>>(i&7)&1}
  gl.bindBuffer(gl.ARRAY_BUFFER,uBuf);gl.bufferData(gl.ARRAY_BUFFER,uDat.subarray(0,m*6),gl.DYNAMIC_DRAW);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  u=use(pUnit,col);gl.uniform3fv(u.cam,cam);gl.bindVertexArray(uVao);for(const s of[1,0]){gl.uniform1f(u.shade,s);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,m)}
  /* effects are derived from the recorded ticks, so any frame can be drawn on its own */
  let e=0;const put=(...a)=>{if(e<9000)fDat.set(a,e++*8)},win=(life,fn)=>{const w=Math.max(3,life*speed);for(let q=Math.max(0,Math.ceil(t-w));q<=t;q++)fn(q,(t-q)/w)},seen=(x,y)=>!fog||v[Math.min(H-1,y|0)*W+Math.min(W-1,x|0)]&fog;
  win(.7,(q,a)=>{const d=rec.deaths[q];for(let j=0;j<d.length;j+=3)if(seen(d[j],d[j+1]))put(d[j],d[j+1],.75,0,1,a,d[j+2],0)});
  win(.22,(q,a)=>{const s=rec.shots[q],st=speed>30?10:5;for(let j=0;j<s.length;j+=st)if(seen(s[j],s[j+1]))put(s[j],s[j+1],s[j+2],s[j+3],0,a,s[j+4],0)});
  win(1.3,(q,a)=>{for(const w of rec.ev[q])if(w.type==='capture'||w.type==='loot')put(w.x,w.y,9,0,2,a,w.k,0)});
  if(e){gl.bindBuffer(gl.ARRAY_BUFFER,fBuf);gl.bufferData(gl.ARRAY_BUFFER,fDat.subarray(0,e*8),gl.DYNAMIC_DRAW);u=use(pFx,col);gl.uniform3fv(u.cam,cam);gl.bindVertexArray(fVao);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,e)}
  gl.disable(gl.BLEND);gl.bindVertexArray(empty);
  const pass=(to,from,dx,dy,cut)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,to.f);gl.viewport(0,0,to.w,to.h);const u=use(pBlur);bind(u.s,0,from.t);gl.uniform2f(u.d,dx,dy);gl.uniform1f(u.cut,cut);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};
  pass(b1,scene,1/480,0,.72);pass(b2,b1,0,1/225,0);pass(b1,b2,2/480,0,0);pass(b2,b1,0,2/225,0);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,VW,VH);u=use(pOut);bind(u.s,0,scene.t);bind(u.b,1,b2.t);gl.uniform1f(u.flash,flash);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
}

const FONT='Bahnschrift,"DIN Alternate","Segoe UI",sans-serif';
const txt=(s,x,y,size,color,align='left',weight=600,max)=>{g2.font=`${weight} ${size}px ${FONT}`;g2.textAlign=align;g2.fillStyle=color;g2.fillText(s,x,y,max)};
const clock=t=>{const s=Math.max(0,Math.ceil((TICKS-t)/TPS));return`${s/60|0}:${String(s%60).padStart(2,'0')}`};
/* objectives + scoreboard */
function drawHud(rec,t,cam,o){
  g2.clearRect(0,0,1920,1080);const i=clamp(Math.floor(t),0,rec.n-1),s=rec.stats[i],s2=rec.stats[Math.min(rec.n-1,i+1)],f=t-Math.floor(t),col=[rec.left,1-rec.left],mix=k=>s[k]+(s2[k]-s[k])*f,Z=cam[2]*CELL,X=x=>960+(x-cam[0])*Z,Y=y=>TOP+450+(y-cam[1])*Z,z=cam[2];
  g2.save();g2.beginPath();g2.rect(0,TOP,1920,VH);g2.clip();
  const C=k=>k<0?'#e9e2cf':COL[col[k]],disc=(x,y,r,c)=>{g2.fillStyle=c;g2.beginPath();g2.arc(x,y,r,0,7);g2.fill()},arc=(x,y,r,a,c,w)=>{g2.strokeStyle=c;g2.lineWidth=w;g2.beginPath();g2.arc(x,y,r,-Math.PI/2,-Math.PI/2+a*Math.PI*2);g2.stroke()};
  rec.map.mines.forEach((m,j)=>{const st=s.mines[j];if(st<=0)return;const x=X(m.x),y=Y(m.y);g2.save();g2.translate(x,y);g2.scale(z,z);for(const[a,b,h]of[[-9,4,15],[9,5,13],[0,0,23]]){g2.fillStyle='#0d3b36';g2.beginPath();g2.moveTo(a,b-h-2);g2.lineTo(a+8,b-h*.4);g2.lineTo(a+5,b+8);g2.lineTo(a-5,b+8);g2.lineTo(a-8,b-h*.4);g2.fill();g2.fillStyle='#54e0b8';g2.beginPath();g2.moveTo(a,b-h);g2.lineTo(a+6,b-h*.4);g2.lineTo(a+3,b+6);g2.lineTo(a,b+6);g2.fill();g2.fillStyle='#c6ffe9';g2.beginPath();g2.moveTo(a,b-h);g2.lineTo(a-6,b-h*.4);g2.lineTo(a-3,b+6);g2.lineTo(a,b+6);g2.fill()}
    g2.restore();arc(x,y,24*z,1,'rgba(10,20,20,.45)',4*z);arc(x,y,24*z,st/500,'#54e0b8',4*z)});
  for(let k=0;k<2;k++){const h=rec.map.hq[k],x=X(h.x),y=Y(h.y);g2.save();g2.translate(x,y);g2.scale(z*(k?-1:1),z);g2.fillStyle='rgba(0,0,0,.35)';g2.fillRect(-25,-14,62,44);g2.fillStyle=DEEP[col[k]];g2.fillRect(-32,-24,64,48);g2.fillStyle=C(k);g2.fillRect(-28,-20,56,40);g2.fillStyle=DEEP[col[k]];g2.fillRect(-16,-10,32,20);for(const[a,b]of[[-32,-24],[20,-24],[-32,12],[20,12]]){g2.fillStyle=DEEP[col[k]];g2.fillRect(a-3,b-3,18,18);g2.fillStyle=LIGHT[col[k]];g2.fillRect(a,b,12,12)}g2.fillStyle='#fff';g2.beginPath();g2.moveTo(-5,-7);g2.lineTo(9,0);g2.lineTo(-5,7);g2.fill();g2.restore()}
  rec.map.pts.forEach((p,j)=>{const x=X(p.x),y=Y(p.y),own=s.own[j],pr=s.prog[j];disc(x+3*z,y+5*z,25*z,'rgba(0,0,0,.35)');disc(x,y,25*z,'#161a26');disc(x,y,20*z,own<0?'#cfc6ae':C(own));if(Math.abs(pr)<1&&pr)arc(x,y,22.5*z,Math.abs(pr),C(pr>0?0:1),5*z);
    g2.save();g2.translate(x,y);g2.scale(z,z);g2.fillStyle=own<0?'#5a523f':'#fff';g2.fillRect(-7,-13,3,26);g2.beginPath();g2.moveTo(-4,-13);g2.lineTo(12,-7);g2.lineTo(-4,0);g2.fill();g2.restore()});
  if(s.crate){const x=X(48),y=Y(s.crate[0]),left=s.crate[1];g2.save();g2.translate(x,y-left*1.2*z);g2.scale(z,z);if(left>0){g2.fillStyle='#ffd34d';g2.beginPath();g2.arc(0,-30,26,Math.PI,0);g2.fill();g2.strokeStyle='#3a2c08';g2.lineWidth=1.5;for(const a of[-24,-8,8,24]){g2.beginPath();g2.moveTo(a,-30);g2.lineTo(0,-6);g2.stroke()}}g2.fillStyle='#3a2408';g2.fillRect(-16,-14,32,28);g2.fillStyle='#e39a2d';g2.fillRect(-13,-11,26,22);g2.fillStyle='#3a2408';g2.fillRect(-13,-2,26,3);g2.fillRect(-2,-11,3,22);g2.restore();arc(x,y,34*z,left>0?1-left/CRATE_WARN:1,'#ffd34d',5*z)}
  /* toasts */
  const span=Math.max(12,1.7*o.speed);let row=0;for(let q=i;q>Math.max(0,i-span)&&row<2;q--)for(const e of rec.ev[q]){const nm=e.k>=0?o.names[col[e.k]]:'',m={capture:`${nm} takes ${rec.map.pts[e.id]&&e.id===0?'the centre':'a flag'}`,lead:`${nm} takes the lead`,crate:'Supply drop incoming',loot:`${nm} grabs ${e.v} supply`,final:'Final push: income and capture speed ×2'}[e.type];if(!m||row>1)continue;
    const a=clamp((span-(i-q))/span*4,0,1),big=e.type==='lead'||e.type==='final';g2.globalAlpha=a;g2.font=`600 ${big?34:25}px ${FONT}`;const w=g2.measureText(m).width+56,h=big?56:44,y=TOP+16+row*62;g2.fillStyle=e.k>=0&&big?COL[col[e.k]]:'rgba(14,17,27,.88)';g2.beginPath();g2.roundRect(960-w/2,y,w,h,6);g2.fill();if(e.k>=0&&!big){g2.fillStyle=C(e.k);g2.fillRect(960-w/2,y+8,6,h-16)}txt(m,960,y+h*.5+(big?12:9),big?34:25,'#fff','center');g2.globalAlpha=1;row++}
  g2.restore();
  /* scoreboard */
  g2.fillStyle='#0e111b';g2.fillRect(0,0,1920,TOP);g2.fillRect(0,1030,1920,50);const a=mix('a'),b=mix('b');
  for(let k=0;k<2;k++){const r=k,x=r?1880:40,d=r?-1:1,al=r?'right':'left',v=k?b:a;txt(v.toFixed(1)+'%',x,70,74,LIGHT[col[k]],al,700);txt(o.names[col[k]],x+d*285,40,34,'#fff',al,700,430);
    const rl=s.rally[k];txt(`${s.units[k].toLocaleString('en-US')} units`,x+d*285,70,23,'#a7aec2',al);if(rl>1.05)txt(`Rally +${Math.round((rl-1)*100)}%`,x+d*425,70,23,'#ffd34d',al);
    if(o.score)txt(String(o.score[col[k]]),960+(r?150:-150),64,54,LIGHT[col[k]],'center',700)}
  txt(clock(t),960,50,46,s.tick>=TICKS-FINAL?'#ffd34d':'#fff','center',700);txt(o.note||rec.map.style,960,73,18,'#8b93a9','center',600,200);
  const bw=1840,wa=bw*a/100,wb=bw*b/100,by=84,bh=36;g2.fillStyle='#2b3040';g2.fillRect(40,by,bw,bh);g2.fillStyle=COL[col[0]];g2.fillRect(40,by,wa,bh);g2.fillStyle=COL[col[1]];g2.fillRect(1880-wb,by,wb,bh);g2.fillStyle='rgba(255,255,255,.16)';g2.fillRect(40,by,wa,bh*.42);g2.fillRect(1880-wb,by,wb,bh*.42);g2.fillStyle='#fff';g2.fillRect(40+wa-2,by-3,4,bh+6);g2.fillRect(1880-wb-2,by-3,4,bh+6);g2.fillStyle='#0e111b';g2.fillRect(958,by,4,8);g2.fillRect(958,by+bh-8,4,8);
  /* lead history: above the line = left side ahead */
  const gx=q=>40+1840*q/TICKS,gy=1055;g2.fillStyle='#232838';g2.fillRect(40,gy-1,1840,2);for(let q=0;q<=i;q+=5){const l=rec.stats[q].a-rec.stats[q].b,h=clamp(Math.sqrt(Math.abs(l))*3.6,1,22);g2.fillStyle=COL[col[l>0?0:1]];g2.fillRect(gx(q),l>0?gy-h:gy,6.2,h)}g2.fillStyle='#fff';g2.fillRect(gx(t)-1,1034,3,42);
}
