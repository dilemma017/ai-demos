# sheetraw.py out.jpg n1 n2 ... (or a:b:step)  — contact sheet from raw frames, tiles labelled
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFont
out=sys.argv[1]; idx=[]
for a in sys.argv[2:]:
    if ':' in a: x,y,s=map(int,a.split(':')); idx+=list(range(x,y,s))
    else: idx.append(int(a))
tw,th=int(sys.argv[0] and 0) or 240,135
big = len(idx)<=20
if big: tw,th=480,270
cols=8 if not big else 4; rows=(len(idx)+cols-1)//cols
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',14)
S=Image.new('RGB',(cols*tw,rows*th),(20,20,20))
for k,n in enumerate(idx):
    a=np.fromfile(f'raw/f{n:04d}.rgb',np.uint8).reshape(1080,1920,3)[::-1]
    im=Image.fromarray(a).resize((tw,th),Image.BILINEAR); d=ImageDraw.Draw(im); d.rectangle([0,0,40,17],fill=(0,0,0)); d.text((3,1),str(n),fill=(255,220,0),font=font)
    S.paste(im,((k%cols)*tw,(k//cols)*th))
S.save(out,quality=85); print(out,S.size)
