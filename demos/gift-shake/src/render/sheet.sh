#!/bin/bash
# sheet.sh OUT.png W H SPP frame frame ...  -> one contact sheet of key frames
O=$1;W=$2;HH=$3;SP=$4;shift 4;cd "$(dirname "$0")";rm -f /tmp/k.raw;for f in "$@";do ./rt frames ${TL:-timeline.txt} $f $((f+1)) 1 $W $HH $SP >> /tmp/k.raw 2>/dev/null;done
python3 - $O $W $HH <<'P'
import sys,numpy as np;from PIL import Image
o,w,h=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);a=np.fromfile('/tmp/k.raw',np.uint8).reshape(-1,h,w,3);c=3;r=-(-len(a)//c);S=np.zeros((r*h,c*w,3),np.uint8)
for i,x in enumerate(a):S[i//c*h:i//c*h+h,i%c*w:i%c*w+w]=x
Image.fromarray(S).save(o)
P
