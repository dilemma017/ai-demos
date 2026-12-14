import * as T from '../node_modules/three/build/three.module.js'
const W=+new URLSearchParams(location.search).get('w'),H=W*9/16,gl=new T.WebGLRenderer({powerPreference:'high-performance',preserveDrawingBuffer:true});
gl.setSize(W,H); const ctx=gl.getContext();
window.info={gpu:ctx.getParameter(ctx.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),width:ctx.drawingBufferWidth,height:ctx.drawingBufferHeight};
const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,W/H,.075,95);
const V=(...a)=>new T.Vector3(...a), {PI,sin,cos,sqrt,abs,pow,exp,max,min,atan2}=Math, TAU=2*PI;
let seed=7123;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const mix=(a,b,t)=>a+(b-a)*t, sat=t=>min(1,max(0,t)),smooth=(a,b,x)=>{let t=sat((x-a)/(b-a));return t*t*(3-2*t)};
function tex(n,draw){
 const c=document.createElement('canvas');c.width=c.height=n;draw(c.getContext('2d'),n);
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t
}
// A leaded rose, drawn in radial courses with jewel borders and gold fillets.
const rose=tex(3072,(c,n)=>{
 c.translate(n/2,n/2);c.scale(n/2048,n/2048);
 const ink='#060f21',gold='#fdc376',ruby='#ee394e',blue='#1162ce',aqua='#41efff',ivory='#fff4c4',iris='#8250cd';
 c.fillStyle=ink;c.fillRect(-1024,-1024,2048,2048)
 function path(s,fill,line=ink,w=8){let p=new Path2D(s);if(fill){c.fillStyle=fill;c.fill(p)}c.lineWidth=w;c.strokeStyle=line;c.stroke(p)}
 function disc(x,y,r,f,s=ink,w=7){c.beginPath();c.arc(x,y,r,0,TAU);if(f){c.fillStyle=f;c.fill()}c.lineWidth=w;c.strokeStyle=s;c.stroke()}
 function radial(k,draw,phase=0){c.save();c.rotate(phase);for(let i=0;i<k;i++){draw(i);c.rotate(TAU/k)}c.restore()}
 for(let [r,f] of [[1012,gold],[991,blue],[942,ivory],[923,ink],[873,iris],[835,ink]])disc(0,0,r,f)
 radial(120,i=>{path('M946 0L967 -21L989 0L967 21Z',i%3?ruby:aqua,ink,4);disc(899,0,13,i%2?ivory:gold,ink,3)})
 radial(16,i=>{
 path('M350 0 Q470 -75 620 -110 C890 -190 970 113 720 125 Q510 118 350 0',i%2?blue:ruby,gold,9)
 path('M330 0 Q480 -85 608 -89 Q690 -90 720 0 Q666 91 600 90 Q480 72 330 0',i%2?aqua:gold)
 path('M397 0 Q574 -117 635 0 Q555 111 397 0',i%2?iris:ruby)
 path('M450 0L545 -33L601 0L545 33Z',ivory)
 for(let j=0;j<2;j++){c.scale(1,-1);path('M601 88 Q665 92 731 23 Q727 111 601 88',ivory,ink,4)}
 disc(762,0,96,ivory);disc(762,0,81,blue);c.save();c.translate(762,0);
 radial(6,()=>disc(46,0,25,i%2?gold:aqua,ink,4));disc(0,0,28,ruby);c.restore();
 },PI/16)
 radial(16,i=>{disc(642,0,26,ivory);path('M358 0L491 -23L592 0L491 23Z',i%2?blue:ruby,gold,4);disc(849,0,40,aqua);disc(849,0,22,blue)})
 disc(0,0,383,gold);disc(0,0,363,blue);disc(0,0,319,ink);
 radial(48,i=>disc(341,0,14,i%2?ruby:ivory,ink,4))
 radial(12,i=>{path('M66 0Q180 -66 250 -62Q307 -47 311 0Q290 129 66 0',i%2?ruby:iris,gold,6);disc(246,0,42,i%2?gold:aqua);disc(246,0,21,ivory);path('M90 0L160 -23L205 0L160 23Z',ivory)})
 disc(0,0,110,ruby,gold);radial(8,()=>disc(65,0,27,gold));disc(0,0,45,ivory)
 c.globalAlpha=.24
 for(let i=0;i<3200;i++){let x=rand()*2048-1024,y=rand()*2048-1024;path('M'+x+' '+y+'l'+(rand()*60-30)+' '+(rand()*85-43),null,ink,2)}
})
const noise=tex(1024,(c,n)=>{
 const a=c.createImageData(n,n),focus=new Float32Array(n*n)
 // Refracted ray density, periodic on the unit square
 const k=4096, phases=Array.from({length:13},(_,i)=>{let a=rand()*TAU,r=3+i*.67;return [Math.round(r*cos(a)),Math.round(r*sin(a)),rand()*TAU]})
 const waves=phases.map(([x,y,p])=>Float32Array.from({length:k},(_,i)=>sin(i*TAU/k+p)*3.1/sqrt(x*x+y*y)))
 for(let j=0;j<k;j++)for(let i=0;i<k;i++){
 let u=i/4,v=j/4;for(let b=0;b<waves.length;b++){let [x,y]=phases[b],d=waves[b][(x*i+y*j)&4095];u+=x*d;v+=y*d}
 focus[((v&1023)<<10)+(u&1023)]++
 }
 for(let i=0;i<n*n;i++){
 a.data.set([rand()*255,min(255,focus[i]*4.3),rand()*255,255],i*4)}
 c.putImageData(a,0,0)
})
const uni={time:{value:0},rose:{value:rose},noise:{value:noise},animal:{value:V()},inv:{value:new T.Matrix4()},eye:{value:camera.position}};
const common=`
uniform sampler2D rose,noise;
uniform float time;
uniform vec3 animal,eye;
uniform mat4 inv;
float sq(float x){return x*x;}
float hash(vec2 p){return texture(noise,p/1024.).r;}
float fb(vec2 p){return .5*hash(p)+.28*hash(p*2.13)+.14*hash(p*4.34)+.08*hash(p*8.74);}
vec3 glass(vec2 p){
 vec2 uv=p*.5+.5;
 return texture(rose,uv).rgb*smoothstep(0.,.025,1.-length(p));
}
float caustic(vec2 p){
 vec2 wave=vec2(sin(p.y*6.+time),cos(p.x*7.-time*.84))*.014;
 vec2 a=p+wave;
 float v=texture(noise,a+time*vec2(.021,.007)).g+texture(noise,a.yx*1.28+time*vec2(-.024,.018)).g;
 return pow(max(0.,v-.38),1.6);
}
vec3 fog(vec3 rd){return mix(vec3(.001,.019,.052),vec3(.009,.186,.265),smoothstep(-.58,.85,rd.y));}
vec3 ray(vec2 uv){vec4 p=inv*vec4(uv*2.-1.,1.,1.);return normalize(p.xyz/p.w-eye);}
`
const vert=`
attribute float kind;
varying vec3 wp,N,lp;
varying float tag;
void main(){
 tag=kind;lp=position;N=mat3(modelMatrix)*normal;
 wp=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`
