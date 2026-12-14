using System;
using System.IO;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.Drawing.Drawing2D;
using System.Runtime.InteropServices;

unsafe partial class Film {
 static double[] table=new double[1024*1024];
 static double noise(double x,double y){
  int i=(int)x,j=(int)y;double a=x-i,b=y-j;int h=(i&1023)+((j&1023)<<10);
  return lerp(lerp(table[h],table[(h+1)&1048575],a),lerp(table[(h+1024)&1048575],table[(h+1025)&1048575],a),b);
 }
 const int res=144;
 static void street(){
  for(int i=0;i<table.Length;i++)table[i]=rnd()-.5;
  int w=res*44,h=res*32;ground=new Tex(w,h);
  for(int j=0;j<h;j++)for(int i=0;i<w;i++){
   double x=(double)i/res-22,y=(double)j/res-16;
   double u=x*.977-y*.212,v=y*.977+x*.212;
   double s=noise(i*.02,j*.02),l=noise(i*.005,j*.005),chips=noise(i*.22,j*.22),wave=noise(i*.046,j*.49),wet=noise(i*.0023,j*.0023);
   double puddle=ease(-.15,.082,s*.42+l*.6+wet+.12*chips);
   double grain=(rnd()-.5)*(22-14*puddle)+chips*15+7*s+8*l+10*wet;
   double streetX=Math.Abs(u);
   double row=Math.Abs(v-1.68*Math.Round(v/1.68));
   double tire=sq(sat(1-Math.Abs(streetX-3.85)/1.31));
   double raw=.39-row+.018*s+.027*chips+.036*l;
   double stripe=sat(raw*106)*sat(90*(9.6-streetX+.13*chips))*sat((13.2-Math.Abs(v))*12);
   double worn=sat(.89+.41*l+.48*s+chips*.38+.21*wet-.46*tire-3.1*sat(.027-raw));
   if(chips+.37*s+.18*l<-.389)worn*=.12;
   double paint=stripe*worn*(66+28*wet-27*puddle);
   double road=grain+paint+3*wave;
   double red=19+road*.84,green=33+road,bl=45+road*1.065;
   // Reflections fractured into ripples, pools and grains of wet asphalt.
   double z=u+(.3*wave+.15*s+.085*chips+.17*l)*(1.36-puddle*.77);
   double f=(.29+puddle*.71)*(.87+wave*.46+chips*.19+s*.16);
   double teal=f*(bell((z+5.23+.14*v)*.62)*.83+bell((z-10.83)*.45)*.87+bell((z+1.93)*3.3)*.51+bell((z-3.89)*8)*.49);
   double coral=f*(bell((z-4.34+.121*v)*.81)+.62*bell((z-1.46)*4)+.94*bell((z+11.46)*.62)+.45*bell((z+6.6)*6));
   double silk=f*(bell((z+3.1)*.92)+bell((z-7.9)*.54)+bell((z-.24)*2.71))*(.44+wet);
   red+=teal*9+coral*137+silk*74;green+=teal*79+coral*26+silk*76;bl+=teal*102+coral*14+silk*74;
   if(streetX>14.45){
    double p=streetX-14.45;
    double gap=Math.Min(Math.Abs(p-1.27*Math.Round(p/1.27)),Math.Abs(v-1.8*Math.Round(v/1.8)));
    double slab=gap<.017?-19:gap<.036?22:0;
    red=36+slab+grain;green=49+slab+grain;bl=57+slab+grain;
    if(p<.19){red+=42;green+=39;bl+=41;}
    if(p<.04){red+=70;green+=76;bl+=88;}
   }
   if((Math.Abs(streetX-10.23)<.12 && Math.Abs(v)<13)||(Math.Abs(streetX-13.84)<.067||Math.Abs(streetX-13.62)<.067)){
    red+=113*worn;green+=85*worn;bl+=36*worn;
   }
   if(Math.Abs(streetX-11.48)<.15 && Math.Abs(v%3)<1.36){red+=79*worn;green+=90*worn;bl+=98*worn;}
   double vig=1-.28*ease(5,19,norm(x,y));
   ground.px[j*w+i]=rgb(red*vig,green*vig,bl*vig);
  }
  ground.paint(delegate(Graphics g){
   g.TranslateTransform(w/2,h/2);g.ScaleTransform(res,res);g.RotateTransform(-12.24f);
   for(int a=-1;a<=1;a+=2){
    for(int k=-3;k<=3;k++){
     float u=14.01f*a,v=4.2f*k;
     g.FillRectangle(br("0a141f"),u-.29f,v-.56f,.58f,1.12f);
     for(int b=-5;b<=5;b++)g.DrawLine(new Pen(Color.FromArgb(72,81,84),.041f),u-.24f,v+b*.097f,u+.24f,v+b*.097f);
    }
    for(int k=0;k<3;k++){
     float u=(float)(a*(7.6-1.53*k)),v=(k-1)*7.3f;
     g.FillEllipse(br("121e29"),u-.61f,v-.61f,1.22f,1.22f);
     for(int b=1;b<=8;b++)g.DrawEllipse(new Pen(Color.FromArgb(53,71,81),.024f),u-.07f*b,v-.07f*b,.14f*b,.14f*b);
     for(int b=0;b<18;b++)g.DrawLine(new Pen(Color.FromArgb(42,59,68),.023f),u,v,u+.53f*(float)sin(b*tau/18),v+.53f*(float)cos(b*tau/18));
    }
   }
   for(int a=0;a<580;a++){
    float u=(float)(40*rnd()-20),v=(float)(30*rnd()-15);
    using(Pen p=new Pen(Color.FromArgb(40+(int)(rnd()*41),5,14,24),.009f)){
     for(int k=0;k<9;k++){float x=u+.068f*(float)(rnd()-.24),y=v+.089f*(float)(rnd()-.54);g.DrawLine(p,u,v,x,y);u=x;v=y;}
    }
   }
  });
 }
 static int W,H;static double S,X,Y;
 static uint* dst;
 static uint mix(uint a,uint b,uint m){
  const uint rb=0xff00ff;
  return (((a&rb)+((((b&rb)-(a&rb))*m)>>8))&rb)|((((a>>8&rb)+((((b>>8&rb)-(a>>8&rb))*m)>>8))&rb)<<8);
 }
 static uint over(uint a,uint b){
  uint m=256-(b>>24);return b+((((a&0xff00ff)*m)>>8)&0xff00ff)+((((a&0xff00)*m)>>8)&0xff00);
 }
 static uint alpha(uint a,uint m){
  return ((((a&0xff00ff)*m)>>8)&0xff00ff)|((((a>>8)&0xff00ff)*m)&0xff00ff00);
 }
 static void floor(){
  int delta=(int)(65536*res/S),start=(int)(65536*res*(22+X-W*.5/S));
  fixed(uint* data=ground.px)for(int j=0;j<H;j++){
   int jj=(int)(65536*res*(16+Y+(j-H*.5)/S)),w=ground.w;
   uint* a=data+(jj>>16)*w;uint* b=a+w;uint* c=dst+j*W;
   uint y=(uint)(jj>>8)&255;
   for(int i=0,l=start;i<W;i++,l+=delta){
    int u=l>>16;uint x=(uint)(l>>8)&255;
    c[i]=mix(mix(a[u],a[u+1],x),mix(b[u],b[u+1],x),y);
   }
  }
 }
 static int xc(double x){return (int)((x-X)*S+W*.5);}
 static int yc(double y){return (int)((y-Y)*S+H*.5);}
 static void sprite(Tex tex,double x,double y,double size,double rot,double opacity,double ratio=1,double ox=0,double oy=0,double clip=10){
  double width=size*S,height=width*ratio,cx=(x-X)*S+W*.5,cy=(y-Y)*S+H*.5;
  if(opacity<.004||cx+width<0||cy+height<0||cx-width>W||cy-height>H)return;
  while(tex.mip!=null&&tex.w>width*1.7)tex=tex.mip;
  int w=tex.w;double a=cos(rot),b=sin(rot);
  int aa=(int)Math.Round(a*w*65536/width),bb=(int)Math.Round(b*w*65536/width),cc=(int)Math.Round(-b*w*65536/height),dd=(int)Math.Round(a*w*65536/height);
  double hw=width*.508,hh=height*.508;
  int x0=Math.Max(0,(int)(cx-hw)),x1=Math.Min(W,(int)(cx+hw+1)),y0=Math.Max(0,(int)(cy-hh)),y1=Math.Min(H,(int)(cy+hh+1));
  uint mask=(uint)(w-1)<<16,m=(uint)(sat(opacity)*256);double px=cx+ox*S,py=cy+oy*S,rad=sq(clip*S);
  fixed(uint* data=tex.px)for(int j=y0;j<y1;j++){
   int l=x0,r=x1;
   if(clip<5){
    double range=rad-sq(j-py);if(range<0)continue;double dx=Math.Sqrt(range);l=Math.Max(l,(int)(px-dx));r=Math.Min(r,(int)(px+dx));
   }
   int u=(int)((l-cx)*aa+(j-cy)*bb)+(w<<15),v=(int)((l-cx)*cc+(j-cy)*dd)+(w<<15);
   uint* line=dst+j*W;
   for(int i=l;i<r;i++,u+=aa,v+=cc){
    if((uint)u>=mask||(uint)v>=mask)continue;
    int k=(v>>16)*w+(u>>16);uint h=(uint)(u>>8)&255;
    uint val=mix(mix(data[k],data[k+1],h),mix(data[k+w],data[k+w+1],h),(uint)(v>>8)&255);
    if(m<256)val=alpha(val,m);
    if(val!=0)line[i]=(val>>24)==255?val:over(line[i],val);
   }
  }
 }

}
