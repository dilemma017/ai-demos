float cloud(vec3 p){
 float v=0.,a=.59;
 mat3 tilt=mat3(.8,0.,.6,-.36,.8,.48,-.48,-.6,.64);
 for(int i=0;i<6;i++){
   float n=noise3(p);
   v+=a*(1.-abs(n*2.-1.));p=tilt*p*2.06+7.13;a*=.56;
 }
 return v;
}
float stars(vec2 p,float scatter){
 vec2 v=floor(p);
 vec3 a=hash3(v);
 vec2 f=fract(p)-(.22+.56*a.xy);
 float q=length(f)*scatter*1.37;
 float c=pow(a.z,13.);
 return c*(.23+2.35*c)*(exp(-q*q*9.)+.113*exp(-q*q*1.1));
}
vec3 skyDome(vec2 d,float blend){
 vec3 r=ray(d);
 float angle=shift*.11;
 vec2 k=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*d;
 float back=exp(-.38*sq(d.x-.52)-.84*sq(d.y-.08));
 float streak=exp(-3.17*sq(k.y-.29*k.x-.15)-.56*sq(k.x-.45));
 vec3 base=vec3(.0012,.0038,.012)+vec3(.002,.027,.129)*back+vec3(.002,.106,.23)*streak;
 base+=vec3(.004,.045,.089)*exp(-1.3*sq(k.x+1.23)-2.15*sq(k.y+.45));
 base*=.82+.13*noise3(vec3(k*2.13,shift*.11))+.1*noise3(vec3(k*3.1,shift*.23));
 if(blend>.0001){
    float rush=smoothstep(11.25,12.25,sec)*(1.-smoothstep(14.55,16.9,sec));
    vec2 g=k/(1.+.095*shift)+vec2(.026*shift,.063*shift);
    float orbit=atan(g.y-.08,g.x-.12);
    float dist=length(g-vec2(.12,.08));
    float whirl=(.33-.081*shift)*rush*exp(-1.13*dist);
    g=mat2(cos(whirl),sin(whirl),-sin(whirl),cos(whirl))*g;
    vec3 sub=vec3(g*1.34+.3,3.8+shift*.16);
    float veil=noise3(sub*.76);
    sub.xy+=vec2(.45,.65)*(veil-.5);
    float g1=cloud(sub+vec3(.32,1.31,7.4));
    float fine=cloud(sub*4.74-g1*.63+veil*.315);
    g1+=.12*(fine-.61);
    float a=abs(g.y-.33*sin(g.x*2.+1.2)-.74*(veil-.57)-.42*(g1-.8));
    float b=abs(g.y+.96*sin(g.x*.94-1.)+.39*(veil-.5)+.46*(g1-.7));
    float f=pow(clamp(g1-.21,0.,1.3),3.7);
    float h=cloud(sub*2.1-.29*g1);
    vec3 space=vec3(.00016,.0016,.0077);
    space+=vec3(.004,.046,.16)*f*(.36+1.38*exp(-a*a*3.7));
    space+=vec3(.018,.19,.542)*pow(max(0.,h-.57),2.)*exp(-a*a*1.72);
    space+=vec3(1.,.232,.026)*pow(max(.0,h-.3),3.)*exp(-b*b*7.)*(.46+.64*fire);
    space+=vec3(.29,.073,.02)*f*exp(-b*b*1.9);
    float sw=exp(-2.87*sq(.64*g.x-.45*sin(4.1*g.y)+.72*(fine-.59)-.053));
    float path=pow(max(0.,.04+fine*.63+g1*.39),4.6)*sw;
    space+=vec3(.38,.092,.008)*path*rush;
    space*=1.-.78*exp(-sq(a-.132)*32.)*smoothstep(.449,.93,1.31-fine);
    space*=.36+.215*smoothstep(.03,.57,length(space))+.107*rush;
    space+=vec3(.99,.331,.056)*exp(-21.*sq(b-.165))*pow(max(.0,fine-.34),4.1)*(.51+1.6*rush);
    float dots=stars(g*41.,6.)+stars(g*97.+181.6,4.2)*.49+stars(g*17.+18.,5.6)*.88;
    space*=1.-rush*(.29+.48*exp(-.77*dot(g,g)));
    space+=vec3(.81,.914,1.)*dots*.59;
    base=mix(base,space*(.97-.59*smoothstep(3.,7.,shift)),blend);
 }
 if(fire>.0001||burst>.0001){
   float radius=length(d-sunxy);
   vec3 light=vec3(1.,.34,.056)*(.014/(.008+radius*radius)+.13*exp(-radius*3.41));
   light+=vec3(1.,.678,.25)*(.081*exp(-12.*radius)+5.*exp(-620.*radius*radius));
   float rad=atan(d.x-sunxy.x,d.y-sunxy.y);
   float starfall=pow(sat(.48+.52*cos(10.*rad+.41)),112.)+.35*pow(sat(.51+.49*sin(14.*rad)),42.);
   light+=vec3(1.,.58,.286)*starfall*exp(-9.7*radius)*1.44;
   float rays=.46*n2(vec2(rad*14.633,shift*.5))+.54*n2(vec2(rad*43.23,shift*.133));
   light+=vec3(.283,.154,.038)*rays*exp(-3.87*radius);
   light+=vec3(.1,.081,.052)*exp(-55.*abs(d.y-sunxy.y)-1.9*abs(d.x-sunxy.x));
   base+=light*fire;
   base+=vec3(.31,.56,.81)*exp(-3.*radius)*burst;
 }
 return base;
}