const frag=common+`
varying vec3 wp,N,lp;
varying float tag;
void main(){
 vec3 rd=normalize(wp-eye), n=normalize(N);if(dot(n,rd)>0.)n=-n;
 float dist=length(wp-eye);
 vec3 light=normalize(vec3(.34,1.,-.28));
 float nd=max(0.,dot(n,light));
 vec2 st=wp.xz-wp.y*vec2(.34,-.28);
 float ca=caustic(st*.098);
 float shaft=.5+.5*sin(st.x*1.18+st.y*.47+.6*sin(st.y*2.+time*.5));
 float skylight=.28+.72*smoothstep(-1.,4.,5.6-abs(st.x))*(.36+shaft*.9);
 vec3 sun=vec3(.39,.94,1.02)*skylight*(.48+ca*2.8);
 vec3 amb=vec3(.023,.078,.115)*(.74+.52*n.y);
 vec3 col;
 vec2 pattern=vec2(wp.x+.24*wp.y-1.6,wp.z*.74+wp.y*.52-2.7);
 pattern+=vec2(.18*sin(wp.z*2.+time),.15*cos(wp.x*1.8-time*.93));
 vec3 prism=glass(pattern/5.5);
 prism=pow(prism,vec3(2.6))*vec3(1.7,.98,1.15);
 if(tag<4.5){
 vec2 p=vec2(wp.x+wp.z*.59,wp.y+wp.z*.76-wp.x*.22);
 float grain=fb(p*7.)*.56+fb(p*43.)*.29+.15*fb(p*1.3);
 float pore=hash(p*260.);
 float seam=abs(fract(wp.y*1.35)-.5);
 float ao=.62+.38*smoothstep(.003,.05,seam);
 vec3 stone=mix(vec3(.065,.14,.18),vec3(.72,.75,.66),smoothstep(.2,.8,grain));
 if(tag>1.5)stone=mix(stone,vec3(.34,.32,.156),.48);
 if(tag>2.5)stone*=.34;
 col=stone*(amb+sun*nd+vec3(.025,.19,.25)*max(0.,dot(n,normalize(vec3(-wp.x,5.,-10.))))+.04*prism)*ao*(.78+.46*pore);
 col+=vec3(.045,.15,.135)*smoothstep(.58,.8,grain)*(.4+nd);
 if(tag>3.5)col*=.24;
 }else if(tag<5.5){
 vec2 r=(wp.xy-vec2(0.,10.))/5.45;
 col=pow(glass(r),vec3(2.05))*vec3(3.75,2.06,2.13)*(.82+.6*fb(wp.xy*14.));
 }else if(tag<6.5){
 col=vec3(.078,.58,.84)*(.35+ca);
 }else if(tag<12.5){
 float rim=pow(1.-abs(dot(rd,n)),3.);
 float x=abs(lp.x),z=lp.z;
 float m=fb(lp.xz*32.)-.5;
 float patches=smoothstep(.02,.18,abs(sin(lp.x*16.+sin(z*13.))*.3+sin(z*8.5)*.25)+m*.3);
 vec3 skin=vec3(.024,.043,.073);
 if(tag<7.5){
 float belly=smoothstep(-.07,.13,-n.y+(m*.23-.37)-smoothstep(2.6,4.65,x)*.72);
 float shoulder=smoothstep(.10,.0,abs(z-(1.26-.36*x))-.31+.25*sin(2.6*x)-.22*m)*smoothstep(.55,1.3,x)*smoothstep(3.6,1.2,x);
 float speck=1.-smoothstep(.14,.25,length(fract(lp.xz*vec2(4.,4.)+m*.17)-.5));
 float dots=speck*smoothstep(.07,.22,fb(floor(lp.xz*4.)*2.)-.4);
 float gill=0.;
 for(int i=0;i<5;i++){
 float a=float(i);
 float k=z-(.93-.21*a-.25*sq((x-.65)*2.)+.07*sin(5.*x));
 gill+=smoothstep(.064,.013,abs(k))*smoothstep(.28,.48,x)*smoothstep(1.19-a*.065,.87-a*.065,x);}
 vec3 pearl=vec3(.94,.91,.76)*(1.-dots*.86)*(1.-.86*min(1.,gill));
 skin=mix(skin,vec3(.74,.87,.85),min(1.,shoulder+dots*.78+smoothstep(4.44,4.78,x)));
 skin=mix(skin,pearl,belly);
 if(n.y<-.12)skin+=prism*.003;
 }else if(tag<8.5)skin=vec3(.79,.85,.77);
 else if(tag<9.5)skin=vec3(.002,.004,.009);
 else if(tag<10.5)skin=vec3(.68,.39,.11);
 else if(tag<11.5)skin=vec3(.95);
 float under=max(0.,-n.y);
 vec3 bounce=vec3(.056,.118,.145)*(.65+.58*ca)+vec3(.079,.141,.156)*under;
 float pulse=smoothstep(4.79,6.53,time)*smoothstep(9.48,7.6,time);
 float wash=smoothstep(.04,.84,.46+.32*sin(wp.x*1.67+wp.z*.63+time)+.24*sin(wp.z*2.7+time)+m*.31);
 prism*=pulse*(.026+1.14*wash*wash)*(.54+1.28*ca)*smoothstep(.0,.54,abs(n.y));
 col=skin*(amb+sun*nd+bounce+prism*1.25)*(.89+.58*m);
 col+=prism*(.048+.096*ca)*smoothstep(8.5,7.5,tag)+rim*vec3(.047,.16,.19);
 col*=1.-smoothstep(8.7,12.7,time)*.69;col+=vec3(.1,.33,.41)*rim*smoothstep(9.,13.,time); col+=pow(max(0.,dot(reflect(rd,n),light)),25.)*vec3(.24,.57,.6);
 if(tag>10.5 && tag<11.5)col+=vec3(1.);
 }else{
 float flash=pow(abs(dot(n,normalize(light-rd))),14.);
 col=mix(vec3(.017,.048,.069),vec3(.56,.71,.67),smoothstep(.42,-.49,n.y))*(.28+skylight*.59)+vec3(1.,.94,.85)*flash*2.35+sun*.07;
 if(tag>13.5)col=col*.24+vec3(.012,.029,.039);
 if(tag>14.5)col=vec3(.003,.01,.02);
 if(tag>15.5)col=vec3(.27,.39,.39);
 }
 float haze=exp(-dist*(tag>4.5&&tag<5.5?.033:.056));
 gl_FragColor=vec4(mix(fog(rd),col,haze),1.);
}`
const mat=new T.ShaderMaterial({uniforms:uni,vertexShader:vert,fragmentShader:frag,side:T.DoubleSide});
// Mesh accumulator. Fixed stone is one indexed draw, live animal and fish use separate buffers.
class Shape{
 constructor(){this.pos=[];this.ids=[];this.index=[]}
 add(x,y,z,k){this.pos.push(x,y,z);this.ids.push(k);return this.ids.length-1}
 grid(a,b,k,fn){
 const off=this.ids.length;for(let i=0;i<=a;i++)for(let j=0;j<=b;j++){
 let p=fn(i/a,j/b,i,j);this.add(p.x,p.y,p.z,k);
 if(i*j){let m=off+i*(b+1)+j;this.index.push(m-b-2,m-1,m,m-b-2,m,m-b-1)}
 }}
 tube(points,r,k=1,res=8){
 let c=new T.CatmullRomCurve3(points),g=new T.TubeGeometry(c,max(2,points.length*2),r,res,false),p=g.attributes.position,off=this.ids.length;
 for(let i=0;i<p.count;i++)this.add(p.getX(i),p.getY(i),p.getZ(i),k)
 for(let i of g.index.array)this.index.push(i+off)
 }
 oval(x,y,z,a,b,c,k=1,res=12){this.grid(res,max(5,res/2|0),k,(u,v)=>V(x+a*cos(TAU*u)*sin(PI*v),y+b*cos(PI*v),z+c*sin(TAU*u)*sin(PI*v)))}
 lathe(x,z,rows,k=1,n=20,flute=0){
 this.grid(rows.length-1,n,k,(u,v,i)=>{let [y,r]=rows[i];r*=1+flute*cos(8*TAU*v);return V(x+r*cos(TAU*v),y,z+r*sin(TAU*v))})
 }
 mesh(){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));g.setAttribute('kind',new T.Float32BufferAttribute(this.ids,1));g.setIndex(this.index);g.computeVertexNormals();let m=new T.Mesh(g,mat);m.frustumCulled=false;scene.add(m);return m}
}
const stone=new Shape()
function arch(start,end,h,r,k=1){
 for(let side of [0,1]){
 const a=side?end:start,b=side?start:end;
 let points=Array.from({length:15},(_,i)=>{let u=i/14;return a.clone().lerp(b,.5*(1-cos(u*1.17))/(1-cos(1.17))).add(V(0,h*sin(1.17*u)/sin(1.17),0))})
 stone.tube(points,r,k,10)
 }}
