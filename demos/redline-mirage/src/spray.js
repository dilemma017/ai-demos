// Sample the trajectory at fixed intervals of physical time, before retiming.
const N=78080, motes=new T.BufferGeometry(), locations=new Float32Array(3*N), data=new Float32Array(4*N);
for(let i=0;i<N;i++){
 let k=4*i;data[k]=rand();data[k+1]=rand();data[k+2]=rand();data[k+3]=rand()
}
motes.setAttribute('position',new T.BufferAttribute(locations,3).setUsage(T.DynamicDrawUsage));
motes.setAttribute('seed',new T.BufferAttribute(data,4));
let jets=new T.Points(motes,new T.ShaderMaterial({
 uniforms:U,transparent:true,depthWrite:false,vertexShader:common+`
 attribute vec4 seed;
 varying float alpha,size,flash,fog;
 void main(){
 vec4 cp=modelViewMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*cp;
 fog=step(.876,seed.w);
 float radius=(.0017+.005*pow(seed.y,3.)+.01*pow(seed.z,22.))*(1.+fog*22.);
 size=clamp(height*focal*radius/max(.07,-cp.z),1.25,height*.137);
 gl_PointSize=size;
 alpha=(.42+.5*seed.x)*smoothstep(.0,.086,position.y)*smoothstep(.065,.4,-cp.z);
 flash=pow(.5+.5*sin(seed.z*230.+T0*(9.+32.*seed.x)+position.y*6.),7.);
 }`,
 fragmentShader:common+`
 varying float alpha,size,flash,fog;
 void main(){
 vec2 a=2.*(gl_PointCoord-.5);float d=dot(a,a);if(d>1.)discard;
 if(fog>.5){
 gl_FragColor=vec4(1.,.81,.68,alpha*.19*sq(1.-d));return;}
 float y=a.y*flip;
 float disk=1.-smoothstep(.084,.115,sq(a.x+.11)+sq(y-.28));
 float rim=smoothstep(.57,.98,d);
 float caustic=bell((y+.66)*11.)*bell(a.x*1.6);
 vec3 tint=mix(vec3(.26,.168,.34),vec3(1.,.48,.21),smoothstep(-.4,.15,y));
 tint+=vec3(1.,.75,.41)*(disk*2.+rim*.72+caustic*2.);
 tint+=vec3(1.,.76,.36)*flash*2.7;
 tint=mix(vec3(.91,.594,.39)+vec3(1.7,1.3,.91)*flash,tint,smoothstep(2.,11.,size));
 gl_FragColor=vec4(tint,alpha*(.54+.43*flash+.21*rim)*(1.-smoothstep(.76,1.,d)));
 }`}));
jets.frustumCulled=false;scene.add(jets);
let road;const buildRoad=()=>Array.from({length:2201},(_,i)=>{
 let ct=i/120-3,lo=-4,hi=20;
 for(let j=0;j<20;j++){let mid=(lo+hi)*.5;if(clock(mid)<ct)lo=mid;else hi=mid}
 let st=state((lo+hi)/2);
 return [st.p.x,st.p.z,cos(st.yaw),sin(st.yaw),st.drift]
});
function spray(t,{ct}){road??=buildRoad();
 for(let i=0;i<N;i++){
 let k=4*i,j=3*i;
 let age=((ct+data[k]*1.48+4.44)%1.48);
 let q=(ct-age+3)*120,m=Math.floor(q),b0=road[m],b1=road[m+1],u=q-m;
 let cx=mix(b0[0],b1[0],u),cz=mix(b0[1],b1[1],u),co=mix(b0[2],b1[2],u),si=mix(b0[3],b1[3],u),drift=b0[4];
 let s=i%5<3?-1:1,back=i%4!==0;
 let n=data[k+2],z=data[k+1],r=data[k+3];
 let power=(back?1:.54)*(.59+.51*drift)*(s<0?1:.76);
 let v=(1.03+5.33*n**1.58)*power;
 let y=.027+age*(v-4.91*age);
 if(y<=.001){locations[j+1]=-120;continue}
 let x=(back?-1.49:1.24)+age*(1.4-3.1*r+1.15*n)+.16*z;
 let side=s*(.87+.226*z+age*(.57+3.75*z+.55*n)*power)-age*drift*.85;
 locations[j]=cx+co*x+si*side;locations[j+1]=y;locations[j+2]=cz-si*x+co*side;
 }
 motes.attributes.position.needsUpdate=true
}
