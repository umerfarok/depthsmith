# depthsmith shape: how made things are made, for a build script (model.py hands them over). Metres, like everything there: write
# mm = 0.001 at the top of the script and multiply.
#
#   turned('knob', [(0.0, 0), (0.011, 0.002), (0.012, 0.01), (0.004, 0.016)], brass)   off a lathe: (radius, height) from end to end
#   cut('plate', [rounded(corners, 0.003), ring(0.004)], 0.002, steel)                  out of sheet: the outline, then its holes
#   cut('grip', [flowing(points)], 0.013, black, bevel=0.003)                           flowing: no corners at all, a smooth line through every point
#   loft('case', [ring(0.05, 4, z=0), ring(0.03, 4, z=0.2)], ash)                       a skin over outlines, one above the other
#   bent('handle', [(0, 0, 0), (0, 0.03, 0.02), (0, 0.03, 0.08)], 0.004, steel)         wire, pipe, cable: a round section along points
#   wheel('second', 0.02, teeth=60, thick=0.0015, mat=brass)                            a gear: rounded teeth, a rim, spokes, a hub
#   screw('a', (0.01, 0, 0.05), 'z', steel)                                             a slotted head, turned to an angle of its own
#   coil('spring', 0.004, 0.02, turns=9, wide=0.006, thick=0.0004, mat=blued)           a flat spring, wound tight in the middle
#   carved(cup, inside, hole)                                                           what the others fill is taken out of the first
#   poured('tea', cup, inside, 0.07, liquid(...))                                       fills the cup carved(cup, inside, keep=True) left, up to that height
#   label('front', 0.06, 0.04, printed(...), r=0.035, at=(0, 0, 0.05))                  paper on a round thing of that radius; flat without r
#   sheet('cover', place, 0.12, 0.12, cloth(..., flat=True))                            whatever is flat and bends: place(x, y) gives the point in space
#   hang(sheet(...), held, onto=[rail])                                                 lets a sheet() of cloth fall: held where held(x, y) gives a point
#   joined('unit', plate, wheel_a, wheel_b)                                             several parts become one
#
# axis: the way a turned or cut thing points, 'x', 'y' or 'z'. An outline's (a, b) lies as (x, y) for 'z', (y, z) for 'x' and (z, x)
# for 'y'. at: where it stands. Every one gives the object, and names it.
import hashlib, math, os, time
import bpy, bmesh
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

finish = kept = None  # model.py lends its own, and the folder for what takes long to work out
AXES = {'z': Matrix(), 'x': Matrix(((0, 0, 1, 0), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1))), 'y': Matrix(((0, 1, 0, 0), (0, 0, 1, 0), (1, 0, 0, 0), (0, 0, 0, 1)))}

def ring(r, n=48, at=(0, 0), start=0.0, z=None):
    points = [(at[0] + r * math.cos(start + 2 * math.pi * k / n), at[1] + r * math.sin(start + 2 * math.pi * k / n)) for k in range(n)]
    return points if z is None else [(*p, z) for p in points]

def rounded(corners, r, steps=6):
    out = []
    for i, p in enumerate(corners):
        p, before, after = Vector(p), Vector(corners[i - 1]), Vector(corners[(i + 1) % len(corners)])
        # Two corners share the side between them: neither takes half of a short one, or the outline would run back over itself.
        near = min(r, (before - p).length * 0.49, (after - p).length * 0.49)
        a, b = p + (before - p).normalized() * near, p + (after - p).normalized() * near
        out += [tuple(a.lerp(p, t).lerp(p.lerp(b, t), t)) for t in (k / steps for k in range(steps + 1))]
    return out

def flowing(points, steps=8):
    # Catmull-Rom, timed by the root of each distance: a short span between two long ones does not make it swing out or loop.
    p, out = [Vector(q) for q in points], []
    for i in range(len(p)):
        a, b, c, d = p[i - 1], p[i], p[(i + 1) % len(p)], p[(i + 2) % len(p)]
        ta, tb = -math.sqrt((b - a).length), 0.0
        tc = math.sqrt((c - b).length)
        td = tc + math.sqrt((d - c).length)
        for t in (tc * k / steps for k in range(steps)):
            ab, bc, cd = a.lerp(b, (t - ta) / (tb - ta)), b.lerp(c, t / tc), c.lerp(d, (t - tc) / (td - tc))
            out.append(tuple(ab.lerp(bc, (t - ta) / (tc - ta)).lerp(bc.lerp(cd, t / td), t / tc)))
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
    if any(len(p) != 3 for o in outlines for p in o): raise SystemExit(f'loft "{name}": every outline needs its height, as in ring(0.05, 4, z=0.2)')
    # One that comes back to where it began is a ring, and has no ends to close.
    faces = [] if outlines[0] == outlines[-1] else [tuple(range(n))[::-1], tuple(range((len(outlines) - 1) * n, len(outlines) * n))]
    faces += [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(outlines) - 1) for k in range(n)]
    return solid(name, [p for o in outlines for p in o], faces, mat, bevel, **how)

