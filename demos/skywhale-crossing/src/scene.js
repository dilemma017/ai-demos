import * as T from '/three.js';
const {sin,cos,PI,pow,abs,sqrt,max,min,exp}=Math, tau=2*PI,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),rgb=h=>new T.Color().setRGB(...[16,8,0].map(k=>((h>>k)&255)/255)),sat=x=>min(1,max(0,x)),S=(a,b,x)=>{x=sat((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,f)=>a+(b-a)*f;
let seed=15739;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),R=(a,b)=>mix(a,b,rand()),pick=a=>a[Math.floor(rand()*a.length)];
let renderer,gl,scene=new T.Scene(),camera=new T.PerspectiveCamera(42,16/9,.06,440),pixels;
function put(parent,obj,x=0,y=0,z=0){parent.add(obj);obj.position.set(x,y,z);return obj}
const group=(p,x,y,z)=>put(p,new T.Group(),x,y,z),mesh=(p,g,m,x,y,z)=>put(p,new T.Mesh(g,m),x,y,z);
const clock={value:0},sun={value:V()},power={value:1},common={tm:clock,sun,power};
const noise=`
float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float n(vec3 p){vec3 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),u.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),u.x),u.y),
mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),u.x),mix(hash(i+vec3(0,1,1)),hash(i+1.),u.x),u.y),u.z);}
float fb(vec3 p){return n(p)*.54+n(p*2.08)*.26+n(p*4.29)*.13+n(p*8.81)*.07;}
`;
const util=noise+`
uniform float tm,power;
uniform vec3 sun;
float grain(){return fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;}
vec3 haze(vec3 c,vec3 p){
vec3 d=normalize(p-cameraPosition);float l=length(p-cameraPosition),s=max(0.,dot(d,sun));
vec3 air=mix(vec3(.86,.61,.52),vec3(1,.795,.5),pow(s,7.));
return mix(c,air,1.-exp(-.011*max(l-8.,0.)))+power*vec3(1.,.51,.19)*(.095*pow(s,15.)+.22*pow(s,140.))*smoothstep(3.,25.,l)+grain()*.009;}
`;
const vs=`varying vec3 wp,N,P;varying vec2 v;
#ifdef USE_COLOR
varying vec3 col;
#endif
void main(){wp=(modelMatrix*vec4(position,1)).xyz;N=normalize(vec3(vec4(normalMatrix*normal,0.)*viewMatrix));P=position;v=uv;
#ifdef USE_COLOR
col=color;
#endif
gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`;
function mat(code,uniforms={},extra={}){return new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...common,...uniforms},vertexShader:vs,fragmentShader:util+`
varying vec3 wp,N,P;varying vec2 v;
#ifdef USE_COLOR
varying vec3 col;
#endif
`+code,...extra})}
const sky=mesh(scene,new T.SphereGeometry(290,48,32),mat(`
void main(){
vec3 d=normalize(wp-cameraPosition);float h=d.y;float l=length(d-sun);
vec3 c=mix(vec3(1.,.695,.437),vec3(.895,.576,.445),smoothstep(-.05,.14,h));
c=mix(c,vec3(.092,.382,.54),smoothstep(.04,.53,h));c=mix(c,vec3(.035,.157,.29),smoothstep(.47,1.,h));
vec3 q=d*vec3(3.,18.,4.);float w=fb(q+fb(q*2.)*.8+tm*.009);
c=mix(c,vec3(1.,.79,.59),smoothstep(.43,.88,w)*.45);
c+=vec3(.37,.28,.14)*exp(-l*3.)+power*(vec3(.65,.5,.26)*exp(-l*12.)+vec3(1.,.94,.76)*(1.-smoothstep(.053,.055,l)));
c+=grain()*.012;gl_FragColor=vec4(c,1.);}`,{},{depthWrite:false,side:T.BackSide}));sky.renderOrder=-5;
function grid(m,k,fn){
 let g=new T.BufferGeometry(),a=[],idx=[],uv=[];
 for(let i=0;i<=m;i++)for(let j=0;j<=k;j++){
 let t=i/m,u=j/k,b=a.length/3;a.push(...fn(t,u));uv.push(t,u);
 if(i<m&&j<k)idx.push(b,b+k+1,b+1,b+1,b+k+1,b+k+2)}
 g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g
}
const solid=(h,shine=.08,light=0)=>mat(`uniform vec3 C;uniform float shine,light;
void main(){
vec3 a=normalize(N),d=normalize(cameraPosition-wp),L=normalize(vec3(sun.x-.5,.73,-.37));
float diff=max(0.,dot(a,L));float s=pow(max(0.,dot(a,normalize(d+L))),32.);
vec3 c=C*(vec3(.47,.5,.61)+a.y*.21+vec3(.85,.55,.31)*diff+light)+shine*(s+pow(1.-abs(dot(a,d)),4.)*.52)*vec3(1.,.8,.58);
gl_FragColor=vec4(haze(c,wp),1.);}`,{C:{value:rgb(h)},shine:{value:shine},light:{value:light}});
function oval(parent,m,x,y,z,a,b,c,detail=18){
 let o=mesh(parent,new T.SphereGeometry(1,detail,Math.ceil(detail*.68)),m,x,y,z);o.scale.set(a,b,c);return o}
