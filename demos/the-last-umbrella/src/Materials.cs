using System;
using System.IO;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.Drawing.Drawing2D;
using System.Runtime.InteropServices;

unsafe partial class Film {
 class Tex {
  public int w,h;public uint[] px; public Tex mip;
  public Tex(int width,int height){w=width;h=height;px=new uint[w*h];}
  public void paint(Action<Graphics> fn){
   fixed(uint* data=px)using(Bitmap b=new Bitmap(w,h,w*4,PixelFormat.Format32bppPArgb,(IntPtr)data))
   using(Graphics g=Graphics.FromImage(b)){g.SmoothingMode=SmoothingMode.AntiAlias;fn(g);}
  }
  public void shrink(){
   if(w<110)return;
   mip=new Tex(w/2,h/2);
   for(int y=0;y<mip.h;y++)for(int x=0;x<mip.w;x++){
    int k=y*2*w+2*x;
    uint a=px[k],b=px[k+1],c=px[k+w],d=px[k+w+1];
    mip.px[y*mip.w+x]=((((a&0xfcfcfcfc)>>2)+((b&0xfcfcfcfc)>>2)+((c&0xfcfcfcfc)>>2)+((d&0xfcfcfcfc)>>2))) | ((a&b&c&d)&0x03030303u);
   }mip.shrink();
  }
 }
 static Tex[,] umbrellas=new Tex[10,3];
 static Tex[] coats=new Tex[6]; static Tex foot,shade,amber,white,blue,ground;
 static uint pre(uint c,double alpha){
  uint a=(uint)(255*sat(alpha));return (a<<24)|((((c&0xff00ff)*(a+1))>>8)&0xff00ff)|((((c&0xff00)*(a+1))>>8)&0xff00);
 }
 static Tex glow(double r,double g,double b,double power){
  Tex t=new Tex(256,256);
  for(int j=0;j<256;j++)for(int i=0;i<256;i++){
   double d=norm(i-128,j-128)/127;
   t.px[j*256+i]=pre(rgb(r,g,b),Math.Pow(sat(1-d*d),power));
  }t.shrink();return t;
 }
 static Brush br(string s){return new SolidBrush(ColorTranslator.FromHtml("#"+s));}
 static Tex canopy(int c,int variation){
  int size=c==5?1080:864;Tex t=new Tex(size,size);
  double phase=.11+variation*.231,blades=variation==2?10:8;
  uint[] colors={0x101a24,0x141923,0x0b121a,0x13181a,0x6a8292,0xffcf11,0xffad09,0xff740a,0xffefb7,0x1d1521};
  uint col=colors[c]; bool glass=c==4,warm=c>=5;
  for(int j=0;j<size;j++)for(int i=0;i<size;i++){
   double x=(i-size*.5)/(size*.478),y=(j-size*.5)/(size*.478),d=norm(x,y);
   if(d>1.003)continue;
   double a=Math.Atan2(y,x),s=(a-phase)*blades/tau+12,k=s-Math.Floor(s),rib=Math.Min(k,1-k),m=2*k-1;
   double D=d/(1-.071*(1-m*m)),v=1-D;
   if(D>1)continue;
   double sun=cos(a+2.17),fill=cos(a-.52),halo=sq(sat(sun)),side=sq(sat(fill));
   double panel=cos((Math.Floor(s)+.5-12)*tau/blades+phase+2.17);
   double tension=1-2*D;
   double diffuse=.83+.21*panel+.15*tension+.105*(1-m*m)-.19*D*D+.053*sin(17*d-4*m)*m*m;
   double ridge=bell((rib-.017)/.009)*.48+bell(rib/.06)*.44;
   double seam=bell(rib/.009),edge=bell((v-.011)/.006),tip=bell((1-D)/.055)*bell(rib/.028);
   double creases=.5+.5*cos(57*d+11*k+sin(28*d+6*k)*2);
   double shine=(.26+.74*halo)*(.4*bell((d-.55-.16*m)/.35)*(.44+.56*sq(m))+.38*ridge+bell((d-.87)/.15)*.09*creases);
   double gloss=shine*(warm?.61:1)+(.7*edge+.22*bell(v/.039))*(.19+.81*halo)+.7*tip;
   double spec=bell((D-.35-.25*m)/.14)*halo*.13+bell((D-.79+.34*m)/.053)*side*.075;
   double wet=4*(rnd()-.5)+.78*sin(i*1.6)+.78*cos(j*1.6);
   double baseL=diffuse*(1-.46*seam-.25*bell((v-.023)/.006));
   double red=(col>>16)*baseL+gloss*(warm?144:82)+spec*119+side*D*D*(warm?32:22)+wet;
   double green=((col>>8)&255)*baseL+gloss*(warm?115:119)+spec*178+side*D*D*7+wet;
   double bl=(col&255)*baseL+gloss*(warm?91:157)+spec*219+side*D*D*5+wet;
   if(warm&&c!=9){red+=41*sat(1-D);green+=23*sat(1-D);}
   if(c==9){red+=76*bell((v-.023)/.018)+18*ridge;green+=41*bell((v-.023)/.018);}
   if(glass){red+=36*seam;green+=45*seam;bl+=52*seam;}
   t.px[j*size+i]=pre(rgb(red,green,bl),sat((1-D)*size*.36)*(glass?sat(.22+.23*D+.57*seam+.5*edge+.16*halo):1));
  }
  t.paint(delegate(Graphics g){
   float mid=size*.5f,R=size*.478f;g.TranslateTransform(mid,mid);g.ScaleTransform(R,R);
   using(Brush hi=new SolidBrush(Color.FromArgb(179,235,250,255)))
   using(Brush lo=new SolidBrush(Color.FromArgb(101,2,7,18)))
   using(Pen thread=new Pen(Color.FromArgb(glass?154:62,220,239,247),.0025f)){
    for(int q=0;q<blades;q++){
     g.RotateTransform((float)(phase*180/pi+q*360/blades));
     g.FillEllipse(lo,.976f,-.009f,.031f,.019f);g.FillEllipse(hi,.983f,-.006f,.02f,.009f);
     for(int z=0;z<3;z++)g.DrawLine(thread,.93f+.015f*z,-.008f,.93f+.015f*z,.008f);
     g.RotateTransform((float)(-phase*180/pi-q*360/blades));
    }
    for(int q=0;q<850;q++){
     float x=(float)(1.84*rnd()-.92),y=(float)(1.84*rnd()-.92);
     if(d2(x,y)>.82)continue;
     float r=(float)(.0016+.009*Math.Pow(rnd(),6));
     g.FillEllipse(lo,x-r,y-r,2*r,2.4f*r);
     g.FillEllipse(hi,x-.76f*r,y-.87f*r,1.08f*r,.95f*r);
     if(r>.007)g.FillEllipse(hi,x,y+.52f*r,.82f*r,.46f*r);
    }
    g.FillEllipse(lo,-.042f,-.042f,.106f,.112f);g.FillEllipse(br("10131a"),-.041f,-.041f,.082f,.082f);
    g.FillEllipse(br("52636e"),-.038f,-.038f,.066f,.065f);g.FillEllipse(br("091221"),-.023f,-.021f,.046f,.047f);g.FillEllipse(hi,-.022f,-.023f,.019f,.015f);
   }
  });t.shrink();return t;
 }
 static void wardrobe(){
  shade=glow(0,5,14,1.64);amber=glow(255,154,9,3.8);white=glow(255,247,189,4);blue=glow(100,217,248,3);
  for(int c=0;c<10;c++)for(int v=0;v<3;v++)umbrellas[c,v]=canopy(c,v);
  foot=new Tex(192,192);
  foot.paint(delegate(Graphics g){
   g.FillEllipse(br("091018"),49,70,119,53);g.FillEllipse(br("28343a"),94,74,68,41);g.FillEllipse(br("15191c"),46,69,84,54);
   g.FillEllipse(br("394551"),64,75,58,18);g.FillEllipse(br("829097"),135,80,14,4);
  });foot.shrink();
  string[] wool={"454f59","1a303d","795549","232531","426370","bc922c"};
  for(int q=0;q<6;q++){
   coats[q]=new Tex(320,320);coats[q].paint(delegate(Graphics g){
    Brush coat=br(wool[q]);
    g.FillEllipse(br("0b131e"),50,60,155,200);
    g.FillPie(br("0d1721"),25,53,186,197,109,138);
    g.FillEllipse(coat,67,45,138,223);g.FillEllipse(coat,112,44,138,53);g.FillEllipse(coat,111,211,142,54);
    g.DrawArc(new Pen(Color.FromArgb(110,157,166,171),5),84,49,117,59,201,101);
    g.DrawArc(new Pen(Color.FromArgb(150,10,14,24),6),81,194,88,57,79,122);
    g.DrawLine(new Pen(Color.FromArgb(139,24,27,42),6),190,49,191,91);
    g.DrawLine(new Pen(Color.FromArgb(139,24,27,42),6),195,220,193,253);
    g.FillEllipse(br("cc956e"),211,193,38,33);g.FillEllipse(br("dda385"),210,76,41,31);
    g.DrawLine(new Pen(Color.Silver,7),231,205,232,140);
    g.FillEllipse(br("181b24"),85,83,134,144);g.FillEllipse(br("c98b70"),134,108,93,99);
    g.FillEllipse(br(q%2==0?"322328":"201c21"),94,98,115,117);
    g.FillEllipse(br(q%2==0?"634842":"363645"),108,105,66,34);
    g.DrawArc(new Pen(Color.FromArgb(121,175,143,122),4),100,102,93,103,158,91);
   });coats[q].shrink();
  }
 }

}
