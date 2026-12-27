import numpy as np,json
from PIL import Image
L=lambda n,w,h:np.fromfile(f'out/{n}.raw',np.uint8).reshape(h,w,3)
for k in('id','li'):
    A=np.zeros((2576,2624,3),np.uint8)
    A[0:1344,0:1344]=L('head_'+k,1344,1344);A[0:1456,1344:2464]=L('sit_'+k,1120,1456);A[1456:2576,0:1280]=L('std_'+k,1280,1120)
    if k=='li': A[...,1]&=0xFC;A[...,2]&=0xFC
    Image.fromarray(A).save(f'out/{k}.webp',lossless=True,quality=80,method=4)
