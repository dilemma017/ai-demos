'use strict';
const eye=V(-.42,1.65,7.675),sight=V(-.42,1.65,6.664);
function cameraPose(eye,aim,fov){return {eye,aim,fov};}
function mixShot(a,b,u){return cameraPose(a.eye.clone().lerp(b.eye,u),a.aim.clone().lerp(b.aim,u),a.fov+(b.fov-a.fov)*u);}
const opening=cameraPose(eye,sight,36);
const rimShot=cameraPose(V(.45,2.38,8.75),V(-.20,1.68,5.25),37);
const neighbours=cameraPose(V(2.40,2.40,7.96),V(.90,1.45,3.8),42);
const wideShadow=cameraPose(V(1.7,3.30,13.2),V(.00,2.58,-1.65),43);
const shadowAndHand=cameraPose(V(2.30,3.98,14.55),V(.27,2.02,-1.85),42);
const returnShot=cameraPose(V(1.62,2.63,9.37),V(-.15,1.72,5.14),38);
const featherIndex=Math.round(motor(6.23).turns*16)%16;
function flightShot(t){
 const a=motor(t).turns*TAU-featherIndex*TAU/16,radial=V(Math.sin(a),0,Math.cos(a)),tangent=V(Math.cos(a),0,-Math.sin(a));
 const bird=radial.clone().multiplyScalar(radius).add(V(0,altitude,0));
 const position=bird.clone().add(V(.27,.59,.56)).addScaledVector(radial,1.06).addScaledVector(tangent,1.15);
 return cameraPose(position,bird.clone().addScaledVector(tangent,.17).add(V(0,.15,0)),48);
}
function framing(t){
 let shot;
 if(t<=2.25)shot=opening;
 else if(t<3.65)shot=mixShot(opening,rimShot,ease((t-2.25)/1.40));
 else if(t<4.64)shot=mixShot(rimShot,flightShot(t),ease((t-3.65)/.99));
 else if(t<7.38)shot=flightShot(t);
 else if(t<8.75)shot=mixShot(flightShot(t),neighbours,ease((t-7.38)/1.37));
 else if(t<11.15)shot=mixShot(neighbours,wideShadow,ease((t-8.75)/2.40));
 else if(t<13.35)shot=mixShot(wideShadow,shadowAndHand,ease((t-11.15)/2.20));
 else if(t<=18.05)shot=shadowAndHand;
 else if(t<19.68)shot=mixShot(shadowAndHand,returnShot,ease((t-18.05)/1.63));
 else if(t<20.85)shot=mixShot(returnShot,opening,ease((t-19.68)/1.17));
 else shot=opening;
 camera.layers.set(t<=2.25||t>=20.85?3:0);
 camera.position.copy(shot.eye);camera.lookAt(shot.aim);camera.fov=shot.fov;camera.far=800;
 camera.updateProjectionMatrix();camera.updateMatrixWorld();
}
