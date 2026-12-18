const sandstone=mat(0xfffefe)
sandstone.onBeforeCompile=s=>{s.vertexShader='varying vec3 world;\n'+s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n world=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;')
s.fragmentShader='varying vec3 world;\n'+noise+'\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
vec2 uv=vec2(world.x*.67+world.z,world.y);float q=fb(uv*vec2(.72,2.4));float f=fb(uv*vec2(1.37,.39));
float h=world.y*.9+uv.x*.075+q*.17;float g=fract(h);
diffuseColor.rgb*=.58+q*.58+f*.23+.16*smoothstep(.04,.1,g);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.07,.134,.043),smoothstep(.54,.75,f)*smoothstep(.25,.68,q));`)}
const stone=batch(new T.DodecahedronGeometry(1,0),sandstone),leaf=batch(new T.IcosahedronGeometry(1,0)),trunk=batch(cyl),needles=batch(new T.ConeGeometry(1,1,9)),pink=batch(new T.OctahedronGeometry(1)),rocks=['#8c4741','#ae5240','#bc6249','#a2594b','#944233'],greens=['#698132','#8f9d27','#496934','#315838','#a9ae3a']
function pine(x,y,z,h,bright=false){let a=rr(-.12,.12);if(-z>138&&-z<185&&abs(x-center(-z))<8.5)h=.38;trunk.add(0x563732,x,y+h*.35,z,.039*h,.72*h,.039*h,0,0,a)
for(let i=0;i<5;i++){let f=.38+i*.126;needles.add(C(bright?0x51814a:0x214b3f).multiplyScalar(.62+.23*i),x-a*h*f,y+h*f,z,h*(.239-.03*i),h*.44,h*(.235-.03*i),0,rr(0,6),a)}}
function moss(x,y,z,a,d){for(let i=0;i<7;i++)leaf.add(pick(greens),x+rr(-a,a)*.69,y+rr(0,.27),z+rr(-.6,.6)*d,rr(.22,.62)*a,rr(.22,.65),d*.58,rr(-.18,.18),0,rr(-.25,.25))}
const rockmat=vmat(true)
rockmat.onBeforeCompile=s=>{s.vertexShader='varying vec3 rock;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n rock=position;')
s.fragmentShader='varying vec3 rock;\n'+noise+'\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
vec2 uv=vec2(rock.z+rock.x,rock.y);float h=fb(uv*vec2(.6,1.3));float g=fb(uv*vec2(.8,.19));float line=fract(rock.y*.86+.32*h+.19*sin(rock.z*.36)+rock.x*.07);
diffuseColor.rgb*=.57+.42*h+.47*g+.15*smoothstep(.04,.1,line);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.074,.127,.039),smoothstep(.64,.77,g)*smoothstep(.3,.8,h));`)}
for(let j=0;j<4;j++)for(let i=0;i<9;i++){
let x=(i-4)*9
stone.add(0x92483c,x,j*11,45+5*cos(i),13,12,10,.23,.47*i,.39)
}
const width=s=>11+4.4*(1-sm(44,61,s))+2.2*sin(s*.205)+1.4*cos(.305*s)
for(let k of [-1,1]){
const wall=grid(322,51,(u,v,i,j)=>{let s=-34+174*u,y=-4+v*(38+7*sin(s*.126)+4*cos(s*.378+k)),x=center(s)+k*(width(s)+v*5+.82*sin(.69*y+.117*s)+.46*cos(.7*s-y*.08)+rr(-.3,.3));return [x,y,-s,C(0xa8533f).multiplyScalar(.39+v*.63+.15*sin(y*1.1)+rr(.0,.11))]})
obj(scene,wall,rockmat)
for(let s=-22;s<139;s+=rr(1.7,3.8)){
let a=center(s)+k*(width(s)+1.5)
for(let y=-1;y<33;y+=rr(3.2,6)){
let h=rr(2.4,5.5),w=rr(1.9,4.35),x=a+k*(y*.144+rr(-.3,1)),z=-s+rr(-.95,.95)
stone.add(C(pick(rocks)).multiplyScalar(.65+.015*y),x,y,z,w,h,rr(2.8,5.5),rr(-.14,.14),rr(-.46,.46),rr(-.21,.21))
if(R()<.72){moss(x-k*w*.58,y+h*.59,z,1.7,2.4)
if(R()<.56)pine(x-k*w*.51,y+h*.55,z,rr(2.5,8))}
}
for(let i=0;i<6;i++)stone.add(pick(['#5e3d3b','#455044','#543630']),a-k*rr(1.7,4.4),rr(-.85,.02),-s+rr(-2,2),rr(.6,2.15),rr(.6,1.68),rr(.7,1.89),0,rr(0,TAU))
}}
const stream=shader(`
vec2 a=wp.xz*vec2(.96,4.1);a.y-=t*3.4;
float q=fb(a+vec2(n(a*.4)*1.7,t));float q2=n(a*vec2(2.,2.8)+q*4.);
float f=pow(1.-abs(D.y),4.);
vec3 c=mix(vec3(.035,.255,.286),vec3(.16,.54,.53),q);
c=mix(c,vec3(.96,.72,.54),f*.43+smoothstep(.62,.85,q)*.51);
c+=smoothstep(.77,.94,q2)*smoothstep(.42,.79,q)*vec3(.65,.78,.72);
gl_FragColor=vec4(mix(c,vec3(.76,.792,.766),smoothstep(17.,95.,dist)),1.);`)
obj(scene,grid(1,1,(u,v)=>[u*64-32,0,-148+180*v]),stream)
const spray=[]
function falls(x,z,k,width,h,gate=false){
let m=shader(`vec2 p=v*vec2(${(width*4).toFixed(2)},4.);
float r=fb(vec2(p.x,p.y-t*2.9));float s=n(vec2(p.x*3.,p.y*2.-t*6.));
float edge=smoothstep(.0,.105,min(v.x,1.-v.x)+.05*(s-.5));float fog=smoothstep(.52,.98,v.y);
vec3 c=mix(vec3(.31,.65,.706),vec3(.99,.97,.85),r*.68+s*.24+fog*.38);
gl_FragColor=vec4(c,edge*clamp(.24+${gate?'.42':'.16'}+r*.6+.23*s,0.,1.));`,true)
let o=obj(scene,grid(48,18,(u,v)=>{
let l=(u-.5)*width,d=.17*sin(u*42)+.107*sin(u*21)+1.4*v*v
return [x+(gate?l:-k*d),h*(1-v)-.3,z+(gate?d:l)]}),m)
o.renderOrder=gate?1:0
for(let i=0;i<30;i++){let l=rr(-.6,.6)*width;let a=haze(x+(gate?l:-k*1.74),rr(.3,2.4),z+(gate?1:l),rr(3,10),rr(1.4,5),0xd6f6ec,.49);if(gate)a.renderOrder=3;spray.push([a,a.position.y,R()*6])}}
for(let [s,k,w,h] of [[-9,1,6,40],[7,-1,5,39],[25,1,6,38],[39,1,6,43],[43,1,2,38],[57,1,5,40],[73,1,4,43],[88,-1,8,47],[93,-1,3,44],[106,1,5,38],[116,-1,4,39]])falls(center(s)+k*(width(s)-(s===116?.85:3.4)),-s,k,w,h)
for(let i=0;i<42;i++){let s=rr(-18,137);haze(center(s),rr(1,23),-s,rr(22,51),rr(3,13),0xb8dbd5,.13)}
// Rock bridge and hanging vines
const gateX=center(132)
for(let k of [-1,1])for(let i=0;i<17;i++){
let a=i/16*PI*.5,x=gateX+k*12.3*cos(a),y=13.3*sin(a)
stone.add(pick(rocks),x,y,-131,rr(3.43,4.1),rr(3.3,4),rr(4,6),rr(-.23,.23),rr(-.4,.4),k*a+rr(-.18,.18))
if(i>6)moss(x,y+3.2,-127,3.4,3.7)
}
for(let i=0;i<38;i++){let x=rr(-15,15);stone.add(pick(rocks),gateX+x,rr(16,28),-132,5,6.6,6,.1,x*.12);if(i%2)pine(gateX+x,26,-129,rr(6,14))}
for(let i=0;i<80;i++){let x=rr(-9,9),h=10.4-abs(x)*.39;let r=rr(.021,.071),bottom=h+rr(-1.35,1.4);line(scene,0x405e2a,r,[gateX+x,15,-129],[gateX+x-.15,bottom,-128]);let c=pick(greens);for(let n=0;n<10;n++)leaf.add(c,gateX+x-.13+.136*sin(n*3.1+i),bottom+n*.239,-128-n*.04,.133,.178,.134,0,0,sin(n*3.1+i))}
falls(gateX,-135,0,24,17,true)
const shade=group(scene)
for(let [x,z,w,d] of [[0,0,1.85,7],[0,-.57,10.2,2.34]]){
let o=obj(shade,new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:shadowTexture,color:0x0d2937,opacity:.75,transparent:true,depthWrite:false}),x,0,z);o.rotation.x=-PI/2;o.castShadow=false}
