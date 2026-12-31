set -e
K=${1:-$PWD/audio-kit}; mkdir -p "$K"; cd "$K"
command -v ffmpeg >/dev/null
pin(){ [ -d "$3" ] || { git clone -q --filter=blob:none --no-checkout "https://github.com/$1" "$3"; git -C "$3" config gc.auto 0; }; [ -z "$2" ] || git -C "$3" cat-file -e "$2" ; }
pin Clipwing/skills edbefcbc3474869e6cc1e8a7ca583b0efd0dab7e cw
git -C cw checkout -q edbefcbc3474869e6cc1e8a7ca583b0efd0dab7e -- skills/real-sfx
[ -d real-sfx ] || cp -r cw/skills/real-sfx real-sfx
cat > get.py <<'P'
import subprocess,os,sys,hashlib,urllib.parse,urllib.request
from concurrent.futures import ThreadPoolExecutor
repo,sha,prefix,out=sys.argv[1:5]; pat=tuple(sys.argv[5].split(',')) if len(sys.argv)>5 else ('',)
d='t_'+repo.split('/')[1]
if not os.path.isdir(d): subprocess.check_call(['git','clone','-q','--filter=blob:none','--no-checkout',f'https://github.com/{repo}',d])
o=subprocess.run(['git','-C',d,'ls-tree','-r','-z',sha],capture_output=True,check=True).stdout.decode().split('\0')
L=[(x.split('\t',1)[1],x.split()[2]) for x in o if x]
L=[(p,h) for p,h in L if p.startswith(prefix) and os.path.basename(p).startswith(pat)]
g=lambda b:hashlib.sha1(b'blob %d\0'%len(b)+b).hexdigest()
def job(a):
    p,h=a;q=os.path.join(out,p[len(prefix):].lstrip('/'))
    if os.path.exists(q) and g(open(q,'rb').read())==h:return 1
    for _ in range(3):
        try:b=urllib.request.urlopen(f'https://raw.githubusercontent.com/{repo}/{sha}/'+urllib.parse.quote(p),timeout=60).read()
        except Exception:continue
        if g(b)==h:
            os.makedirs(os.path.dirname(q),exist_ok=True);open(q,'wb').write(b);return 1
    return 0
with ThreadPoolExecutor(16) as ex:n=sum(ex.map(job,L))
print(out,n,'/',len(L)); sys.exit(n!=len(L) or not L)
P
python3 get.py GFXER/sfx-library 84cc18ba249fbface6e6a4328978ac98935ce9c8 skills/sfx-library/sounds/ sfx mixkit__,cc0_
V=440300901dfe9275fd84e0b7763af1f8443ae62e
python3 get.py sgossner/VSCO-2-CE $V "Percussion/" instruments/Percussion
python3 get.py sgossner/VSCO-2-CE $V "Strings/Harp/" instruments/Harp
python3 get.py sgossner/VSCO-2-CE $V "Strings/Violin Section/" instruments/Violins
python3 get.py sgossner/VSCO-2-CE $V "Strings/Cello Section/" instruments/Cellos
python3 get.py sgossner/VSCO-2-CE $V "Keys/Upright Piano/" instruments/Piano
cd real-sfx; export PYTHONUTF8=1
python3 scripts/setup.py add-library mixkit-cc0 "$K/sfx" --tier main
python3 scripts/build_index.py | tail -3
echo "AUDIO KIT READY: $K"
