// ---------- small WebGL2 + matrix helpers ----------
const M4={
 persp(f,a,n,fa){const t=1/Math.tan(f/2),r=1/(n-fa);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(n+fa)*r,-1,0,0,2*n*fa*r,0])},
 ortho(l,r,b,t,n,f){return new Float32Array([2/(r-l),0,0,0,0,2/(t-b),0,0,0,0,-2/(f-n),0,-(r+l)/(r-l),-(t+b)/(t-b),-(f+n)/(f-n),1])},
 mul(a,b){const o=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s}return o},
 // camera from position, yaw (0 = towards -z, positive = right), pitch (up positive), roll
 view(x,y,z,yaw,pitch,roll){const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll);
  const f=[sy*cp,sp,-cy*cp],r0=[cy,0,sy],u0=[-sy*sp,cp,cy*sp];const r=r0.map((v,i)=>v*cr+u0[i]*sr),u=u0.map((v,i)=>v*cr-r0[i]*sr);
  return{m:new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-(r[0]*x+r[1]*y+r[2]*z),-(u[0]*x+u[1]*y+u[2]*z),f[0]*x+f[1]*y+f[2]*z,1]),f,r,u}},
 look(e,d,up){const z=V.nrm([-d[0],-d[1],-d[2]]),x=V.nrm(V.crs(up,z)),y=V.crs(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-V.dot(x,e),-V.dot(y,e),-V.dot(z,e),1])},
 inv(m){const a=m,o=new Float32Array(16),b=[];const s=[];for(let i=0;i<4;i++){s.push([a[i],a[4+i],a[8+i],a[12+i]]);b.push([i==0?1:0,i==1?1:0,i==2?1:0,i==3?1:0])}
  for(let i=0;i<4;i++){let p=i;for(let j=i+1;j<4;j++)if(Math.abs(s[j][i])>Math.abs(s[p][i]))p=j;[s[i],s[p]]=[s[p],s[i]];[b[i],b[p]]=[b[p],b[i]];const d=s[i][i];for(let k=0;k<4;k++){s[i][k]/=d;b[i][k]/=d}for(let j=0;j<4;j++)if(j!==i){const q=s[j][i];for(let k=0;k<4;k++){s[j][k]-=q*s[i][k];b[j][k]-=q*b[i][k]}}}
  for(let i=0;i<4;i++)for(let j=0;j<4;j++)o[j*4+i]=b[i][j];return o}};