function line(parent,points,thick,m,steps=32){return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points),steps,thick,7,false),m)}
// Generate and cache sunlit cloud volumes with front-to-back integration
const clouds=[],atlas=[];
function volumes(){
 let cam=new T.OrthographicCamera(-1,1,1,-1,.1,3);cam.position.z=1;
 let m=mat(`uniform float seed;
float field(vec3 p){
vec3 q=p+seed;float f=fb(q*3.2);
float shape=length(p*vec3(1.19,1.34,1.6)+vec3(0.,.16,0.));
return smoothstep(.0,.27,.68-shape+.95*(f-.39)+.06*n(45.*q));}
void main(){vec3 p=vec3(v*2.-1.,.8);p.x*=1.13;
 vec4 o=vec4(0);vec3 L=normalize(vec3(-.68,.78,-.47));
 for(int i=0;i<56;i++){
 p.z-=.029;float f=field(p);if(f>.001){
 float a=field(p+L*.08)*.51+field(p+L*.2)*.34+field(p+L*.39)*.15;
 float b=clamp(.65-a*.68+p.y*.5-p.x*.18,0.,1.);
 vec3 c=mix(vec3(.38,.29,.385),vec3(.97,.56,.34),smoothstep(.0,.62,b));
 c=mix(c,vec3(1.,.954,.761),smoothstep(.52,.92,b));
 o+=vec4(c,1.)*f*.27*(1.-o.a);if(o.a>.996)break;}}
 gl_FragColor=vec4(o.rgb/max(.001,o.a),smoothstep(0.,.97,o.a));}`,{seed:{value:1}});
 let quad=new T.Mesh(new T.PlaneGeometry(2,2),m);
 for(let i=0;i<6;i++){
 let target=new T.WebGLRenderTarget(1024,640,{depthBuffer:false,minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true});
 m.uniforms.seed.value=1.6+i*5.79;renderer.setRenderTarget(target);renderer.render(quad,cam);atlas.push(target.texture)}
 renderer.setRenderTarget(null)
}
let plane=new T.PlaneGeometry(1,1);
function cloud(p,x,y,z,w,h,opacity=1,hot=0){
 let m=mat(`uniform sampler2D tex;uniform float opacity,hot;
 void main(){vec4 a=texture2D(tex,v);if(a.a<.004)discard;
 vec3 c=mix(a.rgb,a.rgb*vec3(1.06,1.05,.94)+vec3(.32,.23,.09),hot);
 gl_FragColor=vec4(haze(c,wp),a.a*opacity);}`,{tex:{value:pick(atlas)},opacity:{value:opacity},hot:{value:hot}},{transparent:true,depthWrite:false});
 let o=mesh(p,plane,m,x,y,z);o.scale.set(w,h,1);o.renderOrder=z+200;clouds.push([o,x,y,R(.09,.4)]);return o
}
function backdrop(p){
 for(let layer=0;layer<4;layer++){
 let z=-160+layer*31;
 let g=grid(900,12,(u,v)=>{let x=(u-.5)*420,h=8-layer*4+10*sin(x*.05+layer*6.92)+3.6*sin(.27*x+layer)+2*sin(.51*x)+R(-.68,.68);
 return [x,mix(-57,h,v),z+sin(x*.23+v*4)*3+sin(x*.86-v*5)*1.5+R(-.86,.86)]});
 mesh(p,g,mat(`void main(){vec3 a=normalize(N);float r=fb(wp*.19);vec3 c=mix(vec3(.14,.163,.269),vec3(.44,.275,.26),smoothstep(-.67,.68,a.y-a.x+.85*r));c=mix(c,vec3(.94,.58,.37),smoothstep(11.,-8.,wp.y)*.65);gl_FragColor=vec4(haze(c,wp),1.);}`))}
 for(let i=0;i<90;i++){let z=R(-117,-24),w=R(18,56);cloud(p,R(-1,1)*(34-z),R(-14,-4),z,w,w*R(.31,.59),1,R(0,.35))}
 for(let i=0;i<35;i++)cloud(p,R(-38,38),R(-13,-8),R(-23,9),R(13,32),R(8,16),1,.1);
}

