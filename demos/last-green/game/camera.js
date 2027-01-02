/* Framing is derived from the physical lie. Camera angles never affect the simulation. */
(function(G){
'use strict';
const {mix,smooth,clamp,FLAG,TEE,BALL,range}=G;
const {sin,cos,hypot,atan2,max,min}=Math;
function placeCamera(cam,c,s,b){
  const narrow=clamp((1.15-cam.aspect)/.65);
  const a=c.stroke?c.stroke.aim:s.aim;
  const age=c.stroke?c.age:0, leave=smooth(0,.52,age);
  let launch=smooth(0,1.9,age),remaining=FLAG-b.z;
  const dist=range(b.x,b.z),high=max(b.y-2.45,0);
  let fall=smooth(1.7,6.1,age);
  const near=1-smooth(2,27,high), settled=c.landing?smooth(0,1.9,c.time-c.landing.time):0;
  let bearing=atan2(-b.x,max(remaining,7));
  let yaw=mix(a,bearing*.58,smooth(.1,2.4,age)*(1-near));
  let pitch=mix(.35,.168+.59*smooth(.20,4.50,age)+.12*smooth(4.55,6.3,age),leave);
  let fov=mix(56,53,leave)+narrow*4;
  let az=yaw+mix(.012,.138,leave)+.078*launch;
  let tilt=mix(.637,pitch+.103+.045*fall,leave), radius=mix(.74,1.24+launch*.14,leave);
  const missed=!c.landing && dist>12;
  const water=c.left||c.state==='water'||missed&&high<3;
  const edge=smooth(7,11.8,dist);
  const ledge=c.landing?smooth(9.3,11.94,dist)*smooth(.13,2.1,c.time-c.landing.time):0;
  
  let landAngle=mix(.305,.65,settled);
  if(c.state!=='rest')cam.restAngle=undefined;
  const escapeYaw=Math.atan2(-b.x,FLAG-b.z);
  // Start the orbit early on an outside approach. The estimate only moves the lens.
  const approach=c.stroke&&!c.landing&&!c.finish&&b.vy<0;
  const ahead=approach?min(1.7,(Math.sqrt(b.vy*b.vy+17*high)+b.vy)/8.5):0;
  const px=b.x+ahead*b.vx,pz=b.z+ahead*b.vz*(1-.042*ahead);
  const pred=range(px,pz);
  const orbit=smooth(4.65,6.51,age)*smooth(4.4,9.3,pred);
  let edgeAngle=atan2(-px,FLAG-pz);
  const timeStep=Math.max(0,c.time-(cam.orbitTime??c.time));
  if(!c.stroke||age<4.55||cam.turn===undefined)cam.turn=landAngle;
  const desired=landAngle+orbit*atan2(sin(edgeAngle-landAngle),cos(edgeAngle-landAngle));
  const deltaAngle=atan2(sin(desired-cam.turn),cos(desired-cam.turn));
  cam.turn+=clamp(deltaAngle,-timeStep*2.18,timeStep*2.18);
  cam.orbitTime=c.time;
  landAngle=cam.turn+ledge*1.29;
  const last=c.finish!==null?smooth(0,1.42,c.time-c.finish):0;
  const focus=settled*(1-smooth(.36,2.5,dist));
  let behind=2.22+.66*narrow-(1.42-.09*narrow)*focus-.23*settled+.37*edge+.37*ledge;
  const inSea=water?.25*(1-smooth(.14,2.25,b.y))+.75*smooth(0,.37,c.state==='water'?c.time-c.finish:0):0;
  let landPitch=.374+(.16-.18*edge)*(1-settled)+.064*focus+.18*inSea+.24*ledge*smooth(.0,1.8,2.42-b.y);
  let landYaw=landAngle-.135*(1-focus);
  // Damped, low approach toward the rim, then an eye-level read of the break.
  let angDelta=atan2(sin(landAngle-az),cos(landAngle-az));
  const blend=smooth(4.,6.19,age)*leave;
  az+=blend*angDelta;
  yaw+=blend*atan2(sin(landYaw-yaw),cos(landYaw-yaw));
  tilt=mix(tilt,landPitch,near*leave);
  pitch=mix(pitch,landPitch-.086,near*leave);
  radius=mix(radius,behind,near*leave);
  fov=mix(fov,49+narrow*6-6*focus+4*edge,near*leave);
  let weight=focus*(.26+.2*last)*(1-.66*narrow);
  if(c.state==='rest'){
    // Finish broadside so both the cup and a long miss remain in view.
    if(cam.restAngle===undefined){
      const delta=escapeYaw+Math.PI*.5-az;
      const turn=.5*atan2(sin(2*delta),cos(2*delta));
      cam.restAngle=az+turn;
    }
    az+=last*atan2(sin(cam.restAngle-az),cos(cam.restAngle-az));
    yaw+=last*atan2(sin(cam.restAngle-yaw),cos(cam.restAngle-yaw));
    weight=mix(weight,.5,last);
    radius=mix(radius,max(.58,.44+1.41*dist/min(cam.aspect,1.72)),last);
    pitch=mix(pitch,.29+.35*smooth(.35,5,dist),last);
    tilt=mix(tilt,pitch,last);
  }
  let x=b.x*(1-weight),z=mix(b.z,FLAG,weight),y=b.y;
  if(c.state==='hole')y=mix(y,G.height(0,FLAG)+.015,last);
  if(c.state==='water')y=mix(y,.17,last);
  const horiz=radius*cos(tilt);
  cam.position.set(x-sin(az)*horiz,y+radius*sin(tilt),-z+cos(az)*horiz);
  cam.rotation.order='YXZ';cam.rotation.set(-pitch,-yaw,0);
  cam.fov=fov;cam.updateProjectionMatrix();cam.updateMatrixWorld();
}
G.placeCamera=placeCamera;
})(Green);
