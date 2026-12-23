# Potato · 19 másodperces launch film

Minden, amitől ez a film krumpliról szól, a `settings.json` fájlban van: a tárgy alakja és szemei, a rétegek, a három szín és az összes felirat.

## Újraépítés
```
pip install bpy opencv-python OpenEXR cairocffi fonttools brotli uharfbuzz soundfile scipy
mkdir -p work out && gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC src/potato.c -o work/potato.so -lm
python3 src/build.py all          # rétegek és textúrák
python3 src/topple.py             # az utolsó krumpli borulása (fizika) + koppanások ideje
bash render_all.sh                # 3D képkockák, bármikor folytatható
python3 src/comp.py video out/picture.mp4
python3 src/audio.py AUDIO_KIT work/mix.wav   # a hangkészlet nincs a csomagban
bash finish.sh                    # hangerő + összefűzés
```

## Fájlok
- `src/potato.c` alak, bőr, szemek, heg, föld (procedurális)
- `src/build.py` rétegek: héj, hús, mag, szem-modul
- `src/scene.py` anyagok, fények, kamera (Blender Cycles)
- `src/shots.py` beállítások és mozgás, 60 fps, 120 BPM (30 képkocka = 1 ütem)
- `src/typo.py`, `src/comp.py` tipográfia, vágás, utómunka
- `src/audio.py` zene és hangok, felvett mintákból
- `assets/` Archivo betűtípus (SIL Open Font License)

## Másik tárgy
A `settings.json`-ban írd át az `object`, `layers`, `finishes` és `copy` részt. Tojásszerű, gumós formákhoz (alma, citrom, avokádó) ez elég. Teljesen más alakhoz a `src/potato.c` `baser()` függvényét kell cserélni.
