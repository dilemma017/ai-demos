// ---------- the change of era: the old picture breaks off the world in shards ----------
const LOOK=`uniform sampler2D tA,tB,tDist;uniform vec4 uSA,uSB;uniform float uEA,uEB;uniform vec2 uOut;
vec3 look(sampler2D t,vec4 s,float e,vec2 uv){if(e<2.5)return texture(t,uv).rgb;vec2 p=uv*s.xy,f=fract(p)-.5,k=max(uOut/s.xy,1.),g0=.5-.5/k;vec2 q=floor(p)+.5+(f-clamp(f,-g0,g0))*k;f+=.5;vec3 c=texture(t,q/s.xy).rgb;
 if(e>3.5&&e<4.5&&k.y>3.5)c*=1.-.13*smoothstep(.62,.80,1.-f.y);
 if(e>4.5){vec2 d=e<5.5?.9/s.xy:1.6/s.xy;vec3 g=vec3(0.);for(int i=0;i<8;i++){float a=float(i)*.7854;g+=texture(t,uv+vec2(cos(a),sin(a))*d*(i%2==0?1.:2.1)).rgb;}c+=g*(e<5.5?.020:.055);if(e<5.5&&k.y>6.)c*=1.-.10*smoothstep(.75,.95,1.-f.y);}
 return c;}
uniform vec3 uRt,uUp,uFw,uImp;uniform vec2 uTan;uniform float uT,uDur,uDir,uH,uSeed;
float distAt(vec2 uv){vec3 d=normalize(uFw+uRt*(uv.x*2.-1.)*uTan.x+uUp*(uv.y*2.-1.)*uTan.y);float r=textureLod(tDist,uv,0.).r;if(r<=0.)r=d.y<-.004?min(uH/-d.y,1500.):1500.;vec3 p=d*r-uImp;float D=length(p);if(r>=1500.)D=900.*(1.+max(d.y,0.)*2.6);return D;}
float tArr(float D){return uDur*.74*log(1.+D/6.)/log(1.+2100./6.);}
float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7))+uSeed)*43758.5453);}
`;
const VS_SH=`#version 300 es
precision highp float;precision highp sampler2D;
`+LOOK+`uniform vec2 uN;out vec2 vUv;out float vA;out vec3 vB;out float vL;
vec2 node(vec2 g){vec2 j=vec2(hh(g+.3),hh(g+7.7))-.5;if(g.x<.5||g.x>uN.x-.5)j.x=0.;if(g.y<.5||g.y>uN.y-.5)j.y=0.;return(g+j*.86)/uN;}
void main(){int t=gl_VertexID/3,k=gl_VertexID%3;int cell=t/2,h=t&1;vec2 g=vec2(cell%int(uN.x),cell/int(uN.x));bool f=hh(g+2.2)>.5;vec2 a,b,c;if(f){a=g;b=g+vec2(1.,0.);c=g+vec2(0.,1.);if(h==1){a=g+vec2(1.,0.);b=g+1.;c=g+vec2(0.,1.);}}else{a=g;b=g+vec2(1.,0.);c=g+1.;if(h==1){a=g;b=g+1.;c=g+vec2(0.,1.);}}
 vec2 A=node(a),B=node(b),C=node(c),m=(A+B+C)/3.,p=k==0?A:k==1?B:C;vB=vec3(k==0,k==1,k==2);vUv=p;float D=distAt(clamp(m,.002,.998));float r1=hh(g+float(h)*3.1),r2=hh(g*1.7+float(h)),r3=hh(g*2.3+5.+float(h));
 float ta=tArr(D)+.07*r1;float tau=uDir>0.?ta-uT:uT-ta;vA=tau;vL=0.;vec4 o=vec4(p*2.-1.,.5,1.);
 if(tau>0.){float d=clamp(D+3.,5.,70.);vec3 P=vec3((p*2.-1.)*uTan*d,d),M=vec3((m*2.-1.)*uTan*d,d);float s=d*.55+2.;vec3 e=P-M;vec3 ax=normalize(vec3(r1-.5,r2-.5,(r3-.5)*.6)+.001);float an=tau*(5.+10.*r2)*(r3>.5?1.:-1.);e=e*cos(an)+cross(ax,e)*sin(an)+ax*dot(ax,e)*(1.-cos(an));
  float life=uDir>0.?.42:.62;float q=tau/life;vec3 v=vec3((m.x-.5)*1.7+(r1-.5)*1.3,.25+r2*.95,-(.30+1.05*r3));vec3 mv=(v*tau-vec3(0.,1.55,0.)*tau*tau)*s;if(uDir>0.)mv=(vec3((m.x-.5)*1.2+(r1-.5)*1.5,.55+r2*1.1,-(.25+.8*r3))*tau*1.5)*s;
  e*=1.-smoothstep(.45,1.,q);if(q>=1.)e=vec3(0.);vec3 w=M+mv+e;if(w.z<.5){o=vec4(2.,2.,2.,1.);}else{float dz=w.z;o=vec4(w.xy/uTan,(1.-2.*.5/dz)*dz,dz);}vec3 nn=normalize(vec3(0.,0.,1.)*cos(an)+cross(ax,vec3(0.,0.,1.))*sin(an)+ax*ax.z*(1.-cos(an)));vL=(1.-abs(nn.z));}
 gl_Position=o;}`;
