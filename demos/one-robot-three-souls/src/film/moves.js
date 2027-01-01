// The film uses the approved performance timestamps. All positions are in metres.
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
const windowAt=(a,b,c,d,t)=>ease(a,b,t)*(1-ease(c,d,t))
const openPitch=[36,43,50,57]
function playerId(e){
 return e.part==='violet'?1:['red','flicker'].includes(e.part)?-1:0
}
// Position changes favour staying near the neighbour notes. Play repeated
// octaves on adjacent strings, and take scalar runs in groups on one bow.
function assign(p){
 const notes=SCORE.filter(e=>playerId(e)===p.id)
 const keys=[],strokes=[]
 // Dynamic fingering across the phrase. Penalise a large shift on two short
 // notes much more strongly than during a breath, so both hands can prepare.
 let rows=[]
 for(let i=0;i<notes.length;i++){
  const n=notes[i],prev=notes[i-1],row=[]
  const lag=i?clamp(n.t-prev.t,.073,.48):.42
  for(let k=0;k<4;k++){
   let semis=n.p-openPitch[k];if(semis<0)continue
   const y=.391+.858*2**(-semis/12)
   for(let finger=0;finger<4;finger++){
    const center=semis===0?.81+.075*finger:y-(finger-1.5)*.021
    let fit=.32*abs(center-.906)+.53*abs(center-clamp(center,.728,1.116))+.013*abs(finger-1.41)
    if(semis===0)fit+=.105
    if(semis>17)fit+=.015*(semis-17)**2
    if(n.art==='pluck'&&semis>=16)fit+=.15
    const plan={s:k,f:finger,stop:y,center,open:semis===0}
    let best=i?Infinity:0,parent
    if(i)for(const alt of rows[i-1]){
     const a=alt.plan
     const dy=Math.abs(a.center-center),dk=Math.abs(a.s-k)
     let cost=alt.score+(.056*dk*dk+3.44*dy*dy+.48*dy)*(.123/lag)
     if(n.p===prev.p&&lag<.15&&(k!==a.s||finger!==a.f))cost+=.314
     if(n.p!==prev.p&&finger===a.f&&!plan.open&&!a.open&&dk===0)cost+=.045
     if(cost<best){best=cost;parent=alt}
    }
    row.push({plan,score:best+fit,parent})
   }
  }
  rows.push(row)
 }
 let ptr=rows.at(-1).sort((a,b)=>a.score-b.score)[0]
 for(let i=notes.length-1;i>=0;i--){Object.assign(notes[i],ptr.plan);ptr=ptr.parent}
 let dir=1,current=-1
 for(const [i,n] of notes.entries()){
  const prev=notes[i-1]
  const scalar=(n.t>=7.0&&n.t<7.98||n.t>=9&&n.t<11.29||n.t>=30.97&&n.t<31.96||n.t>=32.34&&n.t<33.53||n.t>=51.83&&n.t<52.74&&p.id<0||n.t>=52.75&&n.t<53.67&&!p.id)
  const separate=(!scalar||!strokes.length||!strokes.at(-1).scalar||strokes.at(-1).count===4||n.t-prev.t>.18)
  if(separate){
   current++
   if(n.t>=54.28)dir=1
   strokes.push({t:n.t,end:n.t+n.d,count:1,scalar,dir,l:n.l,n})
   dir=-dir
  }else{
   let s=strokes.at(-1);s.end=n.t+n.d;s.count++
  }
  n.bow=current
 }
 // Impulses take up slightly more hair than repeated tremolo strokes.
 for(let [i,b] of strokes.entries()){
  let prev=strokes[i-1],next=strokes[i+1]
  const wide=b.end-b.t>.35||b.count>1, loud=b.l>.96
  let amp=wide?.186:loud?.121:b.n.d>.12?.116:.065
  let mid=b.t>=54.28?.27:wide?.288:.276
  if(b.n.s===3)amp*=b.t>=54.28?.637:.73
  let start=b.dir>0?mid-amp:mid+amp,end=b.dir>0?mid+amp:mid-amp
  if(!prev||b.t-prev.end>.12)keys.push([b.t-.006,start])
  let time=Math.min(b.end+.013,(next?.t??100)-.006)
  keys.push([time,end])
 }
 p.notes=notes;p.strokes=strokes;p.moves=keys
}
players.forEach(assign)
function action(t,p){
 const {id,notes,moves}=p
 let k=0
 while(k+1<notes.length&&notes[k+1].t<=t+.005)k++
 let at=notes[k]
 function shift(fn,cap=.05,early=.013){
  const first=Math.max(k-1,0),last=Math.min(k+1,notes.length-1)
  let x=fn(notes[first])
  for(let j=first+1;j<=last;j++){
   const note=notes[j],prev=notes[j-1]
   const dur=note.t-prev.t,leap=abs(note.center-prev.center)>.135||abs(note.s-prev.s)>=2,len=Math.min(cap*(dur>.4?3.76:leap?2.45:1.75),dur*(leap?.895:.70))
   const start=note.t-len-.004
   x=mix(x,fn(note),ease(start,note.t-.004,t))
  }
  return x
 }
 let string=shift(n=>n.s,.038,.023),stop=shift(n=>n.center,.048,.019)
 const change=notes[k+1],moving=change?ease(.003,Math.min(.066,(change.t-at.t)*.57),change.t-t):1
 let finger=[0,1,2,3].map(i=>shift(n=>+(!n.open&&n.f===i),.038)*(.98-.53*sin(PI*moving)))
 let life=0,accent=0,effect=0,pluck=0
 for(let j=Math.max(k-12,0);j<=Math.min(k+2,notes.length-1);j++){
  const n=notes[j],q=t-n.t,r=n.art==='pluck',s=envelope(q,n.d)
  effect+=n.l*(.72*exp(-Math.max(0,q)/(r?.097:.072))*ease(-.02,.002,q)+.39*s)
  accent+=n.l*bell(n.t+.014,.032,t)
  life=Math.max(life,s,ease(-.15,.016,q)*(1-ease(n.d,n.d+.18,q)))
  if(r){const u=q>0?q/.036:q/.027;pluck+=n.l*(q>0?.89:.34)*u*exp(.5*(1-u*u))}
 }
 const age=t-at.t
 const rest=1-clamp(life)
 const vib=.0039*sin(TAU*(5.17*age+.113*sin(t*4)))*ease(.092,.255,age)*(1-rest)*(at.d>.29&&!at.open&&at.art!=='pluck'?1:0)
 stop+=vib
 const travel=pathAt(moves,t,at.d<.14?.53:.23)
 const pizz=id===1?1-ease(53.966,54.29,t):id<0?0:windowAt(20.441,21.027,29.724,30.442,t)
 return {at,k,t,string,stop,finger,travel,rest,life,accent,effect,pluck,vib,pizz}
}
function envelope(q,d){return ease(-.023,.008,q)*(1-ease(d*.82,d+.03,q))}
function posture(t,p,a){
 let {id}=p,{life,pizz,at,accent,travel,pluck}=a
 const hot=(id<0?1:!id?(1-ease(11.45,12.5,t))+windowAt(51.5,52.85,54.3,55.55,t):0)
 const swan=(id===0?windowAt(11.47,12.85,20.44,21.08,t)+windowAt(31.58,32.02,33.9,34.49,t)+windowAt(37.8,38.67,46.6,47.51,t):0)
 const breathing=sin(t*3.1+id*.375)
 const count=t<7?(t-3.00)*(1.371+.028*(t-3)):t<12?(t-7.045)*1.507:t<30?(t-21.043)*1.78:t<38?(t-30.075)*1.51:(t-42.49)*1.62
 const beat=TAU*count
 const tap=Math.pow(.5+.5*cos(beat+.657),3),jaunty=pizz*life
 const slow=sin((t-11.98)*2.46+id)
 const sway=hot*(.7*sin(beat*.5+.51)+.26*sin(beat-.35))*(.32+.72*life)
 let charge=hot*(.66*sin(beat+.91)+.47*sin(beat*.5-.8))*(.24+.74*life)
 const leap=bell(7.044,.164,t)+bell(9.019,.134,t)+bell(11.42,.155,t)
 const hold=bell(11.755,.147,t)
 const follow=windowAt(24.58,24.99,25.32,25.78,t)
 const listen=id?0:windowAt(29.76,30.175,31.72,32.1,t)*-.73+windowAt(33.78,34.22,35.88,36.03,t)*.77
   -.61*bell(36.232,.189,t)+.59*bell(37.191,.185,t)-.447*bell(37.664,.133,t)
   +.58*bell(42.89,.486,t)-.67*bell(44.75,.44,t)-.53*bell(52.227,.438,t)
 const hush=windowAt(47.29,47.67,47.781,48.09,t)
 const lift=windowAt(47.732,48.075,48.209,48.76,t)
 const wind=windowAt(53.923,54.243,54.325,54.64,t)
 const chord=windowAt(54.27,54.67,55.24,56.15,t)
 const gather=windowAt(55.16,55.779,56.18,56.65,t)
 const thanks=ease(56.48,57.36,t)
 const wait=windowAt(37.41,37.78,38.06,38.54,t)
 const w=1-ease(55.2,56.34,t)
 const open=w*life*(travel-.27)*4.3
 const lean=w*(.053*charge+.056*leap-.081*hold+.042*slow*swan-.04*open+.063*jaunty*tap+.031*hush-.089*lift+.085*wind-.067*chord)
 const rock=w*(.091*sway+.073*sin(beat*.5)*jaunty+.071*cos(t*1.57)*swan+.043*open)
 const atX=.083+lean+.009*breathing+.055*swan-.059*gather+.445*thanks
 const atY=-.055-.084*sway+.063*slow*swan+.077*jaunty*sin(beat*.5)+.22*listen-.068*open
 const atZ=.074+.075*Math.tanh((rock-.027*swan-.044*listen)/.096)+.172*thanks
 const headX=.169+.09*charge+.064*leap+.067*hot*accent+.149*swan+.122*slow*swan+.018*breathing+.183*jaunty*tap-.363*follow+.195*wait+.255*hush-.482*lift+.114*wind-.242*chord-.127*gather+.539*thanks
 const headY=-.151+.135*sway+.068*swan*sin(1.81*t)+.112*jaunty*cos(.5*beat)+.694*listen-.51*follow+.113*thanks
 const headZ=.091+.121*sway-.147*swan+.074*cos(1.96*t)*swan+.181*jaunty*sin(.5*beat+.914)+.2*bell(21.291,.167,t)-.192*follow-.201*listen-.11*lift-.112*thanks
 return {hot,thanks,slow,tap,swan,jaunty,beat,hold,charge,lean,rock,sway,lift,wind,chord,gather,wait,atX,atY,atZ,headX,headY,headZ}
}