function ring(x,y,z,R,r,k=1){
 stone.grid(100,10,k,(u,v)=>V(x+cos(u*TAU)*(R+r*cos(v*TAU)),y+sin(u*TAU)*(R+r*cos(v*TAU)),z+r*sin(v*TAU)))}
function roseWall(z){
 stone.grid(160,1,5,(u,v)=>V(5.45*cos(u*TAU)*v,10+5.45*sin(u*TAU)*v,z))
 stone.grid(144,1,1,(u,v)=>{let r=mix(5.43,16,v);return V(r*cos(u*TAU),10+r*sin(u*TAU),z-.04)})
 for(let [r,size,d] of [[5.43,.17,.1],[5.69,.13,.19],[5.97,.2,.26],[6.26,.09,.38],[6.4,.08,.28],[4.92,.048,.03],[1.97,.066,.03],[.56,.04,.04]])ring(0,10,z+d,r,size,2)
 for(let i=0;i<64;i++){let a=TAU*i/64
 stone.oval(5.79*cos(a),10+5.79*sin(a),z+.34,.13,.13,.14,2,8)
 if(i%4===0){
 let q=a+PI/16;ring(4.05*cos(q),10+4.05*sin(q),z+.09,.49,.041,1)
 stone.tube([1.98,3.8,4.91].map(r=>V(r*cos(a),10+r*sin(a),z+.07)),.069,1)
 }}
 for(let i=-4;i<=4;i++){let x=i*1.53;stone.lathe(x,z+.6,[[0,.24],[.4,.22],[.47,.15],[2.43,.13],[2.52,.23]],2)
 arch(V(x,2.52,z+.6),V(x+1.53,2.52,z+.6),1.37,.13)}
}
roseWall(-16)
function pier(x,z){
 let rows=[[0,1.31],[.35,1.31],[.38,1.19],[.48,1.19],[.63,1.04],[.76,1.06],[.81,.94],[1,.93],[1.14,.81],[8.65,.81],[8.78,.93],[8.9,.86],[9,.94],[9.48,1.17],[9.56,1.3],[9.7,1.31],[9.77,1.18],[9.86,1.25],[10,1.25]]
 stone.lathe(x,z,rows,1,48,.045)
 for(let i=0;i<12;i++){
 let a=i*TAU/12,X=x+.8*cos(a),Z=z+.8*sin(a)
 stone.lathe(X,Z,[[.75,.24],[1,.25],[1.2,.18],[8.57,.18],[8.64,.225],[8.72,.224],[8.78,.16],[9.09,.22]],2,10)
 for(let j of [-1,1]){
 stone.grid(7,4,2,(u,v)=>{let r=.92+.29*u+.11*sin(PI*v)*sin(u*PI),A=a+j*.12*u+(v-.5)*.24*sin(PI*u);return V(x+r*cos(A),8.78+.65*u+.1*sin(PI*v),z+r*sin(A))})}
 stone.oval(x+1.21*cos(a),9.38,z+1.21*sin(a),.128,.134,.128,2,8)
 }
}
for(let s of [-1,1])for(let i=0;i<=7;i++){
 let z=-15+i*6,x=s*6.48; pier(x,z)
 if(i<7){
 for(let [of,h,r] of [[0,5.25,.54],[-.44,5.26,.2],[-.67,5.22,.11],[-.75,4.96,.07],[.48,5.24,.22],[0,4.66,.14]]){
 arch(V(x+s*of,9.96,z),V(x+s*of,9.96,z+6),h,r)}
 for(let j=0;j<3;j++){
 let a=z+j*2
 stone.lathe(x+s*4,a,[[0,.56],[1,.43],[7,.31],[7.2,.52],[7.43,.55]],3,12)
 arch(V(x+s*4,7.36,a),V(x+s*4,7.36,a+2),2.86,.19,2)
 stone.grid(1,1,6,(u,v)=>V(x+s*5.2,.25+v*9.9,a+.24+u*1.51))
 }
 for(let j=0;j<4;j++)stone.tube([V(x,15.8+j*.22,z),V(x,15.8+j*.22,z+6)],j===0?.37:.13,1)
 }
 // Stone quatrefoils nest between the paired lancets below the clerestory.
 if(i<7){
 let X=x-s*.06
 for(let j=0;j<2;j++){
 let a=z+j*3
 stone.lathe(X,a,[[0,.44],[.4,.42],[.6,.33],[.74,.34],[.89,.216],[8.65,.18],[8.81,.27],[8.9,.24],[9,.23],[9.24,.15],[11.68,.145],[11.81,.22]],2,12)
 arch(V(X,11.8,a),V(X,11.8,a+3),2.35,.124,2)
 }
 for(let [y,R,r] of [[13.97,.83,.11],[13.97,.68,.045]]){
 stone.grid(48,6,2,(u,v)=>V(X+r*sin(TAU*v),y+(R+r*cos(TAU*v))*cos(TAU*u),z+3+(R+r*cos(TAU*v))*sin(TAU*u)))
 }
 for(let j=0;j<4;j++)stone.grid(24,5,2,(u,v)=>V(X+.045*sin(v*TAU),13.97+.39*cos(j*PI/2)+(.28+.045*cos(v*TAU))*cos(TAU*u),z+3+.39*sin(j*PI/2)+(.28+.045*cos(v*TAU))*sin(TAU*u)))
 }
 if(i<3||i>5){
 for(let [off,h,r] of [[0,8.6,.41],[.38,8.6,.14],[-.38,8.6,.14],[0,8.1,.12]]){
 if(s===1)arch(V(-x,9.8,z+off),V(x,9.8,z+off),h,r)}
 }else{
 let len=2.4+rand()*2.2;
 for(let j=0;j<3;j++)stone.tube(Array.from({length:9},(_,i)=>V(x-s*pow(i/8,2)*.79,10+i/8*len,z+(j-1)*.3)),j===1?.36:.145)
 }
 // Encrustation, pendant sea plants
 for(let j=0;j<13;j++){
 let lng=rand()*2.7+.3,X=x-s*(.4+rand()*.65),Z=z+rand()*1.7-.85;
 stone.grid(16,2,3,(u,v)=>V(X+.16*sin(6*u+j)+.08*(v-.5),9.66-lng*u,Z+.24*sin(u*4+j)+v*.047))
 }
}
stone.grid(1,1,1,(u,v)=>V(50*u-25,0,66*v-20))
for(let i=0;i<960;i++){
 let x=(rand()-.5)*20,z=rand()*40-16,r=(.08+rand()**3*.68)*(.19+.81*smooth(1.5,5,abs(x)));
 stone.oval(x,0,z,r,r*rand(),r*.81,3,7)
}
stone.mesh()
// Living disc. Chord boundaries taper independently, so the wave travels from the leading edge to the trailing edge.
const body=new Shape(),span=4.88
function sampleCurve(arr,t){let i=0;while(i<arr.length-2&&t>arr[i+1][0])i++;let a=arr[i],b=arr[i+1];let h=b[0]-a[0],u=sat((t-a[0])/h)
 let l=arr[max(i-1,0)],r=arr[min(i+2,arr.length-1)]
 return mix(a[1],b[1],u*u*(3-2*u))+h*u*(1-u)*((1-u)*(b[1]-l[1])/(b[0]-l[0])-u*(r[1]-a[1])/(r[0]-a[0]))}