const FS_SH=`#version 300 es
precision highp float;precision highp sampler2D;
`+LOOK+`in vec2 vUv;in float vA;in vec3 vB;in float vL;uniform vec3 uGlow;out vec4 o;void main(){vec3 c=uDir>0.?look(tB,uSB,uEB,vUv):look(tA,uSA,uEA,vUv);if(vA>0.){float w=min(vB.x,min(vB.y,vB.z));float e=1.-smoothstep(0.,fwidth(w)*1.6,w);c*=1.-.45*vL;c+=uGlow*(exp(-vA*13.)*.36+e*.45*exp(-vA*2.5));}else if(uDir>0.){c+=uGlow*.34*exp(vA*11.);}else{c+=uGlow*.10*exp(vA*30.);}o=vec4(c,1.);}`;
const FS_BG=`#version 300 es
precision highp float;precision highp sampler2D;
`+LOOK+`in vec2 uv;uniform vec3 uGlow;uniform float uMode,uKick;out vec4 o;void main(){if(uMode<.5){vec2 u=uv;o=vec4(look(tB,uSB,uEB,u),1.);return;}
 vec3 c=uDir>0.?look(tA,uSA,uEA,uv):look(tB,uSB,uEB,uv);if(uDir<0.){float D=distAt(uv),a=uT-tArr(D);if(a>0.){vec3 d=normalize(uFw+uRt*(uv.x*2.-1.)*uTan.x+uUp*(uv.y*2.-1.)*uTan.y);float r=textureLod(tDist,uv,0.).r;float gd=0.;if(r>0.){vec3 p=d*r;vec2 g=abs(fract(p.xz/2.5)-.5)/fwidth(p.xz/2.5);gd=1.-min(min(g.x,g.y),1.);gd*=smoothstep(120.,30.,r);}c+=uGlow*(exp(-a*15.)*.42+gd*.45*exp(-a*7.));}}o=vec4(c,1.);}`;
const GLOW=[[1,.86,.62],[.75,.93,1],[1,.72,.32],[1,.55,.45],[1,.45,.85],[1,1,1],[.35,1,.5]];
class Wave{constructor(R){this.R=R;const gl=R.gl;this.pt=[4,5,6].map(()=>null)}
  warm(){this.R.prog('shard',VS_SH,FS_SH);this.R.prog('bg',VS_FULL,FS_BG)}
  up(e,p){const gl=this.R.gl;let t=this.pt[e-4];if(!t){t=this.pt[e-4]=this.R.mkTex(p.w,p.h,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,gl.LINEAR)}gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,p.w,p.h,gl.RGBA,gl.UNSIGNED_BYTE,p.b);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);return t}
  present(g,ta,ea,tb,eb,W,H){const R=this.R,gl=R.gl,T=g.trans&&g.trans.t<g.trans.T+.35&&ta?g.trans:null;const S=T?R.distPass(g,320,180):null;gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
    const set=p=>{if(ta)R.T(p,'tA',ta);R.T(p,'tB',tb);if(ta&&p.u.uSA)gl.uniform4f(p.u.uSA,ta.w,ta.h,0,0);gl.uniform4f(p.u.uSB,tb.w,tb.h,0,0);if(p.u.uEA)gl.uniform1f(p.u.uEA,ea);gl.uniform1f(p.u.uEB,eb);gl.uniform2f(p.u.uOut,W,H);if(p.u.uMode)gl.uniform1f(p.u.uMode,T?1:0);if(!T){return}R.T(p,'tDist',R.dT);const c=S.c;gl.uniform3fv(p.u.uRt,c.R);gl.uniform3fv(p.u.uUp,c.U);gl.uniform3fv(p.u.uFw,c.F);gl.uniform2f(p.u.uTan,c.tx,c.ty);gl.uniform1f(p.u.uT,T.t);gl.uniform1f(p.u.uDur,T.T);gl.uniform1f(p.u.uDir,T.up?1:-1);gl.uniform1f(p.u.uH,S.cam[1]);if(p.u.uSeed)gl.uniform1f(p.u.uSeed,T.s%97);gl.uniform3f(p.u.uImp,cx(T.z)+T.x-S.cam[0],cy(T.z)+T.y-S.cam[1],T.z-S.camz);gl.uniform3fv(p.u.uGlow,GLOW[T.to])};
    if(!T&&!ta){R.T(R.use(R.progs.bg),'tA',tb)}let p=R.use(R.progs.bg);set(p);R.full();if(T){if(!this.rbInit){this.rbInit=1}p=R.use(R.progs.shard);set(p);const N=W>1000?[62,35]:[46,26];gl.uniform2f(p.u.uN,...N);gl.bindVertexArray(R.vaoE);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ZERO);gl.drawArrays(gl.TRIANGLES,0,N[0]*N[1]*6);gl.disable(gl.BLEND)}}
}
