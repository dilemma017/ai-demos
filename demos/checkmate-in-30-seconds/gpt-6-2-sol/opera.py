"""Build and render an all-procedural chess film in Blender 4.1."""

import argparse
from math import atan2, cos, exp, pi, radians, sin, sqrt
from pathlib import Path
import random
import sys

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Quaternion, Vector

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))
from game import FPS, FRAMES, INITIAL, events, name


def rgb(code):
    vals = [int(code[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return (*(v / 12.92 if v < .04045 else ((v+.055)/1.055)**2.4 for v in vals), 1)


def plain(label, color, metal=0, rough=.45):
    mat = bpy.data.materials.new(label)
    mat.use_nodes = True
    bs = mat.node_tree.nodes.get("Principled BSDF")
    bs.inputs["Base Color"].default_value = rgb(color)
    bs.inputs["Metallic"].default_value = metal
    bs.inputs["Roughness"].default_value = rough
    return mat, bs


def wood(label, colors, stretch, rough, bump, coat):
    mat, bs = plain(label, colors[1], 0, rough)
    bs.inputs["Coat Weight"].default_value = coat
    bs.inputs["Coat Roughness"].default_value = rough * .56
    n, link = mat.node_tree.nodes, mat.node_tree.links.new
    tex = n.new("ShaderNodeTexCoord")
    anis = n.new("ShaderNodeVectorMath")
    anis.operation = "MULTIPLY"
    anis.inputs[1].default_value = stretch
    link(tex.outputs["Object"], anis.inputs[0])
    grain = n.new("ShaderNodeTexNoise")
    grain.inputs["Scale"].default_value = 1
    grain.inputs["Detail"].default_value = 3.3
    grain.inputs["Roughness"].default_value = .62
    grain.inputs["Distortion"].default_value = 1.22
    link(anis.outputs[0], grain.inputs["Vector"])
    palette = n.new("ShaderNodeValToRGB")
    for i, (pos, color) in enumerate(zip((.16, .5, .84), colors)):
        el = palette.color_ramp.elements[i] if i == 0 else (
            palette.color_ramp.elements[1] if i == 1 else palette.color_ramp.elements.new(pos))
        el.position, el.color = pos, rgb(color)
    link(grain.outputs["Fac"], palette.inputs[0])
    info = n.new("ShaderNodeObjectInfo")
    amp = n.new("ShaderNodeMapRange")
    amp.inputs["To Min"].default_value = .84
    amp.inputs["To Max"].default_value = 1.06
    link(info.outputs["Random"], amp.inputs[0])
    tint = n.new("ShaderNodeMixRGB")
    tint.blend_type = "MULTIPLY"
    tint.inputs[0].default_value = 1
    link(palette.outputs["Color"], tint.inputs[1])
    link(amp.outputs[0], tint.inputs[2])
    link(tint.outputs["Color"], bs.inputs["Base Color"])
    pores = n.new("ShaderNodeBump")
    pores.inputs["Strength"].default_value = .21
    pores.inputs["Distance"].default_value = bump
    link(grain.outputs["Fac"], pores.inputs["Height"])
    link(pores.outputs["Normal"], bs.inputs["Normal"])
    return mat


def velvet():
    mat, bs = plain("Petrol / woven baize", "142625", 0, .92)
    n, link = mat.node_tree.nodes, mat.node_tree.links.new
    bs.inputs["Sheen Weight"].default_value = .33
    bs.inputs["Sheen Roughness"].default_value = .8
    texture = n.new("ShaderNodeTexNoise")
    texture.inputs["Scale"].default_value = 6
    coords = n.new("ShaderNodeTexCoord")
    link(coords.outputs["Object"], texture.inputs["Vector"])
    fine = n.new("ShaderNodeTexNoise")
    fine.inputs["Scale"].default_value = 173
    fine.inputs["Detail"].default_value = 2
    link(coords.outputs["Object"], fine.inputs["Vector"])
    tone = n.new("ShaderNodeValToRGB")
    tone.color_ramp.elements[0].position = .06
    tone.color_ramp.elements[0].color = rgb("101f1e")
    tone.color_ramp.elements[1].position = .96
    tone.color_ramp.elements[1].color = rgb("21372f")
    link(texture.outputs["Fac"], tone.inputs[0])
    link(tone.outputs[0], bs.inputs["Base Color"])
    bump = n.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = .17
    bump.inputs["Distance"].default_value = .027
    link(fine.outputs["Fac"], bump.inputs["Height"])
    link(bump.outputs["Normal"], bs.inputs["Normal"])
    return mat


def mesh(label, vertices, faces, material=None, smooth=False):
    data = bpy.data.meshes.new(label)
    data.from_pydata(vertices, [], faces)
    data.update()
    ob = bpy.data.objects.new(label, data)
    bpy.context.collection.objects.link(ob)
    if material:
        data.materials.append(material)
    if smooth:
        for face in data.polygons:
            face.use_smooth = True
    return ob


def bevel(ob, width, segments=3, weighted=True):
    mod = ob.modifiers.new("Soft machined edges", "BEVEL")
    mod.width, mod.segments = width, segments
    mod.affect = "EDGES"
    if weighted:
        normal = ob.modifiers.new("Face-weighted normals", "WEIGHTED_NORMAL")
        normal.keep_sharp = True
    return ob


def box(label, loc, dims, mat=None, edge=0, segments=3):
    x, y, z = (n/2 for n in dims)
    v = [(-x,-y,-z), (x,-y,-z), (x,y,-z), (-x,y,-z),
         (-x,-y,z), (x,-y,z), (x,y,z), (-x,y,z)]
    f = [(3,2,1,0), (4,5,6,7), (0,1,5,4), (1,2,6,5), (2,3,7,6), (3,0,4,7)]
    ob = mesh(label, v, f, mat)
    ob.location = loc
    return bevel(ob, edge, segments) if edge else ob


def smooth_curve(points, density=4):
    """Shape-preserving cubic interpolation for a lathe's profile."""
    xs, ys = zip(*points)
    d = [(b-a)/(v-u) for a,b,u,v in zip(ys, ys[1:], xs, xs[1:])]
    slopes = [d[0]] + [(2*a*b/(a+b) if a*b > 0 else 0) for a,b in zip(d,d[1:])] + [d[-1]]
    profile = []
    for i in range(len(d)):
        span = xs[i+1] - xs[i]
        for j in range(density):
            t = j / density
            a = t*t*(3-2*t)
            radius = (1-a)*ys[i] + a*ys[i+1] + span*t*(1-t)*((1-t)*slopes[i]-t*slopes[i+1])
            profile.append((xs[i]+span*t, radius))
    return profile + [points[-1]]


def rings(label, sections, mat, sides=72, corrugation=None, flat_ends=True):
    v, f = [], []
    for z, cx, cy, rx, ry in sections:
        for i in range(sides):
            theta = i*2*pi/sides
            r = corrugation(z, theta) if corrugation else 1
            v.append((cx+rx*cos(theta)*r, cy+ry*sin(theta)*r, z))
    for row in range(len(sections)-1):
        for j in range(sides):
            a, b = row*sides+j, row*sides+(j+1)%sides
            f.append((a, b, b+sides, a+sides))
    # Triangular fans keep curved and potentially scalloped crowns watertight.
    for row, flip in ((0, True), (len(sections)-1, False)):
        z, cx, cy, _, _ = sections[row]
        center = len(v)
        v.append((cx, cy, z))
        for j in range(sides):
            a, b = row*sides+j, row*sides+(j+1)%sides
            f.append((b, a, center) if flip else (a, b, center))
    ob = mesh(label, v, f, mat, True)
    if flat_ends:
        for face in ob.data.polygons[-2*sides:]:
            face.use_smooth = False
    return ob


def lathe(label, profile, mat, sides=72, corrugation=None, density=4):
    return rings(label, [(z,0,0,r,r) for z,r in smooth_curve(profile,density)],
                 mat, sides, corrugation)


def sphere(label, loc, size, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=1, location=loc)
    ob = bpy.context.object
    ob.name = label
    ob.scale = size
    ob.data.materials.append(mat)
    for face in ob.data.polygons:
        face.use_smooth = True
    return ob


def subtract(ob, tool):
    bpy.context.view_layer.objects.active = ob
    m = ob.modifiers.new("Carved opening", "BOOLEAN")
    m.operation, m.solver, m.object = "DIFFERENCE", "EXACT", tool
    bpy.ops.object.modifier_apply(modifier=m.name)
    bpy.data.objects.remove(tool, do_unlink=True)


def knight(m, detail, pin):
    # Circular sections give the hand-carved horse a full neck, arched crest and muzzle.
    levels = [
        (.23,0,-.04,.190,.185), (.31,0,-.057,.185,.188), (.40,0,-.073,.153,.197),
        (.51,0,-.088,.126,.203), (.61,0,-.075,.116,.209), (.70,0,-.038,.123,.224),
        (.76,0,.023,.138,.253), (.81,0,.058,.137,.258), (.87,0,.036,.131,.220),
        (.95,0,-.027,.120,.164), (1.01,0,-.051,.095,.120),
        (1.06,0,-.062,.060,.071), (1.08,0,-.067,.022,.028),
    ]
    def sculpture(label, lv, surface, sides=48):
        axes = [smooth_curve([(row[0], row[i]) for row in lv], 4) for i in (1,2,3,4)]
        return rings(label, [(x[0], *(item[1] for item in row))
                             for row in zip(*axes) for x in [row[0]]], surface, sides)
    parts = [sculpture("Carved horse", levels, m)]
    parts += [sculpture("Swept mane", [
        (.34,0,-.193,.056,.051), (.47,0,-.247,.093,.046), (.60,0,-.265,.089,.043),
        (.73,0,-.255,.090,.043), (.85,0,-.207,.091,.039), (.95,0,-.159,.078,.035),
        (1.025,0,-.110,.049,.021), (1.064,0,-.088,.010,.010)], detail)]
    for side in (-1, 1):
        parts.append(sculpture("Pointed ear", [
            (1.00,side*.063,-.093,.052,.050), (1.065,side*.075,-.110,.043,.046),
            (1.142,side*.09,-.118,.026,.032), (1.193,side*.103,-.136,.008,.011),
            (1.198,side*.103,-.138,.002,.003)], m, 32))
        ob = sphere("Inlaid eye", (side*.119,.060,.924), (.014,.031,.020), detail)
        ob.rotation_euler.z = side * radians(-20)
        parts.append(ob)
        ob = sphere("Eye glint", (side*.132,.068,.928), (.007,.012,.010), pin)
        ob.rotation_euler.z = side * radians(-20)
        parts.append(ob)
        ob = sphere("Nostril", (side*.080,.255,.812), (.009,.023,.011), detail)
        ob.rotation_euler.z = side * radians(-24)
        parts.append(ob)
    return parts


def models(piece, material, metal, mat_dark, felt):
    p = piece.upper()
    rad = {"P":.285, "N":.334, "B":.327, "R":.338, "Q":.357, "K":.373}[p]
    base = [(0,.91), (.010,.96), (.026,1), (.054,1), (.074,.984), (.086,.94),
            (.098,.929), (.116,.943), (.132,.942), (.156,.91), (.174,.81),
            (.185,.747), (.211,.691), (.237,.68)]
    parts = [lathe("Turned plinth", [(z,r*rad) for z,r in base], material)]
    parts.append(lathe("Fine metal binding", [(z,r*rad) for z,r in (
        (.077,.945), (.081,.951), (.090,.947), (.096,.93))], metal, density=2))
    parts.append(lathe("Face-down felt", [(-.005,.877*rad), (.005,.911*rad), (.012,.922*rad)], felt))
    if p == "N":
        return parts + knight(material, mat_dark, metal)
    if p == "P":
        profile = [(.225,.20), (.244,.185), (.284,.153), (.331,.131), (.389,.117),
                   (.429,.115), (.451,.147), (.468,.172), (.490,.173),
                   (.512,.136), (.545,.112), (.568,.144), (.609,.178), (.659,.184),
                   (.712,.165), (.750,.129), (.777,.081), (.793,.015), (.794,.002)]
    elif p == "R":
        profile = [(.225,.244), (.245,.233), (.295,.213), (.386,.192), (.520,.187),
                   (.669,.186), (.756,.202), (.781,.263), (.810,.279), (.842,.252),
                   (.866,.254), (.890,.289), (.926,.291), (1.026,.291), (1.042,.279)]
        # A hollow crown and four cuts leave four solid merlons.
        rook = lathe("Turret", profile, material)
        well = lathe("Well tool", [(.890,.161),(.914,.212),(1.090,.214)], None, density=2)
        subtract(rook, well)
        for dims in [(.132,.66,.22), (.66,.132,.22)]:
            cutter = box("Rook slot tool", (0,0,1.063), dims)
            cutter.rotation_euler.z = radians(22.5)
            subtract(rook, cutter)
        bevel(rook, .010, 3, False)
        parts.append(rook)
        return parts
    elif p == "B":
        profile = [(.225,.227), (.259,.212), (.302,.179), (.412,.137), (.543,.124),
                   (.654,.125), (.716,.165), (.747,.198), (.769,.203), (.792,.171),
                   (.836,.124), (.854,.144), (.886,.187), (.931,.195), (.985,.177),
                   (1.051,.141), (1.104,.098), (1.157,.044), (1.172,.003)]
    else:
        k = p == "K"
        profile = [(.225,.252), (.262,.236), (.312,.198), (.43,.152), (.57,.128),
                   (.733,.128), (.824,.159), (.863,.214), (.888,.233), (.913,.233),
                   (.937,.185), (.966,.149), (1.014,.165), (1.067,.205),
                   (1.12,.252), (1.16,.270), (1.182,.261), (1.199,.233 if k else .262)]
        if k:
            profile += [(1.226,.194), (1.244,.148), (1.248,.005)]
        else:
            profile += [(1.227,.251), (1.252,.236), (1.265,.213), (1.270,.187),
                        (1.2705,.149), (1.271,.040), (1.2715,.002)]
    def flutes(z, angle):
        weight = max(0, min(1, (z-1.025)*6.6))
        return 1 + cos(9*angle)*.12*weight

    body = lathe({"K":"King's bell", "Q":"Fluted coronet", "P":"Pawn", "B":"Mitre"}[p],
                 profile, material, 108 if p == "Q" else 72, flutes if p == "Q" else None)
    if p == "B":
        tool = box("Mitre slot tool", (.086,0,1.078), (.055,.48,.253), edge=.01)
        tool.rotation_euler.y = radians(-33)
        subtract(body, tool)
        bevel(body, .004, 2, False)
        parts += [sphere("Bishop's finial", (0,0,1.174), (.052,.052,.051), material)]
    if p == "Q":
        for i in range(9):
            angle = i*2*pi/9
            parts += [sphere("Coronet pearl", (.234*cos(angle),.234*sin(angle),1.254),
                             (.033,.033,.035), metal)]
        parts += [sphere("Queen finial", (0,0,1.296), (.070,.070,.080), material)]
    if p == "K":
        parts += [lathe("Cross pedestal", [(1.232,.089),(1.253,.102),(1.270,.092),(1.297,.053)], metal)]
        parts += [box("Cross stem", (0,0,1.402), (.087,.062,.233), metal, .018, 4),
                  box("Cross arms", (0,0,1.441), (.240,.063,.077), metal, .017, 4)]
    if p in "BQK":
        z, r = (.766,.203) if p == "B" else (.906,.233)
        parts += [lathe("Cincture", [(z-.012,r-.008), (z-.004,r+.001),
                                   (z+.004,r+.001), (z+.011,r-.006)], metal, density=2)]
    return parts + [body]


def board_set():
    dark = wood("Blue-green ebonized ash", ["172b29","264541","3a5850"], (2.3,32,7), .33,.008,.23)
    light = wood("Honey / quartered pear", ["947054","c79f72","e2bf91"], (35,2.3,9), .39,.009,.23)
    skirt = wood("Frame / carved smoked walnut", ["231711","39251c","53382a"], (1.5,26,12), .34,.012,.26)
    deep = wood("Frame / turned trim", ["171b18","27312a","364039"], (2,24,14), .34,.01,.18)
    bronze, _ = plain("Antique brass", "a77542", .70,.32)
    softgold, _ = plain("Pearwood stringing", "ba9567", .25,.41)
    copper, _ = plain("Dark foliate brass", "795839", .5,.40)
    cloth = velvet()
    box("Petrol baize tabletop", (0,0,-.712), (200,200,.125), cloth, .028)
    box("Chamfered foot", (0,0,-.508), (9.23,9.23,.283), deep, .122,6)
    box("Banded walnut apron", (0,0,-.325), (9.105,9.105,.32), skirt, .115,6)
    box("Raised walnut border", (0,0,-.142), (9.15,9.15,.284), skirt, .101,5)
    box("Recess under the squares", (0,0,-.030), (8.084,8.084,.068), deep, .013)
    for x in range(8):
        for y in range(8):
            square = (x,y)
            ob = box(name(square), (*xy(square), -.028), (.994,.994,.065),
                     light if (x+y)%2 else dark, .005,3)
            if (x*17+y*13)%7 < 3:
                ob.rotation_euler.z = pi
    for d, width, z, mat in [(4.035,.031,.006,softgold),(4.095,.012,.006,bronze),
                              (4.402,.017,-.003,bronze),(4.435,.007,-.006,copper)]:
        for side in (-1,1):
            box("Inset stringing", (0,side*d,z), (2*d+width,width,.012), mat, width*.23)
            box("Inset stringing", (side*d,0,z), (width,2*d-width,.012), mat, width*.23)
    for d, thick, z in [(4.496,.014,-.247),(4.518,.013,-.388)]:
        for side in (-1,1):
            box("Brass apron seam", (0,side*d,z), (8.81,.024,thick), bronze,.005)
            box("Brass apron seam", (side*d,0,z), (.024,8.81,thick), bronze,.005)
    # Unlettered marquetry: fine Deco fan inlays on each corner, mirrored along the grain.
    for sx in (-1,1):
        for sy in (-1,1):
            for i in range(4):
                d = 4.264 + (i-1.5)*.044
                for x,y,angle in [(sx*d,sy*(4.245-.020*i),sx*sy*radians(45)),
                                  (sx*(4.245-.020*i),sy*d,-sx*sy*radians(45))]:
                    m = box("Corner fan", (x,y,.004), (.013,.138-.015*i,.009), copper,.003)
                    m.rotation_euler.z = angle
            dome = sphere("Corner pin", (sx*4.282,sy*4.282,.004), (.035,.035,.010), bronze)
    for side in (-1,1):
        x = side*5.38
        box("Capture cradle / walnut", (x,.15,-.513), (1.15,7.92,.28), skirt,.105,5)
        box("Capture cradle / brass edge", (x,.15,-.389), (1.04,7.78,.068), bronze,.028)
        box("Capture cradle / baize", (x,.15,-.352), (.96,7.685,.064), cloth,.027)
        for y in (-3.47,3.77):
            sphere("Inset cradle pin", (x,y,-.319), (.046,.046,.014), copper)


def xy(square):
    return tuple(v - 3.5 for v in square)


def piece_set():
    maple = wood("Ivory boxwood", ["aa8053","e8c89d","ffeccc"], (17,14,1.85), .31,.008,.27)
    ebon = wood("Ebonized boxwood", ["101613","202e26","384e43"], (17,14,1.85), .31,.011,.35)
    gilt, _ = plain("Marked gold / ivory pieces", "976b3f", .69,.32)
    silver, _ = plain("Marked brass / ebony pieces", "bf935f", .68,.31)
    detail_w, _ = plain("Natural end-grain / ivory horse", "b28a63", .02,.42)
    detail_b, _ = plain("Natural end-grain / ebony horse", "344139", .09,.39)
    felt, _ = plain("Forest underside felt", "202921", 0,.94)
    library, pieces = {}, {}
    for square, piece in INITIAL.items():
        parent = bpy.data.objects.new(name(square) + " " + piece, None)
        bpy.context.collection.objects.link(parent)
        parent.rotation_mode = "QUATERNION"
        parent.location = (*xy(square), .010)
        black = piece.islower()
        if piece not in library:
            items = models(piece, ebon if black else maple, silver if black else gilt,
                           detail_b if black else detail_w, felt)
            library[piece] = items
        else:
            items = []
            for prototype in library[piece]:
                ob = prototype.copy()
                bpy.context.collection.objects.link(ob)
                items.append(ob)
        for item in items:
            item.parent = parent
        if piece.upper() == "N":
            parent.rotation_quaternion = Quaternion((0,0,1), radians(181 if black else 8))
        pieces[square] = parent
    return pieces


Z = .010


def clip(x):
    return min(1, max(0, x))


def ease(x):
    u = clip(x)
    return u*u*(3-2*u)


def set_pose(ob, frame, location, orientation):
    ob.location = location
    ob.rotation_quaternion = orientation
    ob.keyframe_insert("location", frame=frame, group="Choreography")
    ob.keyframe_insert("rotation_quaternion", frame=frame, group="Choreography")


def axis_for(vec):
    return Vector((-vec.y, vec.x, 0)).normalized()


def glide(ob, a, b, start, end, base, height, bow=0):
    a, b = Vector((*a,Z)), Vector((*b,Z))
    direction = (b-a).normalized()
    for frame in range(start, end+1):
        u = (frame-start)/(end-start)
        path = ease(u)
        envelope = sin(pi*u)
        point = a.lerp(b,path) + axis_for(direction) * (bow * envelope**2)
        point.z += height*envelope**1.42
        turn = Quaternion(axis_for(direction), .085*envelope*sin(2*pi*u))
        set_pose(ob, frame, point, turn @ base)
    # A short spring-back reads as weight, without delaying the contact frame.
    for delay, angle in [(1,-.014), (2,.006), (4,0)]:
        set_pose(ob, end+delay, b, Quaternion(axis_for(direction),angle) @ base)


HEIGHT = {"P":.80, "N":1.20, "B":1.23, "R":1.05, "Q":1.38, "K":1.53}


def lift_for(move, bow):
    a, b = Vector(xy(move["src"])), Vector(xy(move["dst"]))
    v = b-a
    side = Vector((-v.y,v.x)).normalized()
    h = .34 + min(.16, v.length*.042)
    if move["piece"].upper() == "N":
        h += .26
    if move["mate"] or move["san"] == "Qb8+":
        h += .10
    # Allow long diagonals and jumps to clear adjacent forms, not just their own start square.
    for j in range(2,24):
        u = j/25
        env = sin(pi*u)
        spot = a.lerp(b,ease(u)) + side * (bow*env**2)
        for sq, p in move["before"].items():
            if sq in (move["src"],move["victim"]):
                continue
            delta = (spot - Vector(xy(sq))).length
            if delta < .62:
                shoulder = ease((.65-delta)/.28)
                h = max(h, (HEIGHT[p.upper()]+.06)*shoulder / env**1.42)
    return min(1.64,h)


def capture_seats():
    return [(side*5.38, .14 + .919*(i-3.5)) for side in (-1,1) for i in range(8)]


def capture_seat(sq, seats):
    x,y = xy(sq)
    index = min(range(len(seats)), key=lambda i:
                abs(seats[i][0]-x)*1.05 + abs(seats[i][1]-y)*.87)
    return seats.pop(index)


def remove_piece(ob, sq, seat, onset, contact, orientation):
    start = Vector((*xy(sq),Z))
    end = Vector((*seat,-.315))
    side = 1 if seat[0]>0 else -1
    length = 21 + (abs(seat[0]-start.x)>4)
    for f in range(length+1):
        u = f/length
        t = ease(u)
        p = start.lerp(end,t)
        p.y += (.24 if seat[1]>start.y else -.24)*sin(pi*u)**2
        p.z += (1.52+abs(seat[0]-start.x)*.19)*sin(pi*u)**1.45
        angle = sin(pi*u) * .23 * side
        set_pose(ob, onset+f, p, Quaternion((0,1,0),angle) @ orientation)
    return onset+length


def king_fall(king, orientation):
    end = Vector((.5,3.5,Z))
    # Rock about the outer felt rim, then keep the fallen crown on the wood.
    vertices = [ob.matrix_basis @ v.co for ob in king.children for v in ob.data.vertices]
    low = min(v.z for v in vertices)
    direction = Vector((-.40,-.917,0)).normalized()
    pivot = .337
    axis = axis_for(direction)
    angles = [(764,0), (770,-.041), (775,.063), (780,-.110), (786,.165),
              (790,.365), (795,.943), (799,1.456), (801,1.555), (804,1.484),
              (807,1.566), (811,1.541), (816,1.555), (824,1.550)]
    for frame in range(764,825):
        for (a, x),(b,y) in zip(angles,angles[1:]):
            if a <= frame <= b:
                u = (frame-a)/(b-a)
                angle = x + (y-x)*(u if 786 <= frame <= 801 else ease(u))
                break
        rotation = Quaternion(axis,angle) @ orientation
        slide = pivot*(1-cos(angle)) + .086*ease((frame-799)/15)
        p = end + direction*slide
        p.z += low - min((rotation @ v).z for v in vertices)
        set_pose(king,frame,p,rotation)


def animate(pieces, moves):
    starts = {o: o.rotation_quaternion.copy() for o in pieces.values()}
    for ob, q in starts.items():
        set_pose(ob,0,tuple(ob.location),q)
    seats = capture_seats()
    captures = []
    for m in moves:
        src, dst, a, b = m["src"], m["dst"], m["start"], m["frame"]
        if m["victim"]:
            victim = pieces.pop(m["victim"])
            seat = capture_seat(m["victim"],seats)
            tap = remove_piece(victim, m["victim"], seat, a+2 if b-a>12 else a,
                               b, starts[victim])
            captures.append((m["number"],tap,seat[0]))
        ob = pieces.pop(src)
        if m["rook"]:
            r_from, r_to = m["rook"]
            rook = pieces.pop(r_from)
            glide(ob,xy(src),xy(dst),a,b,starts[ob],.83,-.41)
            glide(rook,xy(r_from),xy(r_to),a+4,b,starts[rook],.42,-.47)
            pieces[r_to] = rook
        else:
            bow = (.30 if m["white"] else -.28) if m["piece"].upper()=="N" else 0
            glide(ob,xy(src),xy(dst),a,b,starts[ob],lift_for(m,bow),bow)
        pieces[dst] = ob
        assert set(pieces) == set(m["after"])
        for square, active in pieces.items():
            assert active.name.split()[-1] == m["after"][square]
    king = pieces[(4,7)]
    king_fall(king,starts[king])
    return captures


def marker(label, color, length, width, radius):
    mat = bpy.data.materials.new(label)
    mat.use_nodes = True
    mat.blend_method = "BLEND"
    mat.shadow_method = "NONE"
    n = mat.node_tree.nodes
    n.clear()
    out = n.new("ShaderNodeOutputMaterial")
    mix = n.new("ShaderNodeMixShader")
    mix.inputs[0].default_value = 0
    clear, glow = n.new("ShaderNodeBsdfTransparent"), n.new("ShaderNodeEmission")
    glow.inputs[0].default_value = rgb(color)
    glow.inputs[1].default_value = 1.7
    for s,d in [(clear.outputs[0],mix.inputs[1]),(glow.outputs[0],mix.inputs[2]),
                (mix.outputs[0],out.inputs["Surface"])]:
        mat.node_tree.links.new(s,d)
    v, f = [], []
    for sx in (-1,1):
        for sy in (-1,1):
            inward = radius-length
            for coords in [
                ((inward,radius-width),(radius,radius-width),(radius,radius),(inward,radius)),
                ((radius-width,inward),(radius,inward),(radius,radius-width),(radius-width,radius-width)),
            ]:
                f.append(tuple(range(len(v),len(v)+4)))
                v += [(sx*x,sy*y,0) for x,y in coords]
    return mesh(label,v,f,mat), mix.inputs[0]


def markers(moves):
    roles = [("Departure / footlight","e8bb75",.157,.016,.457),
             ("Arrival / footlight","ffcf87",.152,.017,.457),
             ("Threat / copper footlight","ff855c",.265,.026,.459),
             ("Castle / rook departure","c3b795",.13,.012,.457),
             ("Castle / rook arrival","e8bb75",.138,.014,.457)]
    layers = [marker(*rolespec) for rolespec in roles]
    timeline = [{} for _ in layers]
    for i,m in enumerate(moves):
        a,b = m["start"],m["frame"]
        def pulse(channel,sq,points):
            for (start,low),(end,high) in zip(points,points[1:]):
                for frame in range(start,end+1):
                    timeline[channel][frame] = (sq, low+(high-low)*ease((frame-start)/(end-start)))
        source = .32 if b < 450 else .41
        dest = .43 if b < 450 else .53
        pulse(0,m["src"],[(a-3,0),(a+1,source),(a+4,source*.72),(b-1,0)])
        next_on = moves[i+1]["start"] if i+1<len(moves) else 809
        pulse(1,m["dst"],[(b-6,0),(b+1,dest),(b+4,dest*.8),(max(b+5,next_on+2),0)])
        if m["rook"]:
            pulse(3,m["rook"][0],[(a,0),(a+5,.27),(b-1,0)])
            pulse(4,m["rook"][1],[(b-6,0),(b+1,.32),(b+8,0)])
        if m["check"]:
            out = min(moves[i+1]["frame"],b+21) if i+1<len(moves) else 824
            points = [(b-1,0),(b+2,.91),(b+6,.73),(out,0)]
            if m["mate"]:
                points = [(b-1,0),(b+3,1),(b+15,.72),(b+34,.43),(out,0)]
            pulse(2,m["check"],points)
    for channel,(ob,socket) in enumerate(layers):
        last = (0,0)
        for frame in range(FRAMES):
            if frame in timeline[channel]:
                last, opacity = timeline[channel][frame]
            else:
                opacity = 0
            ob.location = (*xy(last),.018+channel*.001)
            ob.keyframe_insert("location",frame=frame)
            socket.default_value = opacity
            socket.keyframe_insert("default_value",frame=frame)


def spline(keys, time):
    if time <= keys[0][0]:
        return keys[0][1:]
    for i in range(len(keys)-1):
        t, *a = keys[i]
        s, *b = keys[i+1]
        if time > s:
            continue
        t0,*v0 = keys[max(0,i-1)]
        t1,*v1 = keys[min(i+2,len(keys)-1)]
        u = (time-t)/(s-t)
        e = ease(u)
        return tuple((1-e)*x+e*y + (s-t)*u*(1-u)*
                     ((1-u)*(y-w)/(s-t0) - u*(z-x)/(t1-t))
                     for x,y,w,z in zip(a,b,v0,v1))
    return keys[-1][1:]


def camera(scene):
    data = bpy.data.cameras.new("50 mm / overhead dolly")
    ob = bpy.data.objects.new("Cinematography",data)
    bpy.context.collection.objects.link(ob)
    ob.rotation_mode = "QUATERNION"
    scene.camera = ob
    data.lens = 48
    data.clip_end = 200
    data.dof.use_dof = False
    # Seconds, yaw from White's side, pitch, distance, table-space aim x/y.
    keys = [(0,-9,58.5,22.25,-.09,.10), (3.4,-4,60,22.75,.12,.04),
            (7.6,6,62,22.76,.18,.015), (10.6,9,59.4,22.65,.23,.056),
            (13.7,4,62.7,22.85,-.06,.11), (16.9,-7,64.5,22.78,-.28,.26),
            (18.5,-9,60.9,22.70,-.22,-.10), (20.1,-4,64.5,22.78,-.14,.19),
            (22.4,1.8,64.1,22.47,-.18,.30), (24.1,6,64.6,22.17,-.37,.35),
            (25,7,64.9,22.12,-.22,.38), (26.5,11,62.4,17.9,.04,1.85),
            (27.65,11,61.9,16.4,.10,2.15), (29.4,9,62.8,20.10,-.09,.95),
            (29.97,9,62.8,20.46,-.10,.87)]
    for frame in range(FRAMES):
        yaw,pitch,d,x,y = spline(keys,frame/FPS)
        yaw,pitch = radians(yaw),radians(pitch)
        target = Vector((x,y,.24))
        offset = Vector((sin(yaw)*cos(pitch),-cos(yaw)*cos(pitch),sin(pitch)))*d
        ob.location = target+offset
        ob.rotation_quaternion = (-offset).to_track_quat("-Z","Y")
        ob.keyframe_insert("location",frame=frame)
        ob.keyframe_insert("rotation_quaternion",frame=frame)


def light(label, loc, target, color, energy, size, shape="DISK", height=None, scale=1):
    data = bpy.data.lights.new(label, "AREA")
    data.color = rgb(color)[:3]
    data.energy = energy*scale
    data.shape = shape
    data.size = size
    if height:
        data.size_y = height
    data.use_shadow = True
    data.use_contact_shadow = True
    data.contact_shadow_distance = 1.5
    data.contact_shadow_bias = .035
    data.contact_shadow_thickness = .22
    ob = bpy.data.objects.new(label,data)
    bpy.context.collection.objects.link(ob)
    ob.location = loc
    ob.rotation_euler = (Vector(target)-ob.location).to_track_quat("-Z","Y").to_euler()
    return data


def lighting(scene):
    scene.world = bpy.data.worlds.new("Unlit theatre")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = rgb("272a31")
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = .28
    light("Warm wardrobe softbox",(-4,-3,8),(0,.25,0),"ffe7c8",2350,6.5)
    light("Cool wing", (5.5,2.8,6.9),(0,.45,0),"bcdfeb",2060,5.2)
    light("Amber shoulder strip",(-.75,6.6,5.0),(0,.12,.4),"ffd096",1270,5.4,"RECTANGLE",2.2)
    light("Front fill bounce",(3,-6.5,4),(0,-.65,.5),"d5e3ea",760,5.0)
    close = light("Finale / warm special",(-2.1,4.85,4.5),(.3,3.39,.25),"ffddae",0,3.55)
    for frame,energy in [(0,0),(705,0),(748,25),(774,162),(819,226),(899,163)]:
        close.energy = energy
        close.keyframe_insert("energy",frame=frame)


def configuration(scene, scale, samples):
    scene.render.engine = "BLENDER_EEVEE"
    ee = scene.eevee
    ee.taa_render_samples = samples
    ee.use_gtao = True
    ee.gtao_distance = .97
    ee.gtao_factor = 1.35
    ee.gtao_quality = 1
    ee.shadow_cube_size = "2048"
    ee.shadow_cascade_size = "2048"
    ee.use_soft_shadows = True
    if hasattr(ee, "use_high_quality_normals"):
        ee.use_high_quality_normals = True
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = .14
    scene.render.resolution_x,scene.render.resolution_y = 1920,1080
    scene.render.resolution_percentage = scale
    scene.render.fps = FPS
    scene.frame_start,scene.frame_end = 0,FRAMES-1
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.compression = 9
    scene.render.film_transparent = False


def proof(scene, moves, pieces):
    closest = [1,1]
    for m in moves:
        for field, height in [("start",.008),("frame",HEIGHT[m["piece"].upper()])]:
            scene.frame_set(m[field])
            for sq in [m["src"],m["dst"]] + list(m["rook"]):
                p = world_to_camera_view(scene,scene.camera,Vector((*xy(sq),height)))
                closest[0] = min(closest[0],p.x,1-p.x)
                closest[1] = min(closest[1],p.y,1-p.y)
                assert .016 < p.x < .984 and .022 < p.y < .978, (m["san"],field,p)
    scene.frame_set(750)
    for sq,ob in pieces.items():
        assert (ob.matrix_world.translation-Vector((*xy(sq),Z))).length < .0001, ob
    scene.frame_set(749)
    assert pieces[(3,7)].matrix_world.translation.z > Z+.005
    print("Composition safe margins for all moves:",closest,flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--stills",default="")
    parser.add_argument("--scale",type=int,default=100)
    parser.add_argument("--samples",type=int,default=24)
    parser.add_argument("--save",action="store_true")
    parser.add_argument("--render",action="store_true")
    parser.add_argument("--first",type=int,default=0)
    parser.add_argument("--last",type=int,default=FRAMES-1)
    parser.add_argument("--prefix",default="opera-visual-")
    opt = parser.parse_args(sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else [])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    random.seed(1858)
    scene = bpy.context.scene
    configuration(scene,opt.scale,opt.samples)
    moves = events()
    board_set()
    pieces = piece_set()
    captures = animate(pieces,moves)
    markers(moves)
    camera(scene)
    lighting(scene)
    import json
    (ROOT/"capture_taps.json").write_text(json.dumps(captures)+"\n")
    if opt.save:
        scene.frame_set(0)
        bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/"Opera Game.blend"),compress=True)
    if opt.stills:
        output = ROOT/"stills"
        output.mkdir(exist_ok=True)
        for frame in map(int,opt.stills.split(",")):
            scene.frame_set(frame)
            scene.render.filepath = str(output/f"look-{frame:03}.png")
            bpy.ops.render.render(write_still=True)
    if opt.render:
        render = scene.render
        render.image_settings.file_format = "FFMPEG"
        render.ffmpeg.format = "MPEG4"
        render.ffmpeg.codec = "H264"
        render.ffmpeg.constant_rate_factor = "HIGH"
        render.ffmpeg.ffmpeg_preset = "GOOD"
        render.ffmpeg.gopsize = 30
        scene.frame_start, scene.frame_end = opt.first, opt.last
        render.filepath = str(ROOT/opt.prefix)
        bpy.ops.render.render(animation=True)


if __name__ == "__main__":
    main()
