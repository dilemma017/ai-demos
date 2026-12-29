"""Light, minerals, chased brass and cabinetmaking. All texture coordinates are object local."""
from core import *
from mathutils import Color
def col(s):
    if not isinstance(s,str):return s
    def lin(i):
        u=int(s[i:i+2],16)/255
        return u/12.92 if u<.04045 else ((u+.055)/1.055)**2.4
    return (lin(0),lin(2),lin(4),1)
def put(g,node,k,v):
    if v is None:return
    if isinstance(v,bpy.types.NodeSocket):g.links.new(v,node.inputs[k])
    else:node.inputs[k].default_value=col(v)
class Shader:
    def __init__(self,m):
        self.m=m;m.use_nodes=True
        self.g=m.node_tree;self.s=self.g.nodes.get('Principled BSDF')
        self.p=self.node('TexCoord').outputs['Object']
        self.n=0
    def node(self,key,**kw):
        n=self.g.nodes.new('ShaderNode'+key)
        for k,v in kw.items():setattr(n,k,v)
        return n
    def link(self,o,*vs,**kw):
        for i,v in enumerate(vs):put(self.g,o,i,v)
        for k,v in kw.items():put(self.g,o,k,v)
        return o.outputs[0]
    def surf(self,c,r,metal=0.,coat=0.,sub=0.,em=None):
        s=self.s
        for k,v in [('Base Color',c),('Metallic',metal),('Roughness',r),('Coat Weight',coat),('Coat Roughness',.151),('Specular IOR Level',.47),('Subsurface Weight',sub)]:
            if k in s.inputs:put(self.g,s,k,v)
        if sub:
            put(self.g,s,'Subsurface Scale',.053)
            put(self.g,s,'Subsurface Radius',(1.,.451,.235))
        if em:
            put(self.g,s,'Emission Color',em[0]);put(self.g,s,'Emission Strength',em[1])
    def bump(self,h,strength,amount):
        v=self.link(self.node('Bump'),Height=h,Strength=strength,Distance=amount)
        put(self.g,self.s,'Normal',v)
    def noise(self,size,detail=2,p=None,dist=0.,rough=.54,rgb=False):
        if p is None:p=self.p
        n=self.node('TexNoise',noise_dimensions='3D')
        self.link(n,p,Scale=size,Detail=detail,Roughness=rough,Distortion=dist)
        return n.outputs[1 if rgb else 0]
    def math(self,op,a,b=0):return self.link(self.node('Math',operation=op),a,b)
    def vec(self,op,a,b):return self.link(self.node('VectorMath',operation=op),a,b)
    def warp(self,strength,freq,detail,dist=0):
        wob=self.noise(freq,detail,dist=dist,rgb=True)
        return self.vec('ADD',self.p,self.vec('MULTIPLY',wob,(strength,)*3))
    def scale(self,p,q):return self.vec('MULTIPLY',p,q)
    def mix(self,a,b,t):return self.link(self.node('MixRGB'),t,a,b)
    def ramp(self,v,entries,method='EASE'):
        n=self.node('ValToRGB')
        ramp=n.color_ramp;ramp.interpolation=method;e=ramp.elements
        e[0].position=entries[0][0];e[0].color=col(entries[0][1])
        e[1].position=entries[-1][0];e[1].color=col(entries[-1][1])
        for pos,c in entries[1:-1]:e.new(pos).color=col(c)
        return self.link(n,v)
    def tune(self,x,base,spread):return self.math('ADD',base,self.math('MULTIPLY',x,spread))
    def stone(self,k):
        dark=k in ('night','onyx','cutB','blackTile')
        chipped=k.startswith('cut')
        tile=k.endswith('Tile')
        royal=k in ('ivory','night')
        if tile:
            v=self.warp(.67,.47,4)
            raw=self.noise(1.34,4,p=v,dist=.19)
            gr=self.noise(97,2)
            if dark:
                co=self.ramp(raw,[(.24,'0e1216'),(.41,'1b2227'),(.61,'262d30'),(.696,'3c4041'),(.73,'242628')])
            else:co=self.ramp(raw,[(.18,'756759'),(.34,'ab9b88'),(.537,'c8b9a2'),(.549,'988369'),(.563,'b7a690'),(.713,'d6c9b0')])
            self.surf(co,self.tune(gr,.152,.176),.048,.13)
            self.bump(gr,.221,.0027)
            return
        if chipped:
            # Freshly cleaved stone catches the same raking light in much smaller facets.
            raw=self.noise(16.46,3.8,dist=.32)
            n=self.noise(107,2.77)
            p=self.warp(.044,16.3,3.87,.14)
            hair=self.node('TexVoronoi',feature='DISTANCE_TO_EDGE',voronoi_dimensions='3D')
            self.link(hair,p,Scale=6.446,Randomness=.908)
            mortar=self.ramp(hair.outputs[0],[(.001,'ffffff'),(.005,'bda480'),(.013,'080401'),(.018,'000000')])
            fleck=self.ramp(self.noise(5.735,3),[(.386,'010101'),(.563,'b9b9b9'),(.71,'ffffff')])
            streak=self.vec('MULTIPLY',mortar,fleck)
            darkstone=[(.28,'050912'),(.565,'171c24'),(.811,'444b55')]
            marble=[(.215,'b5a186'),(.46,'d6c6ab'),(.72,'fff5df')]
            color=self.mix(self.ramp(raw,darkstone if dark else marble),'f4b24f',streak)
            self.surf(color,self.tune(raw,.107 if dark else .245,.236),.161 if dark else .012,.06)
            relief=self.math('ADD',self.math('MULTIPLY',n,.638),self.math('MULTIPLY',raw,.362))
            self.bump(relief,.313,.0064 if dark else .0048)
            return
        if getattr(self,'lean',False) and not royal:
            # Secondary pieces have a coarser veining. Give them one shallower layer.
            g=self.noise(62,1.3)
            q=self.warp(.215,2.95,2.4)
            r=self.noise(3.564,3.,p=q,dist=.14)
            if dark:
                co=self.ramp(r,[(.18,'040710'),(.433,'0e151d'),(.64,'212a32'),(.795,'353d46')])
                self.surf(co,self.tune(g,.138,.136),.163,.23)
            else:
                co=self.ramp(r,[(.14,'a2968a'),(.41,'ded6cb'),(.445,'c7baae'),(.46,'dcd5c9'),(.719,'fff9ef')])
                self.surf(co,self.tune(g,.203,.16),.006,.095)
            return
        noise=self.noise(124 if royal else 84,2,rough=.63)
        r=self.noise(4.4,3,rough=.69)
        vein_uv=self.warp(.256,3.54,5.78,.084)
        v=self.scale(vein_uv,(1.378,.85,1.66))
        v=self.node('TexVoronoi',feature='DISTANCE_TO_EDGE',voronoi_dimensions='3D')
        self.link(v,vein_uv,Scale=1.758 if royal else 1.94,Randomness=.795)
        vein=v.outputs[0]
        if dark:
            color=self.ramp(r,[(.22,'040710'),(.37,'0d151e'),(.644,'252d37'),(.79,'3c4047')])
            flaw=self.ramp(vein,[(.0001,'46403c'),(.0037,'282524'),(.013,'11151c'),(.07,'0d1117')])
            color=self.mix(color,flaw,.289)
            self.surf(color,self.tune(noise,.106,.179),.185,.247)
            self.bump(noise,.089,.00142)
        else:
            body=self.ramp(r,[(.185,'a9a092'),(.33,'cfc9bd'),(.56,'ede8dd'),(.746,'fffaf0')])
            seam=self.ramp(vein,[(.0,'66645f'),(.0061,'777775'),(.017,'afa698'),(.031,'d4cabc'),(.071,'ece6da'),(.38,'f5f0e5')])
            mask=self.ramp(self.noise(1.64,4,dist=.39),[(.24,'f1f1f1'),(.52,'b6b6b6'),(.68,'474747')])
            va=self.noise(1.48,4,p=vein_uv,dist=.68)
            finev=self.ramp(va,[(.19,'d9d3ca'),(.419,'d7d1c6'),(.446,'a49785'),(.456,'e6dfd5'),(.53,'efede8'),(.7,'fffef6')])
            self.surf(self.mix(self.mix(body,seam,mask),finev,.294),self.tune(noise,.181,.183),.006,.111,.0)
            self.bump(noise,.125,.00153)
    def metal(self,k):
        lib={
        'crest':('6b3811','e7ae54','fff7b2',.272,.774),
        'gold':('714322','e9b86c','ffe3a2',.276,.925),
        'copper':('452415','c78239','ffe2af',.295,.961),
        'bronze':('391707','945022','e8b86c',.304,.93),
        'darkgold':('25130c','79451c','e0b56d',.311,.88),
        'brass':('5c2c14','d49646','fcd992',.239,.95),
        'bright':('c76819','ffbe44','ffe6ac',.172,.5),
        'fissure':('a74106','ffb52e','ffe994',.201,.73),
        'edge':('96acba','e8f4fd','ffffff',.134,.744),
        'steel':('635e53','bbc7cc','e1e9fa',.194,.907),
        'blued':('17191c','4d6470','9aa0a5',.205,.804)}
        sh,mi,hi,r,metal=lib[k]
        grit=self.noise(135.,2.25)
        n=self.noise(55 if k in ('steel','blued') else 13.5,2.4,p=self.scale(self.p,((.012,1,1) if k in ('steel','blued') else (1,1,1.35))))
        c=self.ramp(n,[(.168,sh),(.42,mi),(.831,hi)])
        e={'crest':('ffbf78',.254),'fissure':('ff9518',.597),'bright':('ffb035',4.4),'edge':('e6efff',.142)}.get(k)
        self.surf(c,self.tune(grit,r-.086,.15),metal,.11,em=e)
        self.bump(grit,.09,.0014)
    def wood(self,k):
        warp=self.warp(.181,1.21,4,.53)
        q=(1.845,.087,3.11) if k=='walnutY' else (.086,1.78,3.395)
        uv=self.scale(warp,q)
        n=self.noise(5.04,4,p=uv,dist=.29,rough=.565)
        f=self.noise(57,2,p=uv)
        co=self.ramp(n,[(.191,'160705'),(.315,'35140a'),(.406,'56240f'),(.484,'773919'),(.554,'7d4227'),(.61,'733319'),(.748,'995028')])
        if k in ('wood','rose'):co=self.mix(co,'1b0c08',.68)
        col2=self.mix(co,self.ramp(f,[(.21,'281108'),(.83,'bb693a')]),.176)
        self.surf(col2,self.tune(f,.263,.203),.0,.206)
        self.bump(f,.201,.003)
    def cloth(self,k):
        n=self.noise(164,1.7)
        co=self.ramp(n,[(.225,'120307'),(.435,'410812'),(.67,'860f27'),(.86,'ae2d3e')])
        self.surf(co,.765)
        put(self.g,self.s,'Sheen Weight',.174)
        put(self.g,self.s,'Sheen Roughness',.51)
        put(self.g,self.s,'Sheen Tint','9b4041')
        self.bump(n,.465,.0048)
    def skin(self,k):
        # Broad pigment variation, fine pores and flatter, partially translucent keratin.
        skin=self.warp(.063,6.32,2.6,.182)
        n=self.noise(34,2.6,skin,.118)
        layer=self.noise(2.62,3.8,dist=.52)
        if k=='skin':
            color=self.ramp(layer,[(.19,'ae6853'),(.396,'c18770'),(.545,'ce927b'),(.733,'daa188')])
            fleck=self.ramp(n,[(.22,'753f31'),(.35,'a4614d'),(.568,'e5ab8c'),(.81,'ecb493')])
            self.surf(self.mix(color,fleck,.12),self.tune(n,.317,.258),sub=.261)
            put(self.g,self.s,'Subsurface Scale',.128)
            put(self.g,self.s,'Specular IOR Level',.37)
            pores=self.math('ADD',self.math('MULTIPLY',n,.621),self.math('MULTIPLY',self.noise(93,1.66,skin),.379))
            # Fine short intersecting creases in the pad, below the broader pigment variation.
            cells=self.node('TexVoronoi',feature='DISTANCE_TO_EDGE',voronoi_dimensions='3D')
            self.link(cells,skin,Scale=31.,Randomness=.94)
            lines=self.ramp(cells.outputs[0],[(.002,'4c4c4c'),(.069,'bbbbbb'),(.17,'e6e6e6')])
            relief=self.math('ADD',self.math('MULTIPLY',pores,.824),self.math('MULTIPLY',lines,.176))
            self.bump(relief,.513,.0137)
        elif k=='crease':self.surf('a66650',.52,sub=.14)
        else:
            c=self.ramp(layer,[(.255,'ba7266'),(.485,'d9998b'),(.689,'dfaca0'),(.85,'eabfa5')])
            self.surf(c if k=='nail' else 'e9bc9d',self.tune(n,.257,.152),.0,.067,.145)
            put(self.g,self.s,'Coat Roughness',.283)
            self.bump(n,.14,.0032)
    def build(self,k):
        if k in ('ivory','night','alabaster','onyx','cutB','cutW','blackTile','whiteTile'):self.stone(k)
        elif k in ('crest','gold','copper','bronze','darkgold','bright','fissure','edge','steel','blued','brass'):self.metal(k)
        elif k in ('walnut','walnutY','wood','rose'):self.wood(k)
        elif k in ('skin','nail','nailtip','crease'):self.skin(k)
        elif k in ('lining','velvet'):self.cloth(k)
        elif k=='chalk':self.surf('e7d2ab',.673)
        elif k=='grit':self.surf('725645',.712)
        elif k=='dust':self.surf('e9ccb0',.69,em=('e5b383',.23))
        else:self.surf('120e0e' if k=='room' else '06080d',.698,em=('7e9fbb',.019 if k=='room' else .008) if k in ('room','coal') else None)
