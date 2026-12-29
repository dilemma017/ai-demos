"""Spherical painted irises sit behind a pair of articulated lid slats.
The visible surface is bounded by the tear duct and orbital rim. Rotation
controls a polar iris field in the local space of each eyeball."""
def eyeShader(name):
    m,n,l,p=newmat(name)
    # Radial pigment stored per vertex on the convex eyeball.
    tex=n.new('ShaderNodeVertexColor');tex.layer_name='Pigment'
    p.inputs['Base Color'].default_value=(.003,.001,.001,1)
    l(tex.outputs[0],p.inputs['Emission Color'])
    p.inputs['Roughness'].default_value=.21
    p.inputs['Specular IOR Level'].default_value=.018
    p.inputs['Emission Strength'].default_value=1.0
    return m
eyeMat=eyeShader('Painted glass eyes')
lidMat=photo('Ochre eyelid',.57,.14,.026,.55)
lidRim=mat('Waterline','7d3b26',0,.47)
dots=mat('Catchlight','fff5e0')
_bs=dots.node_tree.nodes.get('Principled BSDF')
_bs.inputs['Emission Color'].default_value=(1,.87,.7,1)
_bs.inputs['Emission Strength'].default_value=1.6
class Eye:
    def __init__(self,right):
        self.right=right
        if not right:
            self.x=1373;self.y=245.3
            self.cont=[(1346,249,250),(1350,245,254),(1355,240,256),(1361,236,258),(1369,234,258),(1377,232.8,256),(1386,234.1,253),(1395,238,250),(1402,246,247)]
        else:
            self.x=1476.9;self.y=224.5
            self.cont=[(1451,236,237.4),(1455,228,237),(1461,220,236.6),(1469,214.2,235),(1478,211.6,233.3),(1486,211,231),(1495,212.3,227),(1501,216,222),(1506,218,218.9)]
        self.first=self.cont[0][0];self.w=self.cont[-1][0]-self.first
        self.top=[(a,b) for a,b,c in self.cont];self.bot=[(a,c) for a,b,c in self.cont]
        self.leftN=103;self.downN=45
        self.sclera=grid('Glass globe',self.leftN,self.downN,lambda u,v:self.point(u,v,0),eyeMat,cranium,False)
        self.colors=self.sclera.data.color_attributes.new('Pigment','FLOAT_COLOR','POINT')
        xx=np.array([i/self.leftN for i in range(self.leftN+1)]*(self.downN+1))
        yy=np.repeat(np.linspace(0,1,self.downN+1),self.leftN+1)
        self.xv=self.first+self.w*xx-self.x
        self.yv=np.array([self.xy(u,v)[1]-self.y for u,v in zip(xx,yy)])
        self.v=yy
        self.u=xx
        self.iris=np.zeros((len(xx),4),dtype=np.float32);self.iris[:,3]=1
        self.lid=grid('Upper lid',48,10,lambda u,v:self.lidpos(u,v,1),lidMat,cranium)
        self.liner=grid('Upper lash',64,2,lambda u,v:self.rimpos(u,v,.1),ink,cranium,False)
        self.line=grid('Lower eyelid',48,1,lambda u,v:self.point(u,1,1.1)+(v-.45)*Y*.72,lidRim,cranium,False)
        self.sparkle=ball('Front window reflection',(0,0,0),(.99,1.01,.63),dots,cranium,N=12)
        self.pin=ball('Lower glint',(0,0,0),(.46,.45,.25),dots,cranium,N=10)
        self.lashes=[]
        for i in range(13):
            u=(.34+.63*(i/12)) if self.right else (.03+.63*(i/12))
            o=wire('Swept lash',[(0,0,0),(1,0,0),(2,0,0),(3,0,0)],.59,ink,cranium)
            self.lashes.append((o,u))
    def xy(self,u,v):
        x=self.first+u*self.w
        t=hermite(x,self.top);b=hermite(x,self.bot)
        return x,t+v*(b-t)
    def eyeZ(self,x,y):
        return zface(x,y)+2.4+5.9*max(0,1-((x-self.x)/29)**2-((y-self.y)/22)**2)
    def point(self,u,v,d):
        x,y=self.xy(u,v)
        return H(x,y,self.eyeZ(x,y)+d)
    def lidpos(self,u,v,close):
        x,y0=self.xy(u,0)
        t=(.15+.85*sin(u*pi)**.65)
        x,y=self.xy(u,(close*1.04)*v)
        y=y-2.6*t*(1-v)
        tx=(1358 if not self.right else 1465)+u*30
        ty=(216 if not self.right else 195)+8.8*v-3.6*u
        return H(x,y,self.eyeZ(x,y)+1.4),(tx,ty)
    def rimpos(self,u,v,close):
        x,y=self.xy(u,close*1.027)
        y+=3.85*(v-.51)*(.4+.6*sin(u*pi)**.5)
        return H(x,y,self.eyeZ(x,y)+2.7)
    def tick(self,dx,dy,close):
        # Convex shell, optical centre moved by the two eye cams.
        x=(self.xv-dx)/(1-.043*abs(dx)/10);y=self.yv-dy
        a=np.arctan2(y,x);r=np.sqrt(x*x+y*y)
        u=self.u;v=self.v
        hh=np.sin(u*pi)**.8
        hazel=np.array([.302,.137,.016])[None,:]
        sclera=np.array([.427,.207,.097])[None,:]
        shadow=np.array([.04,.012,.004])[None,:]
        edge=np.clip((11.9-r)*1.75,0,1)
        shaft=np.clip((r-5.5)*2,0,1)*np.clip((11.12-r)*.79,0,1)
        light=(.65+.25*np.sin(a)+.21*np.cos(a*57+.2*r)+.18*np.cos(a*39+.31*r))*shaft
        line=(np.sin(v*pi)**.25*.12+np.sin(.12+pi*v*.73)*.86)*(.24+.66*hh)
        daylight=np.clip((v-close)*2.1,0,1)*.88+.12
        base=sclera*line[:,None]
        iris=shadow*.28+hazel*light[:,None]
        ink=base*(1-edge[:,None])+iris*edge[:,None]
        self.iris[:,:3]=np.maximum(.0012,ink*daylight[:,None])
        self.colors.data.foreach_set('color',self.iris.ravel());self.sclera.data.update();self.sclera.data.update_tag()
        setverts(self.lid,[self.lidpos(i/48,j/10,close)[0] for j in range(11) for i in range(49)])
        setverts(self.liner,[self.rimpos(i/64,j/2,close) for j in range(3) for i in range(65)])
        for o,u in self.lashes:
            pt=self.rimpos(u,.45,close)
            direction=1 if self.right else -1
            L=5+9*abs(u-.5)
            for i,k in enumerate(o.data.splines[0].points):
                t=i/3
                delta=V((direction*L*(t*(abs(u-.5)*1.55+.21)),L*(t**2*.68-t*1.26*close),2.6*t+.5))
                k.co=(*(pt+delta),1)
                k.radius=1.16*(1-.89*t)
        for obj0,sx,sy in [(self.sparkle,self.x+dx-2.9,self.y+dy-3.1),(self.pin,self.x+dx+5,self.y+dy+4.0)]:
            obj0.location=H(sx,sy,self.eyeZ(sx,sy)+.48)
            t=hermite(sx,self.top);b=hermite(sx,self.bot)
            obj0.hide_render=sy<t+close*(b-t)+.3 or sy>b-.7
