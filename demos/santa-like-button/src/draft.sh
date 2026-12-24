#!/bin/bash
# draft.sh OUT.mp4 W H SPP : whole film, small
NT=1 OQ=f ./film frames.txt 0 156 2 $2 $3 $4 2>/dev/null > /tmp/d0.raw & NT=1 OQ=f ./film frames.txt 1 156 2 $2 $3 $4 2>/dev/null > /tmp/d1.raw; wait
python3 - $2 $3 <<'P'
import sys,numpy as np
w,h=int(sys.argv[1]),int(sys.argv[2]);a=[np.fromfile('/tmp/d%d.raw'%i,np.uint8).reshape(-1,h,w,3) for i in(0,1)];o=np.empty((len(a[0])+len(a[1]),h,w,3),np.uint8);o[0::2]=a[0];o[1::2]=a[1];o.tofile('/tmp/d.raw')
P
ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s $2x$3 -r 12 -i /tmp/d.raw -vf fps=24 -c:v libx264 -crf 18 -pix_fmt yuv420p $1