def light(name,kind,p,target,energy,hex,size,sy=None,cone=65,edge=.33):
    data=bpy.data.lights.new(name,kind)
    data.energy=energy;data.color=col(hex)[:3]
    if kind=='AREA':
        data.shape='RECTANGLE' if sy is not None else 'DISK'
        data.size=size
        if sy is not None:data.size_y=sy
    if kind=='SPOT':
        data.shadow_soft_size=size
        data.spot_size=radians(cone);data.spot_blend=edge
    if kind=='POINT':data.shadow_soft_size=size
    o=bpy.data.objects.new(name,data)
    scene.collection.objects.link(o);o.location=p
    o.rotation_euler=(V(target)-V(p)).to_track_quat('-Z','Y').to_euler()
    return o
def card(name,pos,scale,colour,val,aim=(0,0,1.3)):
    # Glossy-only off-camera bounce, like a white muslin just outside a macro setup.
    m=bpy.data.materials.new(name);m.use_nodes=True
    g=m.node_tree;g.nodes.clear()
    sh=g.nodes.new('ShaderNodeEmission');sh.inputs[0].default_value=col(colour);sh.inputs[1].default_value=val
    output=g.nodes.new('ShaderNodeOutputMaterial');g.links.new(sh.outputs[0],output.inputs[0])
    m.cycles.emission_sampling='NONE'
    mats[name]=m
    w,h=scale
    o=Mesh().geo(name,[(-w/2,-h/2,0),(w/2,-h/2,0),(w/2,h/2,0),(-w/2,h/2,0)],[(0,1,2,3)]).finish(name,p=pos)
    o.rotation_euler=(V(aim)-V(pos)).to_track_quat('Z','Y').to_euler()
    o.visible_camera=False;o.visible_shadow=False;o.visible_diffuse=False;o.visible_transmission=False;o.visible_volume_scatter=False
    return o
