flat in vec3 centre;
flat in vec4 meta;
flat in mat3 M;
flat in mat3 invM;
out vec4 col;
vec3 reflectSet(vec3 r){
 vec3 d=vecScreen(r);
 vec3 c=vec3(.001,.009,.025)+vec3(.027,.167,.265)*sat(d.y+.31);
 vec2 a=abs(d.xy-vec2(-.42,.621));
 c+=vec3(4.05,4.11,4.18)*(1.-smoothstep(.096,.143,a.y))*(1.-smoothstep(.34,.39,a.x))*smoothstep(-.18,.19,d.z);
 a=abs(d.xy-vec2(.78,.33));
 c+=vec3(4.4,2.351,1.113)*(1.-smoothstep(.025,.051,a.x))*(1.-smoothstep(.226,.289,a.y));
 c+=vec3(.67,1.,1.6)*pow(sat(dot(normalize(vec3(-.8,.33,-.513)),d)),23.);
 c+=vec3(5.,3.31,1.57)*pow(sat(dot(normalize(vec3(.71,.55,-.49)),d)),36.);
 c+=vec3(.401,.148,.037)*max(0.,-d.y);
 return c;
}
void main(){
 vec2 coord=gl_FragCoord.xy/size;
 vec3 rd=ray((coord*2.-1.-jitter*2./size)*vec2(1.77777778,1.));
 vec3 o=invM*(eye-centre),v=invM*rd;
 vec3 vn=normalize(v);
 float t=dot(-o,vn);vec3 h=o+t*vn;
  float delta=1.-dot(h,h);
 if(t<0.)discard;
 if(delta<=.0){
    // Dew clinging to the rind. Sample the geometric surface just outside
    // the spherical cap to draw its contact shadow and refracted foot.
    if(kind!=8||meta.w<.5||delta< -1.62)discard;
    vec4 plate0=textureLod(plate,coord,0.);
    if(plate0.a>=56.)discard;
    vec3 surface=eye+rd*(plate0.a/max(.15,-dot(rd,axisZ)));
    vec3 cap=invM*(surface-centre);
    float v0=length(cap);
    if(v0>1.61||v0<1.)discard;
    float aa=1.-smoothstep(1.09,1.61,v0);
    float ring=exp(-134.*sq(v0-1.024));
    vec3 localSun=normalize(invM*key);
    float down=-dot(localSun,cap);
    float edgeLight=exp(-23.*sq(down-.32));
    vec3 light0=plate0.rgb*(1.-aa*(.08+.31*sat(down))-.117*ring);
    light0+=vec3(.243,.167,.084)*ring*edgeLight;
    vec4 clip0=project(surface);
    gl_FragDepth=.5+.5*clip0.z/clip0.w-.0000006;
    col=vec4(light0,plate0.a);return;
 }
 vec3 local=h-sqrt(delta)*vn;
 vec3 p=centre+M*local;
 vec3 N=normalize(transpose(invM)*local);
 float d=viewP(p).z;
 if(d<.016)discard;
 vec4 clip=project(p);gl_FragDepth=.5+.5*clip.z/clip.w;
 float tint=meta.y;
 float cosA=max(0.,dot(-rd,N));
 vec3 rd1=refract(rd,N,1./mix(1.333,1.368,tint));
 vec3 u=normalize(invM*rd1);
 vec3 leave=local-2.*dot(local,u)*u;
 vec3 N2=normalize(transpose(invM)*leave);
 vec3 outgoing=refract(rd1,-N2,mix(1.333,1.368,tint));
 vec3 p2=centre+M*leave;
 float radius=length(M[0]);
 float strength=meta.z;
 vec3 env=reflectSet(outgoing);
 vec4 back=texture(plate,coord);
 float span=clamp(back.w-d,0.,radius*5.2);
 vec4 rc=project(p2+outgoing*span);
 vec2 coord2=.5+.5*rc.xy/max(.01,rc.w);
 vec4 back2=texture(plate,coord2);
 float edge=1.-smoothstep(.426,.539,max(abs(coord2.x-.5),abs(coord2.y-.5)));
 if(back2.w<d-.03)edge*=.08;
 vec3 transmission=mix(env*.49,back2.rgb,edge);
 transmission*=mix(vec3(.72,.79,.87),vec3(.81,.476,.164),tint)*(.78+.18*cosA);
 transmission+=tint*vec3(.165,.033,.001)*(.5+cosA);
 float fres=.029+.97*pow(1.-cosA,4.4);
 vec3 reflected=reflect(rd,N);
 vec3 refl=reflectSet(reflected);
 if(kind==8&&outer>.002&&meta.w>.5){
   // During the grazing flight the bright source is the sun and the nebula.
   vec3 direction=vecScreen(reflected);
   vec2 atlas=vec2(atan(direction.x,-direction.z),asin(clamp(direction.y,-1.,1.)))*1.12;
   vec3 stars=skyDome(atlas,1.);
   vec3 sunDirection=ray(sunxy);
   float star=pow(sat(dot(reflected,sunDirection)),420.);
   float caustics=pow(sat(dot(refract(rd,N,.75),sunDirection)),47.);
   vec3 sky=vec3(1.,.844,.481)*(14.*star+.834*caustics)+stars*2.7;
   refl=mix(refl,refl*.17+sky,outer);
 }
 float caustic=pow(sat(dot(N,normalize(-key+.67*axisZ))),12.);
 caustic+=pow(sat(dot(N,normalize(.63*axisX-.77*axisY+.59*axisZ))),45.);
 float spec=pow(sat(dot(N,normalize(key-rd))),210.);
 vec3 rgb=mix(transmission,refl,fres*(1.-.33*tint));
 rgb+=vec3(1.,.833,.55)*(caustic*.63*(1.+tint*2.3)+spec*4.);
 rgb+=refl*(kind==9?.091:.224)+vec3(.004,.01,.024);
 if(kind==8&&meta.w>.5){
   vec3 Nskin=normalize(M[2]);
   float shore=smoothstep(-.73,.075,dot(Nskin,N));
   float ao=.485+.515*shore;
   rgb=rgb*ao;
   vec2 scaledCoord=coord+vecScreen(N).xy*.28*radius/max(.019,d);
   vec3 orange=textureLod(plate,scaledCoord,0.).rgb;
   rgb+=orange*vec3(.201,.217,.151)*(.41+.59*shore)*cosA;
   rgb+=vec3(.474,.151,.018)*pow(sat(dot(normalize(key+rd*.26),N)),13.)*shore;
 }
 rgb+=pow(1.-cosA,2.4)*vec3(.069,.145,.218);
 if(kind==9){
    // The amber lens becomes transparent to the deep field it refracts.
    vec2 st=(coord*2.-1.-jitter*2./size)*vec2(1.77777778,1.);
    float frac=meta.w;
    float small=exp(-2.2*sq(sec-9.63));
    vec3 ir=reflect(rd,N);
    rgb+=vec3(.181,.05,.009)*smoothstep(.063,.89,abs(ir.x))*(1.-.79*frac);
    rgb*=1.-.227*smoothstep(.03,.48,small);
    // Warm scattering through fresh juice on the backlit lip. The inside
    // of the drop then clears as the nebula comes into focus.
    float amber=(1.-smoothstep(10.27,11.38,sec));
    float path=pow(cosA,2.1);
    float aureole=exp(-19.*sq(cosA-.437))*(.36+.64*sat(dot(N,-axisY)));
    rgb+=vec3(.243,.073,.001)*amber*(path*.79+.61*aureole);
    float bridge=smoothstep(10.37,11.925,sec);
    vec2 lens=st*(1.+(1.-frac)*(.74+1.56*sq(1.-cosA)));
    vec3 cavern=skyDome(lens,1.);
    float band=smoothstep(.0,.83,cosA);
    rgb=mix(rgb,cavern,bridge*mix(.24+.76*band,1.,frac));
    d=mix(d,focal+.41,frac);
    rgb+=vec3(.8,.33,.06)*smoothstep(.73,.97,1.-cosA)*(.55+.35*bridge)*(1.-frac);
 }
 if(kind==10){
    rgb=rgb*vec3(.45,.617,.764)+vec3(.47,.753,1.)*strength*(.24+.38*meta.x);
    rgb+=vec3(.89,.38,.064)*pow(meta.x,7.)*strength;
 }
 if(kind==11){
    float ca=cosA*cosA;
    vec3 ember=mix(vec3(.28,.574,1.15),vec3(1.29,.43,.039),smoothstep(.17,.55,meta.y));
    rgb=back.rgb+ember*strength*ca*(.61+.56*ca);
 }
 col=vec4(clamp(rgb,0.,12.),d);
}
