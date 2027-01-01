// Performance timing in seconds, from the approved musical-events.json.
// onset, length, MIDI, attack, reply?, new stroke?. No sound is synthesized here.
const cues=[[0.06734,0.06708,67,1.045,0,1],
 [0.1553,0.0621,55,0.735,0,1],
 [0.24248,0.05934,55,0.818,0,1],
 [0.33148,0.05658,55,0.662,0,1],
 [0.4123,0.06084,74,1.159,0,1],
 [0.48887,0.06794,72,0.83,0,0],
 [0.56712,0.06622,70,0.721,0,0],
 [0.64665,0.07138,69,0.696,0,0],
 [0.72709,0.06396,67,1.035,0,1],
 [0.81053,0.0774,65,0.771,0,0],
 [0.90185,0.07826,63,0.729,0,0],
 [0.98812,0.08073,62,1.076,0,1],
 [1.4335,0.07099,60,0.861,1,1],
 [1.52619,0.08234,58,0.656,1,0],
 [1.62635,0.0799,57,0.565,1,0],
 [1.71697,0.09294,55,0.681,1,0],
 [1.82909,0.09613,54,0.707,1,1],
 [1.95524,0.11088,55,0.548,1,0],
 [2.08984,0.10925,57,0.531,1,0],
 [2.21879,0.13802,62,0.871,1,1],
 [2.41701,0.17525,54,0.676,1,1]]
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b)),mix=(a,b,t)=>a+(b-a)*t
const unit=(a,b,x)=>clamp((x-a)/(b-a)),smooth=x=>x*x*(3-2*x),ease=(a,b,x)=>smooth(unit(a,b,x))
const bell=(a,b,x)=>exp(-(((x-a)/b)**2))
function pathAt(keys,t,shape=.68){
 if(t<=keys[0][0])return keys[0][1]
 for(let j=1;j<keys.length;j++){
  const [a,u]=keys[j-1],[b,v]=keys[j]
  if(t<=b){let q=unit(a,b,t);return mix(u,v,mix(q,smooth(q),shape))}
 }
 return keys[keys.length-1][1]
}
const common=[[-.125,.36],[.062,.225],[.151,.393],[.24,.281],[.327,.398],[.408,.193],[.724,.438],[.985,.196],[1.079,.404]]
const answers=[[1.155,.422],[1.294,.381],[1.427,.194],[1.822,.483],[2.213,.162],[2.409,.424],[2.605,.205],[2.694,.187],[3.1,.182]]
const cuts=cues.map(([t,d,p,l,v,sep],i)=>{
 // Thumb position. The descending run crosses from A to D without a leap up the neck.
 const s=[2,1,1,1,3,3,3,3,2,2,2,2,2,2,2,2,2,2,2,3,2][i]
 const f=[0,3,3,3,0,1,2,3,0,1,2,3,0,2,3,2,3,2,0,2,3][i]
 const center=[.754,.779,.779,.779,.754,.765,.78,.781,.754,.764,.779,.781,.916,.919,.926,1.022,1.032,1.022,1.004,1.018,1.032][i]
 const stop=.391+.858*2**(-Math.max(0,p-[36,43,50,57][s])/12)
 return {t,d,p,l,v,sep,s,f,stop,center}
})
function action(t,reflection){
 const solo=t<=1.075||!reflection
 const u=solo?Math.min(t,1.076):t
 const notes=solo?cuts.slice(0,12):cuts
 let at=notes[0],n=0
 for(const [i,note] of notes.entries())if(note.t<=u+.007){at=note;n=i}
 function bowTime(fn,cap=.052,anticipate=.012){
  let x=fn(notes[0])
  for(let i=1;i<notes.length;i++){
   let c=notes[i],prev=notes[i-1],len=Math.min(cap,(c.t-prev.t)*.53)
   x=mix(x,fn(c),ease(c.t-len-anticipate,c.t+len-anticipate,u))
  }return x
 }
 let string=bowTime(x=>x.s,.039,.009),stop=bowTime(x=>x.center,.064,.009)
 let fingers=[0,1,2,3].map(j=>bowTime(x=>+(j===x.f),.032,.003))
 let travel=pathAt(reflection?common.concat(answers):common,t,.37)
 // A held fermata, with a fast release and a small inertial recoil.
 let lift=reflection?0:ease(1.068,1.354,t),rest=reflection?ease(2.58,2.794,t):0
 let ask=reflection?0:ease(1.492,1.864,t),answer=reflection?ease(2.556,2.838,t):0
 let opening=1-ease(.96,1.129,t),surge=reflection?ease(1.18,1.443,t)*(1-ease(2.45,2.78,t)):0
 let weight=opening*(.9*bell(.14,.155,t)-.94*bell(.403,.11,t)+bell(.72,.175,t)-.7*bell(.969,.142,t))
 let body=surge*(.98*sin((t-1.55)*7.65)-.51*bell(2.451,.095,t))
 let arch=bell(1.102,.074,t),recoil=bell(1.281,.073,t)*lift
 let effect=0,accent=0
 for(const c of notes){
  if(t<c.t-.014)continue
  let k=Math.max(0,t-c.t)
  effect+=c.l*exp(-k/(c.sep?.082:.057));accent+=c.l*exp(-k/.028)
 }
 effect+=.66*exp(-Math.max(0,t)/.046)
 return {at,n,string,stop,fingers,travel,lift,rest,ask,answer,opening,surge,weight,body,arch,recoil,effect,accent}
}
function pose(t,reflection){
 const a=action(t,reflection)
 const {at,n,string,stop,fingers,travel,lift,rest,ask,answer,opening,surge,weight,body,arch,recoil,effect,accent}=a
 const breathe=sin(4.5*t+.6),react=reflection?0:bell(1.517,.116,t),both=ask+answer
 const pull=reflection?0:bell(1.242,.151,t),anticipation=reflection?bell(2.516,.109,t):0,catchLight=reflection?bell(2.833,.079,t):0
 // Anchor the end pin; the body moves around its base, not around the bridge.
 cello.rotation.set(-.303+.018*weight+.015*body+.008*both,-.115+.014*weight-.013*body,-.163+.032*weight+.025*body-.012*both)
 cello.position.copy(V(-.096,0,.62)).sub(V(0,-.183,0).applyQuaternion(cello.quaternion))
 torso.rotation.order='YXZ'
 torso.rotation.set(.065+.087*weight+.081*body-.075*pull+.026*arch+.154*ask+.164*answer+.005*breathe,
   -.056-.099*weight-.11*body-.05*pull-.082*ask+.049*answer,
   .06+.107*weight+.128*body+.048*pull+.085*ask+.045*answer)
 head.rotation.order='YXZ'
 head.rotation.set(.226+.114*weight+.135*body+.061*sin(t*19)*opening+.05*sin(16*t)*surge-.152*pull-.188*react+.523*ask+.754*answer+.018*breathe-.137*anticipation+.082*catchLight,
   -.153+.152*weight-.12*body-.078*pull-.083*react+.292*ask+.347*answer-.148*anticipation,
   .074+.093*sin(9*t+.8)*opening+.137*body-.107*pull-.205*react+.294*ask-.355*answer+.08*anticipation)
 // The hair makes a tangent with the active course; lift the whole bow at the end of the run.
 const bY=.474+.009*sin(t*9.4)*opening+.015*body+.004*weight
 contact.position.copy(course(string,bY))
 contact.position.z+=.002
 const angle=(string-1.5)*.268
 const liftZ=.022*rest
 bow.rotation.order='YXZ'
 bow.rotation.set(.105*lift,angle-.325*lift+.035*rest,.013+.029*weight-.032*body+1.99*lift+.057*recoil+.164*rest)
 const playing=bow.quaternion.clone()
 if(lift>0)playing.setFromEuler(new T.Euler(0,angle,.013,'YXZ'))
 const base=contact.position.clone().add(V(-travel,0,0).applyQuaternion(playing))
 base.x-=.014*rest;base.y+=.065*rest;base.z+=liftZ
 if(lift>0){
  const goal=V(-.505-.016*recoil,.901+.016*recoil,.426-.015*recoil)
  const local=cello.worldToLocal(goal).sub(V(-.042,0,.015).applyQuaternion(bow.quaternion))
  const wave=sin(PI*lift)
  base.lerp(local,lift).add(V(-.033*wave,-.001*wave,.034*wave))
 }
 bow.position.copy(base)
 for(const [i,{tube,r,src}] of strings.entries()){
  const pos=tube.geometry.attributes.position,f=2**((at.p-69)/12)*440
  const on=(i===at.s?1:.042)*Math.min(1.14,effect),node=.391+.858*2**(-(at.p-[36,43,50,57][at.s])/12)
  const k=sin(TAU*f*(t-at.t)+.38)
  for(let j=0;j<pos.count;j++){
   const y=.820+src[3*j+1],p=course(i,y),u=clamp((p.y-.391)/(node-.391))
   const shift=.00142*on*sin(PI*u)*(.81*k+.23*sin(PI*3*u+f*t*.27))
   pos.setXYZ(j,p.x+src[3*j]+shift,p.y,p.z+src[3*j+2]-shift*.31)
  }
  pos.needsUpdate=true
 }
 for(const arm of limbs){
  const left=arm.s===1,h=arm.hand
  if(left){
   const local=course(string,stop)
   h.position.copy(local).add(V(.067,0,.046+.0018*sin(33*t)*(opening+surge)))
   h.quaternion.copy(cello.quaternion);h.rotateZ(1.52+.063*weight-.068*body);h.rotateY(.093)
   h.position.applyQuaternion(cello.quaternion).add(cello.position)
   arm.fingers.forEach((f,j)=>{
    const press=fingers[j]
    const end=V(0,.061-abs(j-1.3)*.008,-.041),nominal=end.length()
    const base=V(f.position.x,f.position.y,f.position.z)
    const tone=course(at.s,at.stop)
    tone.z+=.0062
    const desired=tone.applyQuaternion(cello.quaternion).add(cello.position).sub(h.position)
       .applyQuaternion(h.quaternion.clone().invert()).sub(base)
    const curl=new T.Quaternion().setFromEuler(new T.Euler(.32+.028*sin(21*t+j),0,.068*(1.5-j)))
    let dst=end.clone().applyQuaternion(curl)
    if(j===at.f)dst.lerp(desired,press)
    f.scale.set(1,clamp(dst.length()/nominal,.91,1.08),clamp(dst.length()/nominal,.91,1.08))
    f.quaternion.setFromUnitVectors(end.normalize(),dst.normalize())
   })
  }else{
   h.position.copy(V(-.028,.046,.054).applyQuaternion(bow.quaternion).add(bow.position).applyQuaternion(cello.quaternion).add(cello.position))
   h.quaternion.copy(cello.quaternion).multiply(bow.quaternion)
   h.rotateZ(PI-.16+.15*(travel-.26)-.17*lift)
   arm.fingers.forEach((f,j)=>{f.rotation.x=-.257+.041*j+.05*sin(9*t+j)*(opening+surge);f.rotation.z=.051*(j-1)})
  }
  let A=arm.shoulder.getWorldPosition(V()),B=V(0,-.047,.001).applyQuaternion(h.quaternion).add(h.position)
  const axis=B.clone().sub(A),len=axis.length();axis.normalize()
  let pole=left?V(1,-.855,.17):V(-1,-1.16+.247*body-.17*lift,-.21)
  pole.addScaledVector(axis,-axis.dot(pole)).normalize()
  const bone=left?.348:.408
  if(len>bone*2+.0001)throw Error('Arm reach at '+t+': '+len)
  let E=V().lerpVectors(A,B,.5).addScaledVector(pole,sqrt(Math.max(0,bone*bone-(len*.5)**2)))
  arm.elbow.position.copy(E);arm.wrist.position.copy(B)
  place(arm.upper,A,E);place(arm.lower,E,B)
 }
 actor.updateMatrixWorld(true)
 return a
}
