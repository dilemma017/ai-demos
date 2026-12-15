using System;
using System.IO;
using System.Drawing;
using System.Drawing.Imaging;
using System.Drawing.Drawing2D;
using System.Runtime.InteropServices;
partial class Ballet {
 static Graphics g;
 static Color C(int c){return Color.FromArgb(255,(c>>16)&255,(c>>8)&255,c&255);}
 static void stroke(int c,double w,params double[] coords){
  using(Pen pen=new Pen(C(c),(float)w)){
    for(int i=2;i<coords.Length;i+=2)g.DrawLine(pen,(float)coords[i-2],(float)coords[i-1],(float)coords[i],(float)coords[i+1]);
  }
 }
 static void circle(int c,double x,double y,double r,double h){
  using(SolidBrush b=new SolidBrush(C(c)))g.FillEllipse(b,(float)(x-r),(float)(y-h),(float)(2*r),(float)(2*h));
 }
 static void candle(float x,float y,float size){
  for(int j=13;j>0;j--){
   double r=j*size*1.3;
   using(SolidBrush b=new SolidBrush(Color.FromArgb(4+33/(j+1),255,119,38)))g.FillEllipse(b,(float)(x-r),(float)(y-r),(float)(2*r),(float)(2*r));
  }
  circle(0xffc460,x,y,size*1.7,size*1.94);circle(0xfff8d7,x,y,size,size*1.64);
 }
 const int bw=5200,bh=3600;
 static double curve(double x){return 1+.77*sq(x/960);}
 static double rail(double x,double y){return 125+(y-125)*curve(x)-.000019*x*x;}
 static void box(double a,double b,double y){
  double m=(a+b)*.5,h=curve(m),w=b-a;
  GraphicsState saved=g.Save();
  g.TranslateTransform((float)m,(float)rail(m,y));g.RotateTransform((float)(180/Math.PI*Math.Atan((rail(b,y)-rail(a,y))/w)));g.ScaleTransform((float)(w/103),(float)h);
  using(SolidBrush brush=new SolidBrush(C(0x160d17)))g.FillRectangle(brush,-53,-131,106,132);
  for(int side=-1;side<=1;side+=2){
    for(int i=0;i<11;i++){
      double xx=side*(50-i*3.4);
      stroke(i%2==0?0x471321:0x240e1a,4,xx,-132,side*(49-i*.64),-72,side*(48-i*1.3),-13);
    }
    stroke(0x825232,2,side*46,-80,side*43,-78,side*36,-75);
    for(int i=0;i<5;i++)stroke(new int[]{0x3e2318,0xae7442,0x714026,0xd19352,0x351b19}[i],1.9,side*(49-i*1.6),-131,side*(49-i*1.6),-3);
    for(int i=0;i<3;i++)stroke(0xb77b46,2,side*51,-115+i*4,side*38,-115+i*4);
    for(int i=0;i<20;i++){
      double u=i/19.0;
      stroke(0x9e6335,1.3,side*39*u,-122+u*u*22,side*39*(u+.05),-122+sq(u+.05)*22);
    }
  }
  for(int j=0;j<3;j++)for(int i=-2;i<=2;i++){
    double x=i*15+(j%2)*4,y0=-56+j*13+2*cos(i*27+j*34+m);
    circle(0x482027,x,y0+5,6.8,9.3);circle(0x110e18,x,y0,5.6,6.2);circle(0x73402b,x-1,y0-4,2.4,1.4);
  }
  stroke(0x401522,27,-54,-14,54,-14);
  for(int i=-3;i<=3;i++){
    double x=i*14;
    stroke(0xb07338,1,x-7,-11,x,-22,x+7,-11,x,-3,x-7,-11);
    circle(0xde9b50,x,-12,1.6,2.7);
  }
  for(int i=0;i<4;i++)stroke(new int[]{0xd39852,0x7d4326,0xc3894e,0x522719}[i],2,-54,-30+i*1.9,54,-30+i*1.9);
  stroke(0x995d32,4,-54,0,54,0);stroke(0xf5c679,1.3,-54,-2,54,-2);
  stroke(0x976440,1.6,-44,-47,-44,-75,-50,-65,-46,-60,-37,-65,-33,-74);
  candle(-44,-83,3.8f);candle(-34,-77,2.4f);
  for(int j=-2;j<3;j++)candle(j*20,-1,1.34f);
  g.Restore(saved);
 }
 static void theatre(){
   bg=new int[bw*bh];
   using(Bitmap bitmap=new Bitmap(bw,bh,PixelFormat.Format32bppRgb)){
    using(g=Graphics.FromImage(bitmap)){
      g.Clear(C(0x080814));g.SmoothingMode=SmoothingMode.AntiAlias;g.TranslateTransform(bw/2,bh/2);g.ScaleTransform(2,2);
      for(int row=0;row<8;row++){
       double y=275+row*23;
       for(int i=-40;i<=40;i++){
        double x=i*31+row%2*13;
        if(abs(x)<38||abs(abs(x)-380)<24)continue;
        circle(0x47121c,x,rail(x,y),14,19);circle(0x1e101e,x,rail(x,y)+2,12,16);
        stroke(0xbc7c39,1,x-14,rail(x,y)-5,x-14,rail(x,y)+12);
       }
      }
      for(int tier=-4;tier<2;tier++){
        double row=94+144*tier;
        for(int i=0;i<12;i++){
          double a=953*Math.Tan(i*.081),b=953*Math.Tan((i+1)*.081);
          box(a,b,row);box(-b,-a,row);
        }
      }
      for(int s=-1;s<=1;s+=2){
       for(int i=0;i<68;i++){
        double dx=(860+i*6.2)*s;
        double a=sin(.55*i);
        int red=(int)(36+17*a+8*sin(i*1.23));
        stroke((red<<16)+0x0815,8,dx,-850,dx+s*110,-130,dx+s*96,850);
       }
       stroke(0xbd8741,3,860*s,-850,970*s,-130,956*s,850);
      }
    }
    BitmapData pixels=bitmap.LockBits(new Rectangle(0,0,bw,bh),ImageLockMode.ReadOnly,PixelFormat.Format32bppRgb);
    Marshal.Copy(pixels.Scan0,bg,0,bg.Length);bitmap.UnlockBits(pixels);
   }
 }
 static void backdrop(){
  double sc=W/1920.0,scale=(1-.42*lift+.06*sin(T*1.5)),dx=cos(roll)*2/(sc*scale),dy=-sin(roll)*2/(sc*scale);
  double[] mist=new double[W],edge=new double[W];
  for(int x=0;x<W;x++){
   double a=(2.0*x-W)/W;
   mist[x]=Math.Exp(-a*a*5.7);edge[x]=sat(1-.75*a*a);
  }
  double floorY=cy,stageAlpha=1-E(3.66,4.35)+E(5.85,6.73);
  for(int y=0;y<H;y++){
    double f=(y-H*.475)/H,vert=1-.92*sq(f),lightness=.41+.59*Math.Exp(-sq((f-.07)*2.7));
    double p=(y-H*.5+lift*H*1.25);
    double bx=bw*.5-W*.5*dx-p*dy,by=bh*.5-W*.5*dy+p*dx;
    double stage=(y-floorY)/H,alpha=stageAlpha*S(-.118,-.103,stage);
    double fog=Math.Exp(-sq((stage+.113)*36));
    double floorLight=13+38*Math.Exp(-sq(stage*14))+fog*16+3*sin(stage*586);
    int idx=3*y*W;
    for(int x=0;x<W;x++,bx+=dx,by+=dy){
     double a=mist[x],v=edge[x]*vert;
     int col=0;
     if(bx>=0&&by>=0&&bx<bw-1&&by<bh-1){
       int b=(int)by*bw+(int)bx;
       col=bg[b];
     }
     double shine=lightness*a*(1+.25*flight+.21*bloom);
     double theatre=(.935-.73*a)*v*(1-.83*lift);
     double R=5+shine*78+theatre*(col>>16&255),B=14+shine*126+theatre*(col&255),Gr=8+shine*105+theatre*(col>>8&255);
     if(alpha>0){double floorVal=a*floorLight;
       R=lerp(R,10+floorVal*.73,alpha);Gr=lerp(Gr,9+floorVal*.94,alpha);B=lerp(B,21+floorVal*1.26,alpha);}
     rgb[idx++]=(byte)Byte(B*v);rgb[idx++]=(byte)Byte(Gr*v);rgb[idx++]=(byte)Byte(R*v);
    }
  }
  double lightX=cx+pelvis.x*k;
  gleam(lightX,cy-(pelvis.y+.48)*k,530,new V(60,48,42),1.6);
  gleam(lightX,cy-(pelvis.y+.65)*k,290,new V(36,33,24),1.52);
  double floorAlpha=stageAlpha;
  if(floorAlpha>.001){
   for(int ring=0;ring<7;ring++){
    double radius=1.48+ring*.017+(ring>3?.47:0);
    V color=gold*((ring==1||ring==4)?.46:.21)*floorAlpha;
    for(int i=0;i<570;i++){
     double a=i*tau/570,b=(i+1)*tau/570;
     double width=(ring==2?.007:.0035);
     V q=new V(sin(a),0,cos(a)),r=new V(sin(b),0,cos(b));
     V center=new V(pelvis.x,0,-.01);
     quad(P(center+q*radius,color),P(center+q*(radius+width),color),P(center+r*(radius+width),color),P(center+r*radius,color));
    }
   }
   gleam(lightX,cy,438,new V(49,39,26)*floorAlpha,.122);
   gleam(lightX,cy,141,new V(-64,-60,-55)*floorAlpha,.104);
  }
  Random rng=new Random(237);
  for(int i=0;i<1460;i++){
   double x=rng.NextDouble(),y=rng.NextDouble(),z=rng.NextDouble(),a=rng.NextDouble()*tau;
   double xp=x+.027*sin(a+T*.86)+.08*sin(x*5+T)*flight;
   double yp=(y+1-T*(.013+.033*z)-lift*z*.52+.035*cos(a+T*.62))%1;
   double intensity=(.31+.69*sq(cos(a+T*1.7)))*(.23+.6*z)*(.64+.36*lift);
   V color=(i%5==1?ice:gold)*intensity;
   if(i%11==0)gleam(W*xp,H*yp,13*z+2,color*.29);
   gleam(W*xp,H*yp,1+3.1*z,color,1.2);
  }
 }