const front=[[0,1.74],[.18,1.7],[.26,1.47],[.42,1.13],[.83,.24],[1,-.38]],back=[[0,-2.36],[.16,-2.09],[.39,-1.47],[.71,-.79],[.93,-.62],[1,-.38]];
body.grid(172,88,7,(u,v)=>{
 let x=2*u-1,a=abs(x),w=.5+.5*cos(TAU*v),z=mix(sampleCurve(back,a),sampleCurve(front,a),w);
 let thick=(.49*exp(-a*a*14)+.155*(1-a)+.03)*pow(1-a,.19)
 return V(x*span,thick*sin(TAU*v)*(.74+.54*w)+.082*(1-w),z)
})
for(let s of [-1,1]){
 // Unfurling cephalic fins with a pale rolled inner edge
 let fin=(u,v)=>{let a=mix(-1.3,2.87,v)+u*1.18,r=.305*(1-.37*u)*(.09+.91*sqrt(1-u**6))
 return V(s*(.87+.34*sin(u*PI*.91)+r*cos(a)),.03-.21*sin(PI*u)+.018*u+r*sin(a),1.29+1.29*u+.09*cos(a))}
 body.grid(46,27,7,fin)
 body.tube(Array.from({length:26},(_,i)=>fin(i/25,1)),.039,8)
 body.oval(s*1.01,.028,1.36,.34,.235,.371,12,24)
 body.oval(s*1.206,.059,1.519,.163,.126,.159,9,24)
 body.oval(s*1.285,.07,1.593,.082,.086,.092,10,20)
 body.oval(s*1.311,.07,1.629,.061,.052,.059,9,20)
 body.oval(s*1.332,.096,1.675,.019,.018,.018,11,10)
 body.oval(s*.39,.112,-1.951,.31,.078,.48,7,22)
}
body.grid(48,18,9,(u,v)=>{let x=2*u-1;return V(.929*x,(-.045+.37*(v-.5))*sqrt(1-x*x),1.823-.12*x*x+.04*sin(v*PI))})
for(let s of [-1,1])body.tube(Array.from({length:41},(_,i)=>{let x=i/20-1;return V(.936*x,(s*.186-.045)*sqrt(1-x*x),1.837-.12*x*x)}),s<0?.067:.037,s<0?8:12)
body.grid(30,18,12,(u,v)=>V(.148*sin(TAU*v)*(1-u),.15+.68*u,-1.69-.51*u+.77*cos(TAU*v)*(1-u)))
body.grid(70,10,12,(u,v)=>V(.068*cos(TAU*v)*(1-.93*u),.065+.068*sin(TAU*v)*(1-.93*u),-2.03-u*4.77))
const manta=body.mesh(),mPos=manta.geometry.attributes.position
function swim(t){
 let beat=t*1.78+.58+.84*smooth(10,14,t)
 manta.position.set(1.01*sin(.51*t-1.6),7.25+.28*sin(.79*t)+5.65*smooth(7.6,14.9,t),-13.26+1.953*t)
 uni.animal.value.copy(manta.position)
 manta.rotation.order='YXZ'
 manta.rotation.set(-.084*cos(.79*t)-.37*smooth(7.4,10.3,t),.22*cos(.51*t-1.6),.26*sin(t*.71-.75)+.085*sin(beat),'YXZ')
 for(let i=0;i<mPos.count;i++){
 let x=body.pos[3*i],y=body.pos[3*i+1],z=body.pos[3*i+2],a=abs(x/span),l=max(0,(-z-2.2)/4.6)
 let phase=beat-1.63*a+.78*z
 y+=pow(a,1.53)*(1.91*sin(phase)+.29)+.075*sin(beat+.85*z)+l*.26*sin(beat-4*l)
 x*=1-.126*a*a*sin(phase)**2
 x+=l*.43*sin(t*1.44-5*l)
 mPos.setXYZ(i,x,y,z)
 }
 mPos.needsUpdate=true;manta.geometry.computeVertexNormals()
}
const shoal=new Shape(),school=[]
for(let i=0;i<394;i++){
 let start=shoal.ids.length
 shoal.grid(7,6,13,(u,v)=>V(.087*sin(u*PI)*sin(TAU*v),.134*sin(u*PI)*cos(TAU*v)+.03*u,u-.5))
 for(let s of [-1,1])shoal.grid(1,1,13,(u,v)=>V(0,s*u*.184,-.379-u*.36+u*v*.144))
 for(let s of [-1,1]){
 shoal.oval(.051*s,.034,.293,.022,.031,.033,15,6)
 shoal.grid(3,1,14,(u,v)=>V(s*(.087+.089*u),-.003-.128*u,-.15*u+.13*v*(1-u)+.073))
 shoal.grid(6,1,16,(u,v)=>V(s*(.088*sin(PI*u)+.001),.025+.016*v,.91*u-.446))
 }
 shoal.grid(1,1,14,(u,v)=>V(0,.121+.117*u,-.24+.32*v*(1-u)))
 school.push({start,end:shoal.ids.length,a:rand()*TAU,r:rand(),h:rand(),d:rand(),size:.18+rand()*.257})
}
const fish=shoal.mesh(),fPos=fish.geometry.attributes.position
function fishPath(t,f){
 let {a,h,d,r}=f,sw=smooth(1.28+d*1.22,3.8+d*.92,t),whorl=smooth(7,12,t)
 let radius=.35+r*2.85+sw*(2.72+h*1.66)+whorl*(r*3.22-1.63)+.18*sin(a*7+t*2)
 let ang=a+t*.52+sw*1.11+sin(t*.72+4*d)*.21
 let x=cos(ang)*radius*.77+.3*sin(t+a)-1.2*(1-sw),y=8.71-1.27*smooth(0,4,t)+sin(ang)*radius*.65+whorl*(6.35+1.32*h),z=-5.62+d*5.36+t*1.32+.72*sin(ang*2)+whorl*(d*3+.97)
 // The school lifts as it approaches the lens and constricts between piers.
 y+=2.52*exp(-.115*((x-.7)**2+(z-3.5)**2))*smooth(2.,4.,t)*smooth(7.5,6.,t);
 x=5.1*Math.tanh(x/5.1*1.22)
 return V(x,y,z)
}
function scatter(t){
 for(let f of school){
 if(f.skip){for(let i=f.start;i<f.end;i++)fPos.setXYZ(i,0,-12,0);continue}
 let p=fishPath(t,f),dir=fishPath(t+.02,f).sub(p).normalize(),side=V(0,1,0).cross(dir).normalize(),up=dir.clone().cross(side)
 for(let i=f.start;i<f.end;i++){
 let x=shoal.pos[i*3],y=shoal.pos[i*3+1],z=shoal.pos[i*3+2]
 x+=.13*max(0.,-z)*sin(t*18+f.a*15+z*4)
 let l=f.size;
 fPos.setXYZ(i,p.x+l*(x*side.x+y*up.x+z*dir.x),p.y+l*(y*up.y+z*dir.y),p.z+l*(x*side.z+y*up.z+z*dir.z))
 }}
 fPos.needsUpdate=true;fish.geometry.computeVertexNormals()
}
// Tiny, rising gas pockets catch the broken skylight at grazing angles.
let bubbles=[],gb=new T.BufferGeometry()
for(let j=0;j<10;j++){
 let x=(j%2?1:-1)*(2.54+rand()*2.5),z=rand()*22-10
 for(let k=0;k<33;k++)bubbles.push(x+.28*(rand()-.5),rand()*19-4,z+.28*(rand()-.5))
}
gb.setAttribute('position',new T.Float32BufferAttribute(bubbles,3))
scene.add(new T.Points(gb,new T.ShaderMaterial({uniforms:uni,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`
 uniform float time;
 varying float glow;
 void main(){
 vec3 p=position;
 float h=fract(18.824*p.y);
 p.y+=time*(.34+.31*h);
 p.x+=.22*sin(time*.89+p.y*1.8+p.z)+.09*sin(time*2.7+h*6.);
 vec4 v=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*v;
 gl_PointSize=clamp(${W.toFixed(1)}*(.006+.026*h*h)/max(1.,-v.z),1.,65.);
 glow=(.31+.46*h)*smoothstep(.0,1.8,-v.z)*smoothstep(17.,3.,-v.z);
 }`,fragmentShader:`varying float glow;
 void main(){vec2 p=(gl_PointCoord-.5)*2.;float r=length(p);
 float rim=smoothstep(.57,.98,r)*smoothstep(1.,.84,r);
 float shine=pow(max(0.,dot(normalize(p),vec2(.6,-.8))),9.);
 gl_FragColor=vec4(vec3(.48,.98,1.),glow*(rim*(.34+2.35*shine)+.06*smoothstep(.7,.0,r)));
 }`})))
