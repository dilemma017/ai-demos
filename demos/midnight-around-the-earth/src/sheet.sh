#!/bin/bash
# sheet.sh W H cols out frame...   contact sheet of single frames
W=$1;H=$2;C=$3;O=$4;shift 4;rm -rf /tmp/fr;mkdir -p /tmp/fr
A=();B=();i=0;for f in "$@";do if((i%2));then A+=($f);else B+=($f);fi;i=$((i+1));done
run(){ python3 - "$W" "$H" "$@" <<'P'
import sys,subprocess
W,H,*F=sys.argv[1:]
if F: subprocess.check_call(['./render',W,H,'/tmp/fr/%05d.ppm','L',','.join(F),'1'])
P
}
run "${A[@]}" & run "${B[@]}";wait
python3 - $C $O "$@" <<'P'
import sys,cv2,numpy as np
C=int(sys.argv[1]);L=[cv2.imread('/tmp/fr/%05d.ppm'%int(f)) for f in sys.argv[3:]]
while len(L)%C: L.append(L[0]*0)
cv2.imwrite(sys.argv[2],np.vstack([np.hstack(L[i:i+C]) for i in range(0,len(L),C)]),[cv2.IMWRITE_JPEG_QUALITY,93])
P
