using System;
using System.IO;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Diagnostics;
using System.Threading.Tasks;
using System.Globalization;
using System.Runtime.CompilerServices;
using static System.MathF;
using V=System.Numerics.Vector3;
using P=System.Drawing.PointF;
public unsafe class Film{
 const int A=256, Mask=2047;
 static int W,H;
 static float t,early,dawn,z,ex,ey,edge,ox,oy,sy,bx,by;
 static Graphics g;
 static Random rng;
 static float R()=>rng.NextSingle();
 static float J()=>2*R()-1;
 static float[] field=new float[2048*2048];
 static float[] cloud=new float[2048*2048];
 static float[] silk=new float[2048*2048];
 [MethodImpl(A)]static float sat(float a)=>Min(1,Max(0,a));
 [MethodImpl(A)]static float S(float a,float b,float x){float u=sat((x-a)/(b-a));return u*u*(3-2*u);}
 [MethodImpl(A)]static float L(float a,float b,float k)=>a+(b-a)*k;
 [MethodImpl(A)]static V M(V a,V b,float k)=>a+(b-a)*k;
 [MethodImpl(A)]static float sq(float x)=>x*x;
 [MethodImpl(A)]static float N(float x,float y,float[] f){
 x+=16384;y+=16384;int i=(int)x,j=(int)y;x-=i;y-=j;
 int u=i&Mask,v=(i+1)&Mask,r=(j&Mask)<<11,h=((j+1)&Mask)<<11;
 return L(L(f[r+u],f[r+v],x),L(f[h+u],f[h+v],x),y);}
 [MethodImpl(A)]static float F(float x,float y)=>N(x,y,cloud);
 [MethodImpl(A)]static float K(float x,float y)=>N(x,y,silk);
 static void Prep(){
 rng=new Random(923);
 for(int i=0;i<field.Length;i++)field[i]=J();
 Parallel.For(0,2048,new ParallelOptions{MaxDegreeOfParallelism=3},j=>{
 for(int i=0;i<2048;i++){
 float a=0,b=0,w=1;
 for(int k=256;k>=1;k/=2){
 float dx=i/(float)k,dy=j/(float)k;int x=(int)dx,y=(int)dy,m=2048/k-1;
 dx=S(0,1,dx-x);dy=S(0,1,dy-y);
 int h=((y+1)&m)<<11,r=y<<11,u=(x+1)&m;
 float n=L(L(field[r+x],field[r+u],dx),L(field[h+x],field[h+u],dx),dy);
 a+=w*n;b+=w*(.55f-Abs(n));w*=.711f;
 }
 cloud[j*2048+i]=a;silk[j*2048+i]=b-.85f;
 }});}
 static void State(float time){
 t=time;early=S(-1.3f,4.9f,t);dawn=S(4.05f,9.7f,t);
 z=W/1920f*(1+.11f*sq(1-sat(t/5))+.105f*S(5,13,t));
 ox=W*.5f-z*(937+68*S(-1,13,t));oy=H*.5f-z*(552-36*S(4,12,t));
 ex=809+94*early;ey=730-149*early;edge=1.57f+2.48f*early+.11f*Sin(.78f*t);
 sy=790-156*S(4.2f,12.9f,t);
 float spin=2.85f-1.085f*t;
 bx=Cos(spin);by=-.31f+.22f*Sin(spin);
 }
 static float Outer(float a)=> (617+419*S(1.87f,.1f,a)-462*S(1.69f,3.79f,a))*(1-.14f*(1-early));
 static float Inner(float a)=> (485-398*S(1.03f,3.95f,a)+10*Sin(4*a+t))*(1-.19f*(1-early));
 static float High()=>.825f-.19f*(1-early);
 static float When(float a,float v)=>4.62f+.69f*(3.46f-a)+.64f*(1-v)+.21f*Sin(5*a+v*3);
 static readonly V Gold=new(255,154,56),White=new(255,251,205),Mint=new(161,247,233),Blue=new(7,29,53);
 static V Sky(float x,float y,float dx,float dy,float sun){
 float q=y/760;
 float n=F(x*.69f+t*12,y*1.6f+t*5);
 float cut=F(x*1.04f+t*23,y*2.83f+n*119-95*sq(x*.001f-.78f)+t*7);
 float rip=K(x*1.74f+t*29,y*8+cut*153+n*175);
 float c=cut*.43f+n*.34f+rip*.29f+.07f*F(6*x+62*t,19*y);
 float wall=S(.48f,-.47f,c+.16f-q*.7f+.38f*dawn);
 float band=S(.37f,1,q);
 V baseC=M(new V(43,70,94),new V(74,139,158),dawn);
 V sky=M(baseC,M(new V(143,161,165),new V(255,152,91),dawn),band);
 sky=M(sky,M(new V(7,17,37),new V(54,73,102),dawn)+new V(36,46,54)*(c+.65f+q*.5f),wall);
 float lit=1/(1+sun*.000009f);
 sky+=new V(89,35,12)*(lit*(.69f+1.54f*dawn)+band*.19f);
 sky+=new V(122,77,43)*(S(.24f,.03f,Abs(c+.16f-q*.7f+.38f*dawn))*lit*(.24f+.9f*dawn));
 sky+=new V(71,82,63)*(1/(1+sun*.000035f))*(.36f+.82f*dawn);
 sky+=new V(160,168,152)*S(4530,4250,sun)*dawn;
 if(y>480){
 for(int i=0;i<2;i++){
 float hill=757-(110-i*43)*sat((Abs(x-1410)-156+i*33)*.0023f)*(1.02f+.52f*F(x*.96f+335*i,720)+.13f*K(5*x,i*19));
 sky=M(sky,M(new V(47-26*i,72-27*i,88-28*i),new V(166-65*i,109-31*i,106-24*i),dawn)+new V(54,43,33)*lit,S(hill-1,hill+1,y)*.92f);
 }}
 return sky;}
 static V Sea(float x,float y,float dx){
 float d=(y-746)/343,rv=1/(d+.22f);
 float p=(x-920)*rv*.56f, q=rv*607+t*69;
 float a=F(p+t*38,q),b=F(p*3+100*t,q*4+85*a),h=K(p*4-55*t,q*7+47*b);
 float w=a+.43f*b+.24f*h;
 float glint=sat(.49f+.65f*b+.31f*h+.26f*a);
 float sun=1/(1+sq((dx+92*a+50*b)/(82+153*d)));
 float lamp=1/(1+sq((x-697+68*b+34*a)/(24+41*d)));
 V water=M(new V(9,21,41),new V(27,92,111),sat(.41f+.43f*w-.42f*d+.13f*dawn));
 water+=new V(74,118,127)*(S(.81f,0,d)*glint*.68f);
 water+=new V(195,97,48)*((sun+.16f)*(.23f+dawn*1.74f)*glint);
 water+=new V(235,168,72)*((lamp*.95f+sun*dawn*1.25f)*S(.69f,1.14f,b+.34f*h));
 water=M(water,M(new V(110,193,201),White,sun*dawn),S(.86f,1.17f,w+.32f*h)*.86f);
 return water;}
 static V Wave(V col,float x,float y,float beam){
 float xx=ex-x,yy=(ey-y)/High(),r=Sqrt(xx*xx+yy*yy);
 if(r<43)return col;
 float a=Atan2(yy,xx);if(a<-.99f)a+=2*PI;
 if(a>edge+.7f)return col;
 float lo=Inner(a),hi=Outer(a),v=(r-lo)/(hi-lo);
 if(v<-.52f||v>1.54f)return col;
 float u=a*645-t*184;
 float big=F(x*2.1f+t*56,y*2.5f+64*t),c=K(u*1.8f,r*4+big*59);
 float drift=F(x*8-80*t,y*10+70*t);
 float dist=Min(Min(hi-r,r-lo), (edge-a)*r-(hi-lo)*.49f*(1-Sqrt(sat(1-sq(v*2-1)))));
 float sdf=dist+big*23+c*12+drift*6;
 if(sdf< -19)return col;
 float breakup=When(a,v)+big*.17f+drift*.12f+c*.11f-t;
 if(breakup<-.23f)return col;
 float surf=K(u*.89f, r*3+big*63+17*t);
 float fiber=F(u*.7f,r*12+surf*36+big*89);
 float film=K(u*1.6f,r*31+surf*64+big*168+fiber*18);
 float veil=F(u*.52f,r*2.1f);
 float light=sat(.17f+.47f*v+.16f*veil+.11f*big+.15f*surf+.064f*fiber+.28f*S(.5f,2,a));
 V wave=M(new V(4,19,48),new V(0,114,136),sat(1.65f*light));
 wave=M(wave,new V(24,222,193),sat((light-.52f)*1.8f));
 wave+=new V(58,51,43)*(sat((film-.2f)*.74f)+sat(fiber-.1f)*.39f);
 wave+=new V(94,149,140)*S(.8f,1.13f,film*.55f+fiber*.3f+surf*.44f+.25f*veil);
 wave+=new V(34,83,81)*(S(114,0,r-lo)*S(.04f,1.8f,a));
 float lace=surf*.29f+drift*.29f+film*.24f+c*.39f+big*.08f;
 float foam=S(.46f,.81f,lace+.94f*S(67+13*sat(a-1),0,sdf)+.30f*S(.68f,1,v));
 wave=M(wave,M(new V(100,204,205),new V(237,255,239),sat(.36f+lace+.26f*drift)),foam);
 wave+=new V(211,136,54)*(beam*(.62f+.35f*light+.32f*surf));
 wave+=new V(166,165,118)*(S(.56f,0,breakup)*(.48f+foam*.36f+light*.43f));
 float opacity=S(-13,6,sdf)*S(-.2f,.06f,breakup)*S(928,774,y);
 return M(col,wave,opacity);}
 static int Pixel(float x,float y,int i,int j){
 float dx=x-1430,dy=y-sy,sun=dx*dx+dy*dy;
 float ax=x-690,ay=y-448,rr=ax*ax+ay*ay;
 float along=(ax*bx+ay*by)/(.02f+sq(bx)+sq(by));
 float width=18+Max(0,along)*.104f;
 float line=sq(ax*by-ay*bx)/((.02f+sq(bx)+sq(by))*width*width);
 float beam=(.23f/(1+line)+.66f*S(1.13f,.61f,line)+.34f/(1+11*line))*S(-26,61,along)*S(1680,566,along)*(1-.73f*dawn);
 V col=y>749?Sea(x,y,dx):Sky(x,y,dx,dy,sun);
 col+=new V(248,180,83)*(beam*(.7f+.18f*F(2*x,2*y+t*30)));
 if(t<9.0f&&x<1550&&y<928)col=Wave(col,x,y,beam);
 float vig=sq((x-970)*.00085f)+sq((y-516)*.00146f);
 col=col*(1-.19f*vig)+new V(253,168,51)*(1.4f/(1+rr*.00066f));
 col+=new V(3.2f*field[(i&2047)+((j&2047)<<11)]);
 return (int)Math.Clamp(col.X,0,255)<<16|(int)Math.Clamp(col.Y,0,255)<<8|(int)Math.Clamp(col.Z,0,255)|unchecked((int)0xff000000);}
 static Color C(int rgb,float alpha=1)=>Color.FromArgb((int)(255*sat(alpha)),rgb>>16,(rgb>>8)&255,rgb&255);
 static void Poly(int c,float a,params float[] xy){P[] pts=new P[xy.Length/2];for(int i=0;i<pts.Length;i++)pts[i]=new P(xy[i*2],xy[i*2+1]);using var b=new SolidBrush(C(c,a));g.FillPolygon(b,pts);}
 static void Line(int c,float a,float w,float x,float y,float u,float v){using var p=new Pen(C(c,a),w);g.DrawLine(p,x,y,u,v);}
 static void Dot(int c,float a,float x,float y,float r,float ry=0){using var b=new SolidBrush(C(c,a));g.FillEllipse(b,x-r,y-(ry==0?r:ry),r*2,2*(ry==0?r:ry));}
 static void Box(int c,float a,float x,float y,float w,float h){using var b=new SolidBrush(C(c,a));g.FillRectangle(b,x,y,w,h);}
 static void Glow(int c,float a,float x,float y,float w,float h){
 using var path=new GraphicsPath();path.AddEllipse(x-w,y-h,w*2,h*2);using var b=new PathGradientBrush(path);b.CenterColor=C(c,a);b.SurroundColors=new[]{C(c,0)};g.FillPath(b,path);}
 const int ink=0x091424,lamp=0xffd382;
 static void House(float x,float y,float s){
 var st=g.Save();g.TranslateTransform(x,y);g.ScaleTransform(s,s);
 Box(ink,1,-29,-71,9,47);Box(0x9b4435,1,-22,-71,3,23);
 Box(0x293041,1,-61,-37,72,48);
 Poly(0xb17959,1,6,6,6,-36,25,-61,47,-36,47,5);
 Poly(0x432836,1,-75,-34,-51,-65,26,-65,5,-34);
 for(int i=0;i<6;i++)Line(0xc45637,.5f,2,-52-i*4,-65+i*5,25-i*4,-65+i*5);
 Line(ink,1,5,4,-35,26,-64);Line(0xeb8051,1,5,26,-64,51,-34);
 Line(lamp,.9f,1.4f,-52,-65,26,-65);
 for(int i=0;i<4;i++){float u=-53+i*19;
 Box(ink,1,u-2,-26,13,20);Box(lamp,1,u,-24,8,14);Line(ink,.86f,1,u+4,-25,u+4,-9);Line(ink,.9f,1,u,-18,u+9,-18);Glow(0xff8238,.48f,u+4,-18,18,21);}
 Box(ink,1,20,-28,13,30);Box(lamp,1,22,-26,8,9);Dot(ink,1,25,-44,4);
 g.Restore(st);}
 static void Tower(){
 rng=new Random(489);
 var st=g.Save();g.TranslateTransform(690,448);
 Poly(ink,1,-56,290,-32,41,33,41,56,290);
 for(int i=0;i<3;i++){
 float y=48+i*75,h=i==2?88:75,w=30+(y-48)*.095f;
 int[] pal=i==1?new[]{0x3c2032,0x732432,0xc3362a,0xff6a37,0xffbc66}:new[]{0x29334a,0x657185,0xb6aea1,0xecd3a2,0xffecbd};
 float[] v={-1,-.77f,-.21f,.31f,.78f,1};
 for(int j=0;j<5;j++)Poly(pal[j],1,w*v[j],y,w*v[j+1]+.5f,y,(w+h*.095f)*v[j+1]+.5f,y+h,(w+h*.095f)*v[j],y+h);
 for(int k=0;k<200;k++){float m=R()*h,u=J()*(w+m*.095f-4);Box(R()<.5?ink:0xffffff,R()*.24f,u,y+m,1+R()*5,.8f+R()*2);}
 Line(ink,.68f,2,-w,y,w,y);
 float x=-11+i*7;
 Box(ink,1,x-3,y+24,14,24);Dot(ink,1,x+4,y+24,7);
 Box(lamp,.95f,x,y+24,8,19);Dot(lamp,1,x+4,y+24,4);Box(ink,1,x-1,y+30,10,2);
 Line(ink,1,3,x-5,y+47,x+14,y+47);
 Glow(0xff8125,.29f,x+4,y+30,24,31);
 }
 Poly(ink,1,-52,30,52,30,30,57,-29,57);
 Box(0x283448,1,-45,35,90,6);Box(ink,1,-31,-22,62,54);
 for(int i=-4;i<=4;i++)Line(ink,1,2,i*13,14,i*13,34);
 Box(ink,1,-54,12,108,3);Box(0xad5a35,1,-53,30,106,2);
 Box(0xdb5120,1,-28,-19,56,34);Box(lamp,1,-21,-16,42,29);
 for(int i=-2;i<=2;i++){Box(ink,1,i*13-1.6f,-21,3,36);Line(ink,.72f,1,i*13,-20,i*13+13,13);}
 Poly(ink,1,-40,-20,-20,-33,-9,-41,0,-51,12,-40,35,-24,40,-20);
 Poly(0xa43927,1,-18,-26,0,-48,32,-26);
 Poly(0xff9951,1,0,-48,15,-32,36,-23,18,-26);
 Line(ink,1,3,0,-48,0,-82);Dot(ink,1,0,-53,6);Dot(lamp,1,0,-81,2);
 for(int i=0;i<=12;i++)Line(0xcd693e,.85f,.9f,-31-i*1.5f,51+i*15,-41-i*1.5f,56+i*15);
 Line(ink,1,1.7f,-41,49,-60,242);
 Glow(0xff8521,.62f,0,0,98,84);Glow(0xffd356,.92f,0,0,44,43);Dot(0xffffed,1,0,0,15,12);Glow(0xfffdb2,.84f,0,0,144,5);
 g.Restore(st);
 House(805,738,.98f);House(588,749,.81f);House(888,751,.65f);
 Line(ink,1,3,540,729,540,635);Line(ink,1,3,531,648,548,648);
 using var p=new Pen(C(ink,.95f),1.6f);g.DrawBezier(p,540,646,583,670,631,662,652,628);
 }
 static void Reef(){
 rng=new Random(328);
 Poly(ink,1,228,861,394,804,470,778,560,743,657,724,795,728,907,744,946,781,1054,853,891,887,565,903,344,888);
 for(int i=0;i<221;i++){
 float x=262+R()*813,m=sat(1-Abs(x-679)/404),y=837-112*m+R()*92,s=(13+R()*64)*(.52f+.53f*m);
 float w=s*(.42f+.66f*R()),a=J()*.32f;
 if(i>176){y=872+J()*17;s*=.48f;w*=1.53f;}
 Poly(ink,1,x-w,y+s*.43f,x-w*.62f,y,x+w*a,y-.32f*s,x+w*.75f,y-.17f*s,x+w,y+.5f*s);
 Poly(0x25445a,.86f,x-w,y+s*.43f,x-w*.62f,y,x+w*a,y-.32f*s,x-w*.39f,y+.08f*s);
 Poly(0x53616b,.65f,x-w*.62f,y,x+w*a,y-.32f*s,x+w*.75f,y-.17f*s,x+w*.18f,y-.1f*s);
 Poly(0xb06442,.4f+.4f*dawn,x+w*.75f,y-.17f*s,x+w,y+.5f*s,x+w*.46f,y+.21f*s,x+w*.21f,y+.03f*s);
 Line(0xffc882,.38f+.52f*dawn,1.3f,x+w*a,y-.32f*s,x+w*.75f,y-.17f*s);
 for(int k=0;k<8;k++){float h=R(),u=x+.43f*w-h*w,v=y-.09f*s+.3f*s*R();Line(0x687a8b,.3f,1,u,v,u-s*.08f,v+s*.07f);}
 }
 for(int i=0;i<710;i++){
 float x=155+R()*1000,y=901+J()*33-69*sq((x-650)/495);
 float j=Sin(.02f*x+t*3+y*.17f);x+=j*12;y+=6*Sin(x*.05f+t*2.7f);
 Line(i%3==0?ink:0xa8e9df,.17f+.26f*j,1+R()*2,x,y,x+R()*64,y+J()*3);}
 }
 static void Scene(){Spindrift();Birds(false);Tower();Reef();Spray();Birds(true);}
 static float Fr(float a)=>a-Floor(a);
 static void Spindrift(){
 if(t>8.6f)return;
 rng=new Random(399);
 for(int i=0;i<4700;i++){
 float a=R()*4.83f-.74f,v=i%4==0?0:1,f=Fr(R()+t*(.55f+R())),b=J(),s=R(),size=R(),origin=a;
 if(i<1100){a=edge-.29f*R();v=R();}
 float alpha=S(0,.18f,f)*S(1,.51f,f)*S(-.41f,.21f,When(a,v)-t)*S(-.06f,.04f,edge-a);
 if(alpha<.006f)continue;
 float r=L(Inner(a),Outer(a),v)+b*12,dx=(32+s*126),dy=30+90*size;
 float x=ex-Cos(a)*r,y=ey-Sin(a)*r*High();
 if(y>919)continue;
 float k=F(x*2.1f+t*56,y*2.5f+64*t);
 float h=x+f*dx*(.18f+Sin(a)),j=y-f*(dy+Cos(a)*85)+111*f*f-k*19;
 float l=size*size*2.6f+.55f;
 if(i%8==0){
 using var p=new Pen(C(0xddfffa,.45f*alpha),l*.55f);
 g.DrawBezier(p,x,y,x+Sin(a)*dx*f*.45f,y-f*(dy+Cos(a)*85)*.41f,h-dx*f*.28f,j-61*sq(f),h,j);}
 Dot(0xe5fffa,alpha*.8f,h,j,l,l*.81f);}
 for(int i=0;i<350;i++){
 float a=R()*4.5f-.5f,v=R(),len=.08f+.32f*R(),phase=R(),w=R();
 a+=t*.125f-.31f;
 float alpha=S(0,.23f,edge-a)*S(-.1f,.32f,When(a,v)-t)*(.1f+.11f*Sin(t*3+phase*6));
 if(alpha<=.005f)continue;
 P[] q=new P[10];for(int j=0;j<10;j++){float b=a-len*(j/9f),r=L(Inner(b),Outer(b),v)+6*Sin(24*b+phase*27-t*5);
 q[j]=new P(ex-Cos(b)*r,ey-Sin(b)*r*High());}
 if(q[9].Y>855)continue;
 using var pen=new Pen(C(0xbffff7,alpha),.8f+w*2);g.DrawLines(pen,q);}
 }
 static void Spray(){
 rng=new Random(702);
 for(int i=0;i<1550;i++){
 float v=R(),f=Fr(R()+t*(.66f+.48f*R())),n=J(),p=R(),a=J();
 float x=196+924*v,y=891-52*sq(2*v-1);
 float swell=sq(sat(.57f+.49f*Sin(3.92f*t+v*15+1)))*(.28f+.72f*Abs(2*v-1));
 float l=(12+115*swell)*(1-.59f*dawn);
 float h=y-4*f*(1-f)*l*p+16*a;
 float op=S(0,.21f,f)*S(1,.65f,f)*(.21f+.63f*swell);
 Dot(0xbfeae6,op,x+f*l*(n+.42f),h,1.2f+p*1.85f,1.4f+p*.66f);
 }
 }
 static void Birds(bool near){
 if(t<3.6f)return;
 rng=new Random(1880);
 for(int i=0;i<970;i++){
 float a=R()*4.32f-.43f,v=R(),s=R(),lag=J(),j=J(),u=J(),phase=R()*6,depth=R(),offset=J();
 if(i<250)a=.15f+R()*1.63f;
 if(i>912){a=.32f+R()*2.9f;depth=.82f+R()*.18f;}
 if(near!=(i>=913))continue;
 float start=When(a,v)+lag*.31f-.31f,age=t-start;if(age<0)continue;
 float r=L(Inner(a),Outer(a),v),x0=ex-Cos(a)*r,y0=ey-Sin(a)*r*High();
 if(x0< -100||y0>893)continue;
 float flight=age/(4.7f+1.6f*j+1.16f*depth);
 float turn=S(.0f,1.1f,age);
 float l=sat(flight),m=1-l,arc=4*l*m;
 float x=x0*m+1430*l+arc*(148*u+Sin(a)*147+lag*52);
 float y=y0*m+(sy+38*offset)*l-arc*(122+142*depth+128*u)+turn*Sin(1.7f*age+phase)*18*m;
 float span=(5+s*s*22)*(.67f+.44f*depth)*(1-.82f*l);
 float bank=(.6f*Sin(2.4f*age+phase)+.35f*Cos(a))*m+.14f*Sin(t*2+phase);
 float heading=.91f*m+.15f*u;
 float opacity=S(.01f,.4f,age)*S(1.05f,.81f,flight);
 if(near){
 float f=age/(4.31f+depth+j*1.21f);if(f>1.1f)continue;
 float approach=S(0,.54f,f),away=S(.54f,1.1f,f);
 float peak=approach*(1-away);
 x=L(L(x0,957+u*641,approach),1440+offset*81,away)+146*Sin(f*PI*2)*lag;
 y=L(L(y0,331+j*281,approach),sy+offset*66,away)-89*Sin(PI*f*2);
 y+=15*Sin(age*3+phase)*peak;
 span=(15+peak*peak*(26+108*sq(s)))*(1-.8f*away);
 bank=.66f*Sin(age*2.04f+phase)+.27f*lag;
 heading=L(.67f*Math.Clamp((957+u*641-x0)/342,-1,1),.16f,away);
 opacity=S(.01f,.46f,age)*S(1.09f,.84f,f);}
 if(opacity<=.01f)continue;
 float flap=age*(9.6f+phase*.6f)+phase;
 float beat=.52f+.44f*Sin(phase+2.35f*age);
 float wrist=.23f+beat*.82f*Sin(flap),tip=.89f*beat*Sin(flap-.83f)-.09f;
 y+=span*.10f*beat*Sin(flap);
 if(i%5==0||near)Glow(0xffedac,opacity*(near?.31f:.27f),x,y,span*1.53f,span*.7f);
 Gull(x,y,span,bank,heading,wrist,tip,opacity,age);
 }}
 static int Tint(int a,int b,float f)=>((int)L(a>>16,b>>16,f)<<16)|((int)L((a>>8)&255,(b>>8)&255,f)<<8)|(int)L(a&255,b&255,f);
 static void Gull(float x,float y,float s,float roll,float yaw,float w,float h,float alpha,float age){
 var st=g.Save();g.TranslateTransform(x,y);g.RotateTransform(roll*57.2958f);g.ScaleTransform(s,s);
 float ca=Cos(yaw),sa=Sin(yaw);

 float shadow=S(1.5f,3,age)*S(394,124,Sqrt(sq(x-1430)+sq(y-sy)));
 int white=Tint(0xfffceb,0x793746,shadow),back=Tint(0x74cddd,0x482f49,shadow);
 for(int k=-1;k<=1;k+=2){
 float e=k*.45f*Cos(w)*ca+.09f*sa,b=-.45f*Sin(w)-.064f*k;
 float u=e+k*.56f*Cos(h)*ca-.21f*sa,v=b-.56f*Sin(h)-.05f*k+.06f;
 Poly(white,alpha,0,-.038f,e*.58f,b*.67f-.064f,e,b-.069f,L(e,u,.48f),L(b,v,.48f)-.039f,u,v,L(e,u,.45f)-.056f*sa,L(b,v,.45f)+.073f,e-.122f*sa,b+.089f,0,.079f);
 if(s>16){
 Poly(back,.56f*alpha,0,.079f,e-.122f*sa,b+.089f,L(e,u,.45f)-.056f*sa,L(b,v,.45f)+.073f,u,v,e,b+.023f);
 Line(0xffe6a3,.87f*alpha,.013f,0,-.035f,e,b-.065f);
 if(s>40)for(int j=0;j<6;j++){float m=.25f+.11f*j;
 Line(0xffefd2,.83f*alpha,.009f,L(e,u,m),L(b,v,m),L(e,u,m+.09f)-.041f*sa,L(b,v,m+.09f)+.093f*(1-m));}
 }}
 Poly(white,alpha,-.06f,0,-.093f-.26f*sa,.16f,-.21f*sa,.122f,.093f-.24f*sa,.16f,.035f,0);
 Dot(white,alpha,.045f*sa,.005f,.079f+.096f*Abs(sa),.077f);
 if(s>12){Dot(white,alpha,.185f*sa,-.064f,.067f);if(s>40)Dot(0x66383a,alpha,.202f*sa,-.079f,.011f);Poly(0xffbf5b,alpha,.206f*sa,-.074f,.32f*sa,-.048f,.206f*sa,-.032f);}
 g.Restore(st);}
 static void Draw(Bitmap bmp,float time){
 State(time);
 var data=bmp.LockBits(new Rectangle(0,0,W,H),ImageLockMode.WriteOnly,PixelFormat.Format32bppArgb);
 Parallel.For(0,H,new ParallelOptions{MaxDegreeOfParallelism=3},j=>{
 int* row=(int*)((byte*)data.Scan0+data.Stride*j);float y=(j-oy)/z;
 for(int i=0;i<W;i++)row[i]=Pixel((i-ox)/z,y,i,j);
 });
 bmp.UnlockBits(data);
 using(g=Graphics.FromImage(bmp)){g.SmoothingMode=SmoothingMode.AntiAlias;g.TranslateTransform(ox,oy);g.ScaleTransform(z,z);Scene();}
 }
 public static void Run(string dir,string mode,string times,int width){
 CultureInfo.CurrentCulture=CultureInfo.InvariantCulture;
 W=mode=="film"?3840:width;H=W*9/16;
 Prep();
 using var bmp=new Bitmap(W,H,PixelFormat.Format32bppArgb);
 if(mode=="test"){
 foreach(string s in times.Split(',')){
 var sw=Stopwatch.StartNew();Draw(bmp,float.Parse(s, System.Globalization.CultureInfo.InvariantCulture));bmp.Save(Path.Combine(dir,"test"+s+".jpg"),Jpeg(),Quality());Console.WriteLine(s+" "+sw.ElapsedMilliseconds);}
 return;}
 if(mode!="film")throw new ArgumentException();
 var path=Path.Combine(dir,"The-Updraft.mp4");
 if(File.Exists(path))throw new IOException("Preserve the previous export.");
 var psi=new ProcessStartInfo("ffmpeg.exe",
 "-n -loglevel warning -nostats -filter_threads 2 -f rawvideo -pix_fmt bgra -s 3840x2160 -framerate 60 -i pipe:0 -f s16le -ar 48000 -ac 2 -i score.pcm -vf scale=out_color_matrix=bt709:out_range=tv,format=yuv420p -colorspace bt709 -color_trc bt709 -color_primaries bt709 -color_range tv -c:v libx264 -threads:v 3 -preset veryfast -crf 15 -maxrate 84M -bufsize 126M -g 120 -af volume=1.5dB -c:a aac -b:a 256k -movflags +faststart The-Updraft.mp4");
 psi.WorkingDirectory=dir;psi.UseShellExecute=false;psi.RedirectStandardInput=true;psi.CreateNoWindow=true;
 using var proc=Process.Start(psi);
 var watch=Stopwatch.StartNew();
 using(var stream=proc.StandardInput.BaseStream){
 for(int i=0;i<720;i++){
 Draw(bmp,i/60f);var data=bmp.LockBits(new Rectangle(0,0,W,H),ImageLockMode.ReadOnly,PixelFormat.Format32bppArgb);
 stream.Write(new ReadOnlySpan<byte>((void*)data.Scan0,H*W*4));bmp.UnlockBits(data);
 if(i%30==0||i==719){string msg=$"{i+1}/720 @ {watch.Elapsed.TotalSeconds:F1}s";Console.WriteLine(msg);File.AppendAllText(Path.Combine(dir,"render.log"),msg+Environment.NewLine);}
 }}
 proc.WaitForExit();if(proc.ExitCode!=0)throw new IOException("Encoder failure "+proc.ExitCode);
 }
 static ImageCodecInfo Jpeg(){foreach(var f in ImageCodecInfo.GetImageEncoders())if(f.MimeType=="image/jpeg")return f;throw new Exception();}
 static EncoderParameters Quality(){var ep=new EncoderParameters(1);ep.Param[0]=new EncoderParameter(Encoder.Quality,95L);return ep;}
}
