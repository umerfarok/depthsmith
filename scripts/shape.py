# depthsmith shape: how made things are made, for a build script (model.py hands them over). Metres, like everything there: write
# mm = 0.001 at the top of the script and multiply.
#
#   turned('knob', [(0.0, 0), (0.011, 0.002), (0.012, 0.01), (0.004, 0.016)], brass)   off a lathe: (radius, height) from end to end
#   cut('plate', [rounded(corners, 0.003), ring(0.004)], 0.002, steel)                  out of sheet: the outline, then its holes
#   loft('case', [ring(0.05, 4, z=0), ring(0.03, 4, z=0.2)], ash)                       a skin over outlines, one above the other
#   bent('handle', [(0, 0, 0), (0, 0.03, 0.02), (0, 0.03, 0.08)], 0.004, steel)         wire, pipe, cable: a round section along points
#   wheel('second', 0.02, teeth=60, thick=0.0015, mat=brass)                            a gear: rounded teeth, a rim, spokes, a hub
#   screw('a', (0.01, 0, 0.05), 'z', steel)                                             a slotted head, turned to an angle of its own
#   coil('spring', 0.004, 0.02, turns=9, wide=0.006, thick=0.0004, mat=blued)           a flat spring, wound tight in the middle
#   joined('unit', plate, wheel_a, wheel_b)                                             several parts become one
#
# axis: the way a turned or cut thing points, 'x', 'y' or 'z'. at: where it stands. Every one gives the object, and names it.
import math
import bpy, bmesh
from mathutils import Matrix, Vector

finish = None  # model.py lends its own
AXES = {'z': Matrix(), 'x': Matrix(((0, 0, 1, 0), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1))), 'y': Matrix(((0, 1, 0, 0), (0, 0, 1, 0), (1, 0, 0, 0), (0, 0, 0, 1)))}

def ring(r, n=48, at=(0, 0), start=0.0, z=None):
    points = [(at[0] + r * math.cos(start + 2 * math.pi * k / n), at[1] + r * math.sin(start + 2 * math.pi * k / n)) for k in range(n)]
    return points if z is None else [(*p, z) for p in points]

def rounded(corners, r, steps=6):
    out = []
    for i, p in enumerate(corners):
        p, before, after = Vector(p), Vector(corners[i - 1]), Vector(corners[(i + 1) % len(corners)])
        a, b = p + (before - p).normalized() * r, p + (after - p).normalized() * r
        out += [tuple(a.lerp(p, t).lerp(p.lerp(b, t), t)) for t in (k / steps for k in range(steps + 1))]
    return out

def solid(name, verts, faces, mat, bevel=0.0, axis='z', at=(0, 0, 0), **how):
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts, [], faces)
    data.validate()
    b = bmesh.new(); b.from_mesh(data)
    bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-7)
    bmesh.ops.recalc_face_normals(b, faces=b.faces)
    b.to_mesh(data); b.free()
    data.transform(AXES[axis])
    o = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(o)
    o.location = at
    return finish(o, mat, bevel=bevel, **how)

def loft(name, outlines, mat, bevel=0.0, **how):
    n = len(outlines[0])
    if any(len(o) != n for o in outlines): raise SystemExit(f'loft "{name}": every outline needs the same number of points')
    faces = [tuple(range(n))[::-1], tuple(range((len(outlines) - 1) * n, len(outlines) * n))]
    faces += [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(outlines) - 1) for k in range(n)]
    return solid(name, [p for o in outlines for p in o], faces, mat, bevel, **how)

def turned(name, profile, mat, axis='z', at=(0, 0, 0), sides=64, bevel=0.0, **how):
    # A point on the axis is a very small circle: every ring has as many points as the next.
    return loft(name, [ring(max(r, 1e-6), sides, z=h) for r, h in profile], mat, bevel, axis=axis, at=at, **how)

