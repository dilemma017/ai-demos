"""Variable-font type as cairo paths, with real motion blur by accumulation. Everything returns a float32 coverage mask 1080x1920."""
import cairocffi as cairo,numpy as np,functools,os
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.basePen import BasePen
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
@functools.lru_cache(None)
def font(wd,wg):f=TTFont(f'{R}/assets/Archivo-var.woff2');return instantiateVariableFont(f,{'wdth':wd,'wght':wg})
class Pen(BasePen):
    def __init__(s,gs,c):super().__init__(gs);s.c=c
    def _moveTo(s,p):s.c.move_to(*p)
    def _lineTo(s,p):s.c.line_to(*p)
    def _curveToOne(s,a,b,p):s.c.curve_to(*a,*b,*p)
    def _closePath(s):s.c.close_path()
@functools.lru_cache(None)
def _kern(wd,wg):
    import uharfbuzz
def layout(txt,wd,wg,track):
    f=font(wd,wg);cm=f.getBestCmap();hm=f['hmtx'];u=f['head'].unitsPerEm;x=0;o=[]
    try:
        import uharfbuzz as hb,io
        key=(wd,wg)
        if key not in _HB:b=io.BytesIO();f.flavor=None;f.save(b);_HB[key]=hb.Font(hb.Face(b.getvalue()))
        buf=hb.Buffer();buf.add_str(txt);buf.guess_segment_properties();hb.shape(_HB[key],buf,{'kern':True});go=f.getGlyphOrder()
        for i,p in zip(buf.glyph_infos,buf.glyph_positions):o.append((go[i.codepoint],x+p.x_offset));x+=p.x_advance+track*u
    except ImportError:
        for ch in txt:g=cm[ord(ch)];o.append((g,x));x+=hm[g][0]+track*u
    gs=f.getGlyphSet();x0=o[0][1]+f['glyf'][o[0][0]].xMin;x1=o[-1][1]+f['glyf'][o[-1][0]].xMax
    return o,gs,x0/u,x1/u,u
_HB={}
def width(txt,wd=112,wg=640,track=-.02):_,_,a,b,_=layout(txt,wd,wg,track);return b-a
def draw(txt,x,y,size,wd=112,wg=640,track=-.02,anchor='c',scale=1.,pivot=None,clip=None):
    """x,y baseline position of anchor in px. ink-tight horizontally"""
    s=cairo.ImageSurface(cairo.FORMAT_A8,1920,1080);c=cairo.Context(s);o,gs,a,b,u=layout(txt,wd,wg,track)
    if clip:c.rectangle(*clip);c.clip()
    if scale!=1:px,py=pivot or (x,y-size*.35);c.translate(px,py);c.scale(scale,scale);c.translate(-px,-py)
    x-= {'l':a,'r':b,'c':(a+b)/2}[anchor]*size
    c.translate(x,y);c.scale(size/u,-size/u)
    for g,gx in o:c.save();c.translate(gx,0);gs[g].draw(Pen(gs,c));c.restore()
    c.fill();return np.frombuffer(s.get_data(),np.uint8).reshape(1080,s.get_stride())[:,:1920].astype(np.float32)/255
def blurred(fn,n,k=8,shutter=.5): # fn(frame float)->mask
    m=fn(n-shutter/2)
    for i in range(1,k):m=m+fn(n-shutter/2+shutter*i/(k-1))
    return m/k
