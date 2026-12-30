in vec3 localP,wp,wn;
in vec2 uv;
flat in vec4 meta;
out vec4 col;
vec3 normalMap(vec3 N,float relief){
 vec3 a=dFdx(wp),b=dFdy(wp);
 vec3 g=cross(b,N),h=cross(N,a);
 float d=dot(a,g);
 return normalize(N-sign(d)*(g*dFdx(relief)+h*dFdy(relief))/max(abs(d),1.e-13));
}
float shadow(vec3 N){
 vec3 q=shadowP(wp+.0017*N)*.5+.5;
 if(max(abs(q.x-.5),abs(q.y-.5))>.498)return 1.;
 float dd=mix(.00008,.00081,1.-sat(dot(N,key)));
 float s=0.;
 for(int i=0;i<12;i++){
  float t=float(i)*2.399963;
  float z=texture(shadowTex,q.xy+vec2(cos(t),sin(t))*(px*1.1*sqrt(float(i)))).r;
  s+=smoothstep(-.00024,.00013,z-q.z+dd);
 }
 return .16+s*.07;
}
// Distances to two nonuniform pulp chambers, germ tint and local longitudinal coordinate.
vec4 cells(vec2 q){
 vec2 i=floor(q),p=fract(q);float a=9.,b=9.,tone=0.,y=0.;
 for(int j=-1;j<=1;j++)for(int k=-1;k<=1;k++){
    vec2 h=vec2(float(j),float(k));vec3 g=hash3(i+h);
    vec2 rel=h+.125+g.xy*.75-p;
    float d=dot(rel,rel);
    if(d<a){b=a;a=d;tone=g.z;y=rel.y;}else b=min(d,b);
 }
 return vec4(sqrt(a),sqrt(b)-sqrt(a),tone,y);
}
// Sub-surface glands. Eight offset seeds in the neighbourhood of the sample.
vec2 glands(vec3 p){
 vec3 i=floor(p);vec3 f=fract(p);vec2 o=vec2(4.,0.);
 for(int j=0;j<8;j++){
    vec3 k=vec3(j&1,(j>>1)&1,(j>>2)&1);vec3 a=i+k;
    vec3 rnd=texelFetch(rngTex,ivec3(a)&ivec3(63),0).rgb;
    vec3 x=k-f+(rnd-.5)*.81;float q=dot(x,x);
    if(q<o.x)o=vec2(q,rnd.y);
 }
 return o;
}
float lobe(vec3 N,vec3 H,float gloss){
 return pow(sat(dot(N,H)),gloss);
}
float band(vec2 r,vec2 extent,float blur){
 vec2 d=smoothstep(extent-vec2(blur),extent+vec2(blur),abs(r));
 return (1.-d.x)*(1.-d.y);
}
void main(){
 vec3 N=normalize(wn),V=normalize(eye-wp);
 if(dot(N,V)<0.)N=-N;
 float seed=meta.x;
 vec3 rimLight=normalize(vec3(.74,.49,-.71));
 vec3 base=vec3(1.,.165,.006);
 float gloss=1.,flesh=0.,soft=0.,ao=1.,emit=0.,wet=.55;
 float front=shadow(N);
 vec3 raw=N;
 vec3 p=localP;
 if(kind==0||kind==1){
   float a=uv.x*PI*2.,b=uv.y*PI;
   vec3 q=vec3(cos(a)*sin(b),cos(b),sin(a)*sin(b));
   float broad=noise3(q*5.2),deeper=noise3(q*12.);
   float surface=noise3(q*85.),rough=noise3(q*236.);
   float micro=noise3(q*401.);
   vec2 holes=glands(q*34.8);
   float gland=exp(-holes.x*(17.+holes.y*15.))*(.48+.92*holes.y);
   float pit=exp(-holes.x*4.);
   float wobble=.0041*deeper+.00171*surface+.00032*rough+.00014*micro-.0039*gland-.00155*pit;
   if(kind==0){
      N=normalMap(N,wobble);
      float blush=smoothstep(.15,.83,broad*.61+deeper*.32+.12*micro);
      base=mix(vec3(.88,.095,.0015),vec3(1.13,.263,.0042),blush);
      base*=.91+.061*rough+.137*surface-.193*gland;
      base=mix(base,vec3(.39,.205,.007),smoothstep(.77,1.,broad)*smoothstep(.7,.99,q.y)*.65);
      base*=1.-.33*exp(-47.*sq(length(q.xz)));
      gloss=.61+surface*.32-gland*.24;
      soft=.075;wet=.58;
      // Pith tears through the little flap at the same spot in fruit coordinates.
      float da=atan(q.z,q.x)-1.091;
      vec2 at=vec2(da*12.7,(b-1.765)*10.33);
      float torn=length(at)+.44*(surface-.5)+.19*(rough-.5)+.24*sin(9.*atan(at.y,at.x))*deeper;
      float core=1.-smoothstep(.59,1.11,torn);
      float rim=exp(-29.*sq(torn-.847));
      float tear=exp(-77.*sq(at.y+at.x*.33))*(1.-smoothstep(.34,1.67,abs(at.x)));
      base*=1.-.53*rim;
      base=mix(base,vec3(.677,.418,.188)*(.69+.32*surface+.19*rough),max(core,.38*tear));
      N=normalMap(N,-.0131*core+.0024*rim+.0034*core*rough);
      gloss*=1.-.69*core;
      if(meta.z>.5)ao*=.79+.21*smoothstep(.0,.08,min(fract(uv.x-uv.y*3.38),1.-fract(uv.x-uv.y*3.38)));
   }else{
      N=normalMap(N,.007*surface+.0017*rough+.001*micro);
      base=mix(vec3(.86,.29,.035),vec3(1.,.85,.57),.22+.55*surface+.21*rough);
      gloss=.15;wet=.08;soft=.37;
   }
 }else if(kind==2){
    // Wedge. Lamellae fan radially; the torn edge is irregular ivory.
    float x=p.x/.779,y=-p.y;
    float z=abs(p.z);
    float r=uv.y,x2=x*x;
    vec3 g=vec3(p.x,-p.y,p.z)+seed*4.;
    float pulp=noise3(g*vec3(7.,4.,11.)),t=noise3(g*vec3(32.,22.,42.));
    float sr=noise3(g*vec3(56.,45.,88.));float gr=noise3(g*251.);
    vec2 q=vec2(x*(1.124-.516*y)*20.9+.43*sin(x*8.6+y*4.53),y*6.46+x2*2.22);
    q+=vec2(seed*13.+.874*pulp+.369*t,.83*pulp+.167*sr);
    vec4 sac=cells(q);
    float cap=smoothstep(.79,.975,r);
    vec4 tail=cells(vec2(x*19.+.38*t,p.z*21.+seed*21.+.5*pulp));
    sac=mix(sac,tail,cap);
    // Finer fluid chambers beneath the intact membrane refract some of
    // the same window, offset by the direction of the incident ray.
    vec2 shiftQ=vec2(dot(V,N),1.-dot(V,N))*.32;
    vec4 depthCell=cells(q*vec2(1.47,1.66)+vec2(.51,.21)+shiftQ+vec2(.41*t,.19*sr));
    float focused=pow(sat(1.-depthCell.x*1.17),2.);
    float seam=1.-smoothstep(.0,.142,sac.y);
    float strand=n2(vec2(q.x*4.6+.94*pulp,q.y*1.6));
    float thin=pow(sat(strand),5.);
    float line=(1.-smoothstep(.0,.03,abs(sac.x-.34)))*.06;
    float fine=pow(sat(n2(vec2(x*20.+pulp,y*180.+x2*81.+sr*2.7))),3.);
    float centre=(1.-smoothstep(.009,.136,r+.038*(pulp-.5)));
    float white=smoothstep(.77,1.05,r+.087*(pulp-.5)+.047*(sr-.5))*(.43+.38*strand+.24*fine);
    white=sat(white+.893*centre+.06*sr+.093*seam+.2*thin+smoothstep(.78,.97,abs(x))*.66);
    float relief=-.00628*sac.x+.0024*sqrt(max(0.,sac.y))-.00086*seam+.0008*strand+.00023*gr+.0034*t+.0012*sr+.0022*white+.001*fine;
    N=normalMap(N,relief);
    float fibre=.068*thin+.077*fine+.015*seam;
    float film=pow(sat(noise3(g*vec3(15.,7.,6.))*.61+sr*.07+t*.29),3.);
    float veil=pow(sat(n2(vec2(x*76.+1.1*pulp,y*9.1+x2*5.7))),5.)*smoothstep(.2,.8,sr);
    white=sat(white*.88+fibre*.34+.43*film+.197*veil);
    float red=(.72+.34*sac.z+.11*t+.15*focused+.14*depthCell.z);
    base=vec3(red,.064+.105*sac.z+.041*pulp,.0028+.003*gr)*(.71+.29*sr+.157*strand+.154*line);
    base+=vec3(.183,.079,.011)*focused+vec3(.1,.045,.009)*depthCell.y;
    base=mix(base,vec3(1.,.84,.52)*(.74+.32*gr),sat(pow(white,1.55)+fibre));
    ao=(.78+.22*smoothstep(.028,.39,r))*(.92+.08*t);
    ao*=mix(.53+.47*smoothstep(.4,.96,r),1.,meta.y);
    flesh=.646-.48*white;
    emit=(.025+.18*sqrt(max(0.,sac.y))+.058*line)*(1.-white);
    gloss=.845-.591*white;wet=.59-.3*white;
 }else if(kind==3){
    float a=uv.x;
    float k=noise3(vec3(a*89.,uv.y*17.,seed));
    float path=sin(uv.y*31.+uv.x*97.+k*1.8);
    base=mix(vec3(.81,.48,.21),vec3(1.05,.963,.79),.48+.46*k+.105*path);
    N=normalMap(N,.000135*path+.00015*k);
    soft=.53;gloss=.31;emit=.068;wet=.26;
    front=mix(front,1.,.37);
 }else if(kind==4||kind==5){
    vec2 u=uv;float blade=abs(u.y-.5);
    float co=n2(u*vec2(21.,7.)),skin=n2(u*vec2(144.,95.));
    float midrib=exp(-blade*103.);
    float side=pow(sat(.5+.5*cos((u.x-.22*blade+.027*co+.045*blade*blade)*83.)),12.)*(1.-blade*1.8);
    float pore=.00039*skin+.0023*co+.0027*midrib-.0021*side;
    N=normalMap(N,pore);
    base=mix(vec3(.009,.051,.003),vec3(.12,.31,.009),.07+.52*co+.095*skin+.36*midrib+.19*side+.21*blade);
    if(kind==4)base=mix(base,vec3(.295,.138,.016),.48*co);
    gloss=.53;soft=.35;wet=.29;
 }else if(kind==6){
    float g=noise3(localP*vec3(5.,2.,5.)+seed);
    float j=noise3(localP*15.7+seed*3.);
    float u=noise3(localP*vec3(41.,6.,41.)+seed*4.);
    float pith=.55*smoothstep(.72,1.03,abs(p.y))+.084*pow(g,3.);
    N=normalMap(N,.0035*g+.00055*u+.00173*j);
    base=mix(vec3(.878+.25*g,.054+.169*fract(seed)+.059*j,.003+.004*u),vec3(1.,.69,.29),pith);
    soft=.175;flesh=.674;emit=.038+.076*g;gloss=.914;wet=.81;
    ao=.51+.49*smoothstep(-.52,.62,p.z+.24*p.y);
 }
 float NV=sat(dot(V,N));float fres=pow(1.-NV,4.);
 float facing=sat(dot(raw,V));
 vec3 refl=reflect(-V,N);
 float nl=dot(N,key),rim=dot(N,rimLight);
 float facingLight=sat((nl+.19+.16*soft)/1.19);
 vec3 keyPower=vec3(1.24,1.13,.985);
 vec3 ambient=vec3(.087,.079,.081)+vec3(.077,.086,.117)*(.5+.5*N.y);
 vec3 back=vec3(1.26,.9,.51)*max(0.,rim);
 vec3 light=ambient+keyPower*facingLight*front+back*.69;
 light+=vec3(.52,.208,.056)*max(0.,dot(N,normalize(vec3(-.25,-1.,-.51))));
 light+=vec3(.078,.39,.69)*max(0.,dot(N,normalize(vec3(-.83,.08,-.66))));
 vec3 transmitted=vec3(1.25,.285,.017)*(.075+.78*pow(1.-facing,1.63)+.32*sat(-rim))*(.46+.54*front);
 vec3 rgb=base*(light+.53*soft+.5*flesh+emit)*ao+transmitted*flesh*ao;
 vec3 H=normalize(V+key),B=normalize(V+rimLight);
 float wide=lobe(N,H,48.)*.087+lobe(N,H,340.)*.21;
 float spec=lobe(N,B,42.)*.52+lobe(N,B,238.)*1.76;
 vec3 specular=vec3(1.,.957,.864)*wide*front+vec3(1.,.906,.733)*spec;
 specular+=vec3(.47,.74,1.14)*(.105*lobe(N,normalize(V+normalize(vec3(-.84,.27,-.55))),31.)+1.23*lobe(N,normalize(V+normalize(vec3(-.84,.27,-.55))),697.));
 vec3 d=vecScreen(refl);
 specular+=vec3(1.16,1.04,.987)*band(d.xy-vec2(-.34,.76),vec2(.432,.074),.036)*smoothstep(-.11,.36,d.z)*wet;
 specular+=vec3(1.02,.855,.56)*band(d.xy-vec2(.83,.19),vec2(.031,.28),.016)*wet;
 specular+=vec3(.61,.914,1.2)*band(d.xy-vec2(-.92,-.13),vec2(.014,.22),.013)*wet;
 rgb+=specular*gloss*(.61+1.03*fres);
 rgb+=pow(1.-facing,3.8)*mix(vec3(.084,.173,.274),vec3(1.43,.78,.28),sat(rim))*gloss;
 if(kind==3)rgb+=vec3(.105,.083,.061)+vec3(.56,.39,.12)*pow(1.-facing,3.);
 if(kind==2){
    rgb*=vec3(.694,.606,.562);
    rgb+=.045*vec3(1.,.187,.016)*pow(1.-facing,1.4);
    vec3 clearN=normalize(mix(raw,N,.421));
    float luster=lobe(clearN,normalize(V+key),94.);
    float skin=lobe(clearN,normalize(V+rimLight),71.);
    float fre=pow(1.-sat(dot(V,clearN)),3.);
    vec3 topFilm=vec3(1.,.954,.891)*(.119*luster*front+.23*skin+.081*fre);
    rgb+=topFilm*(.36+.44*noise3(localP*vec3(41.,28.,14.))+.18*front);
    rgb+=vec3(.047,.011,.0006)*smoothstep(.0,.54,1.-abs(localP.x));
 }
 if(kind==0)rgb*=vec3(.929,.858,.829);
 if(kind==6){
   float fluence=.55+.19*noise3(localP*2.7+seed)+.26*front;
   float wall=pow(facing,1.63);
   rgb*=vec3(.691,.537,.395)*fluence;
   rgb+=vec3(.29,.041,.002)*pow(1.-wall,2.)*(.46+.47*front);
   rgb+=specular*.25*pow(facing,1.45);
   vec3 r=localP+seed;
   float motes=noise3(r*vec3(21.,8.,26.));
   float sheen=noise3(r*vec3(4.,2.,3.));
   float lightPocket=(.26+.57*motes+.32*sheen)*pow(facing,1.77);
   float wrinkle=pow(1.-sat(abs(dot(normalize(wn),V))),1.84);
   float flake=pow(noise3(r*vec3(52.,15.,49.)),6.);
   float thin=pow(noise3(r*vec3(11.,6.,9.)),4.);
   rgb*=vec3(.71,.71,.536)*(.68+.3*sheen+.18*motes);
   rgb+=vec3(1.,.26,.014)*lightPocket*lightPocket*(.24+.16*sat(dot(key,N))+.42*thin);
   rgb+=vec3(.627,.269,.034)*(.22*wrinkle+.435*flake)*front;
   rgb+=vec3(.46,.131,.011)*sheen*pow(max(.0,-rim),3.)*pow(facing,.79);
   rgb+=specular*(.089+.12*thin);
   rgb*=1.-.29*pow(1.-front,2.);
   float pit=exp(-19.*sq(abs(localP.y)-.75))*.21;
   float wetRipple=n2(vec2(uv.x*33.+4.*motes,uv.y*8.05+sheen));
   rgb*=vec3(1.,.906+.161*sheen,.92)*(1.-.14*pit);
   rgb+=vec3(.079,.029,.005)*wetRipple*front;
   rgb+=vec3(.99,.757,.492)*pow(wetRipple,.1)*pow(facing,4.)*max(.0,thin-.398)*.61;

 }
 if(sec>14.1&&sec<20.){
   float q=smoothstep(14.55,15.95,sec)*(1.-smoothstep(17.31,18.96,sec));
   float halo=pow(1.-facing,3.91);
   rgb*=mix(vec3(1.),vec3(.91,.721,.61),q);
   rgb+=q*halo*vec3(1.,.273,.041)*(.51+2.46*max(0.,nl));
 }
 float distance=viewP(wp).z;
 float haze=(1.-exp(-.026*max(0.,distance-1.)*mist));
 rgb=mix(rgb,vec3(.042,.153,.31),haze);
 col=vec4(clamp(rgb,0.,20.),distance);
}