function pose(t,p,kinematicsOnly=false){
 const {id,stage,actor,torso,head,cello,bow,strings,limbs,contact,course,shoes,gears,place}=p
 const a=action(t,p),b=posture(t,p,a)
 const {at,k,string,stop,finger,travel,rest,life,effect,accent,vib,pizz,pluck}=a
 const {swan,jaunty,beat,hot,charge,rock,lean,sway,chord,gather,thanks,wait}=b
 p.a=a;p.b=b
 // The ferrule never slides, even as the cello leans towards its player's heart.
 cello.rotation.set(-.303+.069*lean-.026*swan+.015*charge+.064*thanks,
  -.115-.157*rock+.017*sway-.047*thanks,
  -.185+.018*sway+.016*swan+.017*jaunty*cos(.5*beat)-.03*thanks)
 cello.position.copy(V(-.096,0,.62)).sub(V(0,-.183,0).applyQuaternion(cello.quaternion))
 torso.rotation.order='YXZ';torso.rotation.set(b.atX,b.atY,b.atZ)
 head.rotation.order='YXZ';head.rotation.set(b.headX,b.headY,b.headZ)
 for(let [i,shoe] of shoes.entries()){
  const toe=Math.pow(.5-.5*cos(beat+.71+i*PI),1.2)*jaunty*(i?.53:1)
  shoe.rotation.x=-toe*.253;shoe.position.y=.091+.017*toe
 }
 for(let [i,g] of gears.entries())g.rotation.z=(i?-1:1)*(.78*t+1.6*rock+1.35*b.headX)
 // Bow hair follows the arched bridge. During pizzicato the frog is cradled
 // below the palm and the free index fingertip releases the vibrating string.
 const bY=.474+.009*sin(t*9.4)*hot+.009*lean+.011*swan
 const pickY=.596+.008*sin(beat*.5+.52)
 contact.position.copy(course(string,mix(bY,pickY,pizz)));contact.position.z+=.002
 const angle=(string-1.5)*.268
 const z=.012+.027*charge-.021*swan+.04*rock
 const release=ease(55.232,56.218,t)
 const breath=!id?windowAt(30.446,30.871,31.617,31.98,t)+windowAt(33.948,34.294,36.144,36.469,t)+windowAt(37.458,37.821,37.868,38.126,t):0
 const bowing=new T.Quaternion().setFromEuler(new T.Euler(0,angle,z,'YXZ'))
 const frog=course(string,bY).add(V(0,0,.002)).add(V(-travel,0,0).applyQuaternion(bowing))
 const resting=clamp(rest-.87*release)
 frog.add(V((.019+.21*(travel-.26))*resting,.072*resting,.027*resting))
 const target=V(-.562-.014*cos(t*3.1),.573+.063*gather,.212)
 frog.lerp(target,release).lerp(V(-.491,.651+.011*sin(4*t),.211),breath)
 const pick=course(string,pickY).add(V(-.016*pluck,.018*pluck,.006+.027*clamp(pluck)+.048*rest))
 const qPick=new T.Quaternion().setFromEuler(new T.Euler(.016,-.11+.072*pluck,-1.411-.063*pluck,'YXZ'))
 const tip=V(-.0315,.019,.004).add(V(0,.0506*1.268,-.041).applyAxisAngle(V(1,0,0),-.051+.47*pluck))
 const palm=pick.clone().sub(tip.applyQuaternion(qPick))
 const stow=new T.Quaternion().setFromEuler(new T.Euler(.01,-.245,-2.712-.091*pluck+.045*sin(t*3.1),'YXZ'))
 const joint=palm.clone().add(V(.026,-.027,-.013)).sub(V(-.041,0,.012).applyQuaternion(stow))
 const arc=sin(PI*pizz)
 bow.position.copy(frog).lerp(joint,pizz).add(V(-.115*arc,-.015*arc,.122*arc))
 bow.quaternion.copy(bowing).slerp(stow,pizz)
 if(pizz<1){
  bow.rotateZ((.086*resting+.017*wait)*(1-pizz))
  bow.rotateY(-.114*resting*(1-pizz))
  bow.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(.11,.014,1.951+.057*sin(t*4),'YXZ')),breath)
  bow.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(-.063,.047,-1.421-.049*thanks,'YXZ')),release)
 }
 if(!kinematicsOnly){
  for(const [i,{tube,r,src}] of strings.entries()){
   const pos=tube.geometry.attributes.position,f=2**((at.p-69)/12)*440
   const on=(i===at.s?1:.042)*Math.min(1.14,effect),node=at.stop
   const phase=sin(TAU*f*(t-at.t)+.38)
   for(let j=0;j<pos.count;j++){
    const y=.820+src[3*j+1],u=clamp((y-.391)/(node-.391))
    const shift=(.00143+.00247*pizz)*on*sin(PI*u)*(.81*phase+.23*sin(PI*3*u+f*t*.27))
    const x=(i-1.5),v=(y-.391)/.858
    pos.setXYZ(j,x*(.021-.012*v)+src[3*j]+shift,y,(.183-.003*x*x)*(1-v)+.055*v+src[3*j+2]-shift*.31)
   }
   pos.needsUpdate=true
  }
 }
 p.reach=[];p.press=0
 for(const arm of limbs){
  const left=arm.s===1,h=arm.hand
  arm.shoulder.position.y=.462+(left?.018:-.014)*sin(beat-.15)*jaunty-.014*swan+(left?-.011:.019)*charge
  arm.shoulder.position.z=(left?.009:.013)+.087*lean+.011*sin(beat*.5)*jaunty
  if(left){
   h.position.copy(course(string,stop)).add(V(.069,0,.044+.0018*sin(33*t)*life+.018*release))
   h.quaternion.copy(cello.quaternion);h.rotateZ(1.525+.063*charge-.065*rock+.081*vib*100);h.rotateY(.093)
   h.position.applyQuaternion(cello.quaternion).add(cello.position)
   arm.fingers.forEach((f,j)=>{
    const press=finger[j]*(1-release)
    const end=V(0,.061-abs(j-1.3)*.008,-.041),nominal=end.length()
    const base=V(f.position.x,f.position.y,f.position.z)
    const tone=course(string,stop+(j-1.5)*.021)
    tone.z+=.0062
    const desired=tone.applyQuaternion(cello.quaternion).add(cello.position).sub(h.position)
       .applyQuaternion(h.quaternion.clone().invert()).sub(base)
    let dst=end.clone().applyAxisAngle(V(1,0,0),.32+.038*sin(21*t+j))
      .applyAxisAngle(Z,.068*(1.5-j))
    dst.lerp(desired,press)
    const scale=clamp(dst.length()/nominal,.91,1.10)
    if(press>.93&&j===at.f)p.press=abs(dst.length()-scale*nominal)
    f.scale.set(1,scale,scale);f.quaternion.setFromUnitVectors(end.normalize(),dst.normalize())
   })
  }else{
   const grip=V(-.028,.046,.054).applyQuaternion(bow.quaternion).add(bow.position)
   const cradle=V(-.041,0,.012).applyQuaternion(bow.quaternion).add(bow.position).add(V(-.026,.027,.013))
   h.position.copy(grip.lerp(cradle,pizz).applyQuaternion(cello.quaternion).add(cello.position))
   const gripQ=bow.quaternion.clone().multiply(new T.Quaternion().setFromAxisAngle(Z,PI-.16+.15*(travel-.26)))
   h.quaternion.copy(cello.quaternion).multiply(gripQ.slerp(qPick,pizz))
   arm.fingers.forEach((f,j)=>{
    f.scale.y=j?1:1+.268*pizz
    f.rotation.x=mix(-.257+.041*j+.05*sin(9*t+j)*life,j?-.83-.067*j:-.051+.47*pluck,pizz)
    f.rotation.z=mix(.051*(j-1),j?.077*(j-2):0,pizz)
   })
  }
  let A=actor.worldToLocal(arm.shoulder.getWorldPosition(V())),B=V(0,-.047,.001).applyQuaternion(h.quaternion).add(h.position)
  const axis=B.clone().sub(A),len=axis.length();axis.normalize();p.reach.push(len)
  let pole=left?V(1,-.855,.17):V(-1,-1.16+.247*rock-.32*pizz,-.21)
  pole.addScaledVector(axis,-axis.dot(pole)).normalize()
  const bone=left?.348:.408
  if(!kinematicsOnly&&len>bone*2+.0001)throw Error('Arm reach at '+t+': '+len+' id '+id+' left '+left)
  let E=V().lerpVectors(A,B,.5).addScaledVector(pole,sqrt(Math.max(0,bone*bone-(len*.5)**2)))
  arm.elbow.position.copy(E);arm.wrist.position.copy(B)
  arm.elbow.rotation.x=2*Math.acos(clamp(len/(2*bone)))
  arm.wrist.quaternion.copy(h.quaternion)
  place(arm.upper,A,E);place(arm.lower,E,B)
 }
 actor.updateMatrixWorld(true)
 p.source=contact.getWorldPosition(V())
 p.hand=limbs[0].hand.getWorldPosition(V())
 p.neck=limbs[1].hand.getWorldPosition(V())
 p.eye=head.localToWorld(V(0,.019,.124))
 p.heart=torso.localToWorld(V(0,.419,.173))
 p.tip=bow.localToWorld(V(.682,0,.012))
 return a
}
