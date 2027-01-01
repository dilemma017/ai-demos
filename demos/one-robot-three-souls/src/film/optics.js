// Two independent performances share the same rig and the same perspective.
// A specular ray below the floor is a ray from a camera at the opposite height.
const parts=MASTER?3:1,pad=MASTER?32:8,subH=H/parts,tileH=subH+2*pad
if(!CAPS.float||!CAPS.samples.includes(4))throw Error('Missing 16F / four-sample coverage')
const target=()=>new T.WebGLRenderTarget(W,tileH,{type:CAPS.float?T.HalfFloatType:T.UnsignedByteType,samples:CAPS.samples.includes(4)?4:0,depthBuffer:true,stencilBuffer:false})
const direct=target(),glass=target(),reflectionCamera=camera.clone(),comp=new T.Scene(),screenCam=new T.OrthographicCamera(-1,1,1,-1,.1,3)
const ui={tile:{value:new T.Vector3(0,pad,tileH)},night:{value:universe},exposure:{value:0},directMap:{value:direct.texture},mirrorMap:{value:glass.texture},hallMap:{value:theatre},
 res:{value:new T.Vector2(W,H)},lens:{value:0},when:{value:0},eye:{value:V()},baseDir:{value:V()},dX:{value:V()},dY:{value:V()},
 cue:{value:V()},echo:{value:V()},signal:{value:V()},mirrorSignal:{value:V()},wide:{value:0},macro:{value:0},reply:{value:0},realLight:{value:0},ghostLight:{value:0}}