wing=[]
crack=[]
chase=[]
def adjust(o,power):
    o.hide_render=power<.05
    o.data.energy=power
def edge_fill(f):
    t=old(f)
    intensity=step(t,1176,1188)*(1.-step(t,1287,1308))
    turn=step(f,484,554)*(1.-step(f,782,807))
    for idx,(o,peak) in enumerate(wing):
        adjust(o,peak*max(intensity,turn*.90 if idx else 0))
    for o,peak in chase:adjust(o,peak*turn)
    for o,frame,power in crack:
        dt=f-frame
        adjust(o,0 if not 0<=dt<=12 else power*exp(-dt/3.64)*(.25+.75*step(dt,0,2)))
def setup(s,opt):
    import _cycles
    s.render.engine='CYCLES'
    prefs=bpy.context.preferences.addons['cycles'].preferences
    cy=s.cycles
    if opt.device=='CPU':cy.device='CPU'
    else:
        prefs.compute_device_type=opt.device;prefs.refresh_devices()
        for d in prefs.devices:d.use=(d.type==opt.device)
        if not any(d.use for d in prefs.devices):raise RuntimeError('No device for '+opt.device)
        print('Optical renderer',[(d.type,d.name) for d in prefs.devices if d.use])
        cy.device='GPU'
    s.render.use_persistent_data=not opt.no_persist
    cy.samples=opt.samples
    cy.use_adaptive_sampling=True;cy.adaptive_threshold=opt.threshold;cy.adaptive_min_samples=min(4,opt.samples)
    cy.use_animated_seed=False;cy.seed=173
    cy.max_bounces=opt.bounce;cy.diffuse_bounces=1;cy.glossy_bounces=2;cy.transmission_bounces=1
    cy.transparent_max_bounces=2;cy.volume_bounces=0
    cy.caustics_reflective=False;cy.caustics_refractive=False
    cy.sample_clamp_indirect=3.0;cy.sample_clamp_direct=22.;cy.blur_glossy=.58;cy.use_light_tree=True
    if opt.lean:
        cy.use_adaptive_sampling=opt.samples>6
        cy.glossy_bounces=min(2,opt.bounce)
    cy.use_denoising=True;cy.denoiser=opt.denoise
    if opt.denoise=='OPENIMAGEDENOISE':
        cy.denoising_prefilter=opt.prefilter
        if hasattr(cy,'denoising_use_gpu'):cy.denoising_use_gpu=not opt.denoise_cpu
    if opt.tile:
        cy.use_auto_tile=True;cy.tile_size=opt.tile
    else:cy.use_auto_tile=False
    s.camera.data.dof.use_dof=True
    s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
    s.view_settings.exposure=-.675;s.view_settings.gamma=1.
    s.render.film_transparent=False;s.render.filter_size=1.31
    for k,m in mats.items():
        sh=Shader(m);sh.lean=opt.lean;sh.build(k)
    world=s.world;world.use_nodes=True
    sh=world.node_tree.nodes.get('Background')
    sh.inputs[0].default_value=col('8ba9ca');sh.inputs[1].default_value=.172
    light('Blade of afternoon','SPOT',(-4.83,2.77,7.77),(.17,.03,.87),6150,'ffdfb4',.26,cone=56,edge=.51)
    light('Window reflection','AREA',(5.6,2.1,4.35),(.89,.15,1.38),754,'adceff',1.27,4.04)
    light('Gilded edge','AREA',(-3.21,-4.1,3.8),(.09,0,1.52),149,'ffedda',3.13,3.46)
    light('Velvet bounce','AREA',(.17,-4.4,1.65),(.3,0,1.41),41,'a0bfe4',4.01,1.56)
    light('Kicker','AREA',(1.13,4.3,6.43),(1.54,.6,1.55),414,'ffce95',2.92,.59)
    # Catch the two ranks of the rim as the figures leave the central shaft.
    for sign,colour,power in [(-1,'ffdfa7',565),(1,'b7d8ff',987)]:
        rim=light('Window return','SPOT',(sign*9.42,2.25,4.85),(sign*8.24,-.11,1.39),power,colour,.57,cone=52,edge=.82)
        wing.append((rim,power))
    chase.append((light('Walnut bounce','AREA',(7.1,-3.47,3.54),(6.37,0,1.3),0,'ffdcaf',2.52,3.4),212))
    chase.append((light('High return','AREA',(5.7,3.412,4.27),(7.7,.06,1.8),0,'ffdfbb',3.3,.52),413))
    card('Window reveal',(9.83,-2.61,3.64),(.59,4.54),'bcdefe',1.72,(8.,0,1.4))
    for x,f,p in [(-.63,1470,16),(1.18,1485,13),(-.21,1500,24)]:
        crack.append((light('Blade inside','POINT',(x,-2.279,1.446),(x,-1.,1.),0,'ffa65e',.144),f,p))
    card('Left silk',(-4.05,-.28,3.15),(1.69,5.8),'ffe7c0',1.77)
    card('Sky slit',(3.53,-3.93,3.21),(.865,5.517),'c1e0ff',1.65)
    card('Window rebate',(-2.01,-7.2,3.87),(1.74,4.55),'ffdbad',1.31)
    card('Ceiling strip',(.72,.19,7.21),(6.714,1.512),'ffe7c8',1.37)
    if opt.depth:
        # Camera distance rendered in centimetre-like intervals for the air and grain pass.
        s.use_nodes=True
        g=s.node_tree;g.nodes.clear()
        layers=g.nodes.new('CompositorNodeRLayers')
        s.view_layers[0].use_pass_z=True
        comp=g.nodes.new('CompositorNodeComposite');g.links.new(layers.outputs['Image'],comp.inputs[0])
        sc=g.nodes.new('CompositorNodeMath');sc.operation='MULTIPLY';sc.inputs[1].default_value=1./64
        g.links.new(layers.outputs['Depth'],sc.inputs[0])
        mf=g.nodes.new('CompositorNodeOutputFile')
        mf.base_path=str(D/'work'/opt.folder/'depth')
        mf.file_slots[0].path='####'
        fm=mf.format;fm.file_format='PNG';fm.color_mode='BW';fm.color_depth='8';fm.compression=11
        fm.color_management='OVERRIDE';fm.view_settings.view_transform='Raw'
        fm.view_settings.look='None';fm.view_settings.exposure=0.;fm.view_settings.gamma=1.
        g.links.new(sc.outputs[0],mf.inputs[0])
    return s
