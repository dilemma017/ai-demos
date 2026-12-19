function ramp(t,a,b){let q=cl((t-a)/(b-a));return (b-a)*q*q*(1-.5*q)+Math.max(t-b,0)}
function clock(t){return t-.78*(ramp(t,4.35,5.08)-ramp(t,6.43,7.44))}
const start=1.65,end=10.82,R=10.4,w=tau/(clock(end)-start);
function state(t){
let ct=clock(t),a=(ct-start)*w,theta=.36+Math.max(0,Math.min(tau,a));
let d=a<0?a*R-1.6*a*a:a>tau?(a-tau)*R+1.85*(a-tau)**2:0;
let p=V(R*cos(theta)-d*sin(theta),0,R*sin(theta)+d*cos(theta));
let drift=S(1.33,2.52,t)*(1-S(10.24,11.35,t));
let slip=drift*(.49+.073*sin(3.43*ct)+.085*gaussian(t,3.54,.56));
let yaw=-theta-pi/2-slip;
return {p,yaw,a,theta,slip,drift,ct}}
function gaussian(t,c,r){return Math.exp(-(((t-c)/r)**2))}
const up=V(0,1,0);
function atLocal(p,yaw,x,y,z){return V(x,y,z).applyAxisAngle(up,yaw).add(p)}
window.draw=function(t){
let st=state(t),{p,yaw,a,theta,slip,drift,ct}=st;
car.position.copy(p);car.rotation.y=yaw;
body.rotation.x=-.044*drift+.005*sin(ct*10);
body.rotation.z=-.035*gaussian(t,1.66,.35)+.022*gaussian(t,11.5,.4)+.003*sin(ct*14);
body.position.y=-.012*drift+.006*sin(ct*9.6);
for(let {x,s,wh,steer} of wheels){
steer.rotation.y=x>0?slip*.73-.17*gaussian(t,1.68,.22):0;
wh.rotation.z=-(ct-start)*R*w/.36*(x<0?1.27:1)-s*a*1.1;
}
let cam,aim,fov,roll=0;
const L=(...q)=>atLocal(p,yaw,...q);
if(t<1.65){
let q=t/1.65;
cam=L(3.14-4.9*q,.504-.211*sin(q*pi),-1.01-.99*q);
aim=L(2.15-4.2*q,.52-.1*sin(q*pi),-.68);
fov=47+4*q;roll=-.044;
}else if(t<4.95){
let q=(t-1.65)/3.3,k=S(0,1,q),ang=theta+1.46-2.16*k;
let dist=7.8+1.3*sin(q*pi);
cam=p.clone().add(V(dist*cos(ang),.68+.72*sin(pi*q)**2,dist*sin(ang)));
aim=L(.22,.38,0);fov=27+4*q;roll=-.056*sin(q*pi);
}else if(t<6.65){
let q=(t-4.95)/1.7;
cam=L(-.64-2.51*q,.196+.57*q,-2.14-.54*q);aim=L(-1.43,.42,-.917);fov=43;roll=.079;
}else if(t<11.65){
let q=S(6.65,10.43,t),ang=theta-.93+.55*q;
let dist=6.7+6*sin(pi*q);
cam=V((R+dist)*cos(ang)*(1-q),1.19+33.8*q+1.3*(t-6.65), (R+dist)*sin(ang)*(1-q));
aim=p.clone().multiplyScalar(1-S(.57,1,q));aim.y=.32*(1-q);fov=28+10*q+6.6*sin(pi*q);
}else{
let q=(t-11.65)/2.35;
cam=L(7.43-4.29*q,.75-.246*q,-4.24+3.23*q);
aim=L(.31+1.84*q,.46+.06*q,-.68*q);fov=28+19*q;roll=-.044*q;
}
camera.position.copy(cam);camera.up.set(0,1,0);
if(t>=6.65&&t<11.65)camera.up.set(0,1-S(6.65,9.95,t),-S(6.65,9.95,t));
camera.lookAt(aim);camera.rotateZ(roll);camera.fov=fov;camera.updateProjectionMatrix();camera.updateMatrixWorld();
U.T0.value=ct;U.arc.value=a;U.phase.value=t;U.focal.value=1/Math.tan(fov*pi/360);U.camRot.value.setFromMatrix4(camera.matrixWorld);
U.carPos.value.copy(p);U.carDir.value.set(cos(yaw),0,-sin(yaw));
U.hero.value=S(8.33,10.83,t)*(1-S(11.5,12.34,t));
U.shadowTime.value=S(8.31,10.68,t)*(1-S(11.48,12.22,t));
let proj=cam.clone().addScaledVector(U.sun.value,80).project(camera);
U.sunUV.value.set(.5+.5*proj.x,.5+.5*proj.y);U.flare.value=proj.z>1?0:1;
spray(t,st);
renderer.setClearColor(0,0);U.flip.value=-1;scene.scale.y=-1;renderer.setRenderTarget(reflected);renderer.clear();renderer.render(scene,camera);
U.flip.value=1;scene.scale.y=1;renderer.setRenderTarget(beauty);renderer.clear();renderer.render(bg,camera);renderer.render(scene,camera);
renderer.setRenderTarget(null);renderer.render(post,camera);
};
