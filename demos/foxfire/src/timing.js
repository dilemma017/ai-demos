const TAU=Math.PI*2,{sin,cos,abs,min,max,pow,sqrt,PI,atan2,hypot}=Math
const clip=(x,l=0,h=1)=>max(l,min(h,x)),S=x=>(x=clip(x),x*x*(3-2*x)),ss=(a,b,x)=>S((x-a)/(b-a)),lerp=(a,b,q)=>a+(b-a)*q,mod=(a,b)=>a-b*Math.floor(a/b)
const period=.48, stride=574, take=3.65, land=6.55, gap=1410, end=8.65
const paws=[0,.105,.35,.455]
function motion(t){
 let u=clip((t-take)/(land-take)),j=sin(u*PI),r=t<take?(t-take)/period+.276:t>land?(t-land)/period+.345:.276+u*.069
 let dist=t<take?(r-.276)*stride:t>land?gap+(r-.345)*stride:gap*(u+.159*sin(TAU*u))
 return {u,j,p:mod(r,1),dist}
}
const events=[]
for(let i=-11;i<6;i++)for(let k=0;k<4;k++){
 let r=i+paws[k],t=r<.276?take+(r-.276)*period:land+(r-.345)*period
 if(t<end)events.push({t,k,i,x:motion(t).dist+(k<2?21:172)})
}
if(typeof module!=='undefined')module.exports={events,take,land,end}
