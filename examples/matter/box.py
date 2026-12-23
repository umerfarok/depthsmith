# A keepsake box: three matters, a lid that opens, and a camera of its own. model.mjs --skin makes the live one, --film the other.
ash, ash_across = (worn(wood(f'ash-{a}', linear('#d9b688'), along=a, line=0.006), edge=0.3) for a in 'xy')  # a board's grain runs its length
brass = lathed('brass', linear('#e6cd92'))
paint = worn(cast('paint', role('object')), edge=0.6)
felt = cloth('felt', role('action'), uneven=0, sheen=0.25)

def box(name, at, size, mat, bevel=0.002):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at)
    o = bpy.context.object
    o.name, o.scale = name, size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(o, mat, bevel=bevel)

# Four sides and a floor, dovetails left to the grain; the lid turns about its back edge.
for x in (-0.095, 0.095): box('side', (x, 0, 0.05), (0.01, 0.13, 0.1), ash_across)
for y in (-0.06, 0.06): box('front' if y < 0 else 'back', (0, y, 0.05), (0.18, 0.01, 0.1), ash)
box('floor', (0, 0, 0.012), (0.18, 0.11, 0.008), felt, 0.001)
box('band', (0, 0, 0.012), (0.206, 0.136, 0.016), paint)
hinge = bpy.data.objects.new('lid', None)
hinge.location = (0, 0.07, 0.102)
bpy.context.scene.collection.objects.link(hinge)
top = box('top', (0, 0, 0.112), (0.21, 0.14, 0.018), ash, 0.003)
bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=20, radius=0.012, location=(0, 0, 0.138)); knob = finish(bpy.context.object, brass); knob.name = 'knob'; knob['close'] = 2
bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.0055, depth=0.008, location=(0, 0, 0.125)); neck = finish(bpy.context.object, brass, bevel=0.0006); neck.name = 'neck'
for o in (top, knob, neck):
    o.parent, o.matrix_parent_inverse = hinge, hinge.matrix_basis.inverted()

# The lid opens on the page, so its inside is taken open.
def apart():
    hinge.location.z += 0.5

def light(hour):
    sky(role('paper'), 0.5, seen=role('paper'))
    lamp('area', (-0.5, -0.25, 0.55), (0, 0, 0.05), power=5, color=(1, 0.94, 0.86, 1), size=0.25)
    lamp('area', (0.6, 0.45, 0.35), (0, 0, 0.08), power=1.8, size=0.08)

# From the knob to what is inside.
def shot(p):
    ease = p * p * (3 - 2 * p)
    hinge.rotation_euler.x = math.radians(-70 * max(0, (ease - 0.35) / 0.65))
    camera((-0.1 + 0.2 * ease, -0.27 - 0.2 * ease, 0.2 + 0.18 * ease), (0, 0.01 * ease, 0.132 - 0.05 * ease), lens=52, sharp=0.03 + 0.15 * ease)
