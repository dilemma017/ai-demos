const {sin,cos,sqrt,abs,pow,PI,min,max,exp,atan2}=Math, TAU=2*PI
let seed=90215
const R=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),rr=(a,b)=>a+(b-a)*R(),pick=a=>a[Math.floor(R()*a.length)],cl=x=>max(0,min(1,x)),sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},bell=(a,b,t)=>exp(-((t-a)**2)/(b*b)),mix=(a,b,x)=>a+(b-a)*x
const V=(...a)=>new T.Vector3(...a),C=c=>new T.Color(c),scene=new T.Scene(),camera=new T.PerspectiveCamera(51,W/H,.07,680)
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'})
renderer.setSize(W,H)
document.body.appendChild(renderer.domElement)
const gl=renderer.getContext()
window.device=[gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),gl.drawingBufferWidth,gl.drawingBufferHeight,gl.getParameter(gl.SAMPLES)]
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
scene.fog=new T.FogExp2(0xffdfbc,.019)
const sun=new T.DirectionalLight(0xffdfac,2.4),ambient=new T.HemisphereLight(0xfffaff,0xb59baa,1.81),rim=new T.DirectionalLight(0xffbe80,1.25)
scene.add(sun,ambient,rim,sun.target,rim.target,camera)
sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.1,far:48});sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.00023;sun.shadow.normalBias=.018
const time={value:0},warm={value:0}
function group(p,x=0,y=0,z=0){let a=new T.Group();p.add(a);a.position.set(x,y,z);return a}
const plane=group(scene),cache=new Map()
function mat(c){if(c.isMaterial)return c;if(!cache.has(c))cache.set(c,new T.MeshLambertMaterial({color:c,side:T.DoubleSide}));return cache.get(c)}
const metal=(color,shininess=40,specular=0x9b7856)=>new T.MeshPhongMaterial({color,shininess,specular,side:T.DoubleSide})
function obj(p,g,c,x=0,y=0,z=0){let a=new T.Mesh(g,mat(c));p.add(a);a.position.set(x,y,z);a.castShadow=a.receiveShadow=p!==scene && !p.userData.out;return a}
const ell=new T.SphereGeometry(1,32,18),boxg=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,12)
function ball(p,c,x,y,z,a,b=a,d=a){let o=obj(p,ell,c,x,y,z);o.scale.set(a,b,d);return o}
function box(p,c,x,y,z,a,b,d){let o=obj(p,boxg,c,x,y,z);o.scale.set(a,b,d);return o}
function line(p,c,r,a,b){let v=V(...a),u=V(...b),o=obj(p,cyl,c,...v.clone().lerp(u,.5).toArray());o.scale.set(r,v.distanceTo(u),r);o.quaternion.setFromUnitVectors(V(0,1,0),u.sub(v).normalize());return o}
function pipe(p,c,r,pts,loop=false){return obj(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>V(...a)),loop),pts.length*5,r,8,loop),c)}
function ring(p,c,x,y,z,r,w){return obj(p,new T.TorusGeometry(r,w,10,52),c,x,y,z)}
function geometry(pos,ind,col,uv){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));if(col)g.setAttribute('color',new T.Float32BufferAttribute(col,3));if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));if(ind)g.setIndex(ind);g.computeVertexNormals();return g}
function grid(n,m,fn){let pos=[],col=[],idx=[],uv=[];for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){let [x,y,z,c]=fn(i/n,j/m,i,j);pos.push(x,y,z);uv.push(i/n,j/m);if(c)col.push(c.r,c.g,c.b);let k=j*(n+1)+i;if(i*j)idx.push(k-n-2,k-n-1,k,k-n-2,k,k-1)}return geometry(pos,idx,col.length?col:null,uv)}
const vmat=(flatShading=false)=>new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading})
function batch(g,material=mat(0xffffff)){let list=[];return {list,add(c,x,y,z,s,h=s,d=s,a=0,b=0,k=0){let o=new T.Object3D();o.position.set(x,y,z);o.rotation.set(a,b,k);o.scale.set(s,h,d);o.updateMatrix();list.push([c,o.matrix])},end(){if(!list.length)return;let ins=new T.InstancedMesh(g,material,list.length);list.forEach(([c,m],i)=>{ins.setMatrixAt(i,m);ins.setColorAt(i,C(c))});scene.add(ins);return ins}}}
const noise=`
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float n(vec2 p){vec2 b=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(b),hash(b+vec2(1,0)),f.x),mix(hash(b+vec2(0,1)),hash(b+1.),f.x),f.y);}
float fb(vec2 p){return n(p)*.52+n(p*2.08)*.27+n(p*4.29)*.14+n(p*9.5)*.07;}`
function shader(body,transparent=false,extra={}){return new T.ShaderMaterial({uniforms:{t:time,warm,...extra},side:T.DoubleSide,transparent,depthWrite:!transparent,vertexShader:`varying vec3 wp;varying vec2 v;void main(){v=uv;vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,fragmentShader:`uniform float t,warm;varying vec3 wp;varying vec2 v;${noise}
void main(){vec3 D=normalize(wp-cameraPosition);float dist=length(wp-cameraPosition);${body}
}`})}
const sky=obj(scene,new T.SphereGeometry(520,48,30),shader(`
float y=max(.001,D.y);vec3 c=mix(vec3(1.,.817,.64),vec3(.32,.68,.79),smoothstep(.0,.48,y));
vec2 p=D.xz/(y+.11)*1.4;
float f=fb(p*vec2(.55,1.8)+t*.017);c=mix(c,vec3(1.,.922,.78),smoothstep(.46,.79,f)*.89*smoothstep(-.02,.16,D.y));
float d=length(D-normalize(vec3(.31,.245,-1.)));
c+=vec3(.28,.155,.05)*exp(-d*3.4)+vec3(.32,.24,.14)*exp(-d*10.);
c=mix(c,vec3(1.,1.,.92),1.-smoothstep(.063,.064,d));
gl_FragColor=vec4(c,1.);`))
sky.material.depthWrite=false;sky.renderOrder=-5
const center=s=>7.7*sin(s*.048)+2.4*sin(s*.081+1)
const height=s=>2.45+12*(1-sm(4,94,s))+1.4*bell(49,16,s)+19*sm(146,245,s)+8*sm(218,302,s)
const pos=s=>V(center(s),height(s),-s)
const shadowTexture=(()=>{let c=document.createElement('canvas');c.width=c.height=128;let q=c.getContext('2d'),g=q.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'white');g.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=g;q.fillRect(0,0,128,128);return new T.CanvasTexture(c)})()
function haze(x,y,z,a,b,c,opacity){let o=new T.Sprite(new T.SpriteMaterial({map:shadowTexture,color:c,transparent:true,opacity,depthWrite:false,fog:false}));scene.add(o);o.position.set(x,y,z);o.scale.set(a,b,1);return o}
