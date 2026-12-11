'use strict';
// A gloved hand around the real knob. Local x runs from fingertips toward the wrist.
const hand=new T.Group();scene.add(hand);
const leather=new T.MeshStandardMaterial({color:0x352a25,side:T.DoubleSide,roughness:.67,metalness:.035});
const cuff=new T.MeshStandardMaterial({color:0x253537,side:T.DoubleSide,roughness:.91});
const stitch=new T.MeshStandardMaterial({color:0x796853,roughness:.84});
function padded(parent,points,material){
 const verts=[],ix=[],n=18;
 for(let j=0;j<points.length;j++){const [x,y,z,ry,rz]=points[j];
 for(let k=0;k<n;k++){const a=TAU*k/n;verts.push(x,y+ry*Math.cos(a),z+rz*Math.sin(a));
 if(j){const b=j*n+k,c=j*n+(k+1)%n;ix.push(b-n,c,b,b-n,c-n,c);}}}
 const m=indexed(parent,verts,ix,material);m.castShadow=true;return m;
}
function finger(parent,control,r,mat){
 const curve=new T.CatmullRomCurve3(control),points=curve.getPoints(20),frames=curve.computeFrenetFrames(20,false);
 const verts=[],ix=[],n=12;
 for(let j=0;j<points.length;j++){const u=j/20,rad=r*(1-.23*u)*Math.min(1,Math.sqrt(Math.max(.0001,(1-u)*7)));
 for(let k=0;k<n;k++){const a=TAU*k/n,p=points[j].clone().addScaledVector(frames.normals[j],rad*Math.cos(a)).addScaledVector(frames.binormals[j],rad*Math.sin(a));verts.push(...p.toArray());
 if(j){const b=j*n+k,c=j*n+(k+1)%n;ix.push(b-n,c,b,b-n,c-n,c);}}}
 return indexed(parent,verts,ix,mat);
}
padded(hand,[[.06,.08,.08,.075,.135],[.17,.085,.10,.170,.224],[.31,.07,.11,.203,.256],[.51,.018,.12,.166,.223],[.66,-.045,.14,.12,.16],[.73,-.074,.155,.13,.145]],leather);
for(let f=0;f<4;f++){
 const z=-.08+f*.115,dx=.028*f;
 finger(hand,[V(.25,.135,z),V(.07+dx,.18,z-.009),V(-.10+dx,.144,z-.022),V(-.145+dx,.042,z-.026),V(-.083+dx,-.063,z-.005)],.065-.003*f,leather);
 tube(hand,[V(.32,.23,z+.014),V(.19,.217,z+.003),V(.074+dx,.234,z-.007)],.004,stitch,9);
}
finger(hand,[V(.44,.008,.256),V(.32,-.03,.328),V(.19,-.048,.337),V(.075,-.031,.286),V(-.005,.014,.235)],.093,leather);
padded(hand,[[.57,-.045,.14,.157,.195],[.64,-.064,.15,.185,.217],[.76,-.10,.17,.178,.208],[.87,-.135,.19,.171,.194]],cuff);
padded(hand,[[.79,-.116,.17,.177,.202],[1.04,-.178,.22,.202,.24],[1.38,-.27,.28,.218,.268],[1.68,-.34,.34,.248,.273],[2.12,-.45,.42,.26,.29],[3.1,-.72,.56,.295,.33],[6.9,-1.62,1.10,.39,.45],[9.1,-2.16,1.45,.40,.48]],cuff);
tube(hand,[V(.72,.10,.18),V(.75,.053,.31),V(.75,-.063,.368),V(.73,-.18,.335)],.009,stitch,12);
function moveHand(t,turns){
 const enter=ease((t-14.05)/.95),leave=ease((t-18)/.77),reach=enter*(1-leave);
 hand.visible=reach>.001;if(!hand.visible)return;
 const a=turns*TAU,gap=1-reach;
 hand.position.set(crank.position.x+crankRadius*Math.cos(a)+gap*5.4,crank.position.y+crankRadius*Math.sin(a)-gap*2.35,crank.position.z+.56+gap*.65);
 hand.rotation.z=-.12*Math.sin(a)-.11*gap;hand.rotation.y=.07*Math.cos(a);
}
