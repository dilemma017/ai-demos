// Inspect all poses independently of the rasterizer.
const fs=require('fs'),path=require('path'),vm=require('vm')
const inspect=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'film.js'),'utf8')+'\n('+function(){
 let last=null,bounds=[Infinity,Infinity,-Infinity,-Infinity],peak=0,nPeak,back=0,previous=-3,minEdge=Infinity
 for(let n=0;n<720;n++){
 let {P,legs,arms,shoulder,lean}=scene(n/60),points=[shoulder,plus(shoulder,[.204*sin(lean*.53+.24)+.036*pose,.204*cos(lean*.53+.24)+.031*pose,0])]
 if(u<=previous)back++;previous=u
 for(let {base,tip,s,knee,hip,ankle} of legs){
 points.push(knee,hip,ankle)
 for(let x of [-.834,.936])points.push(plus(base,[x*cos(tip)-.1*sin(tip),x*sin(tip)+.1*cos(tip),s*x*.055]))}
 for(let {arm0,elbow,wrist} of arms)points.push(arm0,elbow,wrist)
 let q=points.map(v=>{let [x,y]=P(v);return [960+(x-960)*cos(roll)-(y-540)*sin(roll),540+(x-960)*sin(roll)+(y-540)*cos(roll)]})
 q.forEach(([x,y],i)=>{
 bounds=[min(bounds[0],x),min(bounds[1],y),max(bounds[2],x),max(bounds[3],y)]
 if(last){let speed=hypot(last[i][0]-x,last[i][1]-y);if(speed>peak){peak=speed;nPeak=n}}})
 last=q
 for(let cx of [-960,960])for(let cy of [-540,540]){
 let x=cx*cos(roll)+cy*sin(roll)+832*yaw
 minEdge=min(minEdge,1940-abs(x),1950-abs(x+X*6))}
 }
 return {samples:720,nonIncreasingTimes:back,jointsAndSkiEndsBounds1920x1080:bounds,maxStepPixels:peak,maxStepAtFrame:nPeak,paintedHorizontalMargin:minEdge}
}+')()')
console.log(JSON.stringify(inspect,null,2))
if(inspect.nonIncreasingTimes||inspect.paintedHorizontalMargin<=0)process.exitCode=1
