using System;
using System.IO;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Imaging;
using System.Drawing.Drawing2D;
using System.Runtime.InteropServices;
using System.Collections.Generic;
struct V {
 public double x,y,z;
 public V(double X,double Y,double Z=0){x=X;y=Y;z=Z;}
 public static V operator +(V a,V b){return new V(a.x+b.x,a.y+b.y,a.z+b.z);}
 public static V operator -(V a,V b){return new V(a.x-b.x,a.y-b.y,a.z-b.z);}
 public static V operator *(V a,double b){return new V(a.x*b,a.y*b,a.z*b);}
 public double dot(V b){return x*b.x+y*b.y+z*b.z;}
 public V cross(V b){return new V(y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x);}
 public V unit(){return this*(1/Math.Sqrt(dot(this)+1e-18));}
 public V rz(double a){return new V(x*Math.Cos(a)-y*Math.Sin(a),x*Math.Sin(a)+y*Math.Cos(a),z);}
 public V ry(double a){return new V(x*Math.Cos(a)+z*Math.Sin(a),y,z*Math.Cos(a)-x*Math.Sin(a));}
 public V rx(double a){return new V(x,y*Math.Cos(a)-z*Math.Sin(a),z*Math.Cos(a)+y*Math.Sin(a));}
}
partial class Ballet {
 const double pi=Math.PI,tau=2*pi;
 static double sin(double a){return Math.Sin(a);} static double cos(double a){return Math.Cos(a);}
 static double sq(double x){return x*x;} static double abs(double x){return Math.Abs(x);}
 static double sat(double x){return x<0?0:x>1?1:x;}
 static double lerp(double a,double b,double u){return a+(b-a)*u;}
 static V mix(V a,V b,double u){return a+(b-a)*u;}
 static double S(double a,double b,double x){double t=sat((x-a)/(b-a));return t*t*(3-2*t);}
 static double E(double a,double b){return S(a,b,T);}
 static double G(double a,double w){return Math.Exp(-sq((T-a)/w));}
 static V X=new V(1,0),Y=new V(0,1),Z=new V(0,0,1);
 static int W,H; static double T,k,cx,cy,angle,zoom,lift,flight,bloom,turn,roll,plie,step,dome;
 static V pelvis,waist,kneeHigh,hipHigh,heelHigh;
 static byte[] rgb; static float[] depth; static int[] bg;
 static int Byte(double x){return x<=0?0:x>255?255:(int)x;}
 struct Vertex {public double x,y,z; public V c;public Vertex(V a,V b){x=a.x;y=a.y;z=a.z;c=b;}}
 static V camera(V p){return new V(cx+k*p.x,cy-k*(p.y*cos(angle)-p.z*sin(angle)),p.z*cos(angle)+p.y*sin(angle));}
 static Vertex P(V p,V c){return new Vertex(camera(p),c);}
 static void tri(Vertex a,Vertex b,Vertex c){
   if(b.y<a.y){Vertex q=b;b=a;a=q;}if(c.y<a.y){Vertex q=c;c=a;a=q;}if(c.y<b.y){Vertex q=c;c=b;b=q;}
   double h=c.y-a.y;if(h<.0001)return;
   double u=(b.y-a.y)/h,dx=b.x-a.x-(c.x-a.x)*u;
   if(abs(dx)<.00001)return;
   double dz=(b.z-lerp(a.z,c.z,u))/dx;
   V dc=(b.c-mix(a.c,c.c,u))*(1/dx),dh=(c.c-a.c)*(1/h);
   int top=Math.Max(0,(int)Math.Ceiling(a.y)),bottom=Math.Min(H,(int)Math.Ceiling(c.y));
   for(int y=top;y<bottom;y++){
     double f=(y-a.y)/h,x0=lerp(a.x,c.x,f),x1=y<b.y?lerp(a.x,b.x,(y-a.y)/(b.y-a.y)):lerp(b.x,c.x,(y-b.y)/(c.y-b.y));
     int l=Math.Max(0,(int)Math.Ceiling(Math.Min(x0,x1))),r=Math.Min(W,(int)Math.Ceiling(Math.Max(x0,x1)));
     if(l>=r)continue;
     double z=lerp(a.z,c.z,f)+dz*(l-x0);V col=a.c+dh*(y-a.y)+dc*(l-x0);
     for(int i=y*W+l,end=y*W+r;i<end;i++,z+=dz,col.x+=dc.x,col.y+=dc.y,col.z+=dc.z){
       if(depth[i]>=z)continue;
       depth[i]=(float)z;int j=i*3;
       rgb[j]=(byte)Byte(col.z);rgb[j+1]=(byte)Byte(col.y);rgb[j+2]=(byte)Byte(col.x);
     }
   }
 }
 static void quad(Vertex a,Vertex b,Vertex c,Vertex d){tri(a,b,c);tri(a,c,d);}
 static void gleam(double x,double y,double rad,V color,double aspect=1){
   double r=rad*W/1920.0,iy=1/sq(r*aspect),ix=1/sq(r);
   int x0=Math.Max(0,(int)(x-r)),x1=Math.Min(W,(int)(x+r+1));
   for(int j=Math.Max(0,(int)(y-r*aspect));j<Math.Min(H,y+r*aspect+1);j++){
     double q=1-sq(j-y)*iy;
     for(int i=x0;i<x1;i++){double f=q-sq(i-x)*ix;if(f<=0)continue;f=f*f*f;
       int n=3*(j*W+i);rgb[n]=(byte)Byte(rgb[n]+color.z*f);rgb[n+1]=(byte)Byte(rgb[n+1]+color.y*f);rgb[n+2]=(byte)Byte(rgb[n+2]+color.x*f);}
   }
 }
 static V gold=new V(254,173,79),ice=new V(147,204,255),sun=new V(-.57,.79,-.23).unit();
 static V shade(V n,int mat,double stripe){
   double warm=sat(n.dot(sun)),cold=sat(n.dot(new V(.76,.38,-.37))),edge=sq(1-abs(n.z)),soft=sat(n.y*.62+n.x*.31+n.z*.45);
   if(mat==2)return gold*(.31+.8*warm+.29*soft+edge*.35)+new V(88,93,110)*Math.Pow(abs(n.x*.57+n.y*.5+n.z*.65),8);
   if(mat==1)return new V(46,2,15)+new V(148,7,24)*(warm+.4*soft+stripe*.22)+new V(99,60,47)*edge;
   if(mat==3)return new V(24,7,16)+gold*(warm*.59+edge*.19)+ice*(cold*.34);
   return new V(10,6,16)+new V(25,11,13)*(soft+.22*stripe)+new V(226,115,67)*(warm*warm*.75+edge*.48)+ice*(.69*cold*cold+.24*edge);
 }
 static void loft(V start,V end,double[] rr,int mat,double ratio=1,V axis=default(V),int sides=26,bool face=false){
   V dir=(end-start).unit();if(axis.dot(axis)<.1)axis=abs(dir.z)>.94?X:Z;
   V U=dir.cross(axis).unit(),F=U.cross(dir).unit();
   Vertex[] last=new Vertex[sides+1];int m=rr.Length/2;
   for(int j=0;j<m;j++){
     double t=rr[j*2],r=rr[j*2+1];V center=mix(start,end,t);
     int hi=Math.Min(m-1,j+1)*2,lo=Math.Max(0,j-1)*2;
     double slope=(rr[hi+1]-rr[lo+1])/((rr[hi]-rr[lo])*Math.Sqrt((end-start).dot(end-start)));
     Vertex old=default(Vertex),prev=old;
     for(int i=0;i<=sides;i++){
       double a=i*tau/sides,s=sin(a),c=cos(a),stripe=cos(14*a+.5*t);
       V n=(U*s+F*(c/ratio)-dir*slope).unit(),off=U*s+F*(c*ratio);
       V p=center+off*(r*(mat==1?1+.018*stripe:1));
       if(face){double nose=Math.Exp(-sq((t-.365)/.049))*Math.Pow(sat(c),34);
        p+=F*(nose*.021+.009*(1-t)+.007*Math.Exp(-sq((t-.216)/.041))*Math.Pow(sat(c),21));
        if(t<.32)p+=F*(.034*sq(1-t/.32));}
       int type=face && t>.71+.15*c-.18*sq(s)?3:mat;
       Vertex v=P(p,shade(n,type,stripe));
       if(j>0&&i>0)quad(prev,old,last[i],v);
       old=last[i];last[i]=prev=v;
     }
   }
 }
 static void ball(V p,double r,int mat,double tall=1){
  loft(p-Y*r*tall,p+Y*r*tall,new double[]{0,0,.03,.35*r,.14,.7*r,.3,.92*r,.5,r,.7,.92*r,.86,.7*r,.97,.35*r,1,0},mat,1,Z,18);
 }
 static void line(V a,V b,double r,int mat){loft(a,b,new double[]{0,r,1,r},mat,1,default(V),8);}
 static double Spin(double t){return -1.02+tau*(.999*t-.106*sq(t)+.064*S(.45,1.9,t));}
 static double Yaw(double t){return lerp(Spin(Math.Min(3.35,t)),.49+tau*2.0,S(2.42,3.52,t))-.36*S(3.53,4.7,t)-.33*S(5.2,6.85,t)+.68*S(7,11.9,t);}
 static void motion(){
  double j=sat((T-3.58)/2.98);
  flight=4*j*(1-j);step=E(3.16,6.98);plie=G(3.36,.205)+G(6.76,.23);
  dome=E(3.65,5.69)*(1-E(6.21,8.85));bloom=E(7.23,10.8);
  lift=E(4.64,7.95);roll=tau*E(3.36,6.83);turn=Yaw(T);

  pelvis=new V(-.67+1.34*step,1.093+flight*.974-plie*.2,.02);
  angle=.078+.105*E(.2,2.4)-.21*E(2.7,4.7)+.094*E(5.6,7.2)+.066*bloom;
  zoom=.376+.008*sin(T*1.7)*(1-E(2,3))-.144*E(2.65,4.85)+.127*E(5.68,7.22)-.087*E(7.54,10.28)+.003*E(10.3,12);
  k=H*zoom;cx=W*.5-k*(pelvis.x*.84+.055*(1-E(1.7,3.68))+.108*E(6,9.5));
  cy=H*(.914-.044*E(2.3,3.8)+.187*flight-.026*bloom);
  waist=pelvis+Y*.167;
 }
 static void body(){
   double split=E(3.59,4.75)*(1-E(5.24,6.54)),hold=E(6.83,8.38);
   V side=X.ry(turn),forward=Z.ry(turn);
   double lean=-.31*flight-.23*plie-.198*hold+.088*sin(T*2.5)*(1-step);
   V up=Y.rz(lean),rgt=side.rz(lean),front=forward.rz(lean);
   V neck=pelvis+up*.558;waist=pelvis+up*.161;
   loft(pelvis-up*.091,neck,new double[]{0,.056,.06,.113,.14,.146,.24,.135,.36,.101,.43,.096,.52,.112,.61,.138,.7,.154,.8,.147,.9,.072,1,.024},1,.76,front,52);
   loft(pelvis+up*.397,neck+up*.154,new double[]{0,.146,.16,.18,.24,.176,.35,.128,.44,.069,.54,.052,.79,.047,1,.062},0,.61,front,36);
   for(int i=0;i<36;i++){
    double a=tau*i/36,b=tau*(i+1)/36;
    V p=pelvis+up*.169;
    line(p+(rgt*sin(a)+front*(cos(a)*.76))*.103,p+(rgt*sin(b)+front*(cos(b)*.76))*.103,.005,2);
    if(i%3==0)ball(p+(rgt*sin(a)+front*(cos(a)*.76))*.104,.008,2,1.55);
   }
   V chin=neck+up*.064+front*.033;
   double look=turn+.92+(.19*flight)+.20*hold-.97*(1-E(0,.71))+.25*sin(2.45*T);
   V f=Z.ry(look),right=X.ry(look),head=(up+f*(.36*plie-.22*hold-.17*flight)).unit();
   loft(chin,chin+head*.232,new double[]{0,.012,.05,.037,.14,.055,.21,.066,.26,.071,.32,.076,.365,.078,.405,.08,.48,.083,.55,.084,.625,.086,.74,.085,.84,.075,.94,.051,1,0},0,1.08,f,40,true);
   V bun=chin+head*.195-f*.085;
   ball(bun,.064,3,1.02);
   for(int i=-1;i<=1;i+=2){
    V ear=chin+head*.104+right*(.081*i)-f*.008;
    ball(ear,.014,0,1.37);ball(ear-Y*.016,.0075,2,1.9);
    for(int q=0;q<7;q++){double a=.18*q;ball(bun+right*(i*.061*sin(a))+f*(.047*cos(a))+head*.035,.007,2,1.45);}
   }
   V jewel=neck+front*.043;
   ball(jewel,.012,2,1.62);
   for(int sign=-1;sign<=1;sign+=2){
    bool left=sign<0;
    double arch=left?.25+.69*G(1.62,.85)+.44*G(2.64,.45):.71-.54*G(1.82,.5);
    arch=lerp(arch,-.17,E(2.7,3.38));
    arch=lerp(arch,left?.042:.34,E(3.32,4.83));
    arch=lerp(arch,left?-.06:.04,E(5.19,6.69));
    arch=lerp(arch,left?.04:.79,E(6.68,8.76));
    arch+=.079*sin(3.3*T+sign);
    double close=G(1.77,.68)*.83+.58*plie;
    double aa=arch*1.69,bb=aa-.36+.87*arch+.16*sin(T*3+sign);
    V shoulder=pelvis+up*.464+rgt*(sign*.155);ball(shoulder,.054,0,.98);
    V lateral=(rgt*sign*(1-close)+front*close).unit();
    V d1=(lateral*cos(aa)+up*sin(aa)).unit();
    V d2=(lateral*cos(bb)+up*sin(bb)+front*(.13+.2*close)).unit();
    V elbow=shoulder+d1*.286,wrist=elbow+d2*.265;
    loft(shoulder-d1*.042,elbow+d1*.022,new double[]{0,.014,.07,.045,.18,.054,.31,.05,.5,.043,.66,.041,.86,.031,.96,.031,1,.02},0);
    loft(elbow-d2*.022,wrist+d2*.007,new double[]{0,.018,.092,.032,.24,.036,.36,.035,.65,.026,.9,.019,1,.018},0);
    V palmDir=d2.rz(sign*(-.32+.54*arch+.095*sin(T*4)));
    V fingerAxis=Z.cross(palmDir).unit();
    V palm=wrist+palmDir*.083;
    loft(wrist-palmDir*.006,palm,new double[]{0,.017,.23,.022,.7,.031,1,.027},0,.48,Z,16);
    for(int j=0;j<4;j++){
     V a=palm+fingerAxis*((j-1.5)*.013)-palmDir*.012;
     V b=a+palmDir*(.066-.009*abs(j-1.4))+fingerAxis*((j-1.5)*.01);
     loft(a,b,new double[]{0,.007,.55,.0058,1,.0026},0,1,Z,8);
    }
    V baseThumb=wrist+palmDir*.031;
    loft(baseThumb,baseThumb+palmDir*.059+fingerAxis*(sign*.044),new double[]{0,.013,.59,.009,1,.004},0);
    V hip=pelvis+side*(sign*.071);
    double raise=left?hold:1-E(2.51,3.4);
    double theta=lerp(.071+.54*plie,1.01+.29*sin(T*2.8),raise);
    if(left)theta=lerp(theta,1.83+.08*sin(T*2.3),hold);
    theta=lerp(theta,1.58+.072*sign,split);
    double bend=lerp(-.066-.68*plie,left?1.71:-.71,raise);
    bend=lerp(bend,1.49+.056*sign,split);
    V outv=mix(side*sign,X*sign,Math.Max(split,hold*.68)).unit();
    V knee=hip+(outv*sin(theta)-Y*cos(theta))*.448;
    V ankle=knee+(outv*sin(bend)-Y*cos(bend))*.442;
    V toe=ankle+(outv*sin(bend+.12)-Y*cos(bend+.12))*.203;
    if(!left){kneeHigh=knee;hipHigh=hip;heelHigh=ankle;}
    double grounded=(left?1-E(3.52,3.72):E(6.42,6.61));
    toe.y*=1-grounded;toe.x=lerp(toe.x,pelvis.x,grounded*.86);ankle.x=lerp(ankle.x,pelvis.x,grounded*.75);
    double straighten=grounded*(1-sat(plie*1.35));
    knee.x=lerp(knee.x,(hip.x+ankle.x)*.5,straighten);
    knee.z=lerp(knee.z,(hip.z+ankle.z)*.5,straighten);
    toe.z=lerp(toe.z,0,grounded);
    ankle.y=lerp(ankle.y,.203-.041*plie,grounded);
    loft(hip+Y*.043,knee+(knee-hip).unit()*.025,new double[]{0,.061,.16,.082,.35,.079,.52,.071,.78,.054,.91,.047,.96,.048,1,.029},0,.96);
    loft(knee-(ankle-knee).unit()*.025,ankle,new double[]{0,.03,.078,.047,.18,.045,.34,.052,.44,.05,.64,.035,.88,.025,1,.026},0);
    loft(ankle-(toe-ankle)*.16,toe,new double[]{0,.017,.1,.029,.25,.033,.46,.029,.61,.032,.82,.035,.98,.024,1,.02},3,.82);
    for(int a=0;a<2;a++){V u=mix(ankle,knee,.078+.069*a);line(u,u+(knee-ankle)*.018,.027,2);}
   }
 }
}