const whale=group(scene),body=group(whale),fins=[],eyes=[],flex=[];
const skin=mat(`
uniform float type;
void main(){
vec3 a=normalize(N),d=normalize(cameraPosition-wp),L=normalize(vec3(-.57,.79,-.29));
vec3 q=P+vec3(.04*fb(P*5.7));float m=fb(q*1.65),freckle=n(q*19.),salt=n(q*79.);
float vent=type<.5?smoothstep(-.72,.24,a.y+m*.27)*smoothstep(.0,.04,v.x):.45;
float band=smoothstep(.15,.83,m*.45+.45*vent+.12*freckle);
vec3 pigment=mix(vec3(1.,.945,.84),vec3(.565,.73,.77),band);
pigment+=.15*(m-.4)+.065*(salt-.5)+.07*(freckle-.5);
pigment=mix(pigment,vec3(.24,.34,.39),smoothstep(.75,.91,freckle*.67+m*.41)*.61);
pigment+=vec3(.18,.15,.1)*smoothstep(.72,.76,fb(q*vec3(.56,12.,7.)+m))*smoothstep(.3,.6,m);
float groove=0.;
if(type<.5){
 float t=v.x,phi=(v.y-.5)*6.2831853;
 float folds=smoothstep(-.06,.21,-sin(phi))*smoothstep(.55,.35,t)*smoothstep(0.,.04,t);
 groove=folds*pow(.5+.5*cos((phi+1.5707963)*48.),4.);
 float mark=length((P.xy-vec2(-7.14,-.38))*vec2(.65,1.));
 pigment*=1.-.55*exp(-mark*2.35);
}
float nl=dot(a,L);float fres=pow(max(0.,1.-abs(dot(a,d))),3.);
vec3 c=pigment*(vec3(.56,.59,.65)+a.y*vec3(.19,.185,.16)+vec3(.62,.44,.28)*max(0.,.24+nl*.76));
c+=vec3(.32,.147,.05)*max(0.,-a.y)*(.7+.4*m);
c+=vec3(1.,.82,.58)*(.6*pow(max(0.,dot(a,normalize(d+L))),34.)+.52*fres*(.5+.5*nl));
c*=1.-.26*groove;
gl_FragColor=vec4(haze(c,wp),1.);}`,{type:{value:0}});
let finMat=skin.clone();Object.assign(finMat.uniforms,common);finMat.uniforms.type.value=1;
function spline(p,t){
 let i=1;while(i<p.length-1&&t>p[i][0])i++;
 let a=p[max(0,i-2)],b=p[i-1],c=p[i],d=p[min(i+1,p.length-1)],h=c[0]-b[0],x=sat((t-b[0])/h);
 return b.map((_,j)=>mix(b[j],c[j],x*x*(3-2*x))+h*x*(1-x)*((1-x)*(c[j]-a[j])/(c[0]-a[0])-x*(d[j]-b[j])/(d[0]-b[0])))
}
let profile=[[0,0,0,.37],[.009,.72,.69,.32],[.03,1.39,1.18,.21],[.08,2,1.65,.08],[.17,2.52,2.11,-.065],[.25,2.67,2.46,.01],[.34,2.69,2.64,.12],[.45,2.45,2.51,.21],[.57,1.96,2.08,.24],[.66,1.48,1.64,.12],[.75,.95,1.22,-.06],[.86,.52,.79,-.23],[.94,.37,.49,-.29],[1,.12,.15,-.3]];
function point(t,phi){
 let [,w,h,y]=spline(profile,t),a=sin(phi),b=cos(phi);
 let f=S(.55,.35,t)*S(-.06,.21,-a)*S(.0,.04,t),g=1-.011*f*pow(.5+.5*cos(48*(phi+PI/2)),4);
 let dorsal=S(.60,.655,t)*S(.673,.657,t)*pow(max(0,a),55);
 return [-15+30*t+.55*dorsal,y+h*a*g+.69*dorsal,w*b*g]
}
function bend(o){let g=o.geometry;flex.push([g,g.attributes.position.array.slice()]);return o}
let dark=solid(0x30202a),rim=solid(0x969088,.22),ivory=solid(0xeee4cc,.25),barn=solid(0xa7886e),deep=solid(0x170e17,.41);
function sculpt(){
 bend(mesh(body,grid(270,384,(t,v)=>point(t,(v-.5)*tau)),skin));
 for(let sign of [1,-1]){
 let lips=[],chin=[];
 for(let i=0;i<=65;i++){
 let u=i/65,t=.247*u,phi=.24+.11*sin(u*PI)-.44*pow(u,2.7),[x,y,z]=point(t,phi);
 lips.push(V(x,y,sign*(z+.014)));chin.push(V(x,y-.067,sign*(z-.004)))}
 line(body,chin,.05,ivory,90);line(body,lips,.032,dark,90);
 for(let row=0;row<3;row++)for(let j=0;j<10;j++){
 let t=R(.02,.031)+.019*j,phi=[.52,1.01,1.51][row]+R(-.12,.12);
 if(row===2&&sign<0)continue;
 let [x,y,z]=point(t,phi),r=R(.076,.153)*(1-.32*j/10);
 oval(body,finMat,x,y,z*sign,r*1.3,r,r);
 if(rand()<.5)oval(body,barn,x-.01,y+r*.73,z*sign+sign*r*.62,r*.48,r*.28,r*.34)}
 // Scattered colonies of acorn barnacles on the jaw
 for(let j=0;j<13;j++){
 let t=R(.017,.218),a=R(-1.28,-.06);
 for(let i=0;i<11;i++){let [x,y,z]=point(t+R(-.008,.008),a+R(-.08,.08)),r=R(.018,.079);
 oval(body,pick([rim,barn,ivory]),x,y-.008,z*sign,r,r*.79,r*.78,10)}}
 let socket=group(body,-7.14,-.38,2.664*sign);socket.scale.z=sign;socket.rotation.y=-.035*sign;
 oval(socket,rim,0,0,-.045,.56,.29,.081,48);
 let eye=group(socket);eyes.push(eye);
 oval(eye,mat(`void main(){vec3 a=normalize(N);float l=fb(a*4.);float g=smoothstep(.15,.55,a.y+l*.36);vec3 c=mix(vec3(.07,.04,.06),vec3(.26,.26,.29)+vec3(.41,.21,.05)*l,g);c+=.16*pow(1.-abs(a.z),3.);gl_FragColor=vec4(c,1.);}`),0,0,.036,.382,.196,.153,64);
 oval(eye,mat(`void main(){float a=atan(P.y,P.x);float q=fb(vec3(cos(a)*35.,sin(a)*35.,length(P.xy)*4.));vec3 c=mix(vec3(.24,.09,.04),vec3(1.,.72,.27),q*(.9-P.y*.5));gl_FragColor=vec4(c,1.);}`),-.066,0,.179,.146,.15,.027,64);
 oval(eye,solid(0x100b16),-.066,0,.201,.102,.117,.018,48);
 oval(eye,solid(0xffedc4,0,.82),-.117,.073,.22,.038,.03,.01);
 oval(eye,solid(0xffedc4,0,.55),-.047,.053,.224,.014,.013,.004);
 for(let k of [-1,1])for(let row=0;row<1;row++){
 let a=[];for(let i=0;i<=24;i++){let x=i/12-1;
 a.push(V(x*(.442+row*.16),k*(.213+.119*row)*(1-x*x)+x*.042,.084-.062*row-.055*x*x))}
 line(row?socket:eye,a,row?.019:.04,row?rim:dark,42)}
 let arm=group(body,-4.76,-.85,sign*2.1);fins.push([arm,sign]);
 mesh(arm,grid(155,76,(t,v)=>{
 let [,x,y,w]=spline([[0,0,0,.84],[.16,.65,-.43,1.08],[.38,1.41,-.68,1.11],[.73,3.8,-1.56,.69],[.94,5.46,-1.81,.32],[1,6.12,-1.68,0]],t);
 let b=cos(tau*v),sc=.14*pow(.5+.5*cos(tau*(10*t+2*t*t)),1.6)*S(.9,.62,t);
 return [x+w*b-sc*max(0,-b),y+-sign*sin(tau*v)*w*(.36-.19*t)-b*w*.22,sign*7.26*t]}),finMat);
 }
 // Swept flukes with a median notch, serrated trailing edges and tapered wings
 for(let sign of [1,-1])bend(mesh(body,grid(146,72,(t,u)=>{
 let [,x1,x2,depth]=spline([[0,12.7,15.28,.43],[.06,12.74,15.84,.46],[.28,13.07,15.75,.37],[.56,13.88,15.81,.28],[.83,15.44,16.33,.16],[1,16.92,16.92,0]],t);
 let k=.5+.5*cos(tau*u);return [mix(x1,x2,k)+k*.023*sin(t*111)*sin(PI*t),-.3+-sin(tau*u)*depth*sign+.52*t*t-.32*sin(PI*t)+k*.18,sign*5.56*t]}),finMat));
}
function swim(t,pulse){
 fins.forEach(([o,s])=>{o.rotation.order='YXZ';o.rotation.x=s*(.25+.34*sin(t*1.17+.46*s));o.rotation.y=s*(.082+.14*sin(t*.95));o.rotation.z=-.16+.2*cos(t*1.07)});
 eyes.forEach(o=>o.scale.y=1-.994*S(6.72,6.94,t)*S(7.31,6.94,t));
 for(let [g,src] of flex){
 let pos=g.attributes.position,d=pos.array;
 for(let i=0;i<d.length;i+=3){
 let x=src[i],y=src[i+1],z=src[i+2],f=sat((x-1)/14),a=f*f*(.39*sin(t*1.52-2.67*f)+pulse),b=f*f*.16*sin(t*1.27);
 d[i]=x-4*a*a-y*sin(a);
 d[i+1]=y+6.85*a+z*sin(b);d[i+2]=z*cos(b)+f*f*.83*sin(t*1.2)}
 pos.needsUpdate=true;g.computeVertexNormals()}
}

