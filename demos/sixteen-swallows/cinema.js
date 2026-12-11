'use strict';
// A single dolly path takes the lens from the hood to the moving bracket.
const originalFraming=framing;
const pairedView=cameraPose(V(.57,2.37,8.55),V(.30,1.65,5.65),40);
function bracketView(t){
 const angle=motor(t).turns*TAU-13*TAU/16;
 const radial=V(Math.sin(angle),0,Math.cos(angle)),tangent=V(Math.cos(angle),0,-Math.sin(angle));
 const bird=radial.clone().multiplyScalar(radius).add(V(0,altitude,0));
 return cameraPose(bird.clone().addScaledVector(radial,2.65).addScaledVector(tangent,.42).add(V(0,.89,0)),bird.clone().add(V(0,.04,0)),48);
}
framing=function(t){
 if(t>=4.64){originalFraming(t);return;}
 let shot=opening;
 if(t>.28&&t<.77)shot=mixShot(opening,pairedView,ease((t-.28)/.49));
 else if(t>=.77&&t<.96)shot=pairedView;
 else if(t>=.96&&t<1.60)shot=mixShot(pairedView,bracketView(t),ease((t-.96)/.64));
 else if(t>=1.60&&t<2.10)shot=bracketView(t);
 else if(t>=2.10&&t<3.12)shot=mixShot(bracketView(t),neighbours,ease((t-2.10)/.96));
 else if(t>=3.12)shot=mixShot(neighbours,flightShot(t),ease((t-3.12)/1.52));
 camera.layers.set(t<=.28?3:0);
 camera.position.copy(shot.eye);camera.lookAt(shot.aim);camera.fov=shot.fov;camera.far=800;
 camera.updateProjectionMatrix();camera.updateMatrixWorld();
};