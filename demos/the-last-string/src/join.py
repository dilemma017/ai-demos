"""Join the 24 rendered seconds without re-encoding the picture and add the sound.
Uses mix/sound.wav if it was rebuilt, otherwise the soundtrack of the included film."""
from pathlib import Path
import json,sys
from sequence import mux,verify
base=Path(__file__).resolve().parents[1]
label=sys.argv[1]
assert label.isalnum()
folder=base/'parts'/label
receipt=json.loads((folder/'complete.json').read_text(encoding='utf-8'))
parts=[folder/p for p in receipt['parts']]
assert len(parts)==24 and all(verify(p,receipt['seed']) for p in parts)
sound=base/'mix'/'sound.wav'
if not sound.exists():sound=base/'the-last-string.mp4'
out=base/'the-last-string-4k.mp4'
if out.exists():raise SystemExit('Move or rename the existing '+out.name+' first')
mux(parts,out,60,1440,3840,sound)
print(out)
