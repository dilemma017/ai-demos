in vec2 uv;out vec4 col;
void main(){
 vec2 d=(uv*2.-1.-2.*jitter/size)*vec2(1.7777778,1.);
 col=vec4(skyDome(d,outer),mix(70.,focal+.41,outer));
}