def cut(name, outlines, thick, mat, bevel=None, axis='z', at=(0, 0, 0)):
    bevel = min(thick * 0.12, 0.0003) if bevel is None else bevel
    c = bpy.data.curves.new(name, 'CURVE')
    c.dimensions, c.fill_mode, c.extrude, c.bevel_depth, c.offset, c.bevel_resolution = '2D', 'BOTH', thick / 2 - bevel, bevel, -bevel, 1
    for points in outlines:
        s = c.splines.new('POLY')
        s.points.add(len(points) - 1)
        s.use_cyclic_u = True
        for p, (x, y) in zip(s.points, points): p.co = (x, y, 0, 1)
    flat = bpy.data.objects.new(name, c)
    bpy.context.scene.collection.objects.link(flat)
    bpy.context.view_layer.update()
    data = bpy.data.meshes.new_from_object(flat.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(flat)
    data.transform(AXES[axis])
    o = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(o)
    o.location = at
    return finish(o, mat, angle=30)

def bent(name, points, radius, mat, at=(0, 0, 0), smooth=True):
    c = bpy.data.curves.new(name, 'CURVE')
    c.dimensions, c.bevel_depth, c.bevel_resolution, c.resolution_u, c.use_fill_caps = '3D', radius, 5, 10, True
    s = c.splines.new('BEZIER')
    s.bezier_points.add(len(points) - 1)
    for p, co in zip(s.bezier_points, points):
        p.co = co
        p.handle_left_type = p.handle_right_type = 'AUTO' if smooth else 'VECTOR'
    o = bpy.data.objects.new(name, c)
    bpy.context.scene.collection.objects.link(o)
    o.location = at
    return finish(o, mat)

def joined(name, *things):
    bpy.ops.object.select_all(action='DESELECT')
    for o in things:
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
    bpy.context.view_layer.objects.active = things[0]
    bpy.ops.object.join()
    bpy.context.object.name = name
    return bpy.context.object

def wheel(name, r, teeth, thick, mat, axis='z', at=(0, 0, 0), spokes=5, hub=None, rim=None, bore=None):
    hub, rim, bore = hub or r * 0.18, rim or r * 0.13, bore or r * 0.045
    tall = math.pi * r / teeth * 1.1
    edge = []
    for k in range(teeth):
        a, step = 2 * math.pi * k / teeth, 2 * math.pi / teeth
        for f, h in ((-0.27, -1), (-0.25, 0.1), (-0.17, 0.72), (0, 1), (0.17, 0.72), (0.25, 0.1), (0.27, -1)):
            edge.append(((r + h * tall / 2) * math.cos(a + f * step), (r + h * tall / 2) * math.sin(a + f * step)))
    holes, out, inn = [ring(bore, 20)], r - tall / 2 - rim, hub * 1.25
    def arc(rad, a, b, n): return [(rad * math.cos(a + (b - a) * i / n), rad * math.sin(a + (b - a) * i / n)) for i in range(n + 1)]
    for k in range(spokes):
        a, b, foot, tip = 2 * math.pi * k / spokes, 2 * math.pi * (k + 1) / spokes, r * 0.05 / inn, r * 0.032 / out
        holes.append(arc(out, a + tip, b - tip, 18) + arc(inn, b - foot, a + foot, 6))
    plate = cut(name, [edge] + holes, thick, mat, axis=axis)
    collet = turned(f'{name}-hub', [(hub, -thick * 0.9), (hub, thick * 0.9)], mat, axis, bevel=thick * 0.15)
    o = joined(name, plate, collet)
    o.location = at
    return o

def screw(name, at, axis='z', mat=None, r=0.002, high=None, long=0.005):
    high = high or r * 0.7
    head = turned(name, [(r * 0.86, 0), (r, high * 0.12), (r, high * 0.82), (r * 0.88, high)], mat, axis, at, sides=32)
    bpy.ops.mesh.primitive_cube_add(size=1)
    knife = bpy.context.object
    knife.scale = AXES[axis].to_3x3() @ Vector((r * 3, r * 0.26, high * 0.9))
    knife.scale = [abs(v) for v in knife.scale]
    way = AXES[axis].to_3x3() @ Vector((0, 0, 1))
    knife.location = Vector(at) + way * high
    knife.rotation_mode, knife.rotation_axis_angle = 'AXIS_ANGLE', (math.radians(sum(map(ord, name)) * 37 % 180), *way)
    b = head.modifiers.new('slot', 'BOOLEAN')
    b.object, b.operation, b.solver = knife, 'DIFFERENCE', 'EXACT'
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action='DESELECT')
    head.select_set(True)
    bpy.context.view_layer.objects.active = head
    bpy.ops.object.modifier_apply(modifier='slot')
    bpy.data.objects.remove(knife)
    finish(head, mat, bevel=r * 0.04, angle=40, segments=1)
    steps = [(r * 0.24, -long), (r * 0.44, -long * 0.92)]
    for k in range(max(1, int(long * 0.8 / (r * 0.27)))): steps += [(r * 0.53, -long * 0.9 + k * r * 0.27), (r * 0.41, -long * 0.9 + (k + 0.5) * r * 0.27)]
    return joined(name, head, turned(f'{name}-shank', steps + [(r * 0.48, r * 0.01)], mat, axis, at, sides=20))

def coil(name, inner, outer, turns, wide, thick, mat, axis='z', at=(0, 0, 0), wound=1.0):
    # wound: 1 is a spring at rest, open all the way out; toward 3 its turns crowd to the middle, as when the key has been turned.
    n = int(turns * 72)
    line = [((inner + (outer - inner) * (k / n) ** wound), 2 * math.pi * turns * k / n) for k in range(n + 1)]
    verts, faces = [], []
    for r, a in line:
        for d, h in ((-thick / 2, -wide / 2), (thick / 2, -wide / 2), (thick / 2, wide / 2), (-thick / 2, wide / 2)): verts.append(((r + d) * math.cos(a), (r + d) * math.sin(a), h))
    for i in range(n): faces += [(i * 4 + k, i * 4 + (k + 1) % 4, i * 4 + 4 + (k + 1) % 4, i * 4 + 4 + k) for k in range(4)]
    faces += [(3, 2, 1, 0), (n * 4, n * 4 + 1, n * 4 + 2, n * 4 + 3)]
    return solid(name, verts, faces, mat, axis=axis, at=at, angle=40)

ALL = {f.__name__: f for f in (ring, rounded, solid, loft, turned, cut, bent, joined, wheel, screw, coil)}
