uniform vec3 eye,axisX,axisY,axisZ,key,lx,ly,shadowOrigin;
uniform vec2 size,jitter,sunxy;
uniform float sec,slope,focal,aperture,farblur,area,outer,fire,shift,mist,expo,burst,px;
uniform sampler2D shadowTex,plate;
uniform sampler3D rngTex;
uniform int kind;
const float PI=3.14159265359;
float sq(float a){return a*a;}
float sat(float a){return clamp(a,0.,1.);}
float peak(vec3 v){return max(v.x,max(v.y,v.z));}
float hash(vec2 p){
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1027,.1099));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
}
vec3 hash3(vec2 p){
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1027,.1099));q+=dot(q,q.yzx+33.33);return fract((q.xxy+q.yzz)*q.zyx);
}
float noise3(vec3 p){
 vec3 a=floor(p);vec3 f=fract(p);return texture(rngTex,(a+f*f*(3.-2.*f)+.5)/64.).r;
}
float n2(vec2 q){return noise3(vec3(q,3.));}
vec3 viewP(vec3 p){
 vec3 a=p-eye;return vec3(dot(a,axisX),dot(a,axisY),-dot(a,axisZ));
}
vec4 project(vec3 p){
 vec3 v=viewP(p);float n=.012,f=140.;
 return vec4(v.xy*vec2(.5625,1.)/slope+2.*jitter/size*v.z,((f+n)*v.z-2.*n*f)/(f-n),v.z);
}
vec3 shadowP(vec3 p){
 vec3 d=p-shadowOrigin;return vec3(dot(d,lx)/area,dot(d,ly)/area,-dot(d,key)/12.);
}
vec3 ray(vec2 coord){return normalize(axisX*coord.x*slope+axisY*coord.y*slope-axisZ);}
vec3 vecScreen(vec3 dir){return vec3(dot(dir,axisX),dot(dir,axisY),dot(dir,axisZ));}
