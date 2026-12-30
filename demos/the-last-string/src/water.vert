layout(location=0) in vec3 corner;
layout(location=3) in vec4 org;
layout(location=4) in vec4 ax;
layout(location=5) in vec4 ay;
layout(location=6) in vec4 az;
flat out vec3 centre;
flat out vec4 meta;
flat out mat3 M;
flat out mat3 invM;
void main(){
 centre=org.xyz;meta=vec4(org.w,ax.w,ay.w,az.w);
 M=mat3(ax.xyz,ay.xyz,az.xyz);invM=inverse(M);
 float r=max(length(M[0]),max(length(M[1]),length(M[2])));
 float z=viewP(centre).z;
 vec3 q=centre+(axisX*corner.x+axisY*corner.y)*r*min(8.,1.53+1.46*r/max(.02,z-r));
 gl_Position=project(q);
 if(z<.024||r<.000012)gl_Position=vec4(3.,3.,3.,1.);
}
