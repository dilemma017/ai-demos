"""A common film response and highlight diffusion for all shots, after the 3D camera."""
from PIL import Image,ImageChops,ImageEnhance,ImageFilter
import numpy as np,math
from edit import *
y,x=np.ogrid[-1:1:1080j,-1:1:1920j]
vig=(1.012-.116*(x*x+y*y)**1.17).astype('float32')
falloff=Image.fromarray(np.uint8(np.clip(vig*252.5,0,255))).convert('RGB')
grain=[Image.fromarray(np.uint8(np.clip(np.random.default_rng(893+j).standard_normal((1080,1920),dtype='float32')*.91+6.51,0,13))).convert('RGB') for j in range(7)]
def blur(a,r):
    return np.asarray(a.filter(ImageFilter.GaussianBlur(r)).resize((640,360),Image.Resampling.BILINEAR),dtype='float32')
def develop(folder,f):
    im=Image.open(folder/f'{f:04d}.tga').convert('RGB')
    assert im.size==(1920,1080)
    n=shot_of(f)
    src=im.resize((640,360),Image.Resampling.BOX)
    arr=np.array(src,dtype='float32')
    hc=arr.max(2)
    lit=arr[:,:,0]*.325+arr[:,:,1]*.528+arr[:,:,2]*.147
    over=(np.clip((hc-164)*.0145,0,1.0)**2)*np.clip((lit-102)/103,0,1)
    cool=np.clip((arr[:,:,1]-arr[:,:,0])/89,0,1)
    col=np.array([1.116,.818,.575],dtype='float32')+cool[:,:,None]*np.array([-.65,.221,.61],dtype='float32')
    light=arr*col
    src=Image.fromarray(np.uint8(np.clip(light*over[:,:,None],0,255)))
    mid=src.resize((224,126),Image.Resampling.BOX)
    result=blur(src,2.77)*.417+blur(src,8.52)*.368+blur(mid,12.76)*.435
    if n=='lights' or n=='willow':
        mask=np.clip((hc-(114 if n=='lights' else 133))/94,0,1)
        if n=='lights':mask*=np.clip((arr[:,:,0]-arr[:,:,2]+29)/81,0,1)
        sky=Image.fromarray(np.uint8(np.clip(light*mask[:,:,None],0,255)))
        gain=1.36 if n=='lights' else 1.15
        result+=gain*(blur(sky,1.22)*.877+blur(sky,4.59)*.78+blur(sky.resize((256,144),Image.Resampling.BOX),8.23)*1.01)
        if n=='willow':
            t=(f-BLOOM)/60
            gy,gx=np.ogrid[-.5625:.5625:360j,-1:1:640j]
            dist=np.hypot(gx,gy)
            hot=211*math.exp(-t*9.56)*np.exp(-dist/.232)+max(0,23-12*t)*np.exp(-(dist/(.226+.23*t))**2)
            result+=hot[:,:,None]*np.array([1,.713,.318])
    halo=Image.fromarray(np.uint8(np.clip(result,0,255))).resize(im.size,Image.Resampling.BILINEAR)
    rgb=ImageChops.multiply(ImageChops.screen(im,halo),falloff)
    rgb=ImageEnhance.Color(rgb).enhance(1.087)
    return ImageChops.add(rgb,grain[f%7],scale=1,offset=-6)
