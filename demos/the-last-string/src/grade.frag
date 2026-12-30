in vec2 uv;out vec4 col;
vec3 glow(float level){
 vec2 s=exp2(level-.74)/size;
 return .25*(textureLod(plate,uv+s,level).rgb+textureLod(plate,uv-s,level).rgb+textureLod(plate,uv+vec2(-s.x,s.y),level).rgb+textureLod(plate,uv+vec2(s.x,-s.y),level).rgb);
}
vec3 film(vec3 x){
 // Smooth display shoulder with reduced saturation above diffuse white.
 x=max(x-.0013,vec3(0.));
 vec3 base=x*(2.18*x+.095)/(x*(2.09*x+.57)+.192);
 return pow(clamp(base,0.,1.),vec3(.4545));
}
void main(){
 vec3 raw=textureLod(plate,uv,0.).rgb;
 vec2 d=uv*2.-1.;
 float stop=log2(size.y/1000.);
 vec3 soft=glow(2.8+stop)*.22+glow(4.3+stop)*.35+glow(5.9+stop)*.43;
 vec3 c=raw*.96+soft*.049;
 c+=max(soft-vec3(.24),vec3(0.))*vec3(.075,.066,.059);
 c*=1.024-.097*dot(d,d)-.025*sq(dot(d,d));
 c=film(c*.94);
 c+=vec3(.003,.007,.012)*(1.-c);
 c+=(hash(gl_FragCoord.xy+fract(sec*3.8)*100.)-.5)*.0042;
 col=vec4(c,1.);
}
