const T=THREE,V=(...a)=>new T.Vector3(...a),pi=Math.PI,tau=2*pi,sin=Math.sin,cos=Math.cos,cl=x=>Math.min(1,Math.max(0,x)),mix=(a,b,t)=>a+(b-a)*t,S=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
let seed=8993;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
renderer.setSize(W,H);renderer.autoClear=false;window.canvas=renderer.domElement;
let gl=renderer.getContext();console.log(W,H,gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL));
const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,W/H,.035,480);
const car=new T.Group(),body=new T.Group();scene.add(car);car.add(body);
let noise=new T.DataTexture(Uint8Array.from({length:1024*1024},()=>255*rand()),1024,1024,T.RedFormat);
noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.magFilter=T.LinearFilter;noise.minFilter=T.LinearMipmapLinearFilter;noise.generateMipmaps=true;noise.needsUpdate=true;
function rt(opts={}){return new T.WebGLRenderTarget(W,H,{type:T.HalfFloatType,...opts})}
const reflected=rt({type:T.UnsignedByteType}), beauty=rt({samples:W===3840?2:4,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
const U={};for(const [k,value] of Object.entries({noiseTex:noise,sun:V(0,.155,-1).normalize(),T0:0,carPos:V(),carDir:V(),camRot:new T.Matrix3(),focal:1,refl:reflected.texture,beauty:beauty.texture,flip:1,height:H,arc:0,phase:0,shadowTime:0,hero:0,sunUV:new T.Vector2(),flare:0}))U[k]={value};
const common=`
uniform sampler2D noiseTex;
uniform vec3 sun,carPos,carDir;
uniform float T0,flip,focal,height,arc,phase,hero,shadowTime;
const float PI=3.141592654;
float sat(float v){return clamp(v,0.,1.);}
float sq(float v){return v*v;}
float bell(float x){return exp(-x*x);}
float n(vec2 p){return texture2D(noiseTex,p/1024.).r;}
float fb(vec2 p){return .51*n(p)+.25*n(p*2.08+42.)+.14*n(p*4.32-65.)+.07*n(p*9.3)+.03*n(p*18.);}
vec3 dome(vec3 d){
 float y=abs(d.y),s=length(d-sun),e=exp(-s*2.2);
 vec3 c=mix(vec3(.99,.48,.22),vec3(.69,.31,.38),smoothstep(.0,.23,y));
 c=mix(c,vec3(.14,.16,.34),smoothstep(.12,.52,y));
 c=mix(c,vec3(.018,.056,.17),smoothstep(.48,1.,y));
 return c+vec3(.6,.41,.13)*e+vec3(.8,.52,.24)*exp(-s*10.);
}
`;
const plane=new T.PlaneGeometry(2,2);
function pass(fragmentShader){
let m=new T.Mesh(plane,new T.ShaderMaterial({uniforms:U,depthTest:false,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:common+'varying vec2 v;\n'+fragmentShader}));m.frustumCulled=false;return m}
const bg=pass(`
uniform mat3 camRot;
uniform sampler2D refl;
vec3 sky(vec3 d){
 float y=d.y,s=length(d-sun),a=atan(d.x,-d.z);
 vec3 c=dome(d);
 vec2 p=d.xz/(y+.04)*vec2(2.1,7.3);
 float f=fb(p),q=fb(p*1.6+f*2.);
 float cloud=smoothstep(.43,.75,f*.66+.34*q)*smoothstep(.012,.115,y);
 vec3 glow=mix(vec3(1.,.51,.27),vec3(.48,.25,.4),smoothstep(.1,.45,y));
 c=mix(c,glow*(1.38-.87*q)+vec3(.35,.17,.028)*bell((f-.52)*13.),cloud*.87);
 float disk=1.-smoothstep(.079,.081,s);
 c+=vec3(1.,.75,.39)*(disk*2.6+exp(-s*9.)*.65)*(1.-.86*cloud);
 c+=vec3(1.,.55,.23)*bell((y-.14)*82.)*exp(-s*5.)*.18;
 for(int i=0;i<4;i++){
 float h=float(i);
 vec2 m=vec2(7.*a+50.*h,90.+h*20.);
 float ridge=.006+(.176-.033*h)*pow(.51*textureLod(noiseTex,m/1024.,0.).r+.25*textureLod(noiseTex,(m*2.08+42.)/1024.,0.).r+.14*textureLod(noiseTex,(m*4.32-65.)/1024.,0.).r+.07*textureLod(noiseTex,m*9.3/1024.,0.).r+.055*textureLod(noiseTex,m*5./1024.,0.).r,2.);
 ridge*=.45+.55*smoothstep(.06,.43,abs(a));
 float shade=textureLod(noiseTex,(m*vec2(4.,1.)+y*vec2(66.,15.))/1024.,0.).r;
 vec3 base=mix(vec3(.74,.318,.302),vec3(.155,.105,.208),h/3.)+(.08+.21*exp(-s*3.))*shade;
 c=mix(c,base+vec3(.45,.22,.07)*exp(-s*3.),1.-smoothstep(ridge-.0006,ridge+.0006,y));
 }
 return mix(vec3(1.,.58,.33),c,smoothstep(.0,.004,y));
}
void main(){
 vec3 rd=normalize(camRot*vec3((v*2.-1.)*vec2(1.7777778,1.),-focal));
 if(rd.y>=-.00001){gl_FragColor=vec4(sky(rd),1.);return;}
 float dst=-cameraPosition.y/rd.y;
 vec2 p=cameraPosition.xz+dst*rd.xz;
 vec2 off=p-carPos.xz;
 vec2 b=vec2(dot(off,carDir.xz),dot(off,vec2(-carDir.z,carDir.x)));
 float r=length(p),ang=mod(atan(p.y,p.x)-.36,2.*PI);
 float age=arc-ang;
 float track=smoothstep(-.05,.08,age)*smoothstep(.0,.042,ang)*smoothstep(0.,.34,arc);
 float rip=fb(p*vec2(3.2,15.)+T0*.84)-.5;
 float wave=fb(p*vec2(4.,28.)-T0*1.6)-.5;
 float salt=fb(p*vec2(.8,2.));
 float line=abs(r-10.4)+rip*.23;
 float wake=track*bell((line-1.)/(.28+.18*max(0.,age)))*(.45+.55*exp(-age*.42));
 float aft=bell((length(off)-2.)*.33)*(1.-smoothstep(-2.,.9,b.x));
 float foam=(wake+.7*aft);
 float amount=(.002+foam*.045+.002*salt)*(1.-smoothstep(7.,250.,dst));
 vec2 dist=vec2(wave,rip)*amount;
 vec3 reflDir=normalize(vec3(rd.x,-rd.y,rd.z)+vec3(dist*vec2(.6,1.8),0.));
 vec3 col=sky(reflDir)*vec3(.86,.81,.91)+vec3(.03,.025,.048);
 col+=vec3(.09,.044,.036)*(salt-.4)+.065*wave;
 float shade=exp(-pow(abs(b.x*.47),4.)-pow(abs(b.y*.95),4.));
 col*=1.-.86*shade;
 col+=vec3(.52,.38,.28)*foam*(.5+2.*wave);
 float g=exp(-abs(reflDir.x)*13.)*smoothstep(.2,.8,-rd.z);
 col+=vec3(1.,.64,.25)*g*max(0.,rip+wave-.19)*1.8;
 // Sun and racing line meet on the mirror
 float path=r-10.4+.12*rip;
 float a=atan(p.y,p.x);
 float flame=fb(vec2(cos(a),sin(a))*32.+path*.3+T0*.63);
 float bright=hero*mix(track,1.,smoothstep(6.23,6.32,arc));
 float core=1.-smoothstep(9.98,10.43,r+.07*rip);
 vec3 solar=vec3(1.,.43,.09)*(.5+1.5*flame+.38*rip);
 col=mix(col,vec3(.012,.012,.046)+.063*salt+vec3(.34,.075,.035)*pow(sat(r/10.35),9.),core*shadowTime);
 col+=vec3(1.,.72,.35)*bell(length(p-vec2(9.73,3.664))*.53)*bell((arc-6.32)*5.)*1.83;
 col+=solar*bright*(3.25*bell(path/.118)+.86*exp(-abs(path)*2.8)+.4*exp(-abs(path)*.51));
 col+=vec3(1.,.65,.32)*bright*exp(-abs(path)*1.5)*smoothstep(.4,.83,flame)*1.7;
 col+=vec3(.94,.32,.055)*wake*(.15+.52*track)*(.6+wave)*smoothstep(2.,6.,arc);
 vec4 mirror=texture2D(refl,clamp(v+dist,0.,1.));
 col=mix(col,mirror.rgb*vec3(.88,.81,.89),mirror.a*(.94-.18*foam));
 gl_FragColor=vec4(col,1.);
}`);
const post=pass(`
uniform vec2 sunUV;
uniform float flare;
uniform sampler2D beauty;
void main(){
 vec2 uv=v-.5;
 vec3 c=texture2D(beauty,v).rgb;
 vec3 glow=textureLod(beauty,v,4.).rgb*.35+textureLod(beauty,v,6.).rgb*.39+textureLod(beauty,v,8.).rgb*.26;
 c+=max(glow-.52,0.)*.29+.043*glow;
 float shine=max(0.,textureLod(beauty,v,3.).r-1.08);
 c+=vec3(.31,.142,.043)*shine;
 vec2 h=(v-sunUV)*vec2(1.77778,1.);
 c+=vec3(.47,.21,.08)*flare*exp(-abs(h.y)*119.-abs(h.x)*2.4);
 c+=vec3(.12,.07,.08)*flare*bell(length(uv+.62*(sunUV-.5)) * 14.);
 c*=1.08-.53*dot(uv,uv);
 c=mix(c,vec3(1.)-.25*exp(-(c-.75)*4.),step(.75,c));
 c=(c-.4)*1.07+.385;
 c+=(texture2D(noiseTex,gl_FragCoord.xy/1024.+fract(T0*17.)).r-.5)*.021;
 gl_FragColor=vec4(c,1.);
}`);