// Assemble a village of ochre plaster, timber, glazed tiles and dark cypresses
let vv=[],cc=[];
function add(g,x,y,z,w,h,d,c,rx=0,ry=0,rz=0){
 let p=g.attributes.position,q=new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),pt=V(),C=rgb(c);
 for(let i=0;i<(g.index?.count||p.count);i++){
 let j=g.index?g.index.array[i]:i;pt.fromBufferAttribute(p,j);pt.x*=w;pt.y*=h;pt.z*=d;pt.applyQuaternion(q);
 vv.push(x+pt.x,y+pt.y,z+pt.z);cc.push(C.r,C.g,C.b)}
}
let cube=new T.BoxGeometry(),cone=new T.ConeGeometry(.5,1,7),sphere=new T.IcosahedronGeometry(.5,0);
function box(...a){add(cube,...a)}
function batch(p){
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vv,3));g.setAttribute('color',new T.Float32BufferAttribute(cc,3));g.computeVertexNormals();vv=[];cc=[];
 return mesh(p,g,mat(`void main(){vec3 a=normalize(N),d=normalize(cameraPosition-wp),l=normalize(vec3(-.84,.53,.19));
 float sunlit=max(0.,dot(a,l)),f=pow(1.-abs(dot(a,d)),4.);
 float m=fb(wp*2.7);vec3 c=col*(vec3(.39,.405,.54)+a.y*.21+vec3(1.,.61,.26)*sunlit)*(.78+m*.34);
 c+=vec3(.54,.24,.093)*f*max(0.,a.y-.04);
 if(col.r>.99)c=col*(1.+.23*m);
 gl_FragColor=vec4(haze(c,wp),1.);}`,{},{vertexColors:true}))
}
let wood=0x472934,metal=0x293039,gold=0xd4893c;
function house(x,y,z,w,h,tower=false){
 let wall=pick([0xe5b679,0xc37845,0xf3dcab,0xe29d6c,0xa95736]),tile=pick([0x853331,0xc04d28,0x993c2d,0x386069]);
 box(x,y+h/2,z,w,h,w,wall);
 for(let j=0;j<h-.18;j+=.55){
 box(x,y+j,z,w*1.04,.046,w*1.04,wood);
 for(let s of [-1,1])for(let q=0;q<2;q++){
 let xx=x+s*w*.236*(1-q)-q*(w*.506),zz=z+w*.506*(1-q)+s*w*.236*q;
 box(xx,y+j+.28,zz,q?.035:.167,.294,q?.165:.034,wood);
 box(xx-.012*q,y+j+.29,zz+.012*(1-q),q?.04:.119,.223,q?.119:.04,rand()<.37?0xffbe53:0x27323a);
 box(xx,y+j+.131,zz,q?.12:.235,.028,q?.235:.12,metal)}}
 y+=h;box(x,y,z,w*1.23,.085,w*1.23,wood);
 if(tower){
 for(let a of [-1,1])for(let b of [-1,1])box(x+a*w*.406,y+.47,z+b*w*.406,.18,1,.18,wall);
 add(cone,x,y+.48,z,.51,.62,.51,gold);
 box(x,y+.97,z,w*1.22,.13,w*1.22,wood);
 add(new T.ConeGeometry(.88,1,4),x,y+1.93,z,w,1.88,w,0x347372,0,PI/4);
 box(x,y+3,z,.039,.71,.039,gold);add(sphere,x,y+3.32,z,.155,.21,.155,0xffcf75);return}
 for(let s of [-1,1]){
 box(x+w*.281*s,y+w*.135,z,w*.69,.111,w*1.23,tile,0,0,-s*.49);
 for(let j=-.58;j<=.58;j+=.1)box(x+w*.281*s,y+w*.135+.056,z+j*w,w*.69,.023,.023,0xb65632,0,0,-s*.49)}
 box(x-w*.23,y+.31,z-.17,.13,.61,.16,wall);box(x-w*.23,y+.63,z-.17,.186,.06,.22,wood)
}
function town(parent,x,y,z,k){
 let o=group(parent,x,y,z);o.scale.setScalar(k);
 for(let i=0;i<64;i++){let a=R(0,tau),r=R(0,4.2),h=R(2.6,6.6)*(1.6-.23*r);
 add(sphere,r*cos(a),-h*.37-.57,r*sin(a)*.74,R(1.2,2.4),h,R(1.4,2.9),pick([0x4d3841,0x382f37,0x5e3d39,0x654646]),.05,a,.2);
 add(sphere,r*cos(a),-.29,r*sin(a)*.74,2.35,.86,2.18,0x41442d)}
 for(let i=-3;i<=3;i++)for(let j=-2;j<=2;j++){
 let a=i*1.26,b=j*1.14;if(a*a+b*b*1.6>18)continue;
 let f=1.36-.29*abs(i)-.23*abs(j);
 box(a,f*.5,b,1.34,f,1.24,0x795044);
 house(a,f,b,R(.84,1.14),!i&&!j?3.48:pick([1.07,1.61,2.16]),!i&&!j);
 if(rand()<.7){let h=R(1.35,3.8);add(sphere,a+.57,f+h*.36,b+.49,.36,h,.47,0x1d4037);add(cone,a+.57,f+h*.75,b+.49,.31,h*.46,.34,0x224438)}}
 batch(o);return o
}
function balcony(parent){
 let o=group(parent);
 box(0,-.17,0,5,.34,2,wood);box(0,-.36,0,4.87,.14,1.86,metal);
 for(let i=-7;i<=7;i++){let x=i*.34;
 box(x,.52,.86,.066,1.14,.074,metal);box(x,.58,.86,.133,.097,.123,gold);
 if(i%3===0){box(x,.58,.86,.118,1.34,.118,wood);add(sphere,x,1.29,.86,.18,.22,.18,gold)}
 box(x,-.86,0,.112,1.63,.19,wood,.74)}
 box(0,1.14,.86,5.04,.102,.164,wood);box(0,.14,.86,5,.114,.154,wood);
 for(let x of [-1.57,.48]){
 box(x,.92,.99,1.31,.355,.39,0x934032);box(x,1.058,.99,1.39,.075,.46,0xca612e);
 for(let i=0;i<168;i++){let a=x+R(-.68,.68),b=1.1+R(-.06,.31),c=R(.88,1.42);add(sphere,a,b,c,.125,.095,.193,pick([0x225446,0x334731,0x5e7839]),1,2,a);
 if(i%3===0)add(sphere,a,b+.05,c+.036,.123,.123,.107,pick([0xe42f27,0xfb7442,0xec4061,0xf3bf6b]))}}
 box(-2.16,1.93,0,.196,3.99,.23,wood);box(-2.16,3.78,0,.13,1.51,.17,wood,0,0,-.81);
 batch(o);return o
}
const fabrics=[];
function washing(p,x,y,z,width,count,offset){
 let o=group(p,x,y,z),sag=u=>-.61*sin(u*PI)+.5*u;
 line(o,Array.from({length:31},(_,i)=>V(width*(i/30-.5),sag(i/30),0)),.017,solid(wood));
 for(let i=0;i<count;i++){
 let u=(i+.5)/count,w=width/count*R(.66,.93),h=R(.86,1.97);
 let m=mat(`uniform vec3 C;void main(){vec3 a=normalize(N);float light=.65+.35*abs(dot(a,normalize(vec3(-.78,.5,-.35))));
 vec3 c=C*(light+.18*n(P*15.));float edge=min(min(v.x,1.-v.x),1.-v.y);
 c*=1.-.33*step(edge,.019);c=mix(c,vec3(1.,.74,.44),.5*(1.-smoothstep(.004,.009,abs(v.y-.91))));
 gl_FragColor=vec4(haze(c,wp),1.);}`,{C:{value:rgb(pick([0xffdb94,0xede4c9,0xc83221,0x27747d,0xe48837]))}});
 let cloth=mesh(o,grid(26,35,(a,b)=>[a,b,0]),m);
 fabrics.push([cloth.geometry,u,w,h,width,sag,offset+u*.85]);
 for(let s of [-1,1]){let t=u+s*.39*w/width;box((t-.5)*width,sag(t),0,.053,.19,.076,0x945b32,0,0,.09*s)}}
 batch(o);return o
}
function wind(t){
 for(let [g,u,w,h,width,sag,offset] of fabrics){
 let pos=g.attributes.position,uv=g.attributes.uv,gust=S(offset-.56,offset+.54,t)*S(offset+2.75,offset+.53,t);
 for(let i=0;i<pos.count;i++){
 let a=uv.getX(i),b=uv.getY(i),x=u+(a-.5)*w/width,phase=5*t-6*b+u*5+a*2;
 let angle=.26+gust*.85+.21*sin(phase)+.1*sin(19*a+3*b+t*4);
 pos.setXYZ(i,(x-.5)*width-b*b*(.15+.52*gust+.12*sin(phase)),sag(x)-h*b*cos(angle)+.035*b*sin(a*16+t*7),h*b*sin(angle)+.06*sin(17*a+2*b+t*3)*b)}
 pos.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere()}
}

