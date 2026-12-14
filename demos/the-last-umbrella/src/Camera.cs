using System;
using System.IO;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.Drawing.Drawing2D;
using System.Runtime.InteropServices;

unsafe partial class Film {
 static void dot(int x,int y,uint color){if((uint)x<(uint)W&&(uint)y<(uint)H)dst[y*W+x]=over(dst[y*W+x],color);}
 static void stroke(double x,double y,double dx,double dy,uint color){
  int steps=(int)Math.Max(Math.Abs(dx),Math.Abs(dy))+1;
  for(int j=0;j<=steps;j++){dot((int)x,(int)y,color);x+=dx/steps;y+=dy/steps;}
 }
 static void ripple(double x,double y,double r,double strength){
  double a=(x-X)*S+W*.5,b=(y-Y)*S+H*.5,d=S*r;
  if(a< -d||a>W+d||b< -d||b>H+d||strength<.016)return;
  uint c=pre(0xc5eafa,strength),z=pre(0x001526,strength*.76);
  int count=(int)(d*tau)+8;
  double u=1,v=0,q=cos(tau/count),h=sin(tau/count);
  for(int k=0;k<count;k++){
   int i=(int)(a+d*u),j=(int)(b+d*v*.87);
   if(v<.7||u>.35){dot(i,j+1,z);dot(i,j,c);if(S>290)dot(i+1,j,c);}
   double l=u*q-v*h;v=u*h+v*q;u=l;
  }
 }
 static double frac(double x){return x-Math.Floor(x);}
 static void rain(double t,bool top){
  Random rand=new Random(top?381:392);
  for(int i=0;i<(top?11500:22100);i++){
   double a=rand.NextDouble(),b=rand.NextDouble(),c=rand.NextDouble(),e=rand.NextDouble();
   double x=a*40-20,y=b*29-14;
   if(!top){
    if(Math.Abs(x-X)*S>W*.52+150||Math.Abs(y-Y)*S>H*.51+150)continue;
    double h=frac(c+t*(.81+.63*e));
    if(h<.59)ripple(x,y,(.018+h*.209)*(.61+e),(.117+.24*ease(80,295,S))*sq(1-h/.59));
   }else{
    double phase=t*(1.72+e)+c,fall=frac(phase);
    x+=.61*sin(Math.Floor(phase)*5.32+c*720)+.54*fall;y+=.72*cos(Math.Floor(phase)*2.1+e*314)+fall*1.78;
    double len=(.029+.143*sq(e))*S,opacity=(.061+.22*e)*sin(pi*fall)*(.79+.21*sin(5*t+c));
    int ix=xc(x),iy=yc(y);
    if(ix< -len||ix>W||iy< -len||iy>H)continue;
    uint col=pre(0xdaeeff,opacity);stroke(ix,iy,len*.304,len,col);
    if(S>260 && e>.55)stroke(ix+1,iy,len*.304,len,alpha(col,142));
    if(fall>.89 && e>.44)ripple(x,y,.23*(fall-.89),.37*(1-fall)/.11);
   }
  }
 }
 static void city(double t){
  for(int side=-1;side<=1;side+=2)for(int j=-4;j<=4;j++){
   double u=side*15.3,v=j*3.47,x=.977*u+.212*v,y=.977*v-.212*u;
   Tex lamp=side>0?amber:blue;
   sprite(shade,x+.42,y+.31,2,0,.91);
   sprite(lamp,x,y,5.6,0,.39);
   sprite(lamp,x,y,.83,0,1);sprite(white,x,y,.36,0,1);
   sprite(lamp,x,y,2.4,.11,.44,.037);
  }
  for(int k=0;k<110;k++){
   double x=(k*12.727%30)-15,y=(k*4.191%24)-12;
   double d=sin(t*3.8+k*21.82);
   if(d>.34)sprite(k%3==0?amber:blue,x,y,.17+.24*d,0,.35*d,.34);
  }
 }
 static void scene(int f){
  double t=f/60.0,pull=ease(1.02,9.89,t),wide=ease(3.12,9.62,t);Walker hero=people[0];
  S=H/(3.5+2.25*pull+13.33*wide-.77*ease(10,14,t));
  X=(hero.x[f]+.27*cos(t*.85))*(1-pull);
  Y=(hero.y[f]-.28)*(1-pull)+pull*(-.47-.43*Math.Max(0,t-meet/60.0)-.36*fold(t-.28));
  if(Math.Abs(X)+W*.5/S>21.91||Math.Abs(Y)+H*.5/S>15.91)throw new Exception("outside street");
  floor();city(t);rain(t,false);
  for(int pass=0;pass<3;pass++)for(int i=people.Count-1;i>=0;i--){
   Walker p=people[i];double x=p.x[f],y=p.y[f],width=p.r*2.212;
   if(Math.Abs(x-X)*S>W*.5+S*1.32||Math.Abs(y-Y)*S>H*.5+S*1.32)continue;
   double a=p.angle[f],u=cos(a),v=sin(a),z=p.stride[f],stride=sin(z),sway=cos(z);
   double h=fold(t-.036*Math.Abs(p.u)),tilt=i<wing&&Math.Abs(p.u)>.4?1-.19*h:1;
   double q=(f-p.when)/60.0,flash=bell((q-.112)/.162);
   double body=Math.Min(1,p.r/.35),cx=x-.207*body*u+.019*sway*v,cy=y-.207*body*v-.019*sway*u;
   if(pass==0){
    sprite(shade,x+.137,y+.165,1.63*width,0,.81,.94);
    sprite(shade,cx,cy,.82,0,.9);
    if(q>0){
     sprite(amber,x+.046,y+.095,2.13*width,0,(p.hot==9?.085:.37)+.37*flash);
     sprite(amber,x-.07,y+.184,1.19*width,0,.41,.76);
    }
   }else if(pass==1){
    for(int s=-1;s<2;s+=2){
     double footX=cx+s*.211*body*stride*u-s*.09*body*v,footY=cy+s*.211*body*stride*v+s*.09*body*u;
     sprite(foot,footX,footY,.352*body,a+s*.126,.99);
     if(stride*s>.64)ripple(footX,footY,.06+.095*(1-stride*s),.42);
    }
    sprite(coats[i==0?5:i%5],cx,cy,.63*body,a+stride*.101,1);
   }else{
    int j=i%3;double rot=.148*sin(t*1.71+p.seed)+.114*stride+.078*cos(t*3+p.seed);
    double sc=width*(1+.012*cos(z*2))*tilt,aspect=(.972+.016*sway)/tilt;
    sprite(shade,x+.015,y+.029,sc*1.26,0,.78,aspect);
    if(q<.36)sprite(umbrellas[p.cold,j],x,y,sc,rot,1,aspect);
    if(q>=0){
     double ox=0,oy=0;
     if(p.src>=0){
      Walker parent=people[p.src];double da=Math.Atan2(parent.y[p.when]-p.y[p.when],parent.x[p.when]-p.x[p.when]);
      ox=p.r*cos(da)*.95;oy=p.r*sin(da)*.95;
     }
     double shift=ease(4.29+.117*Math.Abs(p.u)+p.offset*.36,6.31+.122*Math.Abs(p.u)+p.offset*.27,t);
     if(shift<1||p.hot==5)sprite(umbrellas[5,j],x,y,sc,rot,1,aspect,ox,oy,q>.35?10:width*(.03+1.12*ease(0,.35,q)));
     if(shift>0&&p.hot!=5)sprite(umbrellas[p.hot,j],x,y,sc,rot,shift,aspect,ox,oy,q>.35?10:width*(.03+1.12*ease(0,.35,q)));
     if(i<wing&&p.hot!=9&&t>8.3){
      double flare=bell((t-8.49-.094*Math.Abs(p.u))/.34)+bell((t-10.92-.094*Math.Abs(p.u))/.34)+bell((t-13.13-.05*Math.Abs(p.u))/.27);
      sprite(amber,x,y,1.5,0,.37*flare);sprite(white,x,y,.83,0,.33*flare);
     }
     if(q<.53){
      sprite(amber,x+ox,y+oy,.97,0,.52*flash);sprite(white,x+ox,y+oy,.35,0,.98*flash);
      sprite(white,x+ox,y+oy,1.08,0,.64*flash,.022);
     }
    }
    double drip=frac(p.seed*115+t*1.73);
    if(drip<.37&&p.r>.28){
     double az=7.76*Math.Floor(p.seed*115+t*1.73),dx=x+.22*cos(az),dy=y+.22*sin(az);
     ripple(dx,dy,drip*.103,.58*(1-drip/.37));
     if(drip<.09)sprite(white,dx,dy,.066,0,.76);
    }
   }
  }
  rain(t,true);
  for(int j=0;j<H;j++)for(int i=0;i<W;i++){
   double v=d2((i-W*.5)/W,(j-H*.5)/H);
   if(v>.082)dst[j*W+i]=alpha(dst[j*W+i],(uint)(256-258*(v-.082)));
  }
 }
 static void Main(string[] args){
  System.Threading.Thread.CurrentThread.CurrentCulture=System.Globalization.CultureInfo.InvariantCulture;
  bool full=args[0]=="film";W=full?3840:int.Parse(args[0]);H=W*9/16;
  crowd();if(args.Length==1&&!full)return;
  wardrobe();street();Console.Error.WriteLine("Ready "+W+" x "+H);
  byte[] pixels=new byte[W*H*4];Stream output=Console.OpenStandardOutput();
  fixed(byte* ptr=pixels){
   dst=(uint*)ptr;
   for(int k=0;k<(full?end:args.Length-1);k++){
    int frame=full?k:int.Parse(args[k+1]);scene(frame);
    if(full){output.Write(pixels,0,pixels.Length);if(k%30==0)Console.Error.WriteLine(DateTime.Now+" "+k+"/"+end);}
    else using(Bitmap pic=new Bitmap(W,H,W*4,PixelFormat.Format32bppRgb,(IntPtr)ptr))pic.Save("still-"+frame+".png",ImageFormat.Png);
   }
  }
 }
}