for(const k of Object.keys(mood(0)))if(k!=='t')ui[k]={value:0}
const finalMat=new T.ShaderMaterial({uniforms:ui,transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendEquation:T.AddEquation,depthTest:false,depthWrite:false,vertexShader:`
void main(){gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`
uniform sampler2D night;
uniform vec3 tile;
uniform float fire,pool,joy,volley,ruby,purple,dark,solo,boom,chorus,cosmo,chord,rise,coda,fuel;
uniform sampler2D directMap,mirrorMap,hallMap;uniform float exposure;
uniform vec3 eye,baseDir,dX,dY,cue,echo,signal,mirrorSignal;
uniform vec2 res; uniform float lens,when,macro,wide,reply,realLight,ghostLight;
float hash(vec2 p){
 vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
float sq(float v){return v*v;}
vec3 linearToDisplay(vec3 v){
 v=max(v,vec3(0.));
 // Warm, soft shoulder on the porcelain; the cyan edge remains saturated.
 vec3 a=(v*(2.51*v+.03))/(v*(2.43*v+.59)+.14);
 return pow(clamp(a,0.,1.),vec3(.45455));
}
float ring(float x,float r,float w){
 float dx=max(fwidth(x)*.68,.0007);
 return (1.-smoothstep(w,w+dx,abs(x-r)))*min(1.,w*1.7/dx);
}
vec3 skyDome(vec3 dir){
 vec2 tex=vec2(atan(dir.x,-dir.z)*.15915494+.526+.002*(when-50.),asin(clamp(dir.y,-1.,1.))*.318309886+.5);
 vec3 c=texture2D(night,tex).rgb;
 vec2 raw=tex*vec2(164.,229.);
 float whorl=.56*noise(raw*.121)+.294*noise(raw*.54)+.145*noise(raw*1.343);
 float nebula=pow(max(0.,whorl),1.81);
 c*=.243+.851*smoothstep(.09,.661,whorl);
 c+=vec3(.115,.061,.17)*nebula*exp(-.82*abs(dir.x));
 vec2 p=dir.xy+.32*dir.z;
 vec2 g=tex*vec2(128.,67.);
 vec2 id=floor(g);
 float j=hash(id);
 float d=length(fract(g)-(.11+.78*vec2(j,hash(id+1.))));
 float f=smoothstep(.868,.99,hash(id*1.431))*(.77+.22*sin(14.*j+3.1*when));
 float twinkle=f*exp(-d*d*520.);
 vec3 sky=vec3(.0019,.006,.027)+(.75+cosmo*.39)*(c*.717+c*c*.91);
 sky+=vec3(.30,.615,1.)*twinkle*2.7;
 return sky;
}
// Finial, sliding ribs and radial coffers, hit on a plane high above the
// three performers. The physical aperture expands independently of the lens.
vec3 oculus(vec3 o,vec3 r,float R){
 float altitude=5.84;
 vec2 p=o.xz+r.xz*(altitude-o.y)/max(.0001,r.y);
 float radius=length(p);
 float a=atan(p.x,-p.y),t=when;
 float burst=smoothstep(48.6,50.35,t);
 float opening=R*.835*burst*(.987+.013*cos(a*24.));
 float edge=radius-opening;
 vec3 galaxy=skyDome(r);
 float w=radius/R;
 float lobe=cos(a*48.+.65*sin(w*7.7));
 vec3 base=vec3(.006,.009,.023)*(1.+.44*lobe);
 float line=ring(lobe,1.,.026)+.64*ring(lobe,-1.,.031);
 float borders=ring(w,.876,.0032)+ring(w,.894,.002)+ring(w,.952,.002)+ring(w,.961,.003);
 float rim=ring(edge,.017,.024)+.4*ring(edge,.167,.016);
 float cut=pow(max(0.,cos(a*96.)),7.)*ring(w,.918,.012);
 float bead=pow(max(0.,cos(a*144.)),12.)*ring(w,.853,.008);
 float inlay=ring(w,.885+.019*sin(a*48.),.003)+.7*ring(w,.936+.009*cos(a*96.),.0017);
 float design=(.15*line+.64*borders+.6*cut+.75*bead+.29*inlay);
 vec3 gold=vec3(1.,.493,.114);
 vec3 panel=base+gold*design*mix(.032,.72,chorus);
 panel+=vec3(.05,.037,.09)*smoothstep(.72,.79,w);
 vec3 c=mix(galaxy,panel,smoothstep(-.012,.013,edge));
 float inner=exp(-abs(edge)*7.);
 c+=gold*(1.22*rim+.27*inner)*chorus+vec3(.085,.134,.45)*exp(-abs(edge)*1.13)*cosmo;
 return c;
}
vec3 boxes(vec3 o,vec3 r){
 float R=6.4+3.96*chorus;
 float b=dot(o.xz,r.xz),a=max(.00001,dot(r.xz,r.xz));
 float t=(-b+sqrt(max(0.,b*b-a*(dot(o.xz,o.xz)-R*R))))/a;
 vec3 p=o+t*r;
 float azimuth=atan(p.x,-p.z)-.145*(1.-chorus);
 float ay=abs(azimuth);
 float wallHeight=mix(10.0531,7.36,chorus);
 vec2 st=vec2(.5+azimuth*.15915494,p.y/wallHeight);
 float k=mix(2.56,2.29,wide)+macro*1.95;
 k=mix(k,.41,chorus);
 vec3 c=textureLod(hallMap,st,k).rgb;
 vec3 low=textureLod(hallMap,st,k+1.48).rgb;
 c=c*.47+.41*low+low*low*1.87;
 c*=.81+.38*smoothstep(.35,1.15,ay);
 c*=.56+.44*smoothstep(-.1,.9,p.y);
 float fade=smoothstep(.04,.74,p.y)*(.74+.26*smoothstep(.18,.67,ay));
 vec3 hall=c*vec3(.155,.148,.173)*fade;
 hall*=max(.051,1.-.78*pool-.707*solo-.426*fuel+.418*rise-.61*coda);
 hall*=vec3(1.)+fire*vec3(.61,-.07,-.29)+joy*vec3(-.2,-.25,1.15);
 if(chorus>.001&&p.y>0.){
   float signal=1.-smoothstep(.0,.48,(.13*p.y+.29*ay)-(when-48.46)*1.48);
   float level=(.77+.23*signal);
   float gallery=p.y*.9915-.026*pow(max(0.,ay-.323)*7.2,2.);
   vec2 g=vec2((ay-.321)*7.19,(p.y/wallHeight-.0156-.00074*sq(max(0.,ay-.323)*7.19))*7.64);
   float loc=abs(fract(g.y-.159)-.5);
   float edge=abs(fract(g.y-.67)-.5);
   float lead=pow(.5+.5*cos(g.x*6.283),5.);
   float lit=1.-smoothstep(.08,.14,g.y+ay*.72+hash(floor(g))*.44-3.93*(when-48.46));
   vec3 tint=mix(vec3(1.,.072,.013),vec3(.52,.037,1.),smoothstep(-.18,.18,azimuth));
   tint=mix(tint,vec3(1.,.52,.118),.32+.67*chord);
   float fillet=(exp(-108.*edge)+.24*exp(-13.1*edge))*(.67+.33*lead);
   float lines=pow(max(0.,cos(g.x*50.2655)),10.)*exp(-sq(32.*edge));
   float rays=(.65+1.5*lead)*exp(-sq((g.y+ay*.8-(when-48.46)*3.94)*2.1));
   float dim=.36+.64*pow(.5+.5*sin(azimuth*2.39+g.y*.57-when*1.52),2.);
   float sweeping=exp(-abs(ay-1.23*mod(when-48.09,2.52))*2.);
   float chandelier=exp(-sq(3.5*(fract(g.x)-.5))-.514*abs(g.y-2.8));
   float unfold=smoothstep(.03,.52,p.y);
   hall+=chorus*(.439*c*lit*(.64+.47*dim)+tint*(.292*fillet+.38*lines+.009*lead+.226*rays)*signal*dim)*smoothstep(.29,.374,ay)*unfold;
   hall+=chorus*vec3(.118,.05,.009)*sweeping*chandelier;
   if(p.y>5.84)hall=mix(hall,oculus(o,r,R),chorus);
   else hall+=chorus*vec3(.87,.41,.068)*(.25*ring(p.y,5.62,.023)+.33*ring(p.y,5.759,.037)+.011*exp(-abs(p.y-5.73)*2.));
 }
 return hall;
}
vec3 atmosphere(vec2 p,float energy,float cool){
 float t=.1*when;
 float r=dot(p*vec2(1.1,1.03),p*vec2(1.1,1.03));
 float n=.5*noise(p*6.+t)+.24*noise(p*11.-t)+.11*noise(p*23.+t)+.1;
 float ratio=(p.x+.12*(1.-solo))/max(.05,1.08-p.y);
 float cone=exp(-ratio*ratio*3.9);
 float stream=noise(vec2(ratio*17.+t,2.5))+.42*noise(vec2(ratio*53.-t,1.));
 float beams=pow(max(0.,stream),3.3)*cone*max(0.,p.y+.36);
 vec3 lake=vec3(.009,.077,.131)+cool*vec3(.0,.051,.084);
 vec3 mist=lake*exp(-r*8.6)*(.46+n)*(.58+energy*.14)+vec3(.031,.102,.136)*beams;
 vec3 cerulean=vec3(.013,.079,.275);
 vec3 bronze=vec3(.289,.031,.009);
 vec3 tint=mix(vec3(.021,.102,.136),bronze,fire+.87*ruby);
 tint=mix(tint,vec3(.122,.025,.269),joy+.86*purple);
 tint=mix(tint,cerulean,pool+.63*fuel);
 tint=mix(tint,vec3(.041,.114,.152),chorus);
 tint=mix(tint,vec3(.246,.125,.043),chord);
 mist=tint*(exp(-r*7.9)*(.39+n)*(.58+energy*.14)+.82*beams);
 float spot=pow(max(0.,1.-smoothstep(.085,.29,abs(p.x)/max(.11,1.4-p.y))),1.8);
 mist=mix(mist,spot*vec3(.097,.154,.265)*(.37+.26*n+.15*beams)*smoothstep(-.439,.172,p.y),solo*.917);
 mist*=1.-.55*chorus;
 return mist+vec3(.0012,.0038,.0085);
}
vec3 flare(vec2 p,float power,vec3 color){
 float r=length(p);
 float film=exp(-44.*r)*.186+exp(-178.*r)*1.14+exp(-670.*r)*3.66;
 film+=.093*exp(-abs(p.y)*860.-abs(p.x)*14.);
 return power*(color*film+vec3(.41,.37,.31)*exp(-1250.*r));
}
void main(){
 vec2 uv=gl_FragCoord.xy/res,p=(gl_FragCoord.xy-.5*res)/res.y;
 vec3 ray=normalize(baseDir+2.*lens*(p.x*dX+p.y*dY));
 
 vec3 down=vec3(1.,-1.,1.);
 vec3 sky=boxes(eye,ray)+atmosphere(p-cue.xy,realLight,0.);
 vec2 tileUV=vec2(uv.x,(gl_FragCoord.y-tile.x+tile.y)/tile.z);
 vec4 hero=texture2D(directMap,tileUV);
 vec2 fp=eye.xz+ray.xz*eye.y/max(.0001,-ray.y);
 float rad=length(fp);
 float floorMask=1.-smoothstep(6.26+3.96*chorus,6.42+3.96*chorus,rad);
 if(floorMask>.0){
  vec3 room=.56*boxes(eye*down,ray*down)+1.15*atmosphere((p-echo.xy)*vec2(1.,-1.),ghostLight,reply);
  vec2 mirrored=vec2(tileUV.x,1.-tileUV.y);
  vec2 flow=fp*vec2(2.19,3.83)+vec2(.07,-.32)*when;
  float bend=noise(flow)+.37*noise(3.41*flow-.3*when);
  float wave=(sin(17.*rad-6.1*when+2.7*bend)+.47*sin(12.*fp.x+40.*fp.y-5.3*when+4.*bend))*exp(-.027*rad*rad);
  mirrored.y+=.0043*wave*pool*res.y/tile.z;
  mirrored.x+=.0013*pool*sin(rad*21.-8.*when);
  float etch=noise(fp*vec2(10.,133.))-.5;
  float grain=hash(gl_FragCoord.xy)-.5;
  
  float horizon=smoothstep(.17,1.1,rad);
  vec4 ghost=texture2D(mirrorMap,mirrored);
  vec3 surfaceColor=mix(vec3(.0015,.002,.003),vec3(.002,.006,.011),horizon);
  float shadow=.8*exp(-dot(fp,fp)*4.)+.83*exp(-dot(fp-vec2(-.33,.39),fp-vec2(-.33,.39))*44.)+.83*exp(-dot(fp-vec2(.33,.25),fp-vec2(.33,.25))*44.);
  float lines=ring(rad,.87,.0043)+.49*ring(rad,.904,.0017)+.75*ring(rad,1.87,.007)+.44*ring(rad,1.91,.003)+.31*ring(rad,2.65,.0025);
  float ang=atan(fp.x,fp.y);
  float jewels=pow(.5+.5*cos(ang*72.),20.)*ring(rad,1.891,.012);
  vec3 filigree=vec3(.351,.188,.052)*(lines+jewels)*(.22+.85*pow(.5+.5*cos(5.*ang+1.),3.));
  surfaceColor+=vec3(.002,.003,.004)*(etch+.25*grain);
  float strength=.76+.139*reply+.011*etch+.081*coda-.244*chorus;
  float sideShadow=exp(-dot(fp-vec2(-1.48,-.21),fp-vec2(-1.48,-.21))*4.)+exp(-dot(fp-vec2(1.48,-.21),fp-vec2(1.48,-.21))*4.);
  shadow+=sideShadow*(rise+chorus+.8*coda)*.83;
  if(pool>.001){
    vec3 glitter=skyDome(ray*down);
    float shimmer=pow(max(0.,.5+.47*wave*.66),6.);
    float water=exp(-abs(fp.y)*.49);
    surfaceColor+=pool*(.236*glitter+vec3(.015,.052,.097)*shimmer*(.39+water));
    float current=0.;
    for(int i=0;i<10;i++){
     float start[10]=float[10](12.13,13.24,14.14,14.77,15.79,16.53,17.18,18.42,18.73,19.03);
     float age=when-start[i];
     float dr=rad-1.534*age+.017*(bend-.7);
     current+=smoothstep(0.,.27,age)*(1.-smoothstep(.67,2.38,age))*(exp(-29.*abs(dr))+.23*exp(-19.*abs(dr-.106)));
    }
    filigree=mix(filigree,vec3(.044,.213,.505)*current,pool);
  }
  filigree+=vec3(.067,.181,.42)*ring(rad,.922,.016)*solo;
  filigree+=chorus*vec3(.748,.337,.045)*(lines*.39+.275*jewels+.24*ring(rad,3.55,.014))*(.32+.69*pow(.5+.5*cos(ang*11.+when*3.),4.));
  float attenuation=1.-clamp(shadow,0.,.94);
  vec3 under=ghost.rgb+(1.-ghost.a)*room*.46;
  under+=flare(p-mirrorSignal.xy,ghostLight,mix(vec3(1.,.34,.04),vec3(.06,.68,1.),reply));
  vec3 floorColor=(surfaceColor+under*strength*vec3(.92,.975,1.))*attenuation+filigree*(1.-.91*ghost.a);
  sky=mix(sky,floorColor,floorMask);
 }
 vec3 sceneColor=hero.rgb+(1.-hero.a)*sky;
 vec3 tone=mix(vec3(1.,.35,.043),vec3(.088,.61,1.),pool+solo);
 tone=mix(tone,vec3(.563,.047,1.),joy);
 tone=mix(tone,vec3(1.,.121,.012),fire);
 sceneColor+=flare((p-signal.xy)/(1.+macro*1.26),realLight,tone);
 sceneColor+=vec3(.139,.086,.029)*boom*exp(-3.*dot(p,p));
 sceneColor+=vec3(.126,.047,.012)*exp(-17.*abs(when-54.315))*exp(-1.8*dot(p,p));
 float vig=dot(p*vec2(.88,1.18),p*vec2(.88,1.18));
 sceneColor*=1.-.77*smoothstep(.072,.955,vig);
 vec3 result=linearToDisplay(sceneColor*.93);
 result+=(hash(gl_FragCoord.xy+floor(when*60.))-.5)*.007;
 result*=1.-.993*dark;
 result*=1.-smoothstep(57.697,57.966,when);
 gl_FragColor=vec4(exposure>0.?result*result*exposure:result,1.);
}`})
const quad=new T.Mesh(new T.PlaneGeometry(2,2),finalMat);quad.frustumCulled=false;comp.add(quad)
