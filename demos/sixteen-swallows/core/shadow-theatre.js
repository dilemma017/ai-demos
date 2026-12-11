'use strict';
// A single lantern projects sixteen rotating brass masks onto the plaster.
// Each mask is inverse-projected at a different depth, then fixed to the hub.
const wallZ=-7.45,lamp=V(-1.32,1.53,6.065),lockAngle=motor(15).turns*TAU;
const wallCenter=V(.85,5.80,wallZ), masks=[], shadowBuffers=[];
const wallMaterial=new T.ShaderMaterial({
 vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
 fragmentShader:`varying vec3 w;float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){
 vec2 uv=(w.xy-vec2(.85,5.80))/vec2(7.7,5.7);float rad=length(uv);float pool=(1.-smoothstep(.72,1.32,rad))*.72+exp(-1.9*rad*rad)*.28;
 float paper=hash(floor(w.xy*85.))-.5;float wash=.012*sin(w.x*2.7+w.y*1.6)+.007*cos(w.x*5.-w.y);
 vec3 c=mix(vec3(.045,.069,.074),vec3(.88,.735,.52),pool);c+=(paper*.021+wash)*(.25+.75*pool);gl_FragColor=vec4(c,1.);}`});
const shadowStage=new T.Scene();shadowStage.background=new T.Color(0xffffff);
const shadowCamera=new T.OrthographicCamera(-16,16,10,-10,.1,80);shadowCamera.position.set(0,5,12);shadowCamera.lookAt(0,5,wallZ);
const shadowTarget=new T.WebGLRenderTarget(1536,960,{samples:2,depthBuffer:false});
wallMaterial.uniforms={ink:{value:shadowTarget.texture}};
wallMaterial.fragmentShader='uniform sampler2D ink;'+wallMaterial.fragmentShader.replace('c+=(paper',`vec2 st=vec2(w.x/32.+.5,(w.y-5.)/20.+.5);float mask=1.;if(all(greaterThan(st,vec2(.001)))&&all(lessThan(st,vec2(.999)))){vec2 d=vec2(.00067,.00107);mask=texture2D(ink,st).r*.34;mask+=(texture2D(ink,st+d).r+texture2D(ink,st-d).r+texture2D(ink,st+vec2(d.x,-d.y)).r+texture2D(ink,st+vec2(-d.x,d.y)).r)*.165;}c=mix(vec3(.107,.117,.111)+pool*.052,c,mask+(1.-mask)*(1.-pool));c+=(paper`);
mesh(scene,new T.PlaneGeometry(80,35),wallMaterial,0,10,wallZ);
const outline=new T.Shape();
outline.moveTo(.072,.709);
outline.lineTo(.063,.604);outline.quadraticCurveTo(.113,.579,.112,.522);
outline.bezierCurveTo(.155,.47,.137,.34,.152,.29);
outline.bezierCurveTo(.32,.33,.57,.45,.72,.44);
outline.bezierCurveTo(.92,.40,1.19,.12,1.42,-.33);
outline.bezierCurveTo(1.13,-.12,.91,-.037,.70,-.012);
outline.bezierCurveTo(.535,.004,.334,-.032,.176,-.13);
outline.bezierCurveTo(.131,-.19,.126,-.28,.144,-.40);
outline.bezierCurveTo(.16,-.54,.236,-.77,.315,-.96);
outline.quadraticCurveTo(.133,-.84,.016,-.556);
outline.quadraticCurveTo(-.124,-.85,-.315,-.96);
outline.bezierCurveTo(-.232,-.72,-.13,-.48,-.131,-.34);
outline.quadraticCurveTo(-.122,-.18,-.18,-.13);
outline.bezierCurveTo(-.38,-.012,-.57,.013,-.71,-.012);
outline.bezierCurveTo(-.94,-.044,-1.18,-.17,-1.42,-.33);
outline.bezierCurveTo(-1.19,.128,-.92,.403,-.71,.44);
outline.bezierCurveTo(-.52,.47,-.28,.314,-.152,.29);
outline.bezierCurveTo(-.13,.37,-.157,.458,-.112,.522);
outline.quadraticCurveTo(-.10,.571,-.065,.597);outline.closePath();
const contour=outline.getPoints(12);contour.pop();
const faces=T.ShapeUtils.triangulateShape(contour,[]);
function cutPolygon(poly,bound,sign){
 const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=sign*(a.x-bound),db=sign*(b.x-bound);
 if(da>=0)out.push(a);if((da>=0)!==(db>=0))out.push(a.clone().lerp(b,da/(da-db)));}return out;
}
const shadowInk=new T.MeshBasicMaterial({color:0x000000,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
const yAxis=V(0,1,0),bank=-.27;
for(let i=0;i<16;i++){
 const lo=-1.47+i*3.0/16,hi=lo+3.0/16;
 const depth=-.02+2.20*((i*7)%16)/15;
 const k=(depth-lamp.z)/(wallZ-lamp.z);
 const vertices=[];
 function toLocal(p){const x=3.0*(Math.cos(bank)*p.x-Math.sin(bank)*p.y),y=3.0*(Math.sin(bank)*p.x+Math.cos(bank)*p.y);
 return lamp.clone().lerp(V(wallCenter.x+x,wallCenter.y+y,wallZ),k).applyAxisAngle(yAxis,-lockAngle);}
 for(const face of faces){
 let polygon=face.map(j=>{const p=contour[j];return new T.Vector2(p.x+.21*p.y+.24*p.y*p.y,p.y);});polygon=cutPolygon(polygon,lo,1);polygon=cutPolygon(polygon,hi,-1);
 for(let j=1;j<polygon.length-1;j++)for(const p of [polygon[0],polygon[j],polygon[j+1]])vertices.push(...toLocal(new T.Vector2(p.x-.21*p.y-.24*p.y*p.y,p.y)).toArray());
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.computeVertexNormals();g.computeBoundingBox();
 const vane=mesh(ring,g,i%3===0?aged:brass);vane.castShadow=true;masks.push(vane);
 const p=g.attributes.position;let idx=0;for(let j=1;j<p.count;j++)if(p.getY(j)<p.getY(idx))idx=j;const pin=V().fromBufferAttribute(p,idx);
 link(ring,V(pin.x,.64,pin.z),pin,.012,.009,aged,8);
 const foot=birds[i].parent.position, inner=V(pin.x,.638,pin.z);
 tube(ring,[V(foot.x,.632,foot.z),V(foot.x*.54+pin.x*.46,.634,foot.z*.54+pin.z*.46),inner],.010,aged,8);
 oval(ring,aged,inner,V(.064,.021,.064));
 const sg=new T.BufferGeometry(),pos=new T.Float32BufferAttribute(new Float32Array(vertices.length),3);pos.setUsage(T.DynamicDrawUsage);sg.setAttribute('position',pos);
 const shade=mesh(shadowStage,sg,shadowInk);shade.frustumCulled=false;shade.renderOrder=2;
 shadowBuffers.push({source:g.attributes.position,proj:pos});
}
let lastProjection=NaN;
function projectMasks(turns){
 if(turns===lastProjection)return;lastProjection=turns;const a=turns*TAU,cs=Math.cos(a),sn=Math.sin(a);
 for(const {source,proj} of shadowBuffers){for(let j=0;j<source.count;j++){
 const vx=source.getX(j),vz=source.getZ(j),x=cs*vx+sn*vz,z=-sn*vx+cs*vz,k=(wallZ-lamp.z)/(z-lamp.z);
 proj.setXYZ(j,lamp.x+(x-lamp.x)*k,lamp.y+(source.getY(j)-lamp.y)*k,wallZ+.012);
 }proj.needsUpdate=true;}
 const previous=renderer.getRenderTarget();renderer.setRenderTarget(shadowTarget);renderer.render(shadowStage,shadowCamera);renderer.setRenderTarget(previous);
}
// A compact projector sits on the stationary hood, outside the rotating envelope.
const fixedProjector=new T.Group();scene.add(fixedProjector);
const target=wallCenter.clone().sub(lamp).normalize();
const housing=lamp.clone().addScaledVector(target,-.32);
// A short lateral boss seats the barrel on the outer left wall of the stationary hood.
const saddle=lamp.clone().lerp(housing,.60);
link(fixedProjector,V(-1.14,saddle.y,saddle.z),saddle,.064,.068,aged,24);
link(fixedProjector,housing,lamp,.135,.153,gunmetal,48);
link(fixedProjector,lamp.clone().addScaledVector(target,-.024),lamp,.162,.162,polished,48);
link(fixedProjector,lamp,lamp.clone().addScaledVector(target,.009),.128,.128,new T.MeshBasicMaterial({color:0xffe6b0}),40);
function projectorClearance(){
 scene.updateMatrixWorld(true);
 let radiusMax=0,frontMin=Infinity;const p=V();
 function vertices(object,visit){object.traverse(o=>{if(!o.isMesh)return;const a=o.geometry.getAttribute('position');for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);visit(p);}});}
 vertices(ring,p=>{radiusMax=Math.max(radiusMax,Math.hypot(p.x,p.z));});
 vertices(fixedProjector,p=>{frontMin=Math.min(frontMin,p.z);});
 return {movingEnvelopeRadius:radiusMax,nearestProjectorZ:frontMin,minimumGap:frontMin-radiusMax};
}