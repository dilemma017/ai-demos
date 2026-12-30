in vec2 uv;out vec4 col;
uniform float weight;
float circle(float z){
 float d=aperture*(1.-focal/max(.065,z));
 return clamp(d,-farblur*1.8,farblur);
}
void main(){
 vec4 raw=textureLod(plate,uv,0.);
 float def=circle(raw.a);
 float rad=abs(def)*size.y;
 vec3 rgb=raw.rgb;
 float sum=1.;
 if(rad>.455){
   vec2 v=vec2(1.,0.);mat2 turn=mat2(-.737368879,.67549,-.67549,-.737368879);
   float phase=hash(gl_FragCoord.xy+37.*jitter)*6.283185;v=vec2(cos(phase),sin(phase));
   for(int i=0;i<TAPS;i++){
     float dist=sqrt((float(i)+.51)/float(TAPS));
     vec2 at=uv+v*(dist*rad)/size;
     vec4 pick=textureLod(plate,at,clamp(log2(rad*.28),0.,3.5));
     pick.a=textureLod(plate,at,0.).a;
     float d=circle(pick.a);
     float k=def<0.?1.:smoothstep(-.15,.42,abs(d)/max(abs(def),.00001)-dist+.44);
     if(pick.a<raw.a*.935 && abs(d)<abs(def)*.61)k*=.058;
     k*=1.+.29*min(3.,peak(pick.rgb));
     rgb+=pick.rgb*k;sum+=k;v=turn*v;
   }
 }
 rgb=rgb/sum;
 col=vec4(rgb*weight*expo,weight);
}
