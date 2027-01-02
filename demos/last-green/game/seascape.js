(function(G,T){
'use strict';
const v3=(x,y,z)=>new T.Vector3(x,y,z);
function seedRandom(seed=45){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
function makeSurface(scene,low){
 const rng=seedRandom(174);
 const bins=new Uint8Array(256*256*4);for(let i=0;i<bins.length;i++)bins[i]=Math.floor(rng()*256);
 const noise=new T.DataTexture(bins,256,256,T.RGBAFormat);
 noise.magFilter=T.LinearFilter;noise.minFilter=T.LinearMipMapLinearFilter;noise.generateMipmaps=true;
 noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.needsUpdate=true;
 const flat=(r,g,b)=>{let t=new T.DataTexture(new Uint8Array([r,g,b,255]),1,1);t.needsUpdate=true;return t};
 const uniforms={
  clock:{value:0},gust:{value:new T.Vector2()},breeze:{value:new T.Vector2()},flow:{value:new T.Vector2()},
  ballPos:{value:v3(0,60,0)},headPos:{value:v3(0,60,0)},sun:{value:v3(-.69,.67,-.29).normalize()},
  shoals:{value:null},turfMap:{value:flat(128,128,128)},turfDetail:{value:0},grain:{value:noise},skyMap:{value:flat(124,193,235)},waveMap:{value:flat(128,128,128)},
  rockMap:{value:flat(106,94,83)},bumpMapRaw:{value:flat(128,128,250)},
  detail:{value:0},skyDetail:{value:0},reveal:{value:0},splash:{value:-1}
 };
 let desired=0,skyProgress=0,rough=0,turf=0;
 const loads=[];
 const loader=new T.TextureLoader();
 function sample(name,file,ok,wrap=true){
  loads.push(new Promise(resolve=>{
    loader.load(file,t=>{
      t.wrapS=T.RepeatWrapping;t.wrapT=wrap?T.RepeatWrapping:T.ClampToEdgeWrapping;
      t.anisotropy=low?1:4;t.needsUpdate=true;
      uniforms[name].value.dispose();uniforms[name].value=t;ok();resolve(file);
    },undefined,()=>resolve(null));
  }));
 }
 sample('skyMap','sky.webp',()=>skyProgress=1,false);
 sample('waveMap','wave.webp',()=>desired=1);
 sample('rockMap','rock.webp',()=>rough+=.5);
 sample('bumpMapRaw','relief.webp',()=>rough+=.5);
 sample('turfMap','lawn.webp',()=>turf=1);
 const ready=Promise.all(loads);
 // A low-resolution distance field keeps foam attached to remote rocks.
 function setShoals(cliffs){
   const n=512,field=new Uint8Array(n*n);field.fill(255);
   for(const [x,z,r,h] of cliffs){
     const u=(x+512)*.5,v=(z+676)*.5;
     const startX=Math.max(0,Math.floor(u-r*.5-22)),endX=Math.min(n,Math.ceil(u+r*.5+22));
     const startZ=Math.max(0,Math.floor(v-h*.5-22)),endZ=Math.min(n,Math.ceil(v+h*.5+22));
     for(let j=startZ;j<endZ;j++)for(let i=startX;i<endX;i++){
       const t=(Math.sqrt(((i+.5-u)/r)**2+((j+.5-v)/h)**2)*2-.99)*Math.min(r,h);
       const index=j*n+i;
       field[index]=Math.min(field[index],Math.max(0,Math.round((t+4)*6)));
     }
   }
   for(let i=0;i<n;i++)field[i]=field[n*n-i-1]=field[i*n]=field[i*n+n-1]=255;
   const map=new T.DataTexture(field,n,n,T.RedFormat);
   map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
   uniforms.shoals.value=map;
 }
 const common=`
   uniform float clock,detail,skyDetail,reveal,splash,turfDetail;
   uniform vec2 gust,breeze,flow;
   uniform vec3 ballPos,headPos,sun;
   uniform sampler2D shoals,turfMap,grain,skyMap,waveMap,rockMap,bumpMapRaw;
   const float PI=3.14159265;
   float sat(float x){return clamp(x,0.,1.);}
   float sq(float x){return x*x;}
   vec2 rnd(vec2 p){
     vec2 a=floor(p),d=fract(p);d*=d*(3.-2.*d);
     return texture2D(grain,(a+d+.5)/256.).rg;
   }
   float noise(vec2 p){return rnd(p).x;}
   float fractal(vec2 p){
     mat2 r=mat2(1.69,1.27,-1.27,1.69);
     float n=noise(p)*.5;p=r*p+16.3;
     n+=.25*noise(p);p=r*p-22.1;
     n+=.14*noise(p);n+=.075*noise(r*p);return n;
   }
   vec3 haze(vec3 col,float d){
     return mix(col,vec3(.69,.825,.875),1.-exp(-.00051*max(0.,d-20.)-.0013*max(0.,d-180.)));
   }
   vec3 clouds(vec3 ray){
     vec2 uv=vec2(atan(ray.x,-ray.z)/(2.*PI)+.81,asin(clamp(ray.y,0.,1.))*.6366198);
     vec3 clear=mix(vec3(.83,.924,.97),vec3(.155,.497,.799),smoothstep(-.105,.45,ray.y));
     vec3 sky=texture2D(skyMap,uv).rgb;
     sky=pow(max(sky,vec3(.002)),vec3(3.22,2.41,1.81));
     sky=mix(vec3(dot(sky,vec3(.24,.62,.14))),sky,1.26);
     sky=sky*vec3(.89,1.003,1.06);
     vec3 skycolor=mix(clear,sky,.76*skyDetail);
     skycolor=mix(vec3(.861,.928,.933),skycolor,smoothstep(-.018,.06,ray.y));
     return skycolor+vec3(1.,.865,.67)*.32*pow(max(dot(ray,sun),0.),14.);
   }
   vec3 horizon(vec3 dir){
     float dep=max(0.,-dir.y);
     float dim=smoothstep(.0,.071,dep);
     float grain0=noise(vec2(dir.x*98.+dir.z*154.,dir.y*524.-clock*.043));
     float ridges=noise(vec2(dir.z*233.+dir.x*136.,dir.y*768.+clock*.073));
     return mix(vec3(.597,.754,.817),vec3(.119,.352,.497),dim)
        +(.004+.073*dim)*(grain0+ridges-.96);
   }
   float waveY(vec2 p){
      float a=mix(.5,1.,smoothstep(0.,20.,length(p-vec2(0.,155.))-12.));
      return a*(.20*sin(p.x*.40+p.y*.31-1.6*clock)+.104*cos(p.y*.84-p.x*.33-2.12*clock)+.048*sin(1.21*p.x+.91*p.y-2.48*clock));
   }
 `;
 const vs=`
  varying vec3 posW,normW;varying vec2 coord;
  void main(){coord=uv;vec4 p=modelMatrix*vec4(position,1.);posW=p.xyz;normW=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}
 `;
 function mat(vert,frag,extra={},params={}){
   return new T.ShaderMaterial({uniforms:{...uniforms,...extra},vertexShader:common+(vert||vs),fragmentShader:common+frag,defines:low?{LIGHTER:1}:{},...params});
 }
 function add(geo,material,parent=scene){let obj=new T.Mesh(geo,material);parent.add(obj);return obj}
 const dome=add(new T.SphereGeometry(2180,44,26),mat(null,`
  varying vec3 posW;
  void main(){
    vec3 dir=normalize(posW-cameraPosition);
    vec3 c=clouds(dir);
    c=mix(horizon(dir),c,smoothstep(-.002,.01,dir.y));
    gl_FragColor=vec4(c,1.);
  }`,{},{side:T.BackSide,depthWrite:false}));
 dome.frustumCulled=false;dome.renderOrder=180;
 const seg=low?124:254,rings=low?108:202;
 const verts=[],tri=[];
 for(let j=0;j<=rings;j++)for(let i=0;i<seg;i++){
   const k=j/rings,rad=.002+154*k*k+2120*Math.pow(k,9),ang=i/seg*Math.PI*2;
   verts.push(rad*Math.sin(ang),0,rad*Math.cos(ang));
   const a=j*seg+i,b=j*seg+(i+1)%seg;
   if(j)tri.push(a-seg,b-seg,a,b-seg,b,a);
 }
 const mesh=new T.BufferGeometry();
 mesh.setIndex(tri);mesh.setAttribute('position',new T.Float32BufferAttribute(verts,3));
 const sea=add(mesh,mat(`
    varying vec3 world;
    void main(){
      vec3 p=vec3(position.x+cameraPosition.x,0.,position.z+cameraPosition.z);
      p.y=waveY(p.xz*vec2(1.,-1.));
      world=p;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }
 `,`
   varying vec3 world;
   void main(){
    vec2 p=world.xz,q=p-vec2(0.,-155.);
    float d=distance(world,cameraPosition);
    vec3 eye=normalize(cameraPosition-world);
    float facing=max(.001,eye.y);
    float dl=length(q);
    float theta=atan(q.y,q.x);
    float ds=dl-12.32-.42*sin(7.*theta+1.)-.27*sin(19.*theta)-1.51*pow(.5+.5*sin(theta*5.),3.);
    ds+=(1.-smoothstep(.5,.8,cos(theta)))*(.69+.40*sin(3.*theta+1.6)+.19*sin(7.*theta+.37)+.086*cos(13.*theta+.19));
    float coast=min(ds,texture2D(shoals,(p+vec2(512.,676.))/1024.).r*42.5-4.);
    float a=cos(p.x*.40-p.y*.31-1.6*clock);
    float b=sin(-p.y*.84-p.x*.33-2.12*clock);
    float c=cos(1.21*p.x-.91*p.y-2.48*clock);
    vec2 gradient=vec2(.080*a+.0343*b+.058*c,-.062*a+.0874*b-.0437*c);
    mat2 rot=mat2(.724,.69,-.69,.724);
    vec3 ripple=texture2D(waveMap,p*.038-flow*.018+clock*vec2(-.011,.023)).rgb-.5;
    vec3 small=texture2D(waveMap,rot*p*.129+flow*.031+clock*vec2(.008,-.076)).rgb-.5;
    vec2 deep=texture2D(waveMap,rot*rot*p*.012+clock*vec2(-.006,.002)).rg-.5;
    vec2 micro=vec2(0.);
    #ifndef LIGHTER
    micro=(texture2D(waveMap,p*.57-flow*.088+.11*clock).rg-.5)*.216;
    micro+=(texture2D(waveMap,rot*p*1.83-flow*.185-.15*clock).rg-.5)*.107;
    #endif
    float heightFade=1.-smoothstep(80.,415.,d);
    gradient=gradient*(.123+.5*heightFade)+detail*(deep*.38+.58*ripple.xy+rot*small.xy*.34+micro);
    gradient*=.53+.47*heightFade;
    vec3 N=normalize(vec3(-gradient.x,1.,-gradient.y));
    vec3 refl=reflect(-eye,N);
    float ndv=max(.0,dot(N,eye)),glint=max(.0,dot(sun,refl));
    float jade=.26*fractal(p*.016+15.)+.74*fractal(p*.057+11.31);
    float shallows=1.-smoothstep(1.,25.+16.*jade,coast+8.*(jade-.5));
    float reefs=fractal((p+gradient*1.35)*.378);
    vec3 offshore=mix(vec3(.012,.139,.256),vec3(.026,.377,.464),jade*.96+.067*world.y*heightFade);
    vec3 lagoon=mix(vec3(.019,.502,.59),vec3(.219,.823,.752),smoothstep(.19,.81,reefs+.21*world.y));
    lagoon=mix(lagoon,vec3(.558,.909,.815),.51*(1.-smoothstep(1.,10.,coast)));
    vec3 base=mix(offshore,lagoon,shallows);
    base*=.91+.24*dot(N,sun)+ripple.z*.079+small.z*.035;
    float shade=1.-smoothstep(0.,6.,ds);
    base*=1.-.36*shade*smoothstep(-.38,.56,dot(normalize(q+.001),-normalize(sun.xz)));
    float fresnel=.026+(.62+.3*heightFade)*pow(max(0.,1.-ndv),4.7);
    vec3 sky=mix(vec3(.49,.704,.797),vec3(.202,.542,.817),sat(refl.y));
    vec3 colour=mix(base,sky,fresnel);
    colour+=vec3(.73,.917,1.)*pow(max(.0,1.-ndv),2.5)*.096;
    colour+=vec3(1.,.952,.778)*(1.73*pow(glint,425.)+.32*pow(glint,63.)+.096*pow(glint,10.));
    float white=0.;
    if(coast<9.){
      vec2 turbulence=vec2(ripple.z,small.z)*1.32+gradient;
      float foam=fractal(p*1.3+turbulence+clock*.18);
      float wash=coast+.59*sin(theta*12.-1.4*clock)+ripple.z*2.-world.y*2.+2.6*(foam-.5);
      float rake=sin(2.4*wash+clock*2.35+theta+2.*small.z)*.5+.5;
      float front=1.-smoothstep(-.44,2.12,wash);
      white=front*.79*smoothstep(.24,.77,foam+.24*rake);
      white+=.61*smoothstep(.74,1.14,rake+foam*.36)*(1.-smoothstep(.5,5.5,wash));
      white+=.36*smoothstep(.45,.7,foam)*(1.-smoothstep(1.,7.,wash));
      float holes=fractal(p*10.8+turbulence+.42*clock);
      white*=mix(.45,.97,smoothstep(.13,.74,holes+.061*rake));
      white*=.63+.37*smoothstep(0.,11.,d);
    }
    float rippleRadius=length(p-ballPos.xz);
    if(splash>=0.&&splash<2.4){
      float r=sqrt(splash)*1.42;
      float wav=abs(rippleRadius-r+.048*small.z+.071*ripple.z+.025*sin(42.*p.y+11.*clock));
      white+=(.24+.32*smoothstep(.22,.74,noise(p*6.+clock*.13)))*exp(-wav*(25.-6.*splash))*(1.-smoothstep(.04,1.7,splash));
      colour*=1.-.091*(1.-smoothstep(.036,.16,abs(wav-.088)))*(1.-smoothstep(.06,1.21,splash));
      white+=.59*(1.-smoothstep(.04,1.15,splash))*(1.-smoothstep(.09,.49,rippleRadius+ripple.z*.1));
    }
    float caps=smoothstep(.33,.56,ripple.z+small.z*.63+.20*world.y);
    colour=mix(colour,vec3(.898,.984,.962),sat(white+caps*.29*heightFade));
    colour=mix(colour,vec3(.069,.329,.464),smoothstep(260.,850.,d)*.42);
    colour=mix(colour,horizon(-eye),smoothstep(617.,2080.,d));
    if(d>160.&&eye.y<.006)colour=mix(colour,clouds(-eye),smoothstep(-.002,.01,-eye.y)*smoothstep(240.,1730.,d));
    colour+=.007*(texture2D(grain,gl_FragCoord.xy/256.).x-.5);
    gl_FragColor=vec4(colour,1.);
   }
 `,{},{side:T.DoubleSide}));
 sea.frustumCulled=false;sea.renderOrder=85;
 let last=null;
 function update(c,camera,b){
   dome.position.copy(camera.position);
   const elapsed=last==null?0:Math.min(.2,Math.max(0,c.time-last));
   const w=G.wind(c.time,0,0,60),flag=G.wind(c.time,0,G.FLAG,2);
   uniforms.gust.value.set(w.x,-w.z);uniforms.breeze.value.set(flag.x,-flag.z);
   uniforms.clock.value=c.time;uniforms.ballPos.value.set(b.x,b.y,-b.z);
   uniforms.flow.value.addScaledVector(uniforms.gust.value,elapsed);
   uniforms.detail.value=G.mix(uniforms.detail.value,desired,1-Math.exp(-elapsed*6));
   uniforms.skyDetail.value=G.mix(uniforms.skyDetail.value,skyProgress,1-Math.exp(-elapsed*5));
   uniforms.reveal.value=G.mix(uniforms.reveal.value,rough,1-Math.exp(-elapsed*6));
   uniforms.turfDetail.value=G.mix(uniforms.turfDetail.value,turf,1-Math.exp(-elapsed*6));
   uniforms.splash.value=c.state==='water'?c.time-c.finish:-1;
   last=c.time;
 }
 return {add,mat,common,uniforms,update,ready,setShoals};
}
Object.assign(G,{makeSurface,seedRandom});
})(Green,THREE);
