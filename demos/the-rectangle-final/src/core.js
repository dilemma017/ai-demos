'use strict';
const PI=Math.PI,TAU=PI*2;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t, sst=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const easeIO=t=>{t=clamp(t);return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2}, easeO=t=>1-Math.pow(1-clamp(t),3), easeI=t=>Math.pow(clamp(t),3);
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const vadd=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],vsub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],vmul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const vdot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],vlen=a=>Math.hypot(a[0],a[1],a[2]),vnorm=a=>vmul(a,1/(vlen(a)||1));
const vcross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],vlerp=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
// column-major 4x4
const mI=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const mMul=(a,b)=>{const o=new Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o};
const mT=(x,y,z)=>[1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1], mS=(x,y,z)=>[x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1];
const mRx=a=>{const c=Math.cos(a),s=Math.sin(a);return[1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1]};
const mRy=a=>{const c=Math.cos(a),s=Math.sin(a);return[c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1]};
const mRz=a=>{const c=Math.cos(a),s=Math.sin(a);return[c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1]};
const mP=(m,p)=>[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];
const mInvR=m=>{ // rigid
  const o=[m[0],m[4],m[8],0,m[1],m[5],m[9],0,m[2],m[6],m[10],0,0,0,0,1];
  o[12]=-(o[0]*m[12]+o[4]*m[13]+o[8]*m[14]);o[13]=-(o[1]*m[12]+o[5]*m[13]+o[9]*m[14]);o[14]=-(o[2]*m[12]+o[6]*m[13]+o[10]*m[14]);return o};
const mAxis=(ax,a)=>{const[x,y,z]=vnorm(ax),c=Math.cos(a),s=Math.sin(a),t=1-c;return[t*x*x+c,t*x*y+s*z,t*x*z-s*y,0,t*x*y-s*z,t*y*y+c,t*y*z+s*x,0,t*x*z+s*y,t*y*z-s*x,t*z*z+c,0,0,0,0,1]};
function camera(pos,tgt,hfov,asp=16/9,roll=0){ // hfov in degrees
  const f=vnorm(vsub(tgt,pos));let r=vnorm(vcross(f,[0,1,0])),u=vcross(r,f);
  if(roll){const c=Math.cos(roll),s=Math.sin(roll);const r2=vadd(vmul(r,c),vmul(u,s));u=vadd(vmul(u,c),vmul(r,-s));r=r2;}
  const V=[r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-vdot(r,pos),-vdot(u,pos),vdot(f,pos),1];
  const tx=Math.tan(hfov*PI/360),ty=tx/asp,n=.15,fr=400;
  const P=[1/tx,0,0,0,0,1/ty,0,0,0,0,-(fr+n)/(fr-n),-1,0,0,-2*fr*n/(fr-n),0];
  return{pos,tgt,f,r,u,hfov,tx,ty,n,fr,VP:mMul(P,V)};
}
const proj=(cam,p)=>{const m=cam.VP,w=m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15];return[(m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12])/w*.5+.5,.5-(m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13])/w*.5,w]};
// --- gl helpers
let gl;
const progs={};
function prog(name,vs,fs){
  const mk=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,'#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n'+s);gl.compileShader(o);
    if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(name+': '+gl.getShaderInfoLog(o));return o};
  const p=gl.createProgram();gl.attachShader(p,mk(gl.VERTEX_SHADER,vs));gl.attachShader(p,mk(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(name+' link: '+gl.getProgramInfoLog(p));
  const u={};const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name.replace(/\[0\]$/,'')]={l:gl.getUniformLocation(p,a.name),t:a.type,n:a.size};}
  return progs[name]={p,u};
}
function use(name,vals){const P=progs[name];gl.useProgram(P.p);if(vals)setU(P,vals);return P}
function setU(P,vals){let tu=0;for(const k in vals){const u=P.u[k];if(!u)continue;const v=vals[k];switch(u.t){
  case gl.FLOAT:u.n>1?gl.uniform1fv(u.l,v):gl.uniform1f(u.l,v);break;case gl.FLOAT_VEC2:gl.uniform2fv(u.l,v);break;case gl.FLOAT_VEC3:gl.uniform3fv(u.l,v);break;case gl.FLOAT_VEC4:gl.uniform4fv(u.l,v);break;
  case gl.INT:case gl.BOOL:gl.uniform1i(u.l,v);break;case gl.FLOAT_MAT4:gl.uniformMatrix4fv(u.l,false,v);break;
  case gl.SAMPLER_2D:gl.activeTexture(gl.TEXTURE0+tu);gl.bindTexture(gl.TEXTURE_2D,v);gl.uniform1i(u.l,tu++);break;default:throw new Error('uniform '+k)}}}
function tex(w,h,data,o={}){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!!o.pm);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,!!o.flip);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
  if(data&&!ArrayBuffer.isView(data))gl.texImage2D(gl.TEXTURE_2D,0,o.i||gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,data);
  else gl.texImage2D(gl.TEXTURE_2D,0,o.i||gl.RGBA8,w,h,0,o.f||gl.RGBA,o.t||gl.UNSIGNED_BYTE,data||null);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,o.rep?gl.REPEAT:gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,o.rep?gl.REPEAT:gl.CLAMP_TO_EDGE);
  if(o.mip){gl.generateMipmap(gl.TEXTURE_2D);if(o.maxl)gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,o.maxl);const e=gl.getExtension('EXT_texture_filter_anisotropic');if(e&&o.aniso)gl.texParameterf(gl.TEXTURE_2D,e.TEXTURE_MAX_ANISOTROPY_EXT,o.aniso)}
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,o.mip?gl.LINEAR_MIPMAP_LINEAR:o.near?gl.NEAREST:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,o.near?gl.NEAREST:gl.LINEAR);return t}
function target(w,h,o={}){const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);const c=tex(w,h,null,o.hdr?{i:gl.RGBA16F,t:gl.HALF_FLOAT}:{});gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,c,0);
  let d;if(o.depth){d=tex(w,h,null,{i:gl.DEPTH_COMPONENT24,f:gl.DEPTH_COMPONENT,t:gl.UNSIGNED_INT,near:1});gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,d,0)}
  return{f,c,d,w,h}}
function mesh(arr,layout,idx){const a=gl.createVertexArray();gl.bindVertexArray(a);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,arr,gl.STATIC_DRAW);
  const st=layout.reduce((x,y)=>x+y,0)*4;let o=0;layout.forEach((n,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,st,o);o+=n*4});
  let n=arr.length/(st/4);if(idx){const e=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);n=idx.length}
  gl.bindVertexArray(null);return{a,b,n,idx:!!idx}}
function drawM(m){gl.bindVertexArray(m.a);m.idx?gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_INT,0):gl.drawArrays(gl.TRIANGLES,0,m.n)}
