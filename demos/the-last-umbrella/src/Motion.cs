using System;
using System.IO;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.Drawing.Drawing2D;
using System.Runtime.InteropServices;

unsafe partial class Film {
 const double pi=Math.PI, tau=2*pi;
 const int end=840, meet=505;
 static Random rng=new Random(19376);
 static double rnd(){return rng.NextDouble();}
 static double sin(double v){return Math.Sin(v);}
 static double cos(double v){return Math.Cos(v);}
 static double sq(double v){return v*v;}
 static double d2(double a,double b){return a*a+b*b;}
 static double norm(double a,double b){return Math.Sqrt(a*a+b*b);}
 static double sat(double v){return v<0?0:v>1?1:v;}
 static double ease(double a,double b,double v){double x=sat((v-a)/(b-a));return x*x*(3-2*x);}
 static double lerp(double a,double b,double q){return a+(b-a)*q;}
 static double bell(double a){return Math.Exp(-a*a);}
 static int clamp(double a){return a<0?0:a>255?255:(int)a;}
 static uint rgb(double r,double g,double b){return 0xff000000u|((uint)clamp(r)<<16)|((uint)clamp(g)<<8)|(uint)clamp(b);}
 class Walker {
  public double u,v,r,seed,speed,step,offset,vx,vy;
  public int cold,hot,when=9999,src=-1;
  public double[] x=new double[end+1],y=new double[end+1],angle=new double[end+1],stride=new double[end+1];
  public Walker(double a,double b,int c){
   u=a;v=b;hot=c;r=.35+.05*rnd();seed=tau*rnd();step=tau*rnd();offset=rnd();cold=rnd()<.143?4:(int)(4*rnd());
   vx=2*rnd()-1; vy=(rnd()<.51?1:-1)*(.88+.72*rnd()); speed=rnd();
  }
 }
 static List<Walker> people=new List<Walker>();
 static int wing;
 static bool inside(double x,double y,double[] pts){
  bool hit=false;
  for(int i=0,j=pts.Length-2;i<pts.Length;j=i,i+=2){
    if((pts[i+1]>y)!=(pts[j+1]>y) && x<(pts[j]-pts[i])*(y-pts[i+1])/(pts[j+1]-pts[i+1])+pts[i])hit=!hit;
  }return hit;
 }
 static double seg(double x,double y,double a,double b,double u,double v){
  double k=sat(((x-a)*(u-a)+(y-b)*(v-b))/d2(u-a,v-b));return norm(x-a-k*(u-a),y-b-k*(v-b));
 }
 static double[] fore={.32,-1.7,2.4,-3.84,5.25,-5.75,8.7,-7,11.9,-7.65,13.3,-7.63,13.6,-7.2,12.9,-4.55,11.68,-1.75,10.4,-.17,8.6,.59,4.7,.54,.25,-.13};
 static double[] hind={.3,-.48,4.6,.46,8.6,.15,9.7,1.42,9.46,3.8,8.9,5.2,7.63,6.12,6.6,6.13,5.46,6.95,4.05,6.64,3.3,6.1,2.25,6.03,1.1,4.3,.35,1.7};
 static double edge(double x,double y,double[] pts){
  double res=99;
  for(int i=0,j=pts.Length-2;i<pts.Length;j=i,i+=2)res=Math.Min(res,seg(x,y,pts[i],pts[i+1],pts[j],pts[j+1]));return res;
 }
 static double fold(double t){return .5-.5*cos(tau*sat((t-8.51)/2.26))+.5-.5*cos(tau*sat((t-10.93)/2.47));}
 static void crowd(){
  people.Add(new Walker(0,0,5));Walker hero=people[0];hero.cold=5;hero.r=.46;hero.vx=.32;hero.vy=1.55;hero.when=-100;
  for(int j=-5;j<=6;j++)if(j!=0)people.Add(new Walker(0,j*.66, j==-5?8:5));
  for(int j=1;j<=6;j++)foreach(int s in new int[]{-1,1})people.Add(new Walker(s*(.19*j+.039*j*j),-3.13-.57*j,j==6?8:5){r=j==6?.314:.248});
  for(int j=-12;j<=11;j++)for(int i=0;i<21;i++){
   double a=(i+.93+.5*(j&1))*.709,b=j*.619;
   bool upper=inside(a,b,fore); if(!upper&&!inside(a,b,hind))continue;
   if(seg(a,b,0,-3.2,2.54,-6.56)<.47)continue;
   double ed=edge(a,b,upper?fore:hind);
   double ray=upper?Math.Min(seg(a,b,.66,-1.25,11.5,-6.54),Math.Min(seg(a,b,2.7,-2.14,11.64,-3.39),seg(a,b,2.5,-1.8,10.1,-.82))):Math.Min(seg(a,b,1.3,.1,8.9,3.12),seg(a,b,1.9,.45,5.7,6.7));
   int c=a<3.1?5:a<6.4?6:7;
   if(ed<.405)c=9;
   else if(ed<.91)c=(i+j)%3==0?8:9;
   else if(ray<.223)c=9;
   else if(a>9.6 && b< -4.23)c=(j+i)%2==0?8:9;
   else if(!upper && norm(a-6.92,b-3.23)<1.02)c=9;
   if((!upper && norm(a-6.92,b-3.23)<.46)||(upper&&norm(a-9.16,b+4.71)<.52))c=8;
   foreach(int s in new int[]{-1,1})people.Add(new Walker(a*s,b,c));
  }
  wing=people.Count;
  // Pedestrians beyond the wings break up the silhouette at street level.
  for(int j=0;j<595;j++){
   double a=(rnd()*2-1)*19,b=(rnd()*2-1)*13,aa=Math.Abs(a);
   if(inside(aa,b,fore)||inside(aa,b,hind)||edge(aa,b,fore)<1.65||edge(aa,b,hind)<1.65||aa<3.2)continue;
   Walker w=new Walker(a,b,-1);w.vx=Math.Sign(a)*(.41+.39*rnd());w.vy=(b>0?1:-1)*(.54+rnd()*.59);people.Add(w);
  }
  Walker[] P=people.ToArray();int n=P.Length;
  for(int i=0;i<n;i++){
   Walker p=P[i];
   for(int f=meet;f<=end;f++){
    double t=f/60.0,h=t-meet/60.0,u=p.u,v=p.v,ff=fold(t-.036*Math.Abs(u));
    if(i<wing){
     p.x[f]=u*(1-.334*ff)+.088*sin(2.4*h+p.seed)+.18*sin(h*1.14);
     p.y[f]=v*(1-.065*ff)-h*.44-Math.Abs(u)*.102*ff+.103*cos(2*h+p.seed);
    }else{
     p.x[f]=u+h*p.vx;p.y[f]=v+h*p.vy;
    }
   }
  }
  // Reverse-time position-based dynamics. A moving disc predicts a passing side.
  for(int f=meet;f>=0;f--){
   double h=(meet-f)/60.0;
   if(f<meet)for(int i=0;i<n;i++){
    Walker p=P[i];double m=ease(0,1.15,h);
    double vx=p.vx*.6+.32*sin(h*1.24+p.seed),vy=p.vy+.2*cos(p.seed+2*h);
    if(i==0){vx=.32+.38*cos(h*1.47);vy=1.61;}
    p.x[f]=p.x[f+1]+lerp(-.18,vx,m)/60;
    p.y[f]=p.y[f+1]+lerp(i<wing?.44:-p.vy,vy,m)/60;
   }
   for(int it=0;it<2;it++)for(int i=0;i<n;i++){
    Walker p=P[i];double x=p.x[f],y=p.y[f];
    for(int k=i+1;k<n;k++){
     Walker o=P[k];double dx=x-o.x[f];if(dx>1.17||dx< -1.17)continue;
     double dy=y-o.y[f];if(dy>1.17||dy< -1.17)continue;
     double dist=norm(dx,dy)+1e-8,goal=(p.r+o.r)*(.89+.134*ease(.08,1.75,h));
     double push=(goal-dist)*.484;
     if(push<=0){
      if(it!=0||dist>1.12||h<1||dy*(p.vy-o.vy)>=0)continue;
      double sidestep=Math.Sign(dx)*(.013*(1.12-dist));
      x+=sidestep;o.x[f]-=sidestep;continue;
     }
     double dxp=dx*push/dist,dyp=dy*push/dist;
     x+=dxp;y+=dyp;o.x[f]-=dxp;o.y[f]-=dyp;
    }
    p.x[f]=x;p.y[f]=y;
   }
  }
  // Preserve continuous positions when control transfers to the wing paths.
  for(int i=0;i<n;i++){
   Walker p=P[i];double sx=p.x[meet],sy=p.y[meet];
   for(int f=meet+1;f<=end;f++){
    if(i>=wing){
     p.x[f]=p.x[f-1]+p.vx/60;p.y[f]=p.y[f-1]+p.vy/60;
     for(int k=wing;k<i;k++){
      Walker o=P[k];double dx=p.x[f]-o.x[f],dy=p.y[f]-o.y[f],d=norm(dx,dy);
      if(d<.71){p.x[f]+=.024*dx/(d+.001);p.y[f]+=.024*dy/(d+.001);}
     }
    }else{
     p.x[f]+=(sx-p.u-.088*sin(p.seed))*(1-ease(0,42,f-meet));
     p.y[f]+=(sy-p.v-.103*cos(p.seed))*(1-ease(0,42,f-meet));
    }
   }
  }
  int contacts=0;double closest=10;
  for(int f=0;f<=end;f++){
   for(int i=0;i<n;i++){
    Walker p=P[i];int a=Math.Max(0,f-9),b=Math.Min(end,f+9);
    double dx=p.x[b]-p.x[a],dy=p.y[b]-p.y[a];
    double aa=Math.Atan2(dy,dx);
    if(f>0){
     double prev=p.angle[f-1];double da=Math.Atan2(sin(aa-prev),cos(aa-prev));
     aa=prev+Math.Max(-.124,Math.Min(.124,da));
    }
    p.angle[f]=aa;p.stride[f]=f==0?p.step:p.stride[f-1]+Math.Min(.166,.042+.47*norm(dx,dy)*18/(b-a));
   }
   if(f>meet+30)continue;
   for(int i=0;i<wing;i++){
    Walker p=P[i]; if(p.when>f-(int)lerp(21,5,ease(70,410,f)))continue;
    for(int k=1;k<wing;k++){
      Walker o=P[k];if(o.when!=9999)continue;
      double dx=p.x[f]-o.x[f],dy=p.y[f]-o.y[f],d=norm(dx,dy);
      if(f<55){closest=Math.Min(closest,d);continue;}
      if(d<(p.r+o.r)*(1.018+.046*ease(320,505,f))){o.when=f;o.src=i;contacts++;}
    }
   }
  }
  Console.Error.WriteLine("Walking "+n+" butterfly "+wing+" contacts "+contacts+" closest "+closest);
  for(int i=0;i<wing;i++)if(P[i].src<0)Console.Error.WriteLine("No parent: "+i+" at "+P[i].u+","+P[i].v);
  using(StreamWriter w=new StreamWriter("contacts.csv")){
   w.WriteLine("receiver,source,frame,hue,pan,dist,radii");
   for(int i=1;i<wing;i++){
    Walker p=P[i];if(p.src<0)continue;Walker q=P[p.src];int f=p.when;
    w.WriteLine(String.Join(",",i,p.src,f,p.hot,p.x[f].ToString("F4"),norm(q.x[f]-p.x[f],q.y[f]-p.y[f]).ToString("F4"),(p.r+q.r).ToString("F4")));
   }
  }
 }

}