def turned(name, profile, mat, axis='z', at=(0, 0, 0), sides=64, bevel=0.0, **how):
    # A point on the axis is a circle of no width: every ring has as many points as the next, and solid() makes them one.
    return loft(name, [ring(r, sides, z=h) for r, h in profile], mat, bevel, axis=axis, at=at, **how)

def room(outlines, want):
    """How round the edges of a sheet can be, up to what is wanted. Its flat face is the outline drawn in by that much: past the
    radius of a corner a side turns round, past half the width of a neck two sides cross, and a spike shoots out of the part."""
    def fits(by):
        starts, ends = [], []
        for k, points in enumerate(outlines):
            p = np.array(points, dtype=float)
            way = np.roll(p, -1, 0) - p
            way /= np.linalg.norm(way, axis=1)[:, None]
            area = (p[:, 0] * np.roll(p[:, 1], -1) - p[:, 1] * np.roll(p[:, 0], -1)).sum()
            inward = np.stack([-way[:, 1], way[:, 0]], 1) * (1 if (area > 0) == (k == 0) else -1)  # a hole grows as the sheet shrinks
            both = np.roll(inward, 1, 0) + inward
            drawn = p + by * 2 * both / np.maximum((both ** 2).sum(1), 1e-12)[:, None]
            if (((np.roll(drawn, -1, 0) - drawn) * way).sum(1) <= 0).any(): return False
            starts.append(drawn); ends.append(np.roll(drawn, -1, 0))
        a, b = np.concatenate(starts), np.concatenate(ends)
        def side(of): return (b[:, None, 0] - a[:, None, 0]) * (of[None, :, 1] - a[:, None, 1]) - (b[:, None, 1] - a[:, None, 1]) * (of[None, :, 0] - a[:, None, 0])
        parted = side(a) * side(b) < 0
        return not (parted & parted.T).any()
    if fits(want): return want
    low, high = 0.0, want
    for _ in range(12):
        half = (low + high) / 2
        low, high = (half, high) if fits(half) else (low, half)
    return low * 0.8

def cut(name, outlines, thick, mat, bevel=None, axis='z', at=(0, 0, 0)):
    outlines = [[p for k, p in enumerate(o) if math.dist(p, o[k - 1]) > 1e-7] for o in outlines]
    if not room(outlines, 1e-9): raise SystemExit(f'cut "{name}": an outline crosses itself, or another one')
    takes = min(room(outlines, min(thick * 0.12, 0.0003) if bevel is None else bevel), thick / 2)
    if bevel and takes < bevel: raise SystemExit(f'cut "{name}": bevel={bevel} is too much for its outline or its thickness. It can take {takes:.2g}')
    bevel = takes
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

# What the tools fill is taken out of the body: the inside of a cup, a mouth, a hole. The tools are used up, or kept for a second body.
def carved(body, *tools, keep=False, angle=35):
    for tool in tools:
        before = len(body.data.vertices), sum(p.area for p in body.data.polygons)
        m = body.modifiers.new('carve', 'BOOLEAN')
        m.object, m.operation, m.solver = tool, 'DIFFERENCE', 'EXACT'
        with bpy.context.temp_override(object=body, active_object=body, selected_editable_objects=[body]):
            bpy.ops.object.modifier_move_to_index(modifier=m.name, index=0)   # before the edges are broken, so the new ones are as well
            bpy.ops.object.modifier_apply(modifier=m.name)
        if not body.data.polygons: raise SystemExit(f'carved "{body.name}": "{tool.name}" took all of it')
        if (len(body.data.vertices), sum(p.area for p in body.data.polygons)) == before: raise SystemExit(f'carved "{body.name}": "{tool.name}" does not touch it')
        if not keep: bpy.data.objects.remove(tool)
    body.data.shade_smooth()
    body.data.set_sharp_from_angle(angle=math.radians(angle))
    return body

