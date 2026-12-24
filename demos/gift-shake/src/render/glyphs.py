import numpy as np
from PIL import Image,ImageDraw,ImageFont
W,H=96,150
f=ImageFont.truetype('/usr/share/fonts/truetype/google-fonts/ofl/roboto/Roboto[wdth,wght].ttf',150); f.set_variation_by_axes([75,800]) if len(f.get_variation_axes())==2 else None
print([a['name'] for a in f.get_variation_axes()])
out=[]
for ch in ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789?%!':
    im=Image.new('L',(W*2,H*2)); d=ImageDraw.Draw(im); F=ImageFont.truetype(f.path,236)
    try: F.set_variation_by_axes([800,78] if f.get_variation_axes()[0]['name'] in(b'Weight','Weight') else [78,800])
    except Exception as e: print(e)
    b=d.textbbox((0,0),'H',font=F); w=d.textbbox((0,0),ch,font=F)
    g=Image.new('L',(400,H*2)); ImageDraw.Draw(g).text((200-(w[0]+w[2])/2, H-(b[1]+b[3])/2),ch,fill=255,font=F)
    ww=w[2]-w[0]; m=W*2*.90
    if ww>m: g=g.resize((int(400*m/ww),H*2)); 
    x=g.width//2-W; g=g.crop((x,0,x+2*W,2*H)); out.append(np.asarray(g.resize((W,H),Image.LANCZOS)))
a=np.stack(out).astype(np.uint8); print(a.shape); a.tofile('plate/glyph.raw')
Image.fromarray(np.hstack(list(a[:20]))).save('/tmp/gl.png')
