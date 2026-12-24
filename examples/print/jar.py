# A jar with a blank label, and a phone beside it whose screen is black glass. The page prints on both: see print.html.
mm = 0.001
jar = loft('jar', [ring(r * mm, 96, z=z * mm) for r, z in ((26, 0.8), (30, 0), (33, 1.2), (34, 4), (34, 62), (33, 67), (29, 71), (28, 73), (28, 84), (27, 85), (24, 85))], glass('glass', color=(0.985, 1, 0.99, 1)))
inside = loft('inside', [ring(r * mm, 96, z=z * mm) for r, z in ((25, 5), (29, 4.4), (31.4, 7), (31.4, 62), (30.4, 66.4), (26.4, 70.6), (25.4, 73), (25.4, 90))], None)
carved(jar, inside)
turned('lid', [(0, 88 * mm), (30 * mm, 88 * mm), (30 * mm, 74 * mm), (28.6 * mm, 74 * mm), (28.6 * mm, 86.6 * mm), (0, 86.6 * mm)], lathed('tin', linear('#c9b27c')), bevel=0.5 * mm)
label('tag', 96 * mm, 44 * mm, cast('paper', linear('#f7f5ef'), grain=0.0004, roughness=0.65, coat=0), r=34.05 * mm, at=(0, 0, 34 * mm), live=True)
body = cut('phone', [rounded([(-75 * mm, -36 * mm), (75 * mm, -36 * mm), (75 * mm, 36 * mm), (-75 * mm, 36 * mm)], 10 * mm)], 8 * mm, cast('case', linear('#22262b'), roughness=0.35), bevel=1.2 * mm, axis='y')
pane_ = label('screen', 67 * mm, 145 * mm, material('black glass', linear('#050608'), roughness=0.04, coat=1), at=(0, -4.2 * mm, 0), live=True)
pane_.parent = body
body.location, body.rotation_euler = (86 * mm, 22 * mm, 74 * mm), (math.radians(-9), 0, math.radians(-16))

def light(hour):
    sky(role('paper'), 0.7, seen=role('paper'))
    for k in (0, 1): pane((-0.42 + 0.1 * k, -0.34 - 0.1 * k, 0.18), (0, 0, 0.05), 0.08, 0.4, bright=4.5)
    pane((0.5, -0.2, 0.12), (0, 0, 0.05), 0.1, 0.4, bright=2)
    lamp('area', (-0.2, -0.2, 0.7), (0, 0, 0.04), power=4, size=0.3)
def shot(p):
    e = p * p * (3 - 2 * p)
    bpy.data.objects['tag'].rotation_euler.z = math.radians(-46 + 60 * e)
    camera((-0.12 + 0.2 * e, -0.62 + 0.1 * e, 0.16 - 0.04 * e), (0.045, 0, 0.066), lens=70)
