# Preserve a round iris behind the aperture as the lid lifts.
# The sockets and surround come from the approved puppet. Only the two close-ups
# need this extra eyelid treatment. Project the iris into the visible opening.
def build_lids():
    for e in p.eyes:
        if hasattr(e,'aperture'):continue
        aperture=empty('Iris aperture',parent=e.anchor)
        aperture.rotation_mode='QUATERNION'
        e.aperture=aperture
        e.look.parent=e.anchor
        e.window=None
        for obj in e.look.children:
            slot=obj.material_slots[0]
            m=slot.material.copy()
            slot.link='OBJECT';slot.material=m
            if obj.name.startswith('Window reflection'):e.window=m
            nt=m.node_tree;link=nt.links.new
            tc=shader(m,'ShaderNodeTexCoord',-1260,-425);tc.object=aperture
            plane=shader(m,'ShaderNodeVectorMath',-1000,-425);plane.operation='MULTIPLY'
            plane.inputs[1].default_value=(1,0,1)
            link(tc.outputs['Object'],plane.inputs[0])
            r=shader(m,'ShaderNodeVectorMath',-760,-425);r.operation='LENGTH'
            link(plane.outputs[0],r.inputs[0])
            outside=shader(m,'ShaderNodeMath',-510,-425);outside.operation='GREATER_THAN'
            link(r.outputs['Value'],outside.inputs[0]);outside.inputs[1].default_value=1
            clear=shader(m,'ShaderNodeBsdfTransparent',-210,-360)
            clear.inputs[0].default_value=(1,1,1,1)
            out=nt.nodes.get('Material Output');out.location=(580,220)
            original=out.inputs[0].links[0].from_socket
            blend=shader(m,'ShaderNodeMixShader',261,110)
            link(outside.outputs[0],blend.inputs[0])
            link(original,blend.inputs[1]);link(clear.outputs[0],blend.inputs[2])
            link(blend.outputs[0],out.inputs[0])
        assert e.window is not None
def fit_lids():
    bpy.context.view_layer.update()
    for e in p.eyes:
        iris=e.look
        op=e.scl.scale.z
        visible=op>.14
        for o in iris.children:o.hide_render=not visible
        if not visible:continue
        # Work in the local socket so that forward lean, press and head tilt
        # change the apparent shape of the opening without squashing the catchlight.
        e.scl.location.y=0
        pivot=e.anchor.matrix_world.inverted() @ cam.matrix_world.translation
        mask=e.aperture
        mask.location=(0,-.061,0)
        axis=(pivot-mask.location).normalized()
        mask.rotation_quaternion=axis.to_track_quat('-Y','Z')
        mask.scale=(.200*e.scl.scale.x*sqrt(1-.8*axis.x**2),1,.226*op*sqrt(1-.8*axis.z**2))
        iris.location.z*=.38+.62*op
