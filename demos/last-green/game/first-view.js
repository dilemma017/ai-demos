/* Interactive first view. Use the same camera, club geometry and physical ball during GPU warm-up. */
(function(G,T){
'use strict';
G.firstView=function(camera,source){
  const scene=new T.Scene(),u={headPos:{value:new T.Vector3()}};
  const image=new T.Texture(source);
  image.colorSpace=T.NoColorSpace;
  function refresh(){if(source.naturalWidth)image.needsUpdate=true}
  source.addEventListener('load',refresh);if(source.complete)refresh();
  const ref=new T.PerspectiveCamera(61,8/3,.015,2500);
  const c0=new G.Course();
  G.placeCamera(ref,c0,new G.Stroke(),c0.b);ref.fov=61;ref.updateProjectionMatrix();
  const vp=new T.Matrix4().multiplyMatrices(ref.projectionMatrix,ref.matrixWorldInverse);
  const inputs={map0:{value:image},reference:{value:vp},inv:{value:new T.Matrix4()},sun:{value:new T.Vector3(-.69,.67,-.29).normalize()},
    ball:{value:new T.Vector3()},club:u.headPos,launch:{value:0},at:{value:0},loaded:{value:0}};
  // A perspective-correct cache of the empty tee. The equipment is drawn live.
  // Very fast players can launch while the more detailed materials are compiling.
  const vs=`
  uniform float kind;
  uniform mat4 inv;
  varying vec3 direction,normalW;
  varying vec2 uv0;
  void main(){
    uv0=uv;
    normalW=normalize(vec3(vec4(normalMatrix*normal,0.)*viewMatrix));
    vec4 clip=projectionMatrix*modelViewMatrix*vec4(position,1.);
    if(kind<.5)clip=vec4(position.xy,.99999,1.);
    gl_Position=clip;
    vec4 ray=inv*vec4(position.xy,1.,1.);
    direction=kind<.5?ray.xyz:(modelMatrix*vec4(position,1.)).xyz-cameraPosition;
  }`;
  const fs=`
  uniform float kind,launch,at,loaded;
  uniform sampler2D map0;
  uniform mat4 reference;
  uniform vec3 tint,sun,ball,club;
  varying vec3 direction,normalW;
  varying vec2 uv0;
  void main(){
    vec3 ray=normalize(direction);
    if(kind<.5){
      vec4 clip=reference*vec4(ray,0.);
      vec2 uv=clip.xy/clip.w*.5+.5;
      vec3 rgb=texture2D(map0,vec2(0.,.5)+vec2(1.,.5)*clamp(uv,.002,.998)).rgb;
      // The shore is at the camera on the first frame. Beyond the cliff,
      // reproject the distant island against its own horizontal plane.
      // Keep exactly one flag on screen throughout the transition.
      if(loaded>.5&&launch>.012&&ray.y<-.01){
        vec3 p=cameraPosition+ray*((2.45-cameraPosition.y)/ray.y);
        vec4 water=reference*vec4(p,1.);
        vec2 st=mix(uv,water.xy/water.w*.5+.5,smoothstep(.01,.08,-ray.y));
        vec2 waterUV=vec2(1.,.5)*clamp(st,.002,.998);
        rgb=texture2D(map0,waterUV).rgb;
      }
      float showSea=1.-loaded;
      if(showSea>0.){
        vec3 p=cameraPosition+ray*(-cameraPosition.y/min(-.0001,ray.y));
        vec3 sky=mix(vec3(.82,.93,.97),vec3(.39,.73,.92),smoothstep(0.,.43,ray.y));
        float r=length(p.xz-vec2(0.,-155.));
        vec3 sea=mix(vec3(.055,.35,.50),vec3(.087,.78,.77),1.-smoothstep(10.,28.,r));
        sea+=.03*sin(p.x*1.6+p.z*2.7-at*2.3)*sin(2.6*p.z+at);
        vec3 scene=mix(sea,sky,smoothstep(-.072,.002,ray.y));
        if(cameraPosition.y>2.45&&ray.y<-.001){
          vec3 q=cameraPosition+ray*((2.45-cameraPosition.y)/ray.y);
          float d=distance(q.xz,vec2(0.,-155.));
          if(d<11.75)scene=mix(vec3(.54,.72,.24),vec3(.25,.5,.1),smoothstep(9.,11.75,d));
          if(d<.054)scene=vec3(.06,.094,.065);
        }
        if(ray.y<-.001&&cameraPosition.y>60.){
          vec3 q=cameraPosition+ray*((60.-cameraPosition.y)/ray.y);
          if(q.z>-.3&&abs(q.x)<3.)scene=vec3(.44,.67,.16);
        }
        rgb=mix(rgb,scene,showSea);
      }
      if(ray.y<-.001&&cameraPosition.y>60.){
        vec3 p=cameraPosition+ray*((60.-cameraPosition.y)/ray.y);
        vec2 shift=sun.xz/sun.y;
        vec2 a=p.xz-club.xz+(club.y-60.)*shift;
        float d=length(a*vec2(.55,1.));
        float s=(1.-smoothstep(.012,.049,d))*exp(-max(.0,club.y-60.03)*10.);
        vec2 b=p.xz-ball.xz+(ball.y-60.)*shift;
        s+=(1.-smoothstep(.01,.033,length(b)))*exp(-max(.0,ball.y-60.04)*8.);
        rgb*=1.-.52*min(s,1.);
      }
      gl_FragColor=vec4(rgb,1.);return;
    }
    vec3 N=normalize(normalW),R=reflect(ray,N);
    float d=dot(N,sun),nv=max(0.,dot(N,-ray));
    vec3 rgb=tint*(.70+.30*max(0.,d)+.10*N.y);
    if(kind<1.5){
      float y=uv0.y*17.,k=floor(y);
      float n=max(3.,floor(sin(3.14159265*(k+.5)/17.)*34.+.5));
      vec2 cell=fract(vec2(uv0.x*n+mod(k,2.)*.5,y))-.5;
      rgb=mix(vec3(.55,.61,.52),vec3(.98,.992,1.),smoothstep(-.97,.37,N.y));
      rgb*=.86+.194*d+.084*smoothstep(-.15,.85,d);
      rgb=mix(rgb,vec3(1.,.992,.932),.61*smoothstep(.02,.58,d));
      rgb*=1.-.115*(1.-smoothstep(.085,.213,dot(cell,cell)));
      rgb*=.69+.31*smoothstep(.0,.48,nv);
      if(abs(uv0.y-.5)<.018&&abs(uv0.x-.262)<.09)rgb=abs(uv0.y-.5)<.006?vec3(.91,.53,.2):vec3(.06,.17,.16);
    }else if(kind<2.5){
      rgb=mix(vec3(.17,.18,.15),vec3(.462,.505,.379),smoothstep(-.95,-.2,R.y));
      rgb=mix(rgb,vec3(.048,.116,.127),smoothstep(-.18,-.045,R.y));
      rgb=mix(rgb,vec3(.929,.952,.985),smoothstep(-.02,.049,R.y));
      rgb=mix(rgb,vec3(.56,.78,.93),smoothstep(.056,.297,R.y));
      rgb+=.48*pow(max(dot(R,sun),.0),39.);
    }
    gl_FragColor=vec4(rgb,1.);
  }`;
  const all=[];
  function mat(kind=3,color=0xffffff){
    const t=new T.Color(color).convertLinearToSRGB();
    const m=new T.ShaderMaterial({uniforms:{...inputs,kind:{value:kind},tint:{value:t}},vertexShader:vs,fragmentShader:fs});
    all.push(m);return m;
  }
  const add=(g,m,parent=scene)=>{
    if(!m.isShaderMaterial)m=mat(3,m.color);
    let mesh=new T.Mesh(g,m);parent.add(mesh);return mesh;
  };
  const backdrop=add(new T.PlaneGeometry(2,2),mat(0));
  backdrop.frustumCulled=false;backdrop.renderOrder=-200;backdrop.material.depthWrite=false;
  const ball=mat(1),steel=mat(2);
  let num=0;
  const kit=G.makeEquipment(scene,{uniforms:u,mat:()=>++num===1?ball:steel,add},true);
  const flag=add(new T.PlaneGeometry(.96,.61),mat(3,0xfc3628));
  flag.material.side=T.DoubleSide;
  const pole=add(new T.CylinderGeometry(.02,.02,2.38,4),mat(3,0x303d38));
  return {
    draw(r,c,s,b,h){
      kit.update(c,s,b,h,camera.aspect);
      const age=c.stroke?c.age:0;
      for(const m of scene.children)if(m.isPoints)m.visible=false;
      inputs.at.value=c.time;inputs.launch.value=age;
      inputs.loaded.value=source.naturalWidth>0?1:0;
      inputs.ball.value.set(b.x,b.y,-b.z);
      inputs.inv.value.multiplyMatrices(camera.matrixWorld.clone().setPosition(0,0,0),camera.projectionMatrixInverse);
      flag.visible=pole.visible=!inputs.loaded.value;
      pole.position.set(0,3.64,-G.FLAG);
      const x=G.wind(c.time,0,G.FLAG).x;
      flag.position.set(.49*Math.tanh(x),4.5,-G.FLAG);
      flag.rotation.y=.07*Math.sin(5.2*c.time);
      r.render(scene,camera);
    },
    dispose(){
      source.removeEventListener('load',refresh);
      for(const m of all)m.dispose();
      scene.traverse(m=>m.geometry?.dispose());image.dispose();
    }
  };
};
})(Green,THREE);