let dustGeo=new T.BufferGeometry(),dust=[]
for(let i=0;i<6800;i++)dust.push(rand()*20-10,rand()*19,rand()*40-16)
dustGeo.setAttribute('position',new T.Float32BufferAttribute(dust,3))
const motes=new T.Points(dustGeo,new T.ShaderMaterial({uniforms:uni,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`
 uniform float time;
 varying float glow;
 void main(){
 vec3 p=position;p.y+=.091*time+.24*sin(time+p.z);p.x+=.34*sin(time*.8+p.y+p.z);
 vec4 v=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*v;
 float h=fract(position.z*23.9);
 gl_PointSize=clamp(${W.toFixed(1)}*(.002+.008*h*h)/max(1.,-v.z),1.,43.);
 glow=(.06+.34*h*h)*smoothstep(.0,1.,-v.z)*smoothstep(19.,2.,-v.z)*(.67+.33*sin(p.z*3.+time*2.));
 }`,fragmentShader:`varying float glow;
 void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.71,.95,1.),glow*smoothstep(1.,.05,r));}`}))
scene.add(motes)
const rt=(w,h)=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:false})
const beauty=rt(W,H);beauty.depthBuffer=true;beauty.depthTexture=new T.DepthTexture(W,H);beauty.samples=2
const mist=rt(W/2,H/2),bloom=rt(W/4,H/4),blur=rt(W/4,H/4)
Object.assign(uni,{beauty:{value:beauty.texture},depth:{value:beauty.depthTexture},mist:{value:mist.texture},bloom:{value:bloom.texture},blur:{value:blur.texture}})
const screen=new T.OrthographicCamera(-1,1,1,-1,0,1)
function pass(code){
 let mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:uni,depthTest:false,depthWrite:false,vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:common+`varying vec2 v;uniform sampler2D beauty,depth,mist,bloom,blur;
 `+code}))
 mesh.frustumCulled=false;return mesh
}
const lightPass=pass(`
void main(){
 vec3 rd=ray(v);
 float depthVal=texture(depth,v).r;
 float d=.075*95./(95.-depthVal*(95.-.075))/max(.1,dot(rd,ray(vec2(.5))));
 float len=min(24.,d);
 vec3 total=vec3(0.);
 float stepSize=len/26.;
 float jit=texture(noise,gl_FragCoord.xy/1024.).b;
 for(int i=0;i<26;i++){
 float z=(float(i)+jit)*stepSize;
 vec3 p=eye+rd*z;
 vec2 st=p.xz-vec2(.34,-.28)*(p.y-14.);
 float w=textureLod(noise,st*.032+vec2(.005*time,.0),1.).g;
 float rays=.033+pow(max(0.,w-.18),2.)*6.4;
 float band=st.x*.81+st.y*.52+.06*sin(time*.8+st.y);
 rays+=pow(max(0.,cos(band*2.7+.17*sin(st.y))),36.)*.51+pow(max(0.,cos(band*1.67)),18.)*.56;
 float opening=smoothstep(.0,1.9,5.55-abs(st.x))*(1.-smoothstep(16.,21.,p.y));
 vec2 proj=vec2(p.x-.15*(p.z+16.),p.y-10.+.29*(p.z+16.))/5.45;
 vec3 stain=textureLod(rose,.5+.5*proj,4.).rgb*smoothstep(1.,.89,length(proj));
 vec3 c=vec3(.097,.424,.52)*rays*opening*.057+pow(stain,vec3(2.))*vec3(.119,.055,.047)*exp(-.108*(p.z+16.));
 total+=stepSize*c*exp(-z*.096);
 }
 gl_FragColor=vec4(total,1.);
}`)
const bright=pass(`
vec3 sea(vec3 rd){
 vec2 p=eye.xz+rd.xz*(22.-eye.y)/max(.08,rd.y);
 vec2 q=p*vec2(.081,.121);
 float n=fb(q*12.+vec2(0.,time*.85));
 q+=vec2(.055*sin(q.y*13.+time),.048*sin(q.x*9.+time*.8))+n*.068;
 float c=caustic(q)+.52*caustic(q*1.63);
 float star=max(0.,dot(rd,normalize(vec3(.14,1.,1.02))));
 float l=pow(star,13.)*1.28+pow(star,130.)*4.8;
 vec3 water=vec3(.01,.19,.28)+vec3(.28,.65,.76)*(n*.58+c*.71)+vec3(.96,1.,.85)*l*(.24+c);
 return mix(fog(rd),water,smoothstep(.05,.89,rd.y));
}
void main(){vec3 c=texture(beauty,v).rgb;if(texture(depth,v).r>.99999)c=sea(ray(v));
 c+=texture(mist,v).rgb;
 gl_FragColor=vec4(c*smoothstep(.42,1.48,max(c.r,max(c.b,c.g))),1.);
}`)
const blurPass=pass(`void main(){vec3 c=vec3(0.);float w=0.;
 for(int i=-5;i<=5;i++){float k=exp(-float(i*i)*.12);c+=texture(bloom,v+vec2(.002*float(i),0.)).rgb*k;w+=k;}
 gl_FragColor=vec4(c/w,1.);}`)