const V={dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],crs:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nrm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul:(a,k)=>[a[0]*k,a[1]*k,a[2]*k],mix:(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]};
class GLX{
 constructor(gl){this.gl=gl;this.progs=[]}
 prog(vs,fs,common){const gl=this.gl,mk=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,'#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;\n'+(common||'')+s);gl.compileShader(o);return o};
  const a=mk(gl.VERTEX_SHADER,vs),b=mk(gl.FRAGMENT_SHADER,fs),p=gl.createProgram();gl.attachShader(p,a);gl.attachShader(p,b);gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)){const log=[gl.getShaderInfoLog(a),gl.getShaderInfoLog(b),gl.getProgramInfoLog(p)].join('\n');throw new Error('shader: '+log+'\n'+vs.slice(0,120)+'\n'+fs.slice(0,160))}
  const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const x=gl.getActiveUniform(p,i);u[x.name.replace('[0]','')]={l:gl.getUniformLocation(p,x.name),t:x.type}}return{p,u}}
 use(p,o){this.cur=p;this.gl.useProgram(p.p);if(o)this.set(o)}
 set(o){const gl=this.gl,p=this.cur;for(const k in o){const u=p.u[k];if(!u)continue;const v=o[k];switch(u.t){case gl.FLOAT:v.length?gl.uniform1fv(u.l,v):gl.uniform1f(u.l,v);break;case gl.FLOAT_VEC2:gl.uniform2fv(u.l,v);break;case gl.FLOAT_VEC3:gl.uniform3fv(u.l,v);break;case gl.FLOAT_VEC4:gl.uniform4fv(u.l,v);break;case gl.FLOAT_MAT4:gl.uniformMatrix4fv(u.l,false,v);break;case gl.FLOAT_MAT3:gl.uniformMatrix3fv(u.l,false,v);break;default:v&&v.length?gl.uniform1iv(u.l,v):gl.uniform1i(u.l,v)}}}
 buf(d,t,u){const gl=this.gl,b=gl.createBuffer();gl.bindBuffer(t||gl.ARRAY_BUFFER,b);gl.bufferData(t||gl.ARRAY_BUFFER,d,u||gl.STATIC_DRAW);return b}
 // attrs: [[location,size,buffer,stride,offset,divisor]]
 vao(attrs,index){const gl=this.gl,v=gl.createVertexArray();gl.bindVertexArray(v);for(const[l,s,b,st,of,dv]of attrs){gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,(st||0)*4,(of||0)*4);if(dv)gl.vertexAttribDivisor(l,dv)}
  if(index){gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index)}gl.bindVertexArray(null);return v}
 tex(o){const gl=this.gl,t=gl.createTexture(),T=gl.TEXTURE_2D;gl.bindTexture(T,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);if(o.src)gl.texImage2D(T,0,o.ifmt||gl.RGBA8,o.fmt||gl.RGBA,o.type||gl.UNSIGNED_BYTE,o.src);else gl.texImage2D(T,0,o.ifmt||gl.RGBA8,o.w,o.h,0,o.fmt||gl.RGBA,o.type||gl.UNSIGNED_BYTE,o.data||null);
  const w=o.wrap||gl.CLAMP_TO_EDGE;gl.texParameteri(T,gl.TEXTURE_WRAP_S,w);gl.texParameteri(T,gl.TEXTURE_WRAP_T,w);gl.texParameteri(T,gl.TEXTURE_MAG_FILTER,o.mag||gl.LINEAR);gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,o.mip?gl.LINEAR_MIPMAP_LINEAR:(o.mag||gl.LINEAR));if(o.mip){gl.generateMipmap(T);const e=gl.getExtension('EXT_texture_filter_anisotropic');if(e&&o.aniso)gl.texParameterf(T,e.TEXTURE_MAX_ANISOTROPY_EXT,o.aniso)}return t}
 bind(unit,t){const gl=this.gl;gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t)}
 fbo(w,h,o={}){const gl=this.gl,f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);const r={f,w,h};
  if(o.ms){const c=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,c);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,o.ms,o.ifmt||gl.RGBA16F,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,c);r.rc=c}
  else if(o.color!==false){r.t=this.tex({w,h,ifmt:o.ifmt||gl.RGBA16F,fmt:o.fmt||gl.RGBA,type:o.type||gl.HALF_FLOAT,mag:o.mag});gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,r.t,0)}
  if(o.depth){const d=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,d);if(o.ms)gl.renderbufferStorageMultisample(gl.RENDERBUFFER,o.ms,gl.DEPTH_COMPONENT24,w,h);else gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d);r.rd=d}
  if(o.shadow){const t=r.d=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D,a,b);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,t,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)}
  const s=gl.checkFramebufferStatus(gl.FRAMEBUFFER);if(s!==gl.FRAMEBUFFER_COMPLETE)throw new Error('fbo '+s.toString(16)+' '+JSON.stringify(o));gl.bindFramebuffer(gl.FRAMEBUFFER,null);return r}
 free(r){const gl=this.gl;if(!r)return;r.t&&gl.deleteTexture(r.t);r.d&&gl.deleteTexture(r.d);r.rc&&gl.deleteRenderbuffer(r.rc);r.rd&&gl.deleteRenderbuffer(r.rd);gl.deleteFramebuffer(r.f)}
}
// ---------- shared geometry builders ----------
// box with rounded edges, n subdivisions per side: position (unit half-size 1 scaled later is avoided: real size given), normal
function roundedBox(hx,hy,hz,rad,nx,ny,nz){const pos=[],idx=[];const face=(u,v,w,su,sv,nu,nv,flip)=>{const b=pos.length/6;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const q=[0,0,0],H=[hx,hy,hz];
   const e=(t,H,n)=>{const m=n-2;if(n<3)return(-1+2*t/n)*H;return t===0?-H:t===n?H:-H+rad+(t-1)/m*(2*H-2*rad)};q[u]=e(i,H[u],nu);q[v]=e(j,H[v],nv);q[w]=flip?H[w]:-H[w];
   const c=q.map((x,k)=>Math.max(-H[k]+rad,Math.min(H[k]-rad,x)));let d=[q[0]-c[0],q[1]-c[1],q[2]-c[2]];d=V.nrm(d);pos.push(c[0]+d[0]*rad,c[1]+d[1]*rad,c[2]+d[2]*rad,...d)}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=b+j*(nu+1)+i,c=a+nu+1;const f=((u+1)%3===v)===flip;f?idx.push(a,a+1,c+1,a,c+1,c):idx.push(a,c+1,a+1,a,c,c+1)}};
 for(const f of[true,false]){face(0,2,1,0,0,nx,nz,f);face(0,1,2,0,0,nx,ny,f);face(1,2,0,0,0,ny,nz,f)}
 return{v:new Float32Array(pos),i:new Uint32Array(idx)}}