# What stands in a vessel, to a height above the ground. Glass and liquid share one surface, not two with a gap or one inside the
# other: the vessel loses its own where it is wet, and the liquid's bends light as the step from the one to the other does.
def poured(name, vessel, inside, level, mat):
    bpy.context.view_layer.update()
    whole = inside.evaluated_get(bpy.context.evaluated_depsgraph_get())
    hollow = bmesh.new(); hollow.from_mesh(whole.to_mesh()); hollow.transform(inside.matrix_world)
    whole.to_mesh_clear()
    wall = BVHTree.FromBMesh(hollow)
    def level_off(b, **how): return bmesh.ops.bisect_plane(b, geom=[*b.verts, *b.edges, *b.faces], plane_co=(0, 0, level), plane_no=(0, 0, 1), **how)['geom_cut']
    rim = [e for e in level_off(hollow, clear_outer=True) if isinstance(e, bmesh.types.BMEdge)]
    if not rim: raise SystemExit(f'poured "{name}": there is no inside at that height')
    surface = bmesh.ops.edgeloop_fill(hollow, edges=rim)['faces']
    hollow.faces.index_update()
    top = {f.index for f in surface}
    data = bpy.data.meshes.new(name); hollow.to_mesh(data); hollow.free()
    data.attributes.new('air', 'FLOAT', 'FACE').data.foreach_set('value', [float(f.index in top) for f in data.polygons])
    glass = bmesh.new(); glass.from_mesh(vessel.data); glass.transform(vessel.matrix_world)
    level_off(glass)
    wet = [f for f in glass.faces if f.calc_center_median().z < level and wall.find_nearest(f.calc_center_median())[3] < 1e-5]
    if not wet: raise SystemExit(f'poured "{name}": "{vessel.name}" is not hollow there. First carved({vessel.name}, inside, keep=True)')
    bmesh.ops.delete(glass, geom=wet, context='FACES')
    glass.transform(vessel.matrix_world.inverted()); glass.to_mesh(vessel.data); glass.free()
    bpy.data.objects.remove(inside)
    o = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(o)
    return finish(o, mat)

# It keeps its flat measure, in metres from its lower left corner, as coordinates: a print or a weave follows every bend.
def sheet(name, place, wide, high, mat, thick=0.0, steps=(120, 60)):
    n, rows = steps[0] + 1, steps[1] + 1
    flat = [(i / steps[0] * wide, j / steps[1] * high) for j in range(rows) for i in range(n)]
    data = bpy.data.meshes.new(name)
    data.from_pydata([tuple(place(x - wide / 2, y - high / 2)) for x, y in flat], [], [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(rows - 1) for i in range(n - 1)])
    layer = data.uv_layers.new(name='flat')
    for loop in data.loops: layer.data[loop.index].uv = flat[loop.vertex_index]
    o = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(o)
    if thick:
        m = o.modifiers.new('thick', 'SOLIDIFY')
        m.thickness, m.offset = thick, 1
    finish(o, mat, angle=180)
    if thick:
        # Paper bends, and its edge does not: smoothed over the edge, a flat card shines like a bent sheet of metal.
        sides = {}
        for f in data.polygons:
            for key in f.edge_keys: sides[key] = sides.get(key, 0) + 1
        for e in data.edges: e.use_edge_sharp = sides[e.key] == 1
    return o

