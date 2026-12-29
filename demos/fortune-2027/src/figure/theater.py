card=obj('The picked card')
# Rounded paper with a gold foil rim. The ornamental print follows the stock.
inked=bpy.data.images.load(str(ROOT/'compass.png'))
faceMat=photo('Midnight stock',.69,.28,.044,.46,image=inked,noise=90)
p=faceMat.node_tree.nodes.get('Principled BSDF')
n=faceMat.node_tree.nodes;l=faceMat.node_tree.links.new
tex=next(item for item in n if item.type=="TEX_IMAGE")
lum=n.new('ShaderNodeRGBToBW');l(tex.outputs[0],lum.inputs[0])
bump=n.new('ShaderNodeBump');bump.inputs['Distance'].default_value=.22;bump.inputs['Strength'].default_value=.36
l(lum.outputs[0],bump.inputs['Height']);l(bump.outputs[0],p.inputs['Normal'])
l(lum.outputs[0],p.inputs['Metallic'])
outline=[]
for i in range(4):
    a0=i*pi*.5
    for j in range(9):
        a=a0+pi*.5*j/8
        outline.append((60.6*(1 if i in (0,3) else -1)+5.4*cos(a),84.6*(1 if i in (0,1) else -1)+5.4*sin(a)))
n0=len(outline)
def paper(parent,name,m,thick):
    v=[(x,y,z) for z in (-thick,thick) for x,y in outline]
    uv=[(.5+x/132,.5+y/180) for x,y,z in v]
    fs=[tuple(reversed(range(n0))),tuple(range(n0,2*n0))]+[(i,(i+1)%n0,(i+1)%n0+n0,i+n0) for i in range(n0)]
    o=mesh(name,v,fs,m,parent,uv,False)
    o.data.materials.append(gold)
    for i in range(2,len(fs)):o.data.polygons[i].material_index=1
    bevel=o.modifiers.new('Gilt edge','BEVEL');bevel.width=.34;bevel.segments=2
    return o
paper(card,'Oracle',faceMat,1.08)
# The rear edge of the felt tray intercepts the lower bodice but stays
# underneath the forearm. The right edge continues under the canopy.
tableProfile=[(1010,680.5),(1060,683.6),(1110,688.6),(1160,697.4),(1210,706.2),
              (1260,718.7),(1310,731.5),(1360,750.8),(1410,769.5),(1460,801.3),(1490,819.5),(1532,857)]
def table(u,v):
    x=1010+522*u
    hi=hermite(x,tableProfile)
    y=hi+(859-hi)*v
    # table curves away from camera behind the reaching arm
    z=99-92*ease((x-1180)/285)
    return (x,-y,z),(x,y)
topMat=photo('Brass fan',.985,.009,.001,.63)
grid('Front of fan',120,14,table,topMat,None)

# Check every pose for reach and for the exact join.
proof=[]
def positionSnapshot(f):
    moveBody(f);v=setArm(f)
    opt=[spine,cranium,upper,lower,palm,card]+[o for (_,_,chain) in fingers for o in chain]
    return v,np.array([[*o.location,*o.rotation_quaternion] for o in opt])
for f in range(361):
    vv,snap=positionSnapshot(f)
    if f==0:p0=snap
    if f==360:
        err=np.abs(snap-p0).max()
        print('SEAM RESIDUAL',err,flush=True)
        assert err<.0005
    proof.append(vv)
(cache/'rig.json').write_text(json.dumps(proof,indent=1))
