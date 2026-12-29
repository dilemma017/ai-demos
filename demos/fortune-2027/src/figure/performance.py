"""Acting beats at 30Hz. Shoulder before elbow, gaze before head, blink at the turn."""
def moveBody(f):
    travel,dy,bend,yaw,roll=pathAt(f,[
        (0,0,0,0,0,0),(7,3,-2,-1,.6,-.2),(20,-8,6,6,-5,2.1),(38,-17,13,11,-9,4.2),
        (45,-17,14,11.8,-9,4.6),(59,-12,5,6,-5,2),(84,-1,-5,-1,2,-1.7),
        (119,-5,0,4,-3,1.3),(143,-3,-5,2,-1,.4),(168,-8,-12,7,-4,2.1),
        (205,-10,-10,6,-6,2.7),(233,3,1,-1,1,-1.4),(265,-4,4,4,-4,2.4),
        (288,-15,14,11,-8,4.5),(297,-14,12,10,-8,4.0),(320,0,1,1,-1,.5),
        (342,4,-4,-1.6,2,-1.5),(360,0,0,0,0,0)])
    # Forward lean rotates the upper body about the waist. Eyes travel first.
    place(spine,waist+V((travel-45,-dy,0)),rot(bend,yaw,roll))
    pitch,turn,tilt=pathAt(f,[
        (0,1,1,-6),(5,-1,.5,-5),(17,7,-12,-9),(33,16,-18,-13),
        (46,18,-15,-12),(56,12,-11,-7),(74,7,-7,-4),(90,9,-12,0),
        (108,11,-14,2),(121,6,-10,3),(135,0,3,-1),(147,-2,2,-5),(162,2,4,-9),
        (177,1,3,-11),(184,6,2,-12),(194,.4,3,-12),(212,0,2,-7),
        (229,-4,1,-3),(245,6,-13,-5),(270,13,-16,-11),
        (285,18,-17,-14),(298,17,-16,-12),(307,9,-14,-7),(316,2,-6,-2),
        (329,0,3,2),(343,-2,2,-2),(360,1,1,-6)])
    q=rot(pitch-bend*.42,turn-yaw*.52,tilt-roll*.6)
    place(cranium,joint-waist+V((19,0,0)),q)
    worldq=spine.rotation_quaternion@q
    for side,ear in earrings:
        sway=2.8*sin(f*tau/47)+2.4*sin(f*tau/32)
        sway*=ease(f/14)*(1-ease((f-335)/25))
        ear.rotation_quaternion=worldq.inverted()@rot(sway*.48,-side*20+turn*.28+sway,sway+tilt*.23+side*2.7)
    return dict(pitch=round(pitch,2),turn=round(turn,2),tilt=round(tilt,2))
def act(f):
    stats=moveBody(f)
    if 'setEyes' in globals():setEyes(f)
    expression(f)
    return stats