let catHead,catTail;
function catAt(parent){
 let o=group(parent,1.79,1.19,.86),fur=solid(0x302432,.23),tip=solid(0x784235,.18),scarf=solid(0xed3a1c,.17,.33);
 oval(o,fur,0,.138,0,.109,.167,.112);
 oval(o,fur,0,.077,.022,.132,.087,.133);
 catHead=group(o,0,.315,0);
 oval(catHead,fur,0,0,0,.113,.098,.091,32);
 oval(o,scarf,0,.233,0,.105,.032,.099);
 for(let s of [-1,1]){
 let ear=mesh(catHead,new T.ConeGeometry(.049,.13,12),fur,s*.076,.081,0);ear.rotation.z=-s*.18;
 oval(o,fur,.074*s,.068,-.052,.033,.078,.052);
 for(let j=0;j<3;j++)line(catHead,[V(.072*s,-.03,-.034),V(.121*s,-.023+j*.013,-.04),V(.168*s,-.04+j*.022,-.07)],.0019,tip,8)}
 catTail=group(o,-.062,.062,.07);line(catTail,[V(),V(-.059,-.035,.069),V(-.088,-.19,.11),V(-.156,-.31,.11),V(-.239,-.29,.1)],.026,fur);
 oval(catTail,tip,-.242,-.287,.1,.028,.03,.029);
 o.scale.setScalar(1.56)
}
function catMove(t){
 catHead.rotation.x=.1+.39*S(5.42,6.83,t)-.21*S(7.05,7.61,t);
 catHead.rotation.z=-.23*S(6.7,7.3,t);
 catHead.rotation.y=-.83+.51*(t-5.4);catTail.rotation.z=.35*sin(3.9*t)
}
let wide=group(scene),close=group(scene),end=group(scene),wake=[],spray=[],stars=[],birds=[];
function stage(){
 volumes();sculpt();backdrop(scene);
 town(wide,12,-7,4,1.08);town(wide,-14.6,-7.3,-2,1.08);town(wide,-23,-4,-25,.68);
 town(wide,28,-4,-35,.92);
 town(end,-11,-6.8,5,1.25);town(end,12,-8.13,7,1.32);town(end,19,-5.7,-19,.87);town(end,-27,-4,-36,1.09);
 for(let i=0;i<19;i++){let x=R(-18,18);cloud(wide,x,R(-6,-3.3),R(1,6),R(5,15),R(4,8),.9,.26)}
 for(let i=0;i<14;i++){cloud(end,R(-12,12),R(-6,-4),R(-6,8),R(7,15),R(4,8),1,.32)}
 washing(wide,-6.3,4.93,24,8,7,.16);washing(wide,6.6,4.75,22,7.6,6,.59);
 washing(wide,-11.6,4.4,15,8.5,8,1.62);washing(wide,10.4,3.8,13.7,7.4,6,1.96);
 let balcony1=balcony(close);balcony1.position.set(-1.7,-1.35,4.11);balcony1.scale.setScalar(.56);catAt(balcony1);
 washing(close,-1.71,1.27,4.55,4.62,6,5.25).scale.setScalar(.64);
 for(let i=0;i<37;i++){
 let x=R(-14.6,-6.8),z=R(2.97,4.4),w=R(1.6,4.44);
 let o=cloud(wide,x,0,z,w,w*.56,.72,.54);wake.push([o,x,R(0,3.8),z,R(.8,2.4)])}
 for(let i=0;i<68;i++){
 let a=R(-1,1),k=R(.5,1),w=R(1.7,5.3);
 let o=cloud(end,0,0,R(1,7),w,w*R(.54,.91),1,1);
 spray.push([o,a,k,w,R(-.44,.44)])}
 for(let p of [wide,close,end]){
 let count=p===end?2300:520,geo=new T.BufferGeometry(),pts=new Float32Array(count*3),orig=[];
 for(let i=0;i<count;i++)orig.push([R(-1,1),R(0,1),R(.25,1),R(-1,1)]);
 geo.setAttribute('position',new T.BufferAttribute(pts,3));
 let obj=put(p,new T.Points(geo,new T.ShaderMaterial({uniforms:{height:{value:pixels.length?gl.drawingBufferHeight:720},opacity:{value:1}},vertexShader:`uniform float height;void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(height*.026/-v.z,1.,height*.007);}`,fragmentShader:`uniform float opacity;void main(){gl_FragColor=vec4(1.,.845,.486,opacity*(1.-smoothstep(.06,.5,length(gl_PointCoord-.5))));}`,transparent:true,depthWrite:false,blending:T.AdditiveBlending})));
 obj.renderOrder=239;obj.frustumCulled=false;stars.push([p,obj,orig])}
 for(let i=0;i<11;i++){
 let o=group(wide),wings=[];
 for(let s of [-1,1])wings.push(mesh(o,grid(8,3,(u,v)=>[.095*sin(PI*u)-.122*u-v*(.09*(1-u)+.01),.047*sin(PI*u),s*u*.29]),solid(0x392b32)));
 birds.push([o,wings,R(-11,1),R(-3.3,-1.2),R(4,11)])}
}
function play(t){
 let A=t<5.4,B=t>=5.4&&t<8.8,C=t>=8.8;
 wide.visible=A;close.visible=B;end.visible=C;clock.value=t; if(B)catMove(t);
 sun.value.set(A?-.39:B?-.54:0,A?.31:B?.38:.152,-1).normalize();
 power.value=C?1-.83*S(10.93,11.85,t)*S(13.32,12.06,t):1;
 let pulse=0;
 if(A){
 let u=t/5.4;
 whale.position.set(6.6-2.22*t,-1.37+5.23*S(-1.36,5,t),-.1);
 whale.rotation.set(.04*sin(t),.27-.057*t,-.26+.2*S(.2,5.4,t),'YXZ');
 camera.position.set(-1.18+u*1.7-5.64*u*u,1.19+.44*sin(PI*u),32-12.47*u);
 camera.lookAt(-.21-9.76*u*u,1.18+2.35*u,0);camera.fov=39-.94*u;camera.rotateZ(.029*sin(t*.91));
 }else if(B){
 let u=(t-5.4)/3.4;
 whale.position.set(9.54-4.39*u,.32+.24*sin(u*PI),0);whale.rotation.set(0,0,-.021+.062*u);
 camera.position.set(.37-.84*u,-.09+.13*u,8.85-.92*u);
 camera.lookAt(1.14-2.09*u,-.19,2.65);camera.fov=36-2*u;
 }else{
 let u=t-8.8,a=S(.1,2.97,u),b=S(2.3,4.84,u);
 whale.rotation.set(0,-PI/2-.16+.056*u,.1+.386*a-.24*b,'YXZ');
 whale.position.set(-.86+.44*u,1.16-1.82*a-11.7*b,1.4-3.89*u);
 pulse=.32*S(.35,2.18,u)-1.04*S(2.26,3.57,u);
 camera.position.set(.08,3.8-.48*u,33.2-1.18*u);
 camera.lookAt(0,2.55+.6*sin(1.12*u),0);camera.fov=39-1.21*u;
 }
 sky.position.copy(camera.position);camera.updateProjectionMatrix();swim(t,pulse);wind(t);
 for(let [o,x,y,s] of clouds){if(o.parent===scene){o.position.x=x+t*s;o.position.y=y+.15*sin(t*.5+x)}}
 if(A){
 for(let [o,x,dt,z,k] of wake){
 let s=t-.12-dt; o.position.set(x+6.6-t*2.22,-.44+dt*.85-1.16*s*s+k*.3,z+.46*s);
 o.material.uniforms.opacity.value=.54*S(-.61,.01,s)*S(1.93,.11,s)}
 for(let [o,w,x,y,z] of birds){
 o.position.set(x-2.12*t,y+.35*t+.23*sin(t*3+x),z);o.rotation.y=-.83+.28*sin(x+t);w[0].rotation.x=-.97*sin(12*t+x);w[1].rotation.x=-w[0].rotation.x}}
 if(C)for(let [o,a,k,w,j] of spray){
 let u=t-10.47-j*.41,vel=(12.07-4.17*a*a)*(.74+.26*k);
 o.position.x=a*(3.52+2.2*u);o.position.y=-3.34+u*vel-3.43*u*u+j;
 o.material.uniforms.opacity.value=S(-.25,.8,u)*S(3.29,1.99,u)*.86;o.scale.x=w*(max(.07,.6+.37*u))}
 for(let [p,obj,rows] of stars){if(!p.visible)continue;
 let v=obj.geometry.attributes.position;
 for(let i=0;i<rows.length;i++){
 let [a,b,k,z]=rows[i],u=t-10.53-z*.33;
 if(C)v.setXYZ(i,a*(3.25+3.1*u),-3+u*(9+4.21*b-3*a*a)-3.72*u*u,6+z*4.64+u*k);
 else if(A)v.setXYZ(i,18*a-1.4*t,11*b-4+sin(t+z*6),12+z*9);
 else v.setXYZ(i,5*a-.43*(t-5.4),3.7*b-1.84+.24*sin(t*2+a),4.4+z*1.7)}
 v.needsUpdate=true;obj.material.uniforms.opacity.value=C?S(10,10.89,t)*S(13.71,12.58,t):.49}
}
window.init=(width,height)=>{
 renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 renderer.setSize(width,height);gl=renderer.getContext();console.log(gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),gl.drawingBufferWidth,gl.drawingBufferHeight);
 pixels=new Uint8Array(width*height*4);stage();
};
window.frame=async t=>{
 play(t);renderer.render(scene,camera);
 gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
 if(gl.isContextLost())throw Error('WebGL context lost');
 let r=await fetch('/pixels',{method:'POST',body:pixels});if(!r.ok)throw Error('frame transfer');
}

