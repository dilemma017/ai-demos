import {T,V,P,TAU} from './kit.mjs';
function softbox(){
  const w=768,h=384,data=new Float32Array(w*h*4);
  const lamps=[
    [-.72,.60,.36,9.5,26,1,.85,.66],[.82,.35,-.65,14,39,.86,.92,1],
    [.95,.16,.28,4,36,1,.75,.49],[-.65,.17,-.87,8,90,1,.84,.57],
    [-.10,.99,-.27,5,12,1,.94,.87],[-.2,.23,.95,1.4,22,1,.97,.87],
    [.15,-.52,.83,1.2,17,.99,.76,.53]
  ].map(([x,y,z,...a])=>[...V(x,y,z).normalize().toArray(),...a]);
  for(let i=0;i<h;i++)for(let j=0;j<w;j++){
    const t=P*((i+.5)/h-.5),f=TAU*((j+.5)/w-.5),x=Math.cos(t)*Math.cos(f),y=Math.sin(t),z=Math.cos(t)*Math.sin(f);
    let r=.19+.12*y,g=.143+.14*y,b=.115+.16*y;
    if(y<-.2){r=.21;g=.076;b=.032}
    if(y>-.19&&y<.02){r=.024;g=.016;b=.02}
    for(const [a,d,c,l,k,R,G,B] of lamps){const v=l*Math.pow(Math.max(0,x*a+y*d+z*c),k);r+=v*R;g+=v*G;b+=v*B}
    data.set([r,g,b,1],(i*w+j)*4);
  }
  const tex=new T.DataTexture(data,w,h,T.RGBAFormat,T.FloatType);
  tex.mapping=T.EquirectangularReflectionMapping;tex.needsUpdate=true;return tex;
}
export function cameraRig(scene,W,H,proof){
  const renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance',alpha:false});
  renderer.setSize(W,H,false);renderer.setPixelRatio(1);
  const gl=renderer.getContext();
  if(!gl.getExtension('EXT_color_buffer_float'))throw Error('HDR not supported');
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  const cam=new T.PerspectiveCamera(28,W/H,.16,158);
  scene.environment=softbox();scene.environmentIntensity=.55;
  scene.background=new T.Color(0x779bc3);
  const hemi=new T.HemisphereLight(0xfffaff,0xffbb8b,.554);
  const key=new T.DirectionalLight(0xffe6c6,2.72),rim=new T.DirectionalLight(0xffdaa1,2.71),fill=new T.DirectionalLight(0xc0e1ff,.656);
  key.castShadow=true;key.shadow.mapSize.set(4096,4096);key.shadow.bias=-.00015;key.shadow.normalBias=proof?.024:.008;
  const side=proof?21:7;
  Object.assign(key.shadow.camera,{left:-side,right:side,top:side,bottom:-side,near:.5,far:74});key.shadow.camera.updateProjectionMatrix();
  scene.add(key,key.target,rim,rim.target,fill,fill.target,hemi);
  function roomLight(side){
    if(key.shadow.camera.right===side)return;
    Object.assign(key.shadow.camera,{left:-side,right:side,top:side,bottom:-side});
    key.shadow.normalBias=side>7?.019:.008;
    key.shadow.camera.updateProjectionMatrix();
  }
  function light(where,dir){
    const focus=where.clone();key.target.position.copy(focus);rim.target.position.copy(focus);fill.target.position.copy(focus);
    for(const [l,x,y,z] of [[key,-16,26,12],[rim,11,14,-16],[fill,14,4,16]]) l.position.copy(focus).add(V(x,y,z).applyAxisAngle(V(0,1,0),dir));
  }
  const rt=new T.WebGLRenderTarget(W,H,{samples:4,type:T.HalfFloatType,depthTexture:new T.DepthTexture(W,H,T.UnsignedIntType),minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,generateMipmaps:true});
  const fx=new T.Scene(),screen=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const uniforms={rgb:{value:rt.texture},depth:{value:rt.depthTexture},px:{value:new T.Vector2(1/W,1/H)},focal:{value:6},aperture:{value:0},expo:{value:.87}};
  const mat=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,vertexShader:`
    varying vec2 uv0;
    void main(){uv0=uv; gl_Position=vec4(position.xy,0.,1.);}
  `,fragmentShader:`
    varying vec2 uv0;uniform sampler2D rgb,depth;
    uniform vec2 px;uniform float focal,aperture,expo;
    float zAt(vec2 uv){return .16*158./(158.-texture2D(depth,uv).r*(158.-.16));}
    float rand(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
    vec3 film(vec3 x){
      x=max(x-.006,0.);
      return clamp(x*(2.25*x+.126)/(x*(2.05*x+.75)+.176),0.,1.);
    }
    void main(){
      vec2 uv=uv0;
      float z=zAt(uv),grain=rand(gl_FragCoord.xy),v=length((uv-.5)*vec2(1.,.82));
      float farSide=smoothstep(focal+2.55,focal+5.9,z);
      float coc=mix(min(.032,aperture*max(0.,abs(1.-focal/z)-.056)),min(.032,aperture*.62),farSide)/px.y;
      vec3 col=textureLod(rgb,uv,0.).rgb;
      float occlusion=0.;
      if(coc>1.){
        float lod=max(0.,log2(coc*.285));
        vec3 sum=vec3(0.);float w=.0001;;
        vec2 ray=vec2(.919,.394);
        for(int i=1;i<=48;i++){
          ray=mat2(-.73737,-.67549,.67549,-.73737)*ray;
          vec2 offset=uv+ray*sqrt(float(i)/48.)*coc*px;
          vec3 q=textureLod(rgb,offset,lod).rgb;
          float dz=zAt(offset)-z;
          float weight=1.-.998*smoothstep(.19*z,.47*z,-dz)*(1.-smoothstep(focal+2.55,focal+5.9,z+dz));
          sum+=weight*q;w+=weight;
        }
        col=mix(col,sum/w,smoothstep(1.,2.,coc));
      }
      if(coc<12.){
        float radius=min(.041,.35/z);
        vec2 ray=vec2(cos(grain*6.28),sin(grain*6.28));
        for(int i=0;i<12;i++){
          ray=mat2(.707,-.707,.707,.707)*ray;
          float d=(float(i)+1.)/12.;
          vec2 r=ray*radius*d*d*vec2(.5625,1.);
          float a=z-zAt(uv-r),b=z-zAt(uv+r);
          float angle=radius*d*d*z;
          occlusion+=max(0.,max(a,b)-.68*abs(a-b)-.05*angle)/(angle+max(abs(a),abs(b))+.0002);
        }
        col*=clamp(1.-occlusion*.198,.48,1.);
      }
      vec3 halo=.45*textureLod(rgb,uv,4.).rgb+.33*textureLod(rgb,uv,5.6).rgb+.22*textureLod(rgb,uv,7.).rgb;
      col+=max(halo-.68,0.)*.095+halo*.016;
      col*=mix(vec3(1.),vec3(.397,.493,.627),farSide*step(.0001,aperture));
      col=film(col*expo*(1.-.59*v*v));
      float y=dot(col,vec3(.2126,.7152,.0722));
      col=mix(vec3(y),col,1.09);
      col=pow(max(vec3(.0005),col),vec3(.454545));
      gl_FragColor=vec4(col+(grain-.5)*.003,1.);
    }
  `});
  fx.add(new T.Mesh(new T.PlaneGeometry(2,2),mat));
  function shoot(pos,at,fov,ap=.018,focus=at,exposure=.87){
    cam.fov=fov;cam.position.copy(pos);cam.lookAt(at);cam.updateProjectionMatrix();cam.updateMatrixWorld();
    uniforms.focal.value=focus.clone().sub(pos).dot(cam.getWorldDirection(V()));
    uniforms.aperture.value=ap;uniforms.expo.value=exposure;
    if(scene.userData.reflect)scene.userData.reflect(renderer,cam);
    renderer.setRenderTarget(rt);renderer.render(scene,cam);
    const tris=renderer.info.render.triangles;
    renderer.setRenderTarget(null);renderer.render(fx,screen);
    return {tris,pos:pos.toArray(),at:at.toArray(),fov,focus:uniforms.focal.value};
  }
  return {renderer,cam,gl,canvas:renderer.domElement,shoot,light,roomLight};
}
