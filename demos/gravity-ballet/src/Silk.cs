using System;
partial class Ballet {
 const int rows=59,cols=7,sm=768;
 static V[,,] cloth=new V[100,rows,cols];
 static float[] light=new float[sm*sm];
 static V lightX=sun.cross(Z).unit(),lightY=sun.cross(lightX);
 static V shadowPos(V p){
   p=p-waist;return new V(sm*.5+sm*.197*p.dot(lightX),sm*.5+sm*.197*p.dot(lightY),p.dot(sun));
 }
 static void cast(V a,V b,V c){
  if(b.y<a.y){V q=b;b=a;a=q;}if(c.y<a.y){V q=c;c=a;a=q;}if(c.y<b.y){V q=c;c=b;b=q;}
  int first=Math.Max(0,(int)Math.Ceiling(a.y)),stop=Math.Min(sm,(int)Math.Ceiling(c.y));
  if(stop<=first)return;
  double h=1/(c.y-a.y),t=(b.y-a.y)*h,dz=(b.z-lerp(a.z,c.z,t))/(b.x-lerp(a.x,c.x,t)+1e-10);
  for(int y=first;y<stop;y++){
   double f=(y-a.y)*h,x0=lerp(a.x,c.x,f),x1=y<b.y?lerp(a.x,b.x,(y-a.y)/(b.y-a.y)):lerp(b.x,c.x,(y-b.y)/(c.y-b.y));
   int l=Math.Max(0,(int)Math.Ceiling(Math.Min(x0,x1))),r=Math.Min(sm,(int)Math.Ceiling(Math.Max(x0,x1)));
   double z=lerp(a.z,c.z,f)+dz*(l-x0);
   for(int i=y*sm+l;i<y*sm+r;i++,z+=dz)if(light[i]<z)light[i]=(float)z;
  }
 }
 static double ao(V p){
  V a=shadowPos(p);int i=(int)a.x+(int)a.y*sm;
  if(i<sm+1||i>=sm*sm-sm-1)return 1;
  double z=a.z+.033;
  return 1-.17*((light[i-1]>z?1:0)+(light[i+1]>z?1:0)+(light[i-sm]>z?1:0)+(light[i+sm]>z?1:0));
 }
 static V wrap(V p,V a,V b,double r){
  V d=b-a;
  V delta=p-(a+d*sat((p-a).dot(d)/d.dot(d)));
  double l=delta.dot(delta);
  if(l>r*r)return p;
  return p+delta*((r/Math.Sqrt(l+.000001)-1)*(1-E(2.8,3.54)));
 }
 static void silk(){
  for(int i=0;i<light.Length;i++)light[i]=-8;
  V[,] cache=new V[rows,cols];
  for(int n=0;n<100;n++){
   int pet=n/5,layer=pet<9?0:pet<16?1:2;
   double phase=n*2.39996,baseA=tau*n/100,field=pet*2.39996;
   double rootA=tau*(pet<9?pet/9.0:pet<16?(pet-9)/7.0:(pet-16)/4.0)+layer*1.35+.225*sin(.84*T)+.65;
   double length=(1.87-.428*layer)*(1+.072*sin(field+1.5));
   for(int j=0;j<rows;j++){
    double u=j/(rows-1.0),v=u*u,root=S(0,.29,u),wind=sin(9*u+T*3.1+baseA*3);
    double delay=u*.62+.112*u*sin(phase);
    // Damped torsional response to the waist, driven by its delayed rotation.
    double rotation=Yaw(T-delay);
    if(u>.02&&T<5.4){
      const double dt=1.0/60;
      double omega=17.5-6*u,velocity=0;
      rotation=Yaw(T-delay*.55-1.0);
      for(int tick=59;tick>=0;tick--){
       double drive=Yaw(T-delay*.55-tick*dt);
       velocity+=dt*(omega*omega*(drive-rotation)-1.33*omega*velocity);
       rotation+=dt*velocity;
      }
      rotation=lerp(Yaw(T-delay),rotation,u*(1-S(4.2,5.4,T)));
    }
    double a=baseA+rotation-1.39*u+.105*wind+.123*sin(phase+u*7-T*3)*u;
    double width=.012+.067*root+.073*u;
    double fly=S(3.2,4.52,T-delay)*(1-S(5,6.9,T-delay));
    double fan=.78+.18*sin(2.84*T-5*u)+.17*sin(a*3+T*2-u*4);
    double radius=.104+u*(fan+.49*fly)+.21*v+.07*u*sin(phase+T*3+u*4);
    double ripple=.151*sin(3*a+T*2.14-5*u)+.087*sin(phase+T*4-u*6)+.081*wind;
    double y=-u*(1.07-.38*fan)+u*ripple-.18*sin(pi*u)+fly*u*(.69+.38*cos(a*2+1));
    double front=sat(cos(a)),cut=front*front;
    y+=cut*.36*u;
    double twist=.61*sin(phase+7*u+T*2.85)+wind*.62;
    V clothBase=new V(radius*sin(a),Math.Max(-waist.y+.015,y),radius*cos(a)*.67-.19*u);
    V cross=new V(cos(a)*cos(twist),sin(twist),-sin(a)*cos(twist));
    double rise=S(3.72,4.86,T-delay*.29+.08*sin(field));
    double rose=S(6.32+.215*layer,9.23+.46*layer,T-.63*u+.24*sin(field));
    double spread=S(6.86,8.52,T-.65*u),d=baseA+.78*cos(u*3.8+T*.62)+u*.47;
    double dr=(1.86+.075*sin(field+T))*sin(u*1.94);
    double dy=u*(.81+1.98*spread+.29*S(5.05,5.86,T))+.39*(1-cos(pi*u))+.059*u*wind;
    V canopy=new V(sin(d)*dr,dy,-1.053+cos(d)*dr*.31)*root;
    for(int i=0;i<cols;i++){
     double s=i/(cols-1.0)-.5,r=((n%5)+.5+s*1.018)/2.5-1;
     double curl=.012*root*sin(phase+8*u+T*3+5*s);
     V skirt=clothBase+cross*(width*s)+new V(sin(a),.2,cos(a))*curl;
     V cap=canopy+new V(cos(d)*s*(dr*.088+.029),curl*1.5,-sin(d)*s*.13)+clothBase*(1-root);
     double lip=S(.62,1,u),wave=sin(5*r+field+T*1.4);
     double roota=rootA+.66*(1-u)+.16*sin(T*.73+field);
     double theta=roota+r*(.38+layer*.113+.178*sin(pi*u))+.041*lip*wave;
     double radiusP=length*(u+.17*sin(u*pi)-.048*lip)*(1-.213*r*r+.032*wave*lip);
     double z=-.34*root-.75*sin(u*pi)+(.135*layer-.19)*u+.38*lip-.48*r*r*u+.046*lip*sin(r*7+field+T)+.021*sin(13*u+field+5*r)*u;
     V flower=new V(sin(theta)*radiusP,cos(theta)*radiusP*.834+.075*u,z+curl*.32-.24*u);
     flower=flower.ry(.13*sin(T*1.63))*root+clothBase*(1-root);
     flower.y=Math.Max(-waist.y+.016,flower.y);
     V p=waist+mix(mix(skirt,cap,rise),flower,rose);p.z-=S(3.8,4.48,T)*(1-S(6.4,7.2,T))*.82*root*sat(1-abs(p.x-waist.x)*1.1);
     if(T<3.54){
       V outward=new V(sin(a),0,cos(a));
       double response=sat(outward.dot((kneeHigh-pelvis).unit())*1.48-.2);
       p+=outward*(response*.295*sin(pi*u)*(1-E(2.8,3.54)));
       p.y+=response*.094*sin(pi*u)*(1-E(2.8,3.54));
       p=wrap(wrap(p,hipHigh,kneeHigh,.102),kneeHigh,heelHigh,.075);
     }
     cloth[n,j,i]=p;cache[j,i]=shadowPos(p);
     if(i>0&&j>0){cast(cache[j-1,i-1],cache[j-1,i],cache[j,i]);cast(cache[j-1,i-1],cache[j,i],cache[j,i-1]);}
    }
   }
  }
  Vertex[] old=new Vertex[cols];
  V half=(sun+Z).unit();
  for(int n=0;n<100;n++){
   double phase=n*2.39996;
   for(int j=0;j<rows;j++){
    double u=j/(rows-1.0);
    Vertex prev=default(Vertex),q=prev;
    for(int i=0;i<cols;i++){
     V p=cloth[n,j,i];
     V a=(cloth[n,Math.Min(rows-1,j+1),i]-cloth[n,Math.Max(0,j-1),i]).unit();
     V b=(cloth[n,j,Math.Min(cols-1,i+1)]-cloth[n,j,Math.Max(0,i-1)]).unit();
     V N=a.cross(b).unit();if(N.z<0)N=N*(-1);
     double shadow=ao(p),lam=abs(N.dot(sun)),rim=sq(1-N.z);
     double lobe=Math.Pow(sat(N.dot(half)),13),sheen=Math.Pow(sat(1-sq(a.dot(half))),16);
     double edge=(i==0||i==cols-1)?.91:0;
     double shine=shadow*(.56*sheen*lam+.67*lobe+.54*rim+.073*edge);
     double dye=.88+.16*sin(phase)+.073*cos(phase+12*u);
     double red=shadow*(.18+.8*lam+.16*N.y)*dye;
     V col=new V(32,1.3,10)+new V(176,8,19)*red+new V(156,66,54)*shine+new V(68,54,38)*(j==rows-1?.89:edge*(n%5==0?.45:.06));
     col=col*(.54+.46*S(.01,.28,u));
     Vertex v=P(p,col);
     if(j>0&&i>0)quad(prev,q,old[i],v);
     q=old[i];old[i]=prev=v;
     if(i==3&&j==rows-1&&n%3==1){
       double pulse=Math.Pow(sat(cos(phase+T*3.1)),12);
       if(v.x>1&&v.x<W-1&&v.y>1&&v.y<H-1&&v.z>=depth[(int)v.y*W+(int)v.x]-.017){
        gleam(v.x,v.y,8,gold*(.37*pulse));
        gleam(v.x,v.y,2.1,gold*pulse);
       }
     }
    }
   }
  }
 }
}
