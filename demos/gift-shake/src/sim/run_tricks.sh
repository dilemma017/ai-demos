#!/bin/bash
# run_tricks.sh GIFT...  five cheap disguises, 200 fresh shakes each (seeds 1001-1200)
cd "$(dirname "$0")"; export O=../results/parts
job(){ [ -s $O/$1_$2_$3.csv ] || { ./shake batch $1 $2 $3 $4 > $O/tmp_$1_$2_$3 && mv $O/tmp_$1_$2_$3 $O/$1_$2_$3.csv; }; }; export -f job
for g in "$@"; do for t in socks tissue second_box jingle_bell loose_brick; do for s in 1001 1101; do echo $g $t $s 100; done; done; done | xargs -P2 -L1 bash -c 'job $0 $1 $2 $3'
echo tricks done
