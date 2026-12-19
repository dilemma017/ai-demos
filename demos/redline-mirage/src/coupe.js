const mats={};
function coat(code,kind=0){
const key=code+':'+kind;
if(mats[key])return mats[key];
const rgb=new T.Color(code).convertLinearToSRGB();
return mats[key]=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...U,tint:{value:rgb},kind:{value:kind}},
vertexShader:`varying vec3 wp,N,loc;
uniform float flip;
void main(){
 vec4 w=modelMatrix*vec4(position,1.);
 wp=w.xyz;wp.y*=flip;loc=position;
 N=inverseTransformDirection(normalMatrix*normal,viewMatrix);
 N.y*=flip;
 gl_Position=projectionMatrix*viewMatrix*w;
}`.replace('inverseTransformDirection(normalMatrix*normal,viewMatrix)','(vec4(normalMatrix*normal,0.)*viewMatrix).xyz'),
fragmentShader:common+`
uniform float kind;
uniform vec3 tint;
varying vec3 wp,N,loc;
void main(){
 if(wp.y<0.)discard;
 vec3 eye=cameraPosition;eye.y*=flip;
 vec3 v=normalize(eye-wp),nn=normalize(N);if(dot(v,nn)<0.)nn=-nn;
 vec3 r=reflect(-v,nn);
 float nd=abs(dot(v,nn)),fres=pow(1.-nd,3.);
 float ao=smoothstep(.04,.77,wp.y);
 float h=abs(r.y),ss=length(r-sun),key=max(.0,dot(nn,sun)),t=length(r-vec3(.67,.52,.52));
 vec3 env=dome(r)*(.67+.33*smoothstep(-.32,.04,r.y));
 env=mix(vec3(.088,.046,.09),env,smoothstep(.014,.059,h));
 env+=vec3(.95,.62,.34)*(bell(ss*8.)*.77+bell(ss*18.)*2.7);
 env+=vec3(.66,.294,.13)*bell((r.y-.124)*32.)*.55;
 env+=vec3(.85,.89,1.)*bell((r.y-.52)*13.)*.21;
 float spec=bell(ss*21.)*2.4+.68*bell(t*6.);
 float edge=bell((h-.081)*58.);
 vec3 col=tint*(.38+.51*key+.35*max(nn.y,0.)+.19*ao)+env*(.1+.25*fres);
 if(kind==1.){
 float flake=n(wp.xz*1450.+wp.y*1430.)-.5;
 col=tint*(.33+.65*key+.3*ao+.3*nn.y+.06*flake);
 col+=vec3(.25,.014,.025)*bell((nd-.43)*3.)+env*(.18+.41*fres)+vec3(.95,.46,.23)*(spec+edge*.2);
 col+=vec3(.068,.009,.019)*pow(1.-nd,2.);
 }else if(kind==2.)col=env*tint*(.73+.27*ao)+spec+edge*.25;
 else if(kind==3.)col=tint+env*vec3(.46,.51,.64)*(.63+fres*.58)+spec*.33+vec3(.24,.17,.13)*bell((r.y-.62-.18*r.x)*13.)+vec3(.184,.088,.086)*fb(r.xz*vec2(8.,23.));
 else if(kind==4.)col=tint*(1.55+.45*sin(loc.z*163.)+.38*sin(loc.y*213.))+vec3(.52,.3,.11);
 else if(kind==5.)col=tint*(1.1+.18*sin(loc.y*330.))+.16*env;
 else if(kind==6.)col=tint*(.54+.43*ao+.26*nn.y+.26*key)+.05*fres+.035*env;
 if(kind!=4.)col*=.44+.56*smoothstep(-.02,.37,wp.y);
 gl_FragColor=vec4(col,1.);
}`})
}
const red=coat(0xb80715,1),lip=coat(0x70080e,1),silver=coat(0xfff8ea,2),gun=coat(0x66687c,2),glass=coat(0x090d1c,3),rubber=coat(0x1e1b26,6),black=coat(0x070714,6),vent=coat(0x241322,6),gold=coat(0xffb958,2),lamp=coat(0xffd989,4),tail=coat(0xff1706,5),amber=coat(0xff6505,5);
const add=(pa,geo,mat,x=0,y=0,z=0)=>{let o=new T.Mesh(geo,mat);pa.add(o);o.position.set(x,y,z);return o};
const cube=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(1,40,22);
function box(pa,m,x,y,z,a,b,c){let o=add(pa,cube,m,x,y,z);o.scale.set(a,b,c);return o}
function oval(pa,m,x,y,z,a,b,c){let o=add(pa,sphere,m,x,y,z);o.scale.set(a,b,c);return o}
function cyl(pa,m,x,y,z,r,len,ax='z',R=r,sides=64){
let o=add(pa,new T.CylinderGeometry(r,R,len,sides),m,x,y,z);
if(ax==='z')o.rotation.x=pi/2;if(ax==='x')o.rotation.z=-pi/2;return o}
function ring(pa,m,x,y,z,r,d,ax='z'){
let o=add(pa,new T.TorusGeometry(r,d,10,96),m,x,y,z);if(ax==='x')o.rotation.y=pi/2;return o}
function pipe(pa,m,points,r=.01,loop=false){
return add(pa,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p)),loop,'catmullrom',.2),Math.max(14,points.length*3),r,7,loop),m)}
function patch(pa,m,rows){
let geo=new T.BufferGeometry(),pts=[],idx=[],w=rows[0].length;
rows.forEach((row,i)=>row.forEach((p,j)=>{pts.push(...p);let a=i*w+j;if(i&&j)idx.push(a-w-1,a-1,a,a,a-w,a-w-1)}));
geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(idx);geo.computeVertexNormals();return add(pa,geo,m)}
function series(k,fn){return Array.from({length:k+1},(_,i)=>fn(i/k,i))}
const wheelbase=[-1.355,1.37],gauss=(x,w)=>Math.exp(-((x/w)**2));
function curve(x){
let g=gauss(x+1.36,.63),f=gauss(x-1.37,.57);
let w=.912+.109*g+.086*f-.08*S(1.86,2.25,x)-.038*S(-1.85,-2.16,x);
let y=.791+.112*g+.087*f-.119*S(1.68,2.25,x)+.046*S(-1.85,-2.16,x);
let mid=.797+.028*gauss(x,.8)-.135*S(.48,2.25,x);
return [w,y,mid]}
const A=-2.16,B=2.25;
function arch(x){let d=Math.min(...wheelbase.map(u=>Math.abs(x-u)));
return d<.428?.346+Math.sqrt(.428**2-d*d):.147}
function top(x,z){let [w,y,m]=curve(x);return m+(y-m)*S(.36,.83,Math.abs(z/w))+.012*(1-(z/w)**2)}
for(let s of [-1,1]){
const rows=series(480,u=>{
let x=mix(A,B,u),[w,y,m]=curve(x),lo=arch(x);
return [[0,m+.012],[.24,m+.011],[.47,m+.004],[.63,mix(m,y,.52)],[.77,y+.01],[.86,y+.006],[.927,y-.006],[.967,y-.025],[.993,y-.054],[1,y-.084],[1.002,mix(y-.084,lo,.24)],[.998,mix(y-.084,lo,.61)],[.982,lo+.01],[.96,lo],[.77,lo]].map(([k,h])=>[x,h,k*w*s])});
patch(body,red,rows);
for(const x of wheelbase){
 let pts=series(86,u=>{let a=u*pi,X=x+.427*cos(a);return [X,.346+.427*sin(a),s*curve(X)[0]*.987]});
 pts.unshift([x+.428,.154,s*curve(x+.428)[0]*.985]);pts.push([x-.428,.154,s*curve(x-.428)[0]*.985]);
 pipe(body,lip,pts,.024);pipe(body,red,pts.map(([x,y,z])=>[x,y+.01,z+s*.012]),.015);
 cyl(body,black,x,.365,s*.76,.409,.096);
}
for(let [x0,x1] of [[A,-1.79],[-.918,.927],[1.803,B]]){
box(body,black,(x0+x1)/2,.151,s*.877,x1-x0,.067,.088);
pipe(body,gun,series(28,u=>{let x=mix(x0,x1,u);return [x,.19,s*.987*curve(x)[0]]}),.011);
}
pipe(body,lip,series(80,u=>{let x=mix(A,B,u);return [x,curve(x)[1]-.062,s*.991*curve(x)[0]]}),.006);
pipe(body,lip,series(50,u=>{let x=mix(.54,2.19,u);return [x,top(x,.57)+.009,s*.57]}),.006);
pipe(body,red,series(50,u=>{let x=mix(.6,2.14,u);return [x,top(x,.514)+.005,s*.514]}),.012);
for(let j=0;j<7;j++){
let x=.666+j*.047;
box(body,black,x,top(x,.38)+.009,s*.385,.026,.008,.202).rotation.x=-s*.12;
}
pipe(body,black,[[.555,.779,s*.82],[.595,.69,s*.974],[.59,.43,s*.971],[.525,.265,s*.939],[-.815,.26,s*.95],[-.884,.373,s*.98],[-.867,.696,s*.988],[-.846,.81,s*.839]],.006);
box(body,black,-.651,.689,s*.967,.214,.042,.026);
box(body,silver,-.66,.7,s*.985,.177,.015,.025);
for(let j=0;j<3;j++)box(body,black,.76+.054*j,.538,s*(curve(.76+.054*j)[0]+.001),.031,.15,.014).rotation.z=-.24;
pipe(body,silver,[[.4,.786,.846*s],[.414,.862,.962*s],[.399,.876,1.02*s]],.02);
oval(body,red,.411,.89,1.039*s,.108,.056,.091);
oval(body,silver,.342,.89,1.039*s,.043,.049,.083);
}
// Long slanted greenhouse with inset trapezoidal side glass
const cabinX=[-1.91,-1.76,-1.06,-.88,-.72,-.21,-.08,.04,.65,.713],
cabinY=[.807,.879,1.21,1.274,1.304,1.304,1.28,1.218,.86,.801],
cabinW=[.81,.809,.706,.677,.669,.655,.659,.67,.806,.81];
function cab(x){
let i=Math.max(1,cabinX.findIndex(z=>z>=x)),a=cl((x-cabinX[i-1])/(cabinX[i]-cabinX[i-1]));
return [mix(cabinY[i-1],cabinY[i],a),mix(cabinW[i-1],cabinW[i],a)]}
function roof(x,k,dh=0){let [y,w]=cab(x);return [x+.048*k*k*S(-.3,.12,x),y-.058*k*k+dh,w*k]}
patch(body,red,series(130,u=>series(30,v=>roof(mix(-1.91,.713,u),v*2-1))));
for(let [l,r] of [[-.037,.653],[-1.765,-.99]]){
let point=(u,v)=>roof(mix(l,r,u),mix(-.944,.944,v),.009);
patch(body,glass,series(24,u=>series(32,v=>point(u,v))));
for(let i of [0,1]){pipe(body,silver,series(30,v=>point(i,v)),.011);pipe(body,black,series(24,u=>point(u,i)),.015)}
if(l<-1)for(let i=1;i<12;i++)pipe(body,gun,series(18,v=>roof(mix(l,r,i/12),mix(-.92,.92,v),.019)),.008)
}
for(let s of [-1,1]){
patch(body,red,series(120,u=>{let x=mix(-1.91,.713,u);return [roof(x,s),[x,.786,s*.847],[x,.761,s*.835]]}));
let pane=(u,v)=>{
let x=mix(mix(-1.361,-.858,v),mix(.602,-.073,v),u);
let y=mix(.838+.039*(1-u),1.207+.027*sin(u*pi),v);
return [x,y,s*(.842-.177*v+.009*sin(u*pi))]};
patch(body,glass,series(24,u=>series(14,v=>pane(u,v))));
for(let i of [0,1]){pipe(body,silver,series(20,u=>pane(u,i)),.009);pipe(body,gun,series(14,v=>pane(i,v)),.014)}
pipe(body,black,series(14,v=>pane(mix(.302,.163,v),v)),.021);
pipe(body,silver,series(14,v=>pane(mix(.286,.141,v),v)),.006);
}
box(body,black,0,.255,0,4.21,.227,1.52);
for(let side of [-1,1]){
let x=side>0?B:A,[w,y,m]=curve(x);
patch(body,red,series(56,u=>{let z=mix(-w*.98,w*.98,u);return [[x,top(x,z)-.018,z],[x+.009*side,y-.068,z],[x+.01*side,.327,z],[x-.06*side,.163,z*.946]]}));
box(body,black,x+side*.022,.355,0,.12,.083,1.76);
box(body,silver,x+side*.078,.384,0,.045,.026,1.733);
}
box(body,black,B+.02,.511,0,.058,.227,1.69);
box(body,vent,B+.039,.257,0,.044,.126,1.354);
for(let j=0;j<8;j++)box(body,gun,B+.055,.426+j*.023,0,.018,.009,.803);
for(let j=0;j<17;j++)box(body,black,B+.067,.51,-.38+j*.048,.01,.18,.009);
box(body,lip,B+.055,.156,0,.105,.043,1.75);
box(body,black,B+.091,.118,0,.158,.029,1.8);
box(body,black,A-.016,.595,0,.045,.278,1.742);
box(body,red,A+.044,.838,0,.147,.079,1.792).rotation.z=-.26;
for(let s of [-1,1]){
for(let j=0;j<2;j++){
let z=s*(.505+j*.217);
cyl(body,silver,B+.063,.515,z,.106,.065,'x');
cyl(body,black,B+.099,.515,z,.097,.022,'x');
ring(body,gold,B+.115,.515,z,.085,.008,'x');
oval(body,lamp,B+.112,.515,z,.03,.076,.076);
for(let i=-4;i<=4;i++)box(body,silver,B+.14,.515,z+i*.015,.002,.107,.001);
}
box(body,black,B+.055,.269,s*.716,.063,.071,.213);box(body,amber,B+.088,.269,s*.716,.01,.044,.193);
box(body,amber,2.048,.467,s*curve(2.048)[0],.139,.031,.013);
for(let j=0;j<3;j++){let z=s*(.363+.17*j);
box(body,silver,A-.044,.599,z,.034,.151,.146);
box(body,tail,A-.066,.599,z,.022,.126,.126);
for(let i=0;i<4;i++)box(body,lip,A-.08,.548+i*.034,z,.009,.006,.12)}
cyl(body,silver,A-.047,.205,s*.602,.073,.22,'x');
cyl(body,black,A-.16,.205,s*.602,.061,.006,'x');
}
const wheels=[];
for(let s of [-1,1])for(let x of wheelbase){
let steer=new T.Group(),wh=new T.Group();car.add(steer);steer.position.set(x,.36,s*.832);steer.add(wh);wheels.push({x,s,wh,steer});
let z=s*.137;
cyl(wh,rubber,0,0,0,.36,.225,'z',.36,112);
for(let i=-2;i<=2;i++)ring(wh,black,0,0,i*.041,.357,.005);
for(let j of [-1,1]){ring(wh,rubber,0,0,j*.102,.321,.039);cyl(wh,rubber,0,0,j*.117,.324,.049)}
for(let r of [.273,.299,.309,.32,.334])ring(wh,black,0,0,z*1.03,r,.0024);
cyl(wh,black,0,0,z,.261,.031);
ring(wh,silver,0,0,z*1.12,.249,.016);
ring(wh,gun,0,0,z*1.14,.229,.008);
cyl(wh,gun,0,0,z*1.11,.191,.009);
ring(wh,black,0,0,z*1.15,.188,.009);
for(let k=0;k<7;k++){
let a=k*tau/7;
let spoke=box(wh,gold,.152*cos(a),.152*sin(a),z*1.224,.18,.046,.027);spoke.rotation.z=a+.18;
let rib=box(wh,silver,.152*cos(a),.152*sin(a),z*1.33,.16,.008,.009);rib.rotation.z=a+.18;
}
cyl(wh,gold,0,0,z*1.27,.093,.028);cyl(wh,black,0,0,z*1.39,.058,.014);
cyl(wh,silver,0,0,z*1.47,.038,.019,'z',.038,6);
for(let k=0;k<5;k++)cyl(wh,silver,.074*cos(tau*k/5),.074*sin(tau*k/5),z*1.411,.011,.022,'z',.011,6);
}
// Integrate a short angular exposure over the moving spoke pattern.
for(const {wh,s,x} of wheels){
 let m=new T.ShaderMaterial({uniforms:{...U,rear:{value:x<0?1:0}},side:T.DoubleSide,depthWrite:false,transparent:true,
 vertexShader:`varying vec2 p;
 void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:common+`
 varying vec2 p;uniform float rear;
 void main(){
 float r=length(p);if(r<.092||r>.233) discard;
 float a=atan(p.y,p.x)-.18*(r-.152)/r;
 float width=.021/r;
 float speed=1.-.78*(smoothstep(4.35,5.08,phase)-smoothstep(6.43,7.44,phase));
 float sweep=(.15+.07*rear)*speed;
 float ang=abs(mod(a+PI/7.,2.*PI/7.)-PI/7.);
 float cover=sat((min(ang+sweep,width)-max(ang-sweep,-width))/(2.*sweep));
 vec3 c=mix(vec3(.064,.037,.052),vec3(.85,.446,.223),cover);
 c+=vec3(.3,.15,.06)*bell((r-.21)*66.)*cover;
 gl_FragColor=vec4(c,.71*speed);
 }`});
 add(wh,new T.RingGeometry(.091,.235,96),m,0,0,s*.19);
}
