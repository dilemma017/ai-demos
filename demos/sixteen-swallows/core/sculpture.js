'use strict';
const T=exports, TAU=2*Math.PI, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const scene=new T.Scene(), ring=new T.Group(), birds=[], structures=[], radius=4.30, altitude=1.68;
scene.add(ring);
const brass=new T.MeshStandardMaterial({color:0xc39853,metalness:.84,roughness:.31,side:T.DoubleSide});
const polished=new T.MeshStandardMaterial({color:0xe9bf70,metalness:.86,roughness:.24,side:T.DoubleSide});
const aged=new T.MeshStandardMaterial({color:0x705631,metalness:.71,roughness:.36,side:T.DoubleSide});
const gunmetal=new T.MeshStandardMaterial({color:0x274445,metalness:.62,roughness:.38});
const dark=new T.MeshStandardMaterial({color:0x151d1d,metalness:.46,roughness:.43});
const wood=new T.MeshStandardMaterial({color:0x704830,metalness:.08,roughness:.41});
function textureMaterial(material,kind){
 material.onBeforeCompile=shader=>{
 shader.vertexShader='varying vec3 stock;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nstock=position;');
 shader.fragmentShader='varying vec3 stock;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+(kind==='wood'?`
 float grain=stock.z + .07*sin(stock.x*1.6+stock.z*.62)+.029*sin(stock.x*3.1+stock.z*2.)+.085*sin(stock.z*1.37-stock.x*.51);
 float growth=sin(grain*31.+.9*sin(grain*51.));
 float pore=pow(.5+.5*sin(grain*138.+2.*sin(stock.x*2.7+grain*5.)),9.)*(.6+.4*sin(stock.x*13.4+grain*32.));
 float fine=1.-smoothstep(.012,.065,fwidth(grain));
 diffuseColor.rgb*=.78+.095*growth+.10*sin(grain*8.3+1.6*sin(stock.x*.76))-.30*pore*fine;
 `:`float s=stock.x*420.+7.*sin(stock.z*11.);diffuseColor.rgb*=1.+.042*sin(s)*(1.-smoothstep(.45,3.,fwidth(s))); `));
 };material.customProgramCacheKey=()=>kind;
}
textureMaterial(wood,'wood'); textureMaterial(brass,'brush');
function mesh(parent,geo,mat,x=0,y=0,z=0){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m;}
function lathe(parent,profile,mat,n=128){return mesh(parent,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),n),mat);}
function disk(parent,r,top,bottom,mat,n=96){return mesh(parent,new T.CylinderGeometry(r,r,top-bottom,n),mat,0,(top+bottom)/2,0);}
function link(parent,a,b,r1,r2,mat,n=12){const dir=b.clone().sub(a);const m=mesh(parent,new T.CylinderGeometry(r2,r1,dir.length(),n),mat);m.position.copy(a).lerp(b,.5);m.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize());return m;}
function oval(parent,mat,p,s){const m=mesh(parent,new T.SphereGeometry(1,20,12),mat);m.position.copy(p);m.scale.copy(s);return m;}
function tube(parent,pts,r,mat,n=16){return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(pts),n,r,6,false),mat);}
function indexed(parent,verts,indices,mat){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(indices);g.computeVertexNormals();return mesh(parent,g,mat);}
function body(parent){
 const sections=[[-.62,.015,.015,-.025],[-.50,.058,.046,-.016],[-.33,.102,.089,-.014],[-.12,.139,.118,-.008],[.08,.146,.125,.007],[.23,.118,.098,.029],[.32,.095,.086,.073],[.405,.098,.084,.093],[.476,.070,.062,.091],[.50,.027,.039,.08]];
 const v=[],ix=[],n=28;
 sections.forEach(([x,rz,ry,h],j)=>{for(let k=0;k<n;k++){let a=TAU*k/n;v.push(x,h+ry*Math.cos(a),rz*Math.sin(a));if(j){const b=j*n+k,c=j*n+(k+1)%n;ix.push(b-n,b,c,b-n,c,c-n);}}});
 indexed(parent,v,ix,brass);
 link(parent,V(.462,.075,0),V(.63,.059,0),.049,.002,aged);
 for(const sign of [-1,1]){
 oval(parent,dark,V(.424,.111,sign*.080),V(.017,.017,.007));
 oval(parent,polished,V(.429,.115,sign*.086),V(.004,.004,.002));
 const tail=[V(-.34,.005,sign*.035),V(-.59,.01,sign*.11),V(-.94,.035,sign*.252),V(-.69,.004,sign*.057),V(-.55,-.006,0)];
 indexed(parent,tail.flatMap(p=>p.toArray()),[0,1,2,0,2,3,0,3,4],brass);
 link(parent,tail[0],tail[2],.013,.002,polished);
 }
}
// Authoring rig only. The sixteen phase evaluations produce immutable sheet-metal vertices.
function wing(parent,sign,phase){
 const shoulder=new T.Bone(),elbow=new T.Bone(),wrist=new T.Bone();
 shoulder.position.set(.085,.04,sign*.077);elbow.position.set(.045,0,sign*.34);wrist.position.set(-.042,0,sign*.35);
 shoulder.add(elbow);elbow.add(wrist);
 const lift=.86*Math.cos(phase), recovery=(1-Math.sin(phase))*.5;
 shoulder.rotation.x=-sign*lift; elbow.rotation.x=-sign*(.26*Math.cos(phase-.48)-.07);
 elbow.rotation.y=-sign*(.03+.29*recovery);
 wrist.rotation.y=-sign*(.12+.55*recovery);
 wrist.rotation.x=-sign*(.41*Math.cos(phase-.94)-.10);
 shoulder.updateMatrixWorld(true);
 const sections=[[shoulder,0,.09,.34],[shoulder,.2,.15,.39],[elbow,0,.14,.425],[elbow,.19,.10,.40],[wrist,0,.055,.35],[wrist,.18,-.045,.30],[wrist,.39,-.15,.23],[wrist,.60,-.295,.105],[wrist,.75,-.426,.003]];
 const rows=[],pts=[],ind=[],width=9;
 sections.forEach(([bone,span,lead,chord],r)=>{const row=[];for(let i=0;i<width;i++){const u=i/(width-1),p=V(lead-chord*u,.042*Math.sin(Math.PI*u)*(1-.075*r)-.012*u,sign*span).applyMatrix4(bone.matrixWorld);row.push(p);pts.push(...p.toArray());if(r&&i){let k=r*width+i;ind.push(k-width-1,k-width,k,k-width-1,k,k-1);}}rows.push(row);});
 indexed(parent,pts,ind,brass);
 tube(parent,rows.map(r=>r[0]),.008,polished,30);
 // Engraved vanes follow the camber and taper into the trailing edge.
 for(let i=2;i<8;i++){const start=rows[i-1][2],end=rows[i][8];tube(parent,[start,rows[i][5].clone().lerp(start,.27),end],.0032,aged,7);}
 return rows.at(-1)[0].toArray();
}
function bake(parent){
 parent.updateMatrixWorld(true);const batches=new Map();
 for(const child of [...parent.children]){if(!child.isMesh)continue;const g=child.geometry.index?child.geometry.toNonIndexed():child.geometry.clone();g.applyMatrix4(child.matrixWorld);const key=child.material;if(!batches.has(key))batches.set(key,[[],[]]);const b=batches.get(key);b[0].push(...g.attributes.position.array);b[1].push(...g.attributes.normal.array);g.dispose();child.geometry.dispose();parent.remove(child);}
 for(const [mat,[p,n]] of batches){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));mesh(parent,g,mat);}
}
const tips=[];
for(let i=0;i<16;i++){
 const bird=new T.Group();body(bird);const wingPhase=(i+4)*TAU/16;wing(bird,-1,wingPhase);tips.push(wing(bird,1,wingPhase));bake(bird);
 const arm=new T.Group(), angle=-i*TAU/16;
 arm.position.set(radius*Math.sin(angle),0,radius*Math.cos(angle));arm.rotation.y=angle;ring.add(arm);
 arm.add(bird);bird.position.y=altitude;birds.push(bird);
 const mount=new T.Group(), bend=.085+.004*i;
 oval(mount,aged,V(0,.633,0),V(.17,.032,.122));
 oval(mount,polished,V(0,.655,0),V(.117,.022,.086));
 for(const k of [-1,1]) oval(mount,dark,V(k*.123,.651,0),V(.016,.01,.016));
 link(mount,V(0,.66,0),V(0,.79,0),.064,.045,aged);
 tube(mount,[V(0,.76,0),V(-bend,.99,0),V(-bend,1.22,0),V(.035,1.44,0),V(.035,1.578,0)],.020,polished);
 link(mount,V(-bend,1.17,0),V(.035,1.51,0),.009,.013,aged);
 bake(mount);arm.add(mount);structures.push(mount);
}
lathe(ring,[[0,.20],[4.56,.20],[4.71,.235],[4.79,.30],[4.81,.39],[4.8,.52],[4.76,.585],[4.69,.62],[0,.62]],wood);
for(const [r,y,h] of [[4.806,.389,.020],[4.789,.304,.015],[4.66,.623,.008],[3.95,.623,.009]]){
 if(y>.62){const m=mesh(ring,new T.RingGeometry(r-h,r,192),aged,0,y,0);m.rotation.x=-Math.PI/2;}else disk(ring,r,y+h,y,aged,160);}
for(let i=0;i<128;i++){const a=i*TAU/128;const m=mesh(ring,new T.BoxGeometry(.012,.004,i%8===0?.12:.048),polished,4.62*Math.sin(a),.624,4.62*Math.cos(a));m.rotation.y=a;}
lathe(scene,[[0,-.52],[3.65,-.52],[3.78,-.46],[3.81,-.32],[3.75,-.22],[3.58,-.16],[3.51,.10],[3.43,.17],[0,.17]],gunmetal);
disk(scene,3.765,-.34,-.37,aged);disk(scene,3.48,.207,.158,aged);
lathe(ring,[[0,.62],[.74,.62],[.75,.655],[.66,.70],[.50,.71],[.38,.79],[.23,.82],[.14,.91],[0,.92]],aged);
disk(ring,.48,.732,.704,polished);
function lettering(text,w,h,bg,fg,font){
 const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);ctx.font=font;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=fg;ctx.fillText(text,w/2,h/2);const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;return tx;
}
for(let i=0;i<16;i++){const a=-i*TAU/16;const label=lettering(String(i+1).padStart(2,'0'),120,72,'#393323','#ebcb8d','42px Georgia');const m=mesh(ring,new T.PlaneGeometry(.20,.12),new T.MeshStandardMaterial({map:label,roughness:.49,metalness:.27}),4.53*Math.sin(a),.628,4.53*Math.cos(a));m.rotation.order='YXZ';m.rotation.set(-Math.PI/2,a,0);}
const crankRadius=.63;
const crank=new T.Group();crank.position.set(3.75,.33,4.25);scene.add(crank);
link(scene,V(2.78,-.22,2.59),V(3.75,.33,4.25),.32,.23,gunmetal,36);
link(crank,V(),V(0,0,.18),.18,.15,aged,40);
const crankArm=new T.Group();crank.add(crankArm);
link(crankArm,V(0,0,.18),V(crankRadius,0,.18),.105,.085,polished,22);
link(crankArm,V(crankRadius,0,.18),V(crankRadius,0,.48),.06,.06,aged);
oval(crankArm,wood,V(crankRadius,0,.56),V(.112,.112,.265));
oval(crankArm,polished,V(crankRadius,0,.806),V(.052,.052,.025));

