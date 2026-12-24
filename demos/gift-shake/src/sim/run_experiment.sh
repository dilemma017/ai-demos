#!/bin/bash
# 500 shakes per gift, seeds 1..500. First 300 seeds train the guesser, last 200 test it (fixed in advance).
cd "$(dirname "$0")"; O=../results/parts; mkdir -p $O
job(){ [ -s $O/$1_$2_$3.csv ] || { ./shake batch $1 $2 $3 $4 > $O/tmp_$1_$2_$3 && mv $O/tmp_$1_$2_$3 $O/$1_$2_$3.csv; }; }; export -f job; export O
{ for g in socks book mug headphones candle; do echo $g none 1 500; done; for s in 1 251; do echo chocolates none $s 250; echo bricks none $s 250; done; for s in $(seq 1 50 500); do echo puzzle none $s 50; done; } | xargs -P2 -L1 bash -c 'job $0 $1 $2 $3'
echo done
