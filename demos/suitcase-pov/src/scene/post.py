# Camera look: bloom, lens dirt, vignette, chromatic aberration, grain. Pure numpy, works in any Blender version.
import bpy, numpy as np, os, math
from core import vnoise, fbm
_dirt = {}

def blur(a, s):
    r = max(1, int(s*2.6)); k = np.exp(-.5*(np.arange(-r, r+1)/s)**2).astype(np.float32); k /= k.sum()
    for ax in (0, 1):
        p = [(0, 0)]*a.ndim; p[ax] = (r, r); b = np.pad(a, p, 'edge'); n = a.shape[ax]
        c = np.zeros_like(a)
        for i, w in enumerate(k):
            sl = [slice(None)]*a.ndim; sl[ax] = slice(i, i+n); c += w*b[tuple(sl)]
        a = c
    return a

def down(a, k):
    h, w = a.shape[0]//k*k, a.shape[1]//k*k
    return a[:h, :w].reshape(h//k, k, w//k, k, -1).mean((1, 3))

def up(a, H, W):
    h, w = a.shape[:2]
    def ix(n, N):
        t = np.clip((np.arange(N)+.5)*n/N-.5, 0, n-1); i = np.minimum(t.astype(int), n-2); return i, (t-i).astype(np.float32)
    i, f = ix(h, H); a = a[i]*(1-f)[:, None, None]+a[i+1]*f[:, None, None]
    j, g = ix(w, W); return a[:, j]*(1-g)[None, :, None]+a[:, j+1]*g[None, :, None]

def dirt(H, W):
    if (H, W) in _dirt: return _dirt[H, W]
    r = np.random.RandomState(11); h, w = 270, 480; Y, X = np.mgrid[0:h, 0:w].astype(np.float32); d = np.zeros((h, w), np.float32)
    for _ in range(90):   # dust specks, out of focus discs
        x, y = r.rand()*w, r.rand()*h; q = np.hypot(X-x, Y-y); s = r.uniform(1.2, 7)*(1 if r.rand() < .85 else 2.6); d += np.clip((s-q)/1.6+.5, 0, 1)*r.uniform(.05, .35)*(.75+.35*np.clip(q/s, 0, 1)**4)
    p = np.stack([X/w*1.8+Y/h*.7, Y/h*6-X/w*3, X*0], -1); sm = np.clip(fbm(p, 4, 3)*2.2, 0, 1); d += sm*.30*np.clip(fbm(np.stack([X/w*3, Y/h*2, X*0+4], -1), 2, 9)*3, 0, 1)   # greasy wipe
    for _ in range(5):   # fibres
        x, y, a = r.rand()*w, r.rand()*h, r.rand()*6.3
        for _k in range(60): a += r.normal()*.16; x += math.cos(a)*.8; y += math.sin(a)*.8; d += np.exp(-((X-x)**2+(Y-y)**2)/1.3)*.09
    _dirt[H, W] = up(d[..., None], H, W); return _dirt[H, W]

def shift(a, k):
    """radial scale of one channel, bilinear"""
    H, W = a.shape
    def ix(N): t = np.clip((np.arange(N)-N/2)*k+N/2, 0, N-1.001); i = t.astype(int); return i, (t-i).astype(np.float32)
    i, f = ix(H); a = a[i]*(1-f)[:, None]+a[i+1]*f[:, None]; j, g = ix(W); return a[:, j]*(1-g)+a[:, j+1]*g

def process(a, frame, ev=0., grain=1., bloom=1., dirtk=1., wb=(1, 1, 1), noise_white=0.):
    H, W = a.shape[:2]; a = np.nan_to_num(a[..., :3], nan=0, posinf=50, neginf=0).astype(np.float32); a = np.minimum(np.maximum(a, 0), 60)*(2.**ev)*np.array(wb, np.float32)
    k = max(1, H//135); s = down(np.minimum(a, 14.), k); b1, b2, b3 = blur(s, 1.2), blur(s, 5.), blur(s, 18.)
    d = dirt(H, W); wide = up(b3, H, W); mid = up(b2, H, W)
    a = a*(.93-.10*np.clip(d, 0, 1)*dirtk)+bloom*(up(b1, H, W)*.030+mid*.028+wide*.022)
    a += dirtk*d*(wide*.11+mid*.05)
    a[..., 0] = shift(a[..., 0], .9988); a[..., 2] = shift(a[..., 2], 1.0011)
    y, x = np.mgrid[0:H, 0:W].astype(np.float32); r2 = ((x-W/2)**2+(y-H/2)**2)/(W/2)**2; a *= (1/(1+.34*r2)**2)[..., None]
    rs = np.random.RandomState(frame*7+1); g = rs.standard_normal((H, W, 1)).astype(np.float32); c = up(rs.standard_normal((H//2, W//2, 3)).astype(np.float32), H, W)
    a += (g*.75+c*.7)*np.sqrt(np.maximum(a, 0)*.0011+.000012)*grain
    if noise_white:   # radiation hits on the sensor
        n = int(noise_white*H*W*6e-5); yy = rs.randint(1, H-2, n); xx = rs.randint(1, W-4, n); q = rs.rand(n)**2*5+.4; k = max(1, H//540)
        for l in range(k): a[yy, xx+l] += q[:, None]; a[yy+(l > 0), xx+l] += q[:, None]*.6
        for i in range(n//12): a[yy[i], xx[i]:xx[i]+int(rs.randint(3, 9)*k)] += q[i]*.8
    return np.maximum(a, 0)

def run(exr, out, frame, **kw):
    im = bpy.data.images.load(exr, check_existing=False); W, H = im.size; a = np.empty(W*H*4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im)
    a = process(a.reshape(H, W, 4), frame, **kw); o = np.ones((H, W, 4), np.float32); o[..., :3] = a
    im = bpy.data.images.new('o', W, H, float_buffer=True, alpha=False); im.pixels.foreach_set(o.ravel()); im.update()
    s = bpy.context.scene; i = s.render.image_settings; q = (i.file_format, i.color_depth if i.file_format != 'JPEG' else '8'); i.file_format = 'JPEG'; i.quality = 96
    tmp = out+'.part.jpg'; im.save_render(tmp, scene=s); os.replace(tmp, out); bpy.data.images.remove(im); i.file_format, i.color_depth = q