 static void coronet(){
  double arrival=E(4.35,4.92),leave=E(5.73,6.83);
  if(arrival<=0||leave>=1)return;
  double h=waist.y+1.501+.244*E(5.05,5.86)+leave*2.9;
  V center=new V(pelvis.x,h,-.97);
  V a1=new V(1.55+.18*arrival,.16*cos(T*2.23)*(1-leave),.18),a2=new V(-.14,.136,1.012);
  double amp=arrival*(1-leave);
  for(int tier=0;tier<2;tier++)
  for(int seg=0;seg<34;seg++){
   double a=(seg+T*1.52)*tau/34,b=a+tau/34;
   double light=.55+.43*cos(a);
   V A=center+(a1*sin(a)+a2*cos(a))*(1+.048*tier)+Y*(tier*.182*amp);
   V B=center+(a1*sin(b)+a2*cos(b))*(1+.048*tier)+Y*(tier*.182*amp);
   V U=Y*(.171*amp),D=B-A,outward=(A-center).unit();
   V red=new V(82,17,25)*light,bronze=gold*light;
   quad(P(A,red),P(B,red),P(B+U,red*.43),P(A+U,red*.43));
   for(int i=0;i<4;i++){
    double m=i*.25;
    V p=A+D*m+outward*.007;
    V col=bronze*(i%2==0?1.26:.81);
    quad(P(p,col),P(p+D*.25,col),P(p+D*.25+U*.049,col),P(p+U*.049,col));
    if(i==0){line(p,p+U,.012*amp,2);ball(p+U*.85,.016*amp,2);ball(p+U*.24,.013*amp,2);}
    V v=p+U*(.56+.31*sin(pi*m)),w=p+D*.25+U*(.56+.31*sin(pi*(m+.25)));
    quad(P(p+U*.24,red*.28),P(p+D*.25+U*.24,red*.28),P(w,red*.19),P(v,red*.19));
    line(v,w,.0048*amp,2);
    V border=p+outward*.014+U*.27;
    line(border,border+D*.25,.0056*amp,2);
    V dot=camera(p+U*.12);
    if(cos(a)>0)gleam(dot.x,dot.y,5.1*amp+.01,gold*(.61*amp));
   }
   V lamp=camera(A+U*.78);
   if(cos(a)>0){
     gleam(lamp.x,lamp.y,28,gold*(.34*amp));gleam(lamp.x,lamp.y,6,gold*(1.64*amp),1.26);
   }
  }
 }

