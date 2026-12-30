in vec3 localP,wp,wn;
in vec2 uv;
flat in vec4 meta;
out vec4 col;
vec3 surroundings(vec3 v){
  float n=noise3(v*2.7+.058*shift);
  vec3 c=vec3(.001,.008,.031)+vec3(.025,.088,.251)*pow(n,2.);
  c+=vec3(.7,.19,.018)*smoothstep(.84,.99,dot(v,normalize(vec3(.48,.62,-.51))));
  c+=vec3(.8,.19,.018)*pow(sat(dot(v,normalize(vec3(-.72,.05,.44)))),18.);
  c+=vec3(3.,4.74,7.98)*pow(sat(dot(v,normalize(vec3(-.19,.86,.43)))),136.);
  c+=vec3(8.,5.8,2.2)*pow(sat(dot(v,normalize(vec3(.75,-.53,.61)))),41.);
  return c;
}
void main(){
 vec3 N=normalize(wn),V=normalize(eye-wp);
 if(dot(V,N)<0.)N=-N;
 float d=viewP(wp).z;
 float crystal=meta.x;
 vec3 p=localP*vec3(6.,4.1,7.1)+meta.y;
 float s=noise3(p*.69),u=noise3(p*2.56),j=noise3(p*12.7);
 vec3 micro=vec3(s-.5,u-.5,j-.5);
 N=normalize(N+.061*micro);
 vec3 R=reflect(-V,N);
 float fac=sat(dot(V,N));
 vec3 T=refract(-V,N,.735);
 vec3 light=surroundings(R);
 vec2 delta=vecScreen(T).xy+vecScreen(N).xy*.465;
 vec2 st=gl_FragCoord.xy/size;
 vec2 samplePt=st+delta*(.086+.486*uv.y);
 vec3 b=textureLod(plate,clamp(samplePt,0.,1.),0.).rgb;
 b.r=textureLod(plate,samplePt+delta*.011,0.).r;
 b.b=textureLod(plate,samplePt-delta*.011,0.).b;
 vec3 colr=mix(b.rgb,surroundings(T),clamp(.17+.74*smoothstep(.38,.57,max(abs(samplePt.x-.5),abs(samplePt.y-.5))),0.,1.));
 float bright=.16*pow(1.-smoothstep(.0,.09,uv.x),2.)+.82*pow(1.-fac,3.)+.39*pow(uv.y,3.);
 float vein=1.-smoothstep(.004,.037,abs(noise3(p*.83+u*.36)-.56));
 float frost=smoothstep(.756,.95,j)*smoothstep(.59,.86,u)*.48+.071*vein;
 vec3 ice=mix(vec3(.51,.84,1.),vec3(1.,.62,.31),smoothstep(.28,.65,crystal));
 vec3 glow=mix(vec3(.065,.259,.71),vec3(.73,.179,.012),smoothstep(.51,.68,crystal));
 vec3 rgba=colr*ice*(.2+.67*s+.534*uv.y)*fac+light*(.32+bright)+glow*(.015+.25*bright+frost);
 vec3 sun=normalize(ray(sunxy));
 rgba+=vec3(1.,.731,.34)*(13.*pow(sat(dot(R,sun)),164.)+.42*pow(sat(dot(-V,sun)),21.)*uv.y);
 rgba+=bright*(2.+.2*s)*glow*pow(sat(dot(V,N)),.43)*abs(localP.y);
 col=vec4(rgba,d);
}
