#!/bin/bash
# rawseg.sh a b   → render frames [a,b) to raw/ in 2 shards (parallel)
cd "$(dirname "$0")"
node drive.cjs raw raw $1 $2 0 2 2>&1 | grep -E "ERROR|Error" &
node drive.cjs raw raw $1 $2 1 2 2>&1 | grep -E "ERROR|Error" &
wait