# held(x, y) is asked for every point of the sheet, measured from its middle as place() is: the point it is held at, or None where it
# falls free. The held ones move there while the rest falls, so cloth gathered on a hook or a rail makes its own folds. onto: what it
# falls over or lies against. stiff: 0.3 for silk, 1 for cotton, 4 for canvas. About a minute, once: the build script runs again for
# every picture, and finds the cloth as it hung as long as nothing about it has changed.
def hang(o, held=None, onto=(), stiff=1.0, frames=150):
    data, scene = o.data, bpy.context.scene
    n = len(data.vertices)
    start, flat = np.empty(n * 3, 'f'), np.empty((n, 2))
    data.vertices.foreach_get('co', start)
    for loop in data.loops: flat[loop.vertex_index] = data.uv_layers['flat'].data[loop.index].uv
    flat -= flat.max(axis=0) / 2
    pins = {i: tuple(p) for i, p in ((i, held(*flat[i])) for i in range(n)) if p is not None} if held else {}
    if not pins and not onto: raise SystemExit(f'hang {o.name}: nothing holds it. Give held, or something to fall onto')
    bpy.context.view_layer.update()
    seen = hashlib.sha1(start.round(5).tobytes() + repr((sorted((i, *(round(c, 5) for c in p)) for i, p in pins.items()), stiff, frames)).encode())
    # A wire is a curve, and a part may still carry its bevel: the cloth falls onto the finished shape of each.
    under = []
    for thing in onto:
        body = thing.evaluated_get(bpy.context.evaluated_depsgraph_get())
        under.append(bpy.data.meshes.new_from_object(body))
        under[-1].transform(body.matrix_world)
        seen.update(np.array([tuple(v.co) for v in under[-1].vertices], 'f').round(5).tobytes())
    path = os.path.join(kept, f'{o.name}-{seen.hexdigest()[:12]}.npy')
    if not os.path.exists(path):
        began, was = time.time(), scene.frame_current
        soft = bpy.data.objects.new('falling', data.copy())
        scene.collection.objects.link(soft)
        soft.vertex_groups.new(name='held').add(list(pins), 1.0, 'REPLACE')
        if pins:
            soft.shape_key_add(name='flat')
            there = soft.shape_key_add(name='held')
            for i, p in pins.items(): there.data[i].co = p
            for value, frame in ((0, 1), (1, frames // 4)): there.value = value; there.keyframe_insert('value', frame=frame)
        stops = [bpy.data.objects.new('stop', mesh) for mesh in under]
        for stop in stops:
            scene.collection.objects.link(stop)
            stop.modifiers.new('stop', 'COLLISION')
            stop.collision.thickness_outer, stop.collision.cloth_friction = 0.003, 60
        m = soft.modifiers.new('cloth', 'CLOTH')
        s, c = m.settings, m.collision_settings
        s.quality, s.mass, s.air_damping = 8, 0.3, 1.5
        if pins: s.vertex_group_mass = 'held'
        s.tension_stiffness = s.compression_stiffness = 20; s.shear_stiffness = 8; s.bending_stiffness = 1.5 * stiff
        s.tension_damping = s.compression_damping = 10; s.bending_damping = 1.0
        c.collision_quality, c.distance_min, c.use_self_collision, c.self_distance_min = 4, 0.003, True, 0.003
        m.point_cache.frame_start, m.point_cache.frame_end = 1, frames
        for frame in range(1, frames + 1): scene.frame_set(frame)
        body = soft.evaluated_get(bpy.context.evaluated_depsgraph_get())
        fallen = np.empty(n * 3, 'f')
        body.to_mesh().vertices.foreach_get('co', fallen)
        body.to_mesh_clear()
        for gone in (soft, *stops): bpy.data.objects.remove(gone)
        scene.frame_set(was)
        os.makedirs(kept, exist_ok=True)
        np.save(path, fallen)
        print(f'| hang      {o.name}: fell in {time.time() - began:.0f} s, kept for the next picture', flush=True)
    data.vertices.foreach_set('co', np.load(path))
    data.update()
    return o

# Stuck on by hand: tilt, in degrees, a hair out of true. Its front toward -y, like the front of everything.
def label(name, wide, high, mat, r=None, at=(0, 0, 0), thick=0.00012, tilt=0.4, live=False):
    """live: the page prints on it (blocks/print.js), so it stays blank here: paper in white, a screen in black glass. It is straight then."""
    if live: tilt = 0
    c, s, off = math.cos(math.radians(tilt)), math.sin(math.radians(tilt)), 0.00003
    def place(x, y):
        x, y = x * c - y * s, y * c + x * s
        p = ((r + off) * math.sin(x / r), -(r + off) * math.cos(x / r), y) if r else (x, -off, y)
        return Vector(p) + Vector(at)
    o = sheet(name, place, wide, high, mat, thick, steps=(max(8, round(wide / r * 14)) if r else 1, 1))  # as many as the bend needs
    if live:
        # Its own origin in its middle, so that the page finds it from there wherever it is moved.
        for v in o.data.vertices: v.co -= Vector(at)
        o.location = at
        o['print'], o['r'], o['wide'], o['high'] = name, r or 0.0, wide, high
    return o

def joined(name, *things):
    bpy.ops.object.select_all(action='DESELECT')
    for o in things: o.select_set(True)
    bpy.context.view_layer.objects.active = things[0]
    # Only meshes join, and wire is a curve; a copy shares its mesh with the first; and a mirrored part would come in inside out.
    bpy.ops.object.make_single_user(object=True, obdata=True)
    bpy.ops.object.convert(target='MESH')
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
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
    if spokes and (out <= inn or spokes * r * 0.05 / inn >= math.pi): raise SystemExit(f'wheel "{name}": no room for {spokes} spokes between its hub and its rim. Fewer of them, a smaller hub, or spokes=0')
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

ALL = {f.__name__: f for f in (ring, rounded, flowing, solid, loft, turned, cut, bent, carved, poured, sheet, hang, label, joined, wheel, screw, coil)}
