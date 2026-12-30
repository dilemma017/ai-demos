layout(location=0) in vec3 p;
layout(location=1) in vec3 n;
layout(location=2) in vec2 st;
layout(location=3) in vec4 org;
layout(location=4) in vec4 ax;
layout(location=5) in vec4 ay;
layout(location=6) in vec4 az;
out vec3 localP,wp,wn;
out vec2 uv;
flat out vec4 meta;
void main(){
 mat3 m=mat3(ax.xyz,ay.xyz,az.xyz);
 wp=org.xyz+m*p;localP=p;uv=st;
 wn=m*(n/max(vec3(1e-12),vec3(dot(ax.xyz,ax.xyz),dot(ay.xyz,ay.xyz),dot(az.xyz,az.xyz))));
 meta=vec4(org.w,ax.w,ay.w,az.w);
 #ifdef DEPTHONLY
 gl_Position=vec4(shadowP(wp),1.);
 #else
 gl_Position=project(wp);
 #endif
}
