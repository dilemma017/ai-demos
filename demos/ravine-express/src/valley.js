const blooms=batch(new T.IcosahedronGeometry(1)),stems=batch(cyl)
const fieldmat=vmat(true),paddies=[]
function mountain(x,y,z,w,h,d){
let m=grid(40,18,(u,v)=>{let a=u*TAU,f=pow(1-v**2,.43)*(.91+.12*sin(5*a+v*3)+.09*sin(a*8-v*5)+.043*sin(23*a+v*6));return [x+w*f*cos(a)+v*h*.11,y+h*v,z+d*f*sin(a),C(0x334f69).lerp(C(0x4a8473),v*.67).multiplyScalar(rr(.79,1.08))]})
obj(scene,m,fieldmat)}
for(let i=0;i<88;i++){let s=rr(156,520),x=pick([1,-1])*rr(79,280);if(s>365)x=rr(-245,245);mountain(x,-72,-s,rr(12,48),rr(76,135)-(s>365&&abs(x)<65?31:0),rr(15,54))}
function terrace(x,z,y,w,d,phase,steps){
function pt(a,j){let f=1+j*.159,r=f*(1+.114*cos(3*a+phase)+.055*sin(5*a+phase)+.03*sin(9*a+phase));return [x+w*r*cos(a)+j*.17,y-j*1.53,z+d*r*sin(a)]}
let palette=[0x9ebb27,0x619c41,0x568624,0xcbad28,0x93af33]
for(let j=0;j<steps;j++){
let q=pick(palette),wet=j>0&&R()<.33
let m=grid(88,5,(u,v,i,l)=>{let a=u*TAU,p=pt(a,j),k=pt(a,j-1),f=[0,.79,.86,1,1.008,1.015][l],h=[0,0,.137,.15,-.14,-1.7][l]
if(j===0)k=[x,y,z]
let c=[wet?0xebc787:q,wet?0x4d958f:q,0xe2cb51,0xa7b13c,0x507036,0x3f582b][l]
return [mix(k[0],p[0],f),p[1]+h,mix(k[2],p[2],f),C(c).multiplyScalar(rr(.88,1.07))]})
obj(scene,m,fieldmat)
for(let i=0;i<15;i++){let p=pt(rr(0,TAU),j);leaf.add(pick(greens),p[0],p[1]+.05,p[2],rr(.3,1),rr(.25,.86),rr(.25,1));if(R()<.067)pine(...p,rr(2,7),true)}
}
for(let i=0;i<400;i++){let a=R()*TAU,r=R()*.8,X=x+w*r*cos(a),Z=z+d*r*sin(a);let c=pick([0xffedd0,0xff6821,0xffc900,0xf95854]),h=rr(.21,.62)
if(z>-180){stems.add(0x398042,X,y+h/2,Z,.017,h,.017);for(let l=0;l<5;l++){let a=1.256*l;blooms.add(c,X+.076*cos(a),y+h,Z+.076*sin(a),.092,.047,.067,.37,a,.2)}pink.add(0xffbb29,X,y+h+.044,Z,.073,.063,.071)}
else pink.add(c,X,y+.167,Z,.137,.19,.132)}
}
for(let k of [-1,1]){
terrace(k*18,-159,.09,10,12,2,14)
terrace(k*34,-196,3,14,15,1+k,16)
terrace(k*28,-253,1,12,19,3+k,18)
terrace(k*54,-304,9,22,18,4,19)
terrace(k*78,-232,15,13,16,5,21)
terrace(k*86,-345,4,15,15,3,18)
}
terrace(1,-184,-5,9,15,2,13);terrace(-6,-286,-6,16,22,4,17);terrace(4,-359,6,16,19,2,19)
obj(scene,grid(1,1,(u,v)=>[u*450-225,-21,-142-310*v]),0x549799)
for(let i=0;i<142;i++)haze(rr(-180,180),rr(-15,8),rr(-470,-181),rr(32,115),rr(6,19),0xffedcd,.51)
const balloons=[],palettes=[[0xe93831,0xffac20,0xfff1b3],[0x00898c,0x16465b,0xffdd85],[0xfc8831,0xb42835,0xffd675],[0xbb2c50,0x5d2646,0xffb760],[0x3994a7,0xf05a23,0xffebae]]
function balloon(x,y,z,r,i){
let g=group(scene,x,y,z);g.userData.out=true;g.scale.setScalar(r);let pal=palettes[i%5]
let balloonSkin=grid(160,72,(u,v,k,j)=>{
let a=u*TAU,b=v*2.52,f=sin(b)*(1-.27*v)*(1-.053*pow(.5+.5*cos(a*16),3))
if(v>.68)f=mix(f,.181,sm(.68,1,v))
let diamond=abs((u*16)%1-.5)*.117,c=pal[Math.floor(u*16)%2]
if(i%3==1)diamond=0; if(i%3==2)diamond=.034*sin(16*a);if(v>.44+diamond&&v<.688-diamond)c=pal[2]
if(v>.52+diamond&&v<.631-diamond)c=pal[1]
if(v>.82&&v<.86||v<.15)c=pal[2]
return [f*cos(a),1.04-2.28*(.5-.5*cos(v*PI*.72))-v*.42,f*sin(a),C(c).multiplyScalar(.78+.18*sin(PI*(u*16%1))+.12*(1-v))]})
let fabric=new T.MeshLambertMaterial({side:T.DoubleSide,emissive:0x210b09})
fabric.onBeforeCompile=sh=>{
sh.vertexShader='varying vec2 cloth;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n cloth=uv;')
sh.fragmentShader='varying vec2 cloth; uniform vec3 bandA,bandB,bandC;uniform float motif;\n'+sh.fragmentShader.replace('#include <color_fragment>',`
#include <color_fragment>
float u=cloth.x*16.,v=cloth.y;
float m=fract(u);float dia=motif<.5?abs(m-.5)*.117:motif<1.5?.012:.036*sin(6.283*u);
vec3 paint=mod(floor(u),2.)<.5?bandA:bandB;
if(v>.44+dia&&v<.688-dia)paint=bandC;
if(v>.52+dia&&v<.631-dia)paint=bandB;
if((v>.82&&v<.86)||v<.15)paint=bandC;
diffuseColor.rgb=paint*(.77+.22*sin(m*3.14159)+.12*(1.-v))*(.82+.18*smoothstep(0.,.024,min(m,1.-m)));
`)
Object.assign(sh.uniforms,{bandA:{value:C(pal[0])},bandB:{value:C(pal[1])},bandC:{value:C(pal[2])},motif:{value:i%3}})
}
obj(g,balloonSkin,fabric)
for(let s of [-1,1])for(let q of [-1,1])line(g,0x4a2e2a,.009,[s*.134,-1.206,q*.134],[s*.085,-1.619,q*.085])
box(g,0x753724,0,-1.687,0,.22,.21,.203);for(let l=0;l<6;l++)box(g,l%2?0xa35b2b:0x874323,0,-1.616-.029*l,0,.225,.023,.211);for(let q of [-1,1])for(let s of [-1,1])line(g,0x492b2b,.007,[q*.106,-1.58,s*.106],[q*.106,-1.792,s*.106]);box(g,0xf6a744,0,-1.588,0,.241,.045,.224)
ball(g,0xffbf55,0,-1.293,0,.034,.094,.035)
balloons.push([g,y,i])
}
;[[-20,18,-211,5],[29,27,-233,7],[-9,37,-260,5],[-42,30,-265,9],[17,18,-290,4.7],[-21,21,-325,6],[59,42,-316,9],[3,51,-355,10],[-33,53,-371,9],[5,11,-374,4],[-69,22,-318,6],[44,23,-388,8],[-15,40,-413,5],[24,38,-435,6],[79,52,-420,9],[-82,64,-385,11],[29,38,-282,6]].forEach((a,i)=>balloon(...a,i))
for(let b of [stone,leaf,trunk,needles,pink,blooms,stems])b.end()