 static void finish(){
   int baseY=(int)cy;
   if(flight<.02)for(int y=baseY+2;y<H&&y<baseY*2;y++){
     double t=(y-baseY)/(double)H;
     double strength=.39*Math.Exp(-t*17);
     int shift=(int)((sin(673*t+T)+sin(1551*t+T*2.7))*t*W*.016);
     for(int x=W/5;x<W*4/5;x++){
       int src=(2*baseY-y)*W+x+shift;
       if(depth[src]<-1.6||depth[src]>1.35)continue;
       int at=(y*W+x)*3;
       for(int c=0;c<3;c++)rgb[at+c]=(byte)lerp(rgb[at+c],rgb[src*3+c],strength);
     }
   }
   double flame=G(3.58,.15)+G(6.56,.19)+.21*G(10,.61);
   gleam(cx+pelvis.x*k,cy,291,gold*(.091+flame*.65),.058);
   gleam(cx+pelvis.x*k,cy,75,gold*(.15+flame*.88),.12);
   Random rnd=new Random(673);
   for(int i=0;i<185;i++){
     double a=rnd.NextDouble()*tau,v=rnd.NextDouble();
     double t=T-(i%2==0?3.5:6.48)-.07*v;
     if(t<0||t>1.85)continue;
     double h=t*(.35+v*1.25)-.72*t*t;
     if(h<0)continue;
     gleam(cx+((i%2==0?-.63:.63)+sin(a)*t*v*1.52)*k,cy-k*h,1.2+v*3.7,gold*(1-t/2));
   }
 }
}
