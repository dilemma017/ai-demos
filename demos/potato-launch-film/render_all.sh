# Renders every 3D plate. Finished frames are kept, so it can be stopped and restarted.
set -e; cd "$(dirname "$0")"
python3 src/shots.py explode --track
python3 src/shots.py lineup --spp 12
python3 src/shots.py explode --spp 8
python3 src/shots.py open --spp 8
python3 src/shots.py hero --spp 8
python3 src/shots.py eye --spp 8 --res .75
python3 src/shots.py skin --spp 8 --res .75