eyes=[Eye(i) for i in (0,1)]
def setEyes(f):
    sx,sy,down=pathAt(f,[(0,.8,-.4,.035),(4,1,-.4,.015),(9,-8.6,6,.22),(20,-7.8,5.9,.2),
        (30,-5.7,5,.21),(50,-5.6,5.4,.27),(65,-6,3.8,.16),(84,-7.9,3.3,.09),
        (97,-5.5,4,.13),(110,-6.5,5.1,.18),(119,-5.1,3.5,.12),(125,4,-2.0,.03),
        (136,0,-.8,0),(148,-.6,.33,.06),(171,-1,-1.7,.04),(187,-.1,-2,.075),
        (200,-.2,-1,.012),(220,-.3,-1,.07),(227,-.3,-.6,.04),(234,-9.6,4.0,.13),
        (253,-6.5,4,.14),(273,-7.5,5,.21),(294,-5,6.2,.17),(300,-4,4,.12),
        (307,3.7,-2.5,.03),(322,-.7,.5,.04),(342,-1,.4,.06),(356,.8,-.25,.04),(360,.8,-.4,.035)])
    def blink(t,d,a=1):
        return a*(ease((f-t)/d)-ease((f-(t+d+.54))/(d*1.52)))
    close=sum(blink(t,d) for t,d in [(6,2.4),(106,2.65),(233,2.15),(301,2.58)])
    attention=hermite(f,[(0,0),(6,0),(13,1),(48,1),(90,1.4),(117,1.12),(125,0),(229,0),(237,1.17),(294,1),(303,0),(360,0)])
    sy+=1.95*attention
    down+=.09*attention
    for i,elem in enumerate(eyes):
        b=clamp(close+blink(175,4.5,1 if not i else .135))
        elem.tick(sx+(.52 if i==0 else -.43),sy*1.13-.73,.122+.878*(down+(1-down)*b))
