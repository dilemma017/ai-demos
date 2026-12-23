import OpenEXR,cv2,numpy as np
def tone(x,exp=1.):
    """filmic shoulder per channel, highlights slightly desaturated; linear in, display 0..1 out"""
    x=np.maximum(x[...,:3],0)*(.8*exp);m=x.max(-1,keepdims=True);k=np.clip((m-.6)/3,0,.5);x=x*(1-k)+m*k
    return np.clip(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0,1)**(1/2.2)
def read(p):return OpenEXR.File(p).channels()['RGBA'].pixels.astype(np.float32)  # RGBA linear premultiplied
def view(p,out,exp=1.):cv2.imwrite(out,(tone(read(p),exp)[...,::-1]*255+.5).astype(np.uint8),[1,93])