const composite=pass(bright.material.fragmentShader.split('vec3 sea')[1].split('void main()')[0].replace(/^/,'vec3 sea')+`
void main(){
 vec2 uv=v;
 vec3 c=texture(beauty,uv).rgb;
 if(texture(depth,uv).r>.99999)c=sea(ray(uv));
 c+=texture(mist,uv).rgb;
 vec3 b=vec3(0.);float w=0.;
 for(int i=-6;i<=6;i++){float k=exp(-float(i*i)*.092);b+=texture(blur,uv+vec2(0.,.00356*float(i))).rgb*k;w+=k;}
 c+=.31*b/w;
 c*=1.09-.98*dot(uv-.5,uv-.5);
 c=max(c-vec3(.009,.032,.039),vec3(0.));
 c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);
 c=pow(clamp(c,0.,1.),vec3(.49));
 c+=.012*(texture(noise,gl_FragCoord.xy/1024.).r-.5);
 gl_FragColor=vec4(c,1.);
}`)
function direct(t){
 const track=a=>sampleCurve(a,t)
 let x=track([[0,-2.4],[2.5,-.88],[5,.32],[7,.87],[9,.36],[12,-1.27],[14,-1.63]])
 let y=track([[0,10.22],[2.8,6.73],[5,4.18],[7,2.86],[8.5,2.29],[11,3.63],[14,6.36]])
 let z=track([[0,8.66],[3,5.12],[6,3.44],[8,2.52],[10,2.2],[14,4.64]])
 camera.position.set(x,y,z)
 let elev=track([[0,-.065],[2.4,.046],[4,.198],[5.8,.703],[7,1.11],[8.12,1.59],[9.24,2.063],[11,2.26],[14,2.438]])
 let bank=track([[0,.117],[3,-.041],[6,-.089],[8,.025],[11,.136],[14,-.045]])
 camera.rotation.set(elev,.039-.076*cos(.48*t)+.104*smooth(10,14,t),bank+PI*smooth(5.58,10.43,t),'YXZ')
 camera.fov=track([[0,49],[3.5,50],[6,59],[8.1,70],[10,63],[14,49]])
 camera.updateProjectionMatrix();camera.updateMatrixWorld()
 uni.inv.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse)
}
window.audit=()=>{
 let closest=[1e6],size=[0],last=null,step=0
 for(let i=0;i<840;i++){
 let t=i/60;direct(t)
 if(last)step=max(step,camera.quaternion.angleTo(last))
 last=camera.quaternion.clone()
 for(let f of school){
 let v=fishPath(t,f).applyMatrix4(camera.matrixWorldInverse)
 if(v.z>=0||abs(v.x)>-v.z*1.45+.4||abs(v.y)>-v.z*.83+.4)continue
 if(v.length()<1.72){f.skip=true;continue}
 if(v.length()<closest[0])closest=[v.length(),i]
 let relative=f.size/v.length()
 if(relative>size[0])size=[relative,i]
 }}
 return {active:school.filter(f=>!f.skip).length,closest,size,step:step*180/PI}
}
window.shot=i=>{
 let t=i/60;uni.time.value=t;direct(t);swim(t);scatter(t)
 gl.setRenderTarget(beauty);gl.render(scene,camera)
 for(let [target,m] of [[mist,lightPass],[bloom,bright],[blur,blurPass],[null,composite]]){gl.setRenderTarget(target);gl.render(m,screen)}
 if(ctx.isContextLost())throw Error('context lost');
 return gl.domElement.toDataURL('image/jpeg',.98).split(',')[1]
}
