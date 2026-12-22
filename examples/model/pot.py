# An eight-sided stovetop coffee pot, part by part: what a build script looks like when the thing has to hold up close.
# Measured from photographs with a ruler in them: 200 mm high with its lid, 102 across the flats at the foot.
mm = 0.001
metal = worn(brushed('metal', linear('#c2c4c7'), along='z', mark=0.00005, roughness=0.15, spread=0.05), edge=0.15, dirt=0.5)
round_metal = lathed('round-metal', linear('#c2c4c7'), roughness=0.15, spread=0.05)
grip = cast('grip', linear('#1a1614'), roughness=0.34, coat=0.3)
brass = lathed('brass', linear('#e6cd92'), axis='x')                 # its rings run about the way it points
rubber = material('rubber', linear('#2a2522'), roughness=0.85)
def eight(r, z): return ring(r * mm / math.cos(math.pi / 8), 8, start=math.pi / 8, z=z * mm)

# The boiler flares to its foot; the collar is round, because it screws; the jug opens upward.
loft('boiler', [eight(46, 0), eight(50, 1.5), eight(51, 5), eight(43, 60), eight(40.5, 70), eight(39, 72)], metal, bevel=2.2*mm, angle=20)
turned('collar', [(r*mm, z*mm) for r, z in ((38, 71), (41, 71.6), (42, 73), (42, 78), (41, 79.4), (38, 80))], round_metal, sides=96, bevel=0.4*mm)
turned('seal', [(r*mm, z*mm) for r, z in ((37, 79.6), (39.4, 79.8), (39.4, 81.6), (37, 81.8))], rubber, sides=96)
jug = loft('jug', [eight(37, 81.4), eight(40, 83), eight(41, 87), eight(50.5, 156), eight(51.5, 161)], metal, bevel=1.1*mm, angle=20)
carved(jug, loft('inside', [eight(36, 88), eight(38, 90), eight(47.6, 156), eight(48.6, 163)], metal), angle=20)
turned('pipe', [(r*mm, z*mm) for r, z in ((12, 87), (11, 90), (7.4, 95), (6.6, 136), (6.2, 137), (4.8, 137), (4.6, 135), (4.6, 100), (0, 100))], round_metal, sides=48)

# The lip: outlines of a beak, one above the other, drawn forward as they rise. A smaller one, begun further in, hollows it and
# opens the wall of the jug behind it. It only just enters the wall and ends a hair lower: two faces in one place come out black.
def beak(name, k, up, inward=0):
    rows = []
    for z, wide, out in ((108, 1.5, 0.3), (122, 8, 3.1), (138, 14, 11), (152, 18, 21), (160.6 + up, 19, 29)):
        w, d, back = wide * k * mm, (out - (1 - k) * 9 + inward) * mm, -(41 + (z - 87) * 0.138 - 0.6 - inward) * mm
        rows.append([(w * math.sin(a), back - max(d, 0.2 * mm) * math.cos(a) ** 1.4, z * mm) for a in (math.pi * (t / 28 - 0.5) for t in range(29))])
    return loft(name, rows, metal, angle=50)
lip, mouth = beak('lip', 1.0, 0), beak('mouth', 0.86, 3, inward=5)
carved(lip, mouth, keep=True, angle=50)
carved(jug, mouth, angle=20)
finish(lip, bevel=0.5*mm, angle=50)

# The lid turns about a pin at the back, on two ears of the jug.
lid = loft('lid', [eight(52.4, 161.8), eight(53, 162.6), eight(53, 164.4), eight(50, 166), eight(30, 174), eight(12, 178), eight(9, 178.4)], metal, bevel=0.8*mm, angle=18)
carved(lid, loft('under', [eight(49.6, 160), eight(49.6, 163.6), eight(29, 171.6), eight(11, 175.6)], metal), angle=18)
for x in (-9, 9): cut(f'ear{x}', [rounded([(48*mm, 154*mm), (61*mm, 154*mm), (61*mm, 167*mm), (48*mm, 167*mm)], 4*mm)], 2.4*mm, metal, axis='x', at=(x*mm, 0, 0))
tongue = cut('tongue', [rounded([(46*mm, 163*mm), (60.5*mm, 160*mm), (60.5*mm, 167*mm), (46*mm, 166.6*mm)], 1.6*mm)], 14*mm, metal, axis='x')
turned('pin', [(0, -13*mm), (1.9*mm, -12.6*mm), (1.9*mm, 12.6*mm), (0, 13*mm)], round_metal, axis='x', at=(0, 57*mm, 163*mm), sides=32)
ferrule = turned('ferrule', [(r*mm, z*mm) for r, z in ((8, 178), (8.4, 179), (6.4, 181), (6.2, 183))], round_metal, sides=48)
knob = loft('knob', [ring(r*mm, 8, start=math.pi/8, z=z*mm) for r, z in ((7, 183), (8, 184), (11.6, 198), (11.4, 200.5), (9.5, 202))], grip, bevel=1.4*mm, angle=20)

# What opens hangs in a hinge, which the page turns: pot.parts.hinge.rotation.x. Its inside is taken open.
hinge = bpy.data.objects.new('hinge', None)
hinge.location = (0, 57*mm, 163*mm)
bpy.context.scene.collection.objects.link(hinge)
bpy.context.view_layer.update()
for o in (lid, tongue, ferrule, knob): o.parent, o.matrix_parent_inverse = hinge, hinge.matrix_world.inverted()
def apart(): hinge.location.z += 0.3

# The handle is a moulding, so its outline flows; it is held by a strap and a screw.
shape = [(47, 157), (64, 161), (82, 158), (94, 147), (98, 127), (95, 104), (88, 86), (82, 84), (81, 92), (85, 108), (86, 126), (82, 140), (72, 147), (58, 147), (47, 146)]
cut('handle', [flowing([(y*mm, z*mm) for y, z in shape])], 13*mm, grip, bevel=1.2*mm, axis='x')
cut('strap', [rounded([(43*mm, 145*mm), (56*mm, 145.4*mm), (56*mm, 159*mm), (47*mm, 159.6*mm)], 2*mm)], 15.4*mm, metal, axis='x')
screw('screw', (7.7*mm, 52*mm, 152*mm), 'x', round_metal, r=2.6*mm, long=4*mm)

# The safety valve: a hexagon, a stem, a hole.
turned('nut', [(6.4*mm, 0), (6.4*mm, 3.6*mm)], brass, axis='x', at=(44.6*mm, 0, 40*mm), sides=6, bevel=0.5*mm)
turned('valve', [(r*mm, z*mm) for r, z in ((3.6, 0), (3.6, 7), (3, 7.6), (1.2, 7.6), (1.1, 6))], brass, axis='x', at=(44.6*mm, 0, 40*mm), sides=40, bevel=0.2*mm)
