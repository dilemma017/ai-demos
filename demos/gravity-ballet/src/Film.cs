using System;
using System.IO;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;
partial class Ballet {
 static string dir=AppDomain.CurrentDomain.BaseDirectory;
 static string FF="ffmpeg.exe";
 static void frame(int t){
   T=t/60.0;motion();
   for(int i=0;i<depth.Length;i++)depth[i]=-99;
   backdrop();body();silk();coronet();finish();
 }
 static void Main(string[] args){
  bool movie=args[0]=="film";
  W=movie?3840:int.Parse(args[0]);H=W*9/16;
  depth=new float[W*H];rgb=new byte[W*H*3];theatre();
  Stopwatch timer=Stopwatch.StartNew();
  if(!movie){
   for(int q=1;q<args.Length;q++){
    int t=int.Parse(args[q]);frame(t);
    using(Bitmap b=new Bitmap(W,H,PixelFormat.Format24bppRgb)){
     BitmapData d=b.LockBits(new Rectangle(0,0,W,H),ImageLockMode.WriteOnly,PixelFormat.Format24bppRgb);
     Marshal.Copy(rgb,0,d.Scan0,rgb.Length);b.UnlockBits(d);
     b.Save(Path.Combine(dir,"test"+t+".png"),ImageFormat.Png);
    }
    Console.WriteLine("frame {0} @ {1} {2}",t,W,timer.Elapsed);
   }
   return;
  }
  var psi=new ProcessStartInfo(FF,"-v error -n -f rawvideo -pix_fmt bgr24 -s 3840x2160 -framerate 60 -i pipe:0 -i music.wav -filter_threads 1 -vf scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p -c:v libx264 -preset veryfast -crf 16 -maxrate 58M -bufsize 94M -threads:v 3 -x264-params lookahead-threads=1 -colorspace bt709 -color_trc bt709 -color_primaries bt709 -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0 -c:a aac -b:a 224k -ar 48000 -threads:a 1 -movflags +faststart+write_colr Gravity-Ballet.mp4");
  psi.UseShellExecute=false;psi.WorkingDirectory=dir;psi.RedirectStandardInput=true;psi.CreateNoWindow=true;
  using(var proc=Process.Start(psi)){
   using(Stream pipe=proc.StandardInput.BaseStream){
    for(int t=0;t<720;t++){
     frame(t);pipe.Write(rgb,0,rgb.Length);
     if(t%30==0||t==719){
       string info=String.Format("{0}/720 3840x2160 60fps {1}",t+1,timer.Elapsed);
       Console.WriteLine(info);File.AppendAllText(Path.Combine(dir,"render.log"),info+Environment.NewLine);
     }
    }
   }
   proc.WaitForExit();if(proc.ExitCode!=0)throw new Exception("FFmpeg "+proc.ExitCode);
  }
 }
}
