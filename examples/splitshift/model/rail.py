# The peg rail by the back door: 28 shifts of the demo week (src/data.js), one apron each, on seven stretches of rail.
import os, sys, random
import bmesh
import numpy as np
from mathutils import Matrix, noise
import matter
HERE = os.path.dirname(os.path.abspath(__file__))
D = bpy.data
link = bpy.context.scene.collection.objects.link

# ---------- the week, as src/data.js has it
DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']
WEEK = [
  [('Joe', 'kitchen'), ('Callum', 'floor')],
  [('Amara', 'kitchen'), ('Priya', 'floor')],
  [('Amara', 'kitchen'), ('Priya', 'floor'), ('Nell', 'floor')],
  [('Amara', 'kitchen'), ('Callum', 'floor'), ('Nell', 'floor'), ('Tomasz', 'bar')],
  [('Amara', 'kitchen'), ('Amara', 'kitchen'), ('Joe', 'kitchen'), ('Priya', 'floor'), ('Priya', 'floor'), ('Nell', 'floor'), ('Tomasz', 'bar')],
  [('Amara', 'kitchen'), ('Amara', 'kitchen'), ('Joe', 'kitchen'), ('Callum', 'floor'), ('Priya', 'floor'), ('Priya', 'floor'), ('Tomasz', 'bar')],
  [('Joe', 'kitchen'), ('Callum', 'floor'), ('Nell', 'floor')]]
STEP, GAP, RAIL = 0.18, 0.15, 1.72
width = 28 * STEP + 6 * GAP
pegs, x = [], -width / 2 + STEP / 2
for d, day in enumerate(WEEK):
    for k, (who, what) in enumerate(day):
        pegs.append(dict(x=x, day=d, who=who, role=what, bare=(d == 5 and who == 'Callum')))
        x += STEP
    x += GAP
BARE = next(p for p in pegs if p['bare'])

# ---------- one apron: cut flat, hung by its neck strap, and left to fall
NX, NY, LONG, WAIST = 42, 54, 0.86, 0.29
def half(v):
    t = min(1, v / WAIST)
    return 0.135 + (0.36 - 0.135) * (t ** 2.2)
def flat(i, j):
    v = j / NY * LONG
    return (i / NX * 2 - 1) * half(v), v
def fallen(seed):
    """The cloth, as it hangs: solved once and kept beside the script."""
    path = os.path.join(HERE, f'fall-{seed}.npy')
    if os.path.exists(path): return np.load(path)
    rnd = random.Random(seed * 7 + 1)
    scene = bpy.context.scene
    verts = []
    for j in range(NY + 1):
        for i in range(NX + 1):
            x, v = flat(i, j)
            verts.append((x, -0.05 - 0.02 * math.cos(x / 0.27 * math.pi) * max(0, 1 - v / 0.3) + 0.012 * noise.noise((x * 5 + seed * 9, v * 4, seed * 3.3)), -v))   # the bib leans out in its middle, so it folds one way
    faces = [(j * (NX + 1) + i, j * (NX + 1) + i + 1, (j + 1) * (NX + 1) + i + 1, (j + 1) * (NX + 1) + i) for j in range(NY) for i in range(NX)]
    me = D.meshes.new('cut'); me.from_pydata(verts, [], faces)
    o = D.objects.new('cut', me); link(o)
    pin = o.vertex_groups.new(name='pin')
    left, right = [0, 1, 2], [NX, NX - 1, NX - 2]
    pin.add(left + right, 1.0, 'REPLACE')
    o.shape_key_add(name='flat')
    key = o.shape_key_add(name='hung')
    turn = math.radians(rnd.uniform(-38, 38)); near = rnd.uniform(0.046, 0.068); lift = rnd.uniform(-0.03, 0.03)
    for side, group in ((-1, left), (1, right)):
        for n, i in enumerate(group):
            r = near + 0.0062 * (2 - n) * 0.5
            key.data[i].co = (side * r * math.cos(turn), -0.05 + side * r * math.sin(turn) * 0.7, lift * side * 0.5)
    key.value = 0; key.keyframe_insert('value', frame=1)
    key.value = 1; key.keyframe_insert('value', frame=36)
    wall_me = D.meshes.new('stop'); wall_me.from_pydata([(-1, 0, -2), (1, 0, -2), (1, 0, 1), (-1, 0, 1), (-1, 0.1, -2), (1, 0.1, -2), (1, 0.1, 1), (-1, 0.1, 1)], [], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)])
    wall = D.objects.new('stop', wall_me); link(wall)
    c = wall.modifiers.new('stop', 'COLLISION'); wall.collision.thickness_outer = 0.004; wall.collision.cloth_friction = 12
    m = o.modifiers.new('cloth', 'CLOTH')
    s = m.settings
    s.quality, s.mass, s.air_damping, s.vertex_group_mass = 7, 0.32, 1.6, 'pin'
    s.tension_stiffness = s.compression_stiffness = 22; s.shear_stiffness = 9; s.bending_stiffness = 7.0
    s.tension_damping = s.compression_damping = 12; s.bending_damping = 2.0
    m.collision_settings.collision_quality = 3; m.collision_settings.distance_min = 0.004
    m.collision_settings.use_self_collision = True; m.collision_settings.self_distance_min = 0.0045
    m.point_cache.frame_start, m.point_cache.frame_end = 1, 150
    for f in range(1, 151): scene.frame_set(f)
    made = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    out = np.empty(len(made.vertices) * 3); made.vertices.foreach_get('co', out)
    out = out.reshape(-1, 3)
    for gone in (o, wall): D.objects.remove(gone)
    scene.frame_set(1)
    np.save(path, out)
    return out

# ---------- twill, with a hem that is sewn: the stitches lie 18 mm in from every edge
def twill(name, color):
    m = cloth(name, color, thread=0.0011, roughness=0.95, flat=True, uneven=0)
    g = matter.Graph(m)
    edge = g.tree.nodes.new('ShaderNodeSeparateXYZ'); g.put(g.add('ShaderNodeUVMap', _set={'uv_map': 'edge'}), edge.inputs[0])
    run = g.tree.nodes.new('ShaderNodeSeparateXYZ'); g.put(g.add('ShaderNodeUVMap', _set={'uv_map': 'flat'}), run.inputs[0])
    near = g.math('MINIMUM', edge.outputs[0], edge.outputs[1])
    line = g.step(g.math('ABSOLUTE', g.math('SUBTRACT', near, 0.018)), 0.0011, 0.0005)
    dash = g.step(g.math('SINE', g.math('MULTIPLY', g.math('ADD', run.outputs[0], run.outputs[1]), 1700.0)), -0.35, -0.05)
    sewn = g.math('MULTIPLY', line, dash)
    was = g.get('Base Color')
    washed = g.step(g.noise(g.place(), 0.16, detail=4), 0.3, 0.75)
    was = g.mix(washed, matter.tint(color, 0.9, 0.02), was) if not hasattr(was, 'links') else g.add('ShaderNodeHueSaturation', Hue=0.5, Saturation=1.0, Value=g.math('MULTIPLY_ADD', washed, 0.12, 0.93), Fac=1.0, Color=was)
    g.set('Base Color', g.mix(g.math('MULTIPLY', sewn, 0.65), was, matter.tint(color, 1.5)))
    at = run.outputs
    def threads(along, across, long, wide):
        drawn = g.add('ShaderNodeCombineXYZ', X=g.math('DIVIDE', along, long), Y=g.math('DIVIDE', across, wide), Z=g.math('MULTIPLY', g.add('ShaderNodeObjectInfo', _out=5), 9.0))
        return g.add('ShaderNodeTexNoise', Vector=drawn, Scale=1.0, Detail=2.5, Roughness=0.6)
    weft, warp = threads(at[0], at[1], 0.055, 0.0021), threads(at[1], at[0], 0.075, 0.0024)
    yarn = g.math('MULTIPLY', g.math('ADD', g.step(weft, 0.28, 0.72), g.step(warp, 0.28, 0.72)), 0.5)
    g.set('Base Color', g.add('ShaderNodeHueSaturation', Hue=0.5, Saturation=g.math('MULTIPLY_ADD', yarn, -0.22, 1.1), Value=g.math('MULTIPLY_ADD', yarn, 0.34, 0.86), Fac=1.0, Color=g.get('Base Color')))
    g.set('Sheen Weight', 0.0); g.set('Roughness', 1.0)
    g.bump(yarn, 0.0011)
    g.bump(g.step(near, 0.0185, 0.0175), 0.0009)      # the cloth is double as far as the stitches
    g.bump(g.math('SUBTRACT', 0.0, line), 0.0006)
    g.bump(g.noise(g.place(), 0.045, detail=3, rough=0.5, bend=1.2), 0.0022)   # washed, and not ironed
    # Pressed in four before it was ever worn: the creases stay.
    fold = g.step(g.math('ABSOLUTE', g.math('SUBTRACT', run.outputs[1], 0.43)), 0.004, 0.0)
    g.bump(fold, 0.0009)
    return m
def paler(c, k): return (*(v + (1 - v) * k for v in c[:3]), 1.0)   # the weave and the shade take their part of a colour
DYE = {'kitchen': paler(role('kitchen'), 0.09), 'floor': matter.tint(role('floor'), 1.18), 'bar': paler(role('bar'), 0.14)}
TWILL = {k: twill(f'twill-{k}', DYE[k]) for k in DYE}
tape = {k: cloth(f'tape-{k}', matter.tint(DYE[k], 0.86), thread=0.0008, flat=True, uneven=0, sheen=0.25) for k in DYE}
nickel = brushed('nickel', linear('#d2d4d6'), along='z')

def patch(name, verts, rows, cols, off, at_edge=True, thick=0.0012):
    """A piece of the cloth, lying on it: the whole of it, its pocket, its name."""
    w = len(cols)
    n_all = normals(verts)
    pts = [verts[j * (NX + 1) + i] + n_all[j * (NX + 1) + i] * off for j in rows for i in cols]
    faces = [(b * w + a, b * w + a + 1, (b + 1) * w + a + 1, (b + 1) * w + a) for b in range(len(rows) - 1) for a in range(w - 1)]
    me = D.meshes.new(name); me.from_pydata([tuple(p) for p in pts], [], faces)
    uv, ed = me.uv_layers.new(name='flat'), me.uv_layers.new(name='edge')
    x0, v1 = flat(cols[0], rows[-1])[0], flat(0, rows[-1])[1]
    for loop in me.loops:
        b, a = divmod(loop.vertex_index, w)
        x, v = flat(cols[a], rows[b])
        l, r, t, d = flat(cols[0], rows[b])[0], flat(cols[-1], rows[b])[0], flat(0, rows[0])[1], v1
        uv.data[loop.index].uv = (x - x0, v1 - v)
        ed.data[loop.index].uv = (min(x - l, r - x), min(v - t, d - v)) if at_edge else (1, 1)
    me.shade_smooth()
    o = D.objects.new(name, me); link(o)
    s = o.modifiers.new('round', 'SUBSURF'); s.levels, s.render_levels = 1, 2
    t = o.modifiers.new('thick', 'SOLIDIFY'); t.thickness, t.offset = thick, 0
    return o
def normals(verts):
    g = verts.reshape(NY + 1, NX + 1, 3)
    du, dv = np.gradient(g, axis=1), np.gradient(g, axis=0)
    n = np.cross(dv, du); n /= np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-9)
    if n[:NY // 3, :, 1].mean() > 0: n = -n
    return n.reshape(-1, 3)
def ribbon(name, line, sides, wide, thick=0.0014):
    """A strap or a tie: a strip along a line, its flat side turned as told."""
    pts, faces, n = [], [], len(line)
    for p, s in zip(line, sides):
        s = Vector(s).normalized() * wide / 2
        pts += [tuple(Vector(p) - s), tuple(Vector(p) + s)]
    faces = [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(n - 1)]
    me = D.meshes.new(name); me.from_pydata(pts, [], faces)
    uv, ed = me.uv_layers.new(name='flat'), me.uv_layers.new(name='edge')
    run = [0.0]
    for a, b in zip(line, line[1:]): run.append(run[-1] + (Vector(b) - Vector(a)).length)
    for loop in me.loops:
        k, side = divmod(loop.vertex_index, 2)
        uv.data[loop.index].uv = (side * wide, run[k]); ed.data[loop.index].uv = (1, 1)
    me.shade_smooth()
    o = D.objects.new(name, me); link(o)
    s = o.modifiers.new('round', 'SUBSURF'); s.levels, s.render_levels = 1, 2
    t = o.modifiers.new('thick', 'SOLIDIFY'); t.thickness, t.offset = thick, 0
    return o
def smooth(points, n=26):
    p = [Vector(q) for q in points]; p = [p[0] * 2 - p[1]] + p + [p[-1] * 2 - p[-2]]
    out = []
    for k in range(1, len(p) - 2):
        for t in (i / n for i in range(n)):
            a, b, c, d = p[k - 1:k + 3]
            out.append(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [p[-2]]

DROP = 0.235                                             # from the peg to the top of the bib
def cut_apron(seed):
    """All the pieces of one apron, as meshes about the point where its strap lies on the peg."""
    rnd = random.Random(seed + 40)
    verts = fallen(seed) + np.array([0, 0, -DROP])
    parts = [('cloth', patch(f'apron-{seed}', verts, list(range(NY + 1)), list(range(NX + 1)), 0.0))]
    parts.append(('cloth', patch(f'pocket-{seed}', verts, list(range(29, 42)), list(range(24, 36)), 0.0032)))
    a, b = verts[0], verts[NX]
    top = Vector((0, -0.052, 0.0))
    for one, tag in ((a, 'l'), (b, 'r')):
        way = 1 if one is b else -1
        one = Vector(one)
        across = (Vector(b) - Vector(a)).normalized()
        behind = Vector((-across.y, across.x, 0)); behind = behind if behind.y > 0 else -behind
        sewn = [Vector(verts[row * (NX + 1) + (2 if way < 0 else NX - 2)]) + behind * 0.0026 for row in (2, 1, 0)]      # 30 mm of it lie under the hem
        line = smooth([*sewn, sewn[-1] + Vector((0, 0, 0.02)) + behind * 0.001, sewn[-1].lerp(top, 0.55) + Vector((way * 0.010, -0.004, 0)), top + Vector((way * 0.0125, 0, -0.016)), top + Vector((way * 0.007, 0, -0.003)), top], 8)
        sides = [across.lerp(Vector((0, 1, 0)), min(1, k / (len(line) * 0.55))) for k in range(len(line))]
        if across.y < 0: sides = [across.lerp(Vector((0, -1, 0)), min(1, k / (len(line) * 0.55))) for k in range(len(line))]
        parts.append(('tape', ribbon(f'strap-{tag}-{seed}', line, sides, 0.0185, thick=0.0018)))
    j = round(WAIST / LONG * NY)
    for i, way in ((0, -1), (NX, 1)):
        one = Vector(verts[j * (NX + 1) + i]); long = rnd.uniform(0.5, 0.74)
        y = min(-0.012, one.y)
        line = [one + Vector((-way * 0.012, 0, 0.002)), one + Vector((way * 0.014, -0.004, 0.004))]
        for k in range(1, 7):
            t = k / 6
            line.append(Vector((one.x + way * (0.028 + 0.012 * math.sin(t * 5 + seed)) * (1 - 0.3 * t), min(-0.01, y - 0.012 + 0.014 * math.sin(t * 4 + seed * 2)), one.z - long * t)))
        line = smooth(line, 7)
        spin = rnd.uniform(-1.5, 1.5)
        sides = [Vector((math.cos(0.4 + spin * k / len(line)), math.sin(0.4 + spin * k / len(line)), 0)) for k in range(len(line))]
        parts.append(('tape', ribbon(f'tie-{way}-{seed}', line, sides, 0.018)))
    for _, o in parts: o.hide_render = True
    return parts, verts
VARIANTS = 10
CUTS = [cut_apron(s) for s in range(VARIANTS)]
matter.folder = os.path.join(HERE, 'signs')
NAMES = {n: printed(f'name-{n}', f'name-{n.lower()}.png', 0.075, 0.075 * 120 / 440) for n in ('Amara', 'Joe', 'Priya', 'Callum', 'Nell', 'Tomasz')} if os.path.isdir(matter.folder) else {}

def hang(shift, seed, turn=0.0, flip=False, named_=False):
    parts, verts = CUTS[seed % VARIANTS]
    peg = D.objects.new(f"shift-{shift['day']}-{shift['who']}-{seed}", None); link(peg)
    peg.location = (shift['x'], 0, RAIL + 0.0105)
    peg.rotation_euler.z = turn
    for kind, o in parts:
        c = D.objects.new(o.name + '-' + peg.name, o.data); link(c)
        for mod in o.modifiers:
            n = c.modifiers.new(mod.name, mod.type)
            for key in ('levels', 'render_levels', 'thickness', 'offset'):
                if hasattr(mod, key): setattr(n, key, getattr(mod, key))
        if not c.data.materials: c.data.materials.append(None)
        c.material_slots[0].link = 'OBJECT'
        c.material_slots[0].material = (TWILL if kind == 'cloth' else tape)[shift['role']]
        c.parent = peg
        if flip: c.scale.x = -1
    if named_ and NAMES:
        t = patch('tape-name', verts, list(range(6, 9)), list(range(15, 28)), 0.0028, at_edge=False, thick=0.0006)
        # The print is laid on in its own measure, whatever the bib is there.
        lay = t.data.uv_layers['flat']; us = [l.uv.x for l in lay.data]; vs = [l.uv.y for l in lay.data]
        for l in lay.data: l.uv = (l.uv.x / max(us) * 0.075, l.uv.y / max(vs) * 0.075 * 120 / 440)
        t.data.materials.append(NAMES[shift['who']]); t.parent = peg; t.name = 'name-' + peg.name
    return peg

# ---------- the wall: boards below, plaster above, a rail with its pegs, the days on enamel
green = paint('boards', role('ground'), roughness=0.7, coat=0.0)
oak = wood('oak', linear('#cdab80'), along='x', line=0.006, fleck=0.0014, flecks=0.4, late=0.36, roughness=0.5)
beech = wood('beech', linear('#dcb78c'), along='y', line=0.004, roughness=0.36, coat=0.3)
def plaster(name='plaster', glow=0.0):
    m = material(name, role('paper'), roughness=0.95, emission=role('paper'), emission_strength=glow)
    g = matter.Graph(m)
    trowel, grit = g.noise(g.place(), 0.35, detail=5, rough=0.6), g.noise(g.place(), 0.006, detail=3)
    g.set('Base Color', g.mix(g.step(trowel, 0.3, 0.7), matter.tint(role('paper'), 0.975), matter.tint(role('paper'), 1.0)))
    high = g.tree.nodes.new('ShaderNodeSeparateXYZ'); g.put(g.add('ShaderNodeNewGeometry', _out=0), high.inputs[0])
    low = g.math('MULTIPLY', g.step(high.outputs[2], 1.25, 0.15), g.step(g.noise(g.place(), 0.22, detail=6, rough=0.7), 0.42, 0.72))
    g.set('Base Color', g.mix(g.math('MULTIPLY', low, 0.3), g.get('Base Color'), matter.tint(role('paper'), 0.55, 0.05)))
    g.bump(trowel, 0.002); g.bump(grit, 0.0003)
    return m
wall_paint, far_paint = plaster(), plaster('plaster-across', 0.34)   # what the window lights over there, the camera's side of the passage does not see
def box(name, at, size, mat, bevel=0.003):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at)
    o = bpy.context.object; o.name, o.scale = name, size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(o, mat, bevel=bevel)
WEST, EAST, DADO = -8.6, 6.2, 2.30
def boards(name, a, b, along):
    """Tongue and groove: a bead and a groove at every joint, in one piece."""
    wide, n = 0.112, int((b - a) / 0.112)
    line = []
    for k in range(n + 1):
        x = a + k * wide
        line += [(x + 0.001, 0.007), (x + 0.004, 0.0), (x + 0.0095, 0.0), (x + 0.012, 0.0035), (x + 0.0145, 0.0), (x + wide - 0.004, 0.0), (x + wide - 0.001, 0.007)]
    verts = [(x, y, z) for z in (0.0, DADO) for x, y in line]
    m = len(line)
    o = solid(name, verts, [(k, k + 1, m + k + 1, m + k) for k in range(m - 1)], green, angle=30)
    return o
boards('boards', WEST, EAST, 'x').location.y = 0.0
box('plaster-wall', ((WEST + EAST) / 2, 0.06, 3.3), (EAST - WEST, 0.1, 2.0), wall_paint, 0)
box('dado', ((WEST + EAST) / 2, -0.012, DADO + 0.012), (EAST - WEST, 0.05, 0.034), green, 0.008)
box('dado-lip', ((WEST + EAST) / 2, -0.004, DADO - 0.02), (EAST - WEST, 0.026, 0.03), green, 0.006)
box('skirting', ((WEST + EAST) / 2, -0.01, 0.075), (EAST - WEST, 0.024, 0.15), green, 0.006)
tiles = bricks('quarry', linear('#75503f'), linear('#5b4a40'), size=(0.15, 0.15), joint=0.007, roughness=0.55)
bpy.ops.mesh.primitive_plane_add(size=1, location=((WEST + EAST) / 2, -3.0, 0)); ground_ = bpy.context.object; ground_.name = 'tiles'; ground_.scale = (EAST - WEST, 6.2, 1)
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); finish(ground_, tiles)
# The rail comes in lengths, screwed to the wall.
span, piece = width + 0.36, (width + 0.36) / 3
for k in range(3):
    cx = -span / 2 + piece * (k + 0.5)
    box(f'rail-{k}', (cx, -0.011, RAIL), (piece - 0.0012, 0.022, 0.098), oak, 0.004)
    for sx in (-1, 1):
        for sz in (-0.028, 0.028): screw(f'screw-{k}-{sx}-{sz}', (cx + sx * (piece / 2 - 0.045), -0.022, RAIL + sz), 'y', nickel, r=0.0042, long=0.004).rotation_euler.x = math.pi
PEG = [(0.0, 0.0), (0.0095, 0.0), (0.0088, -0.012), (0.0066, -0.03), (0.0062, -0.048), (0.0075, -0.056), (0.0125, -0.062), (0.0138, -0.068), (0.0122, -0.0745), (0.007, -0.078), (0.0, -0.0788)]
first = None
for k, p in enumerate(pegs):
    o = turned(f'peg-{k}', PEG, beech, axis='y', at=(p['x'], -0.021, RAIL), sides=40) if first is None else D.objects.new(f'peg-{k}', first.data)
    if first is None: first = o
    else: link(o); o.location = (p['x'], -0.021, RAIL); o.rotation_euler.y = k * 1.3
for d, day in enumerate(DAYS):
    xs = [p['x'] for p in pegs if p['day'] == d]
    cx = (xs[0] + xs[-1]) / 2
    if NAMES:
        plate = cast(f'enamel', role('paper'), roughness=0.2) if d == 0 else D.materials['enamel']
        box(f'plate-{day}', (cx, -0.004, RAIL + 0.20), (0.33, 0.005, 0.122), plate, 0.002)
        label(f'day-{day}', 0.32, 0.32 * 260 / 720, printed(f'day-{day}', f'day-{day}.png', 0.32, 0.32 * 260 / 720, roughness=0.2, coat=0.6, fibre=0), at=(cx, -0.0067, RAIL + 0.20), tilt=0.0)
        for s in (-1, 1): screw(f'pin-{day}-{s}', (cx + s * 0.134, -0.007, RAIL + 0.20), 'y', nickel, r=0.0028, long=0.003).rotation_euler.x = math.pi

# ---------- the end of the passage: the kitchen's swing door, with its round window
steel = brushed('kick', linear('#d2d4d6'), along='x')
end = D.objects.new('end', None); link(end); end.location = (WEST, 0, 0); end.rotation_euler.z = math.radians(90)
def on_end(o): o.parent = end; return o
on_end(box('end-wall', (-3.0, 0.07, 2.15), (6.4, 0.1, 4.3), wall_paint, 0))
on_end(box('end-skirting', (-3.0, -0.004, 0.075), (6.4, 0.024, 0.15), green, 0.006))
def only_seen(o):
    # It is there for the eye alone: the light of the passage comes through it, and it goes when the camera has stepped behind it.
    o.visible_diffuse = o.visible_glossy = o.visible_shadow = False
    return o
ACROSS = -2.3
opposite = [only_seen(box('across', ((WEST + EAST) / 2, ACROSS - 0.05, 2.0), (EAST - WEST, 0.1, 4.0), far_paint, 0)),
            only_seen(box('across-skirting', ((WEST + EAST) / 2, ACROSS + 0.012, 0.075), (EAST - WEST, 0.024, 0.15), green, 0.006)),
            only_seen(box('ceiling', ((WEST + EAST) / 2, ACROSS / 2, 4.05), (EAST - WEST, -ACROSS + 0.2, 0.1), far_paint, 0))]
DOOR = -0.62
leaf = box('door', (DOOR, -0.012, 1.03), (0.9, 0.044, 2.05), green, 0.004)
bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=0.17, depth=0.3, location=(DOOR, 0, 1.52), rotation=(math.pi / 2, 0, 0))
carved(leaf, bpy.context.object)
on_end(leaf)
for k, r in enumerate((0.185,)):
    rim = turned('porthole', [(r - 0.018, -0.012), (r + 0.012, -0.012), (r + 0.014, -0.004), (r + 0.014, 0.0), (r - 0.018, 0.0), (r - 0.018, -0.012)], steel, axis='y', at=(DOOR, -0.034, 1.52)); on_end(rim)
on_end(box('kick', (DOOR, -0.0355, 0.2), (0.86, 0.0025, 0.34), steel, 0.0005))
on_end(box('push', (DOOR + 0.36, -0.0355, 1.2), (0.09, 0.0025, 0.32), steel, 0.0005))
for x0, w in ((DOOR + 0.48, 0.06), (DOOR - 0.48, 0.06)): on_end(box('jamb', (x0, -0.014, 1.06), (w, 0.06, 2.12), green, 0.005))
on_end(box('head', (DOOR, -0.014, 2.09), (1.02, 0.06, 0.06), green, 0.005))
glow = material('kitchen', (1, 1, 1, 1), emission=(1.0, 0.78, 0.5, 1), emission_strength=3.2)
g_ = matter.Graph(glow)   # a kitchen behind ribbed glass: warm light, and no shape you could name
g_.set('Emission Color', g_.mix(g_.step(g_.noise(g_.place(), 0.11, detail=1.5), 0.36, 0.66), (1.0, 0.84, 0.60, 1), (0.80, 0.44, 0.18, 1)))
bpy.ops.mesh.primitive_plane_add(size=0.5, location=(DOOR, 0.0, 1.52), rotation=(math.pi / 2, 0, 0)); pane_ = on_end(finish(bpy.context.object, glow)); pane_.visible_glossy = False


# ---------- what every such passage has: an extinguisher, a switch, a notice, and the marks of trolleys
red = cast('extinguisher', linear('#b3271e'), roughness=0.3)
black = material('rubber', linear('#1c1d1c'), roughness=0.6)
EX = -1.52
on_end(turned('bottle', [(0.0, 0.03), (0.07, 0.03), (0.08, 0.04), (0.08, 0.40), (0.074, 0.45), (0.05, 0.485), (0.022, 0.50), (0.022, 0.515), (0.0, 0.515)], red, at=(EX, -0.13, 0.0), sides=48))
on_end(turned('band', [(0.0808, 0.30), (0.0808, 0.345)], cast('band', role('paper'), roughness=0.4), at=(EX, -0.13, 0.0), sides=48))
on_end(turned('foot', [(0.0, 0.0), (0.084, 0.0), (0.084, 0.05), (0.0, 0.05)], black, at=(EX, -0.13, 0.0), sides=48))
on_end(box('lever', (EX + 0.015, -0.13, 0.535), (0.11, 0.02, 0.016), black, 0.004)); on_end(box('lever-low', (EX + 0.01, -0.13, 0.512), (0.09, 0.02, 0.012), black, 0.003))
on_end(bent('hose', [(EX - 0.03, -0.13, 0.515), (EX - 0.10, -0.14, 0.47), (EX - 0.10, -0.15, 0.30), (EX - 0.085, -0.15, 0.16)], 0.009, black))
on_end(box('sign', (EX, 0.012, 1.32), (0.15, 0.004, 0.21), red, 0.002)); on_end(box('sign-bar', (EX, 0.009, 1.32), (0.05, 0.002, 0.11), cast('sign-white', role('paper'), roughness=0.4), 0.001))
on_end(box('switch', (-1.24, 0.012, 1.18), (0.088, 0.010, 0.088), cast('switch', role('paper'), roughness=0.3), 0.004)); on_end(box('rocker', (-1.24, 0.004, 1.18), (0.024, 0.008, 0.04), cast('rocker', role('paper'), roughness=0.3), 0.002))
on_end(box('closer', (DOOR + 0.27, -0.055, 1.97), (0.24, 0.045, 0.06), steel, 0.006))

# ---------- the week, hung up
turns = random.Random(11)
for k, p in enumerate(pegs):
    if p['bare']: continue
    hang(p, (k * 7 + k // 10 * 3) % 10, turn=   # no two neighbours are cut from one cloth
         math.radians(turns.uniform(-9, 9)), flip=turns.random() > 0.5, named_=False)
nell = hang(dict(BARE, who='Nell', role='floor'), 4, turn=math.radians(4), flip=True)
nell.name = 'nell'
NELL = nell.location.copy()

# ---------- the window behind the camera: it is only seen in what it lets through
def window(cx, cz, at_y=-3.4):
    wide, high, bar = 1.05, 1.5, 0.05
    parts = []
    for bx, bz, sx, sz in ((-9, 0, 17, 30), (9 + 0, 0, 17, 30), (0, 9.0, 1.2, 16.4), (0, -9.0, 1.2, 16.4)):
        parts.append((cx + bx + (0.02 if bx > 0 else -0.02) * 0, cz + bz, sx, sz))
    parts += [(cx, cz, bar, high + 0.4), (cx, cz + high / 6, wide + 0.4, bar), (cx, cz - high / 6, wide + 0.4, bar)]
    for n, (px_, pz, sx, sz) in enumerate(parts):
        o = box(f'shade-{n}', (px_, at_y, pz), (sx, 0.02, sz), wall_paint, 0)
        o.visible_camera = o.visible_diffuse = o.visible_glossy = False
window(0.12, 3.35)

def light(hour):
    sky((0.95, 0.965, 1.0, 1), 1.75)
    lamp('sun', (-0.95, -3.4, 3.35), (0.80, 0, 1.55), power=2.9, color=(1.0, 0.93, 0.82, 1), size=0.7)
    pane((3.5, -3.6, 3.2), (0.5, 0, 1.3), 3.0, 1.6, bright=0.4, color=(0.9, 0.95, 1.0, 1))

# ---------- the scroll: along the rail, back to the whole week, in to the bare peg, and an apron goes up
def ease(t): t = max(0.0, min(1.0, t)); return t * t * (3 - 2 * t)
def mix(a, b, t): return tuple(p + (q - p) * t for p, q in zip(a, b))
# at, to, lens, and how far the lens is shifted up: it keeps the uprights upright and leaves plaster for the words.
def ahead(at, turn, z): return (at[0] - 2 * math.cos(math.radians(turn)), at[1] + 2 * math.sin(math.radians(turn)), z)
A, T = (3.2, -1.15, 1.50), (3.1, -1.2, 1.50)
FROM = [(A, ahead(A, 10, 1.50), 28, 0.05), ((0, -6.3, 1.95), (0, 0, 1.80), 32, 0), ((1.50, -1.72, 1.70), (1.50, 0, 1.69), 38, 0)]
TALL = [(T, ahead(T, 15, 1.50), 24, 0.20), ((-2.2, -3.5, 1.87), (-2.2, 0, 1.87), 42, 0), ((1.65, -3.5, 1.87), (1.65, 0, 1.87), 42, 0), ((1.65, -2.2, 1.98), (1.65, 0, 1.98), 42, 0)]
PACE = {4: (0.22, 0.5, 0.8), 3: (0.5, 0.8)}   # where on the film each place is reached
def shot(p, tall=False):
    stands = TALL if tall else FROM
    ends = (0.0, *PACE[len(stands)])
    k = next((n for n in range(len(ends) - 1) if p <= ends[n + 1]), len(ends) - 2)
    a, b, t = stands[k], stands[k + 1], ease((p - ends[k]) / (ends[k + 1] - ends[k]))
    camera(mix(a[0], b[0], t), mix(a[1], b[1], t), lens=a[2] + (b[2] - a[2]) * t)
    eye = bpy.context.scene.camera
    eye.data.shift_y = a[3] + (b[3] - a[3]) * t
    for o in opposite: o.hide_render = eye.location.y < ACROSS + 0.01
    q = max(0.0, (p - 0.8) / 0.2)
    for o in (nell, *nell.children): o.hide_render = q <= 0
    lift = ease(q / 0.62)
    nell.location = NELL + Vector((0.16 * (1 - lift), -0.52 * (1 - lift) ** 0.8, -0.95 * (1 - lift) + 0.05 * math.sin(math.pi * min(1, q / 0.75))))
    rest = max(0.0, (q - 0.5) / 0.5)
    nell.rotation_euler.x = math.radians(-16 * (1 - lift) + 5.5 * math.sin(rest * math.pi * 2) * (1 - rest))
    nell.rotation_euler.z = math.radians(4 + 26 * (1 - lift) - 5 * math.sin(rest * math.pi * 1.5) * (1 - rest))

# ================================================================ the page's other pictures: the same wall, other hours, closer
def level(o, k):
    """The far side of the passage dims with the light, since it glows a little of its own."""
    matter.nodes_of(far_paint)[1].inputs['Emission Strength'].default_value = 0.34 * k
def everything(): return [o for o in bpy.context.scene.objects if o.type not in ('LIGHT', 'CAMERA')]
SHADES = [o for o in everything() if o.name.startswith('shade-')]
HUNG = [o for o in everything() if o.type == 'EMPTY' and o.name.startswith('shift-')]
def away(objects):
    for o in objects:
        o.hide_render = True
        for c in o.children_recursive: c.hide_render = True

# ---------- rest: Joe's apron, the clock, and the window's light from 06:00 to 12:00 on Sunday
XC = -6.2
hands, sunlight = {}, {}
def set_rest():
    away([nell]); away(opposite)
    for o in SHADES: o.location.x += XC + 2.0
    bit = box('own-rail', (XC + 0.42, -0.011, RAIL), (0.42, 0.022, 0.098), oak, 0.004)
    for s in (-1, 1): screw(f'own-screw-{s}', (XC + 0.42 + s * 0.17, -0.022, RAIL), 'y', nickel, r=0.0042, long=0.004).rotation_euler.x = math.pi
    p = D.objects.new('own-peg', first.data); link(p); p.location = (XC + 0.42, -0.021, RAIL)
    hang(dict(x=XC + 0.42, day=9, who='Joe', role='kitchen'), 1, turn=math.radians(-5))
    # A station clock: enamel, black bars, no name.
    at = (XC + 0.98, -0.02, 1.80)
    turned('case', [(0.0, 0.02), (0.175, 0.02), (0.178, 0.0), (0.178, -0.028), (0.170, -0.034), (0.163, -0.030), (0.163, -0.012), (0.0, -0.012)], brushed('case-steel', linear('#c9ccce'), along='x'), axis='y', at=at, sides=96)
    turned('face', [(0.0, -0.0125), (0.1625, -0.0125)], cast('face-enamel', role('paper'), roughness=0.3), axis='y', at=at, sides=96)
    dark = material('bars', role('ink'), roughness=0.5)
    for k in range(60):
        a, big = math.radians(k * 6), k % 5 == 0
        b = box(f'bar-{k}', (0, 0, 0), (0.0085 if big else 0.003, 0.0012, 0.034 if big else 0.011), dark, 0)
        r = 0.137 if big else 0.1485
        b.location = (at[0] + r * math.sin(a), at[1] - 0.0132, at[2] + r * math.cos(a)); b.rotation_euler.y = a
    for name, long, wide, y in (('hour', 0.088, 0.0125, -0.017), ('minute', 0.134, 0.008, -0.020)):
        h = box(f'hand-{name}', (0, 0, 0), (wide, 0.0014, long + 0.028), dark, 0.0004)
        h.data.transform(Matrix.Translation(Vector((0, 0, long / 2 - 0.014))))   # it turns about the middle of the dial
        h.location = (at[0], at[1] + y, at[2]); hands[name] = h.name
    turned('boss', [(0.0, -0.0235), (0.008, -0.0235), (0.009, -0.0205), (0.009, -0.015)], cast('boss', role('action'), roughness=0.3), axis='y', at=at, sides=32)
def light_rest(hour):
    sky((1, 1, 1, 1), 1.0)
    sunlight['sun'] = lamp('sun', (0, -3.4, 3.35), (0, 0, 1.5), power=1.0, size=0.9).name
    pane((XC + 2.5, -3.2, 3.0), (XC, 0, 1.4), 2.4, 1.6, bright=0.12, color=(0.9, 0.95, 1.0, 1))
    lamp('area', (XC + 0.7, -0.75, 2.9), (XC + 0.75, 0, 1.55), power=1.6, color=(1.0, 0.72, 0.42, 1), size=0.16).name = 'bulb'
def shot_rest(p):
    h = 6 + 6 * p
    up = max(0.0, min(1.0, (h - 6.4) / 3.2)); up = up * up * (3 - 2 * up)
    high = max(0.0, (h - 6.4) / 5.6)
    sun = D.objects[sunlight['sun']]
    hole = Vector((0.12 + XC + 2.0, -3.4, 3.35))
    # Low and from the side at first, high and nearly straight on by noon: so the patch climbs down the wall and walks along it.
    spot = Vector((XC + 1.75 - 1.25 * high, 0, 2.25 - 0.85 * high))
    sun.rotation_euler = (spot - hole).to_track_quat('-Z', 'Y').to_euler()
    sun.data.energy = 4.2 * up
    sun.data.color = mix((1.0, 0.50, 0.24), (1.0, 0.90, 0.76), min(1, high * 1.5))
    back = next(n for n in bpy.context.scene.world.node_tree.nodes if n.type == 'BACKGROUND')
    back.inputs['Color'].default_value = (*mix((0.20, 0.32, 0.72), (0.94, 0.965, 1.0), up), 1)
    back.inputs['Strength'].default_value = 0.34 + 1.11 * up
    D.objects['bulb'].data.energy = 11 * (1 - up)
    D.objects[hands['hour']].rotation_euler.y = math.radians(h * 30)
    D.objects[hands['minute']].rotation_euler.y = math.radians((h % 1) * 360)
    camera((XC, -2.85, 1.52), (XC, 0, 1.52), lens=38)
    bpy.context.scene.camera.data.shift_y = 0

# ---------- the evening's end: a glass of wine on the prep bench, the week behind it out of focus
def set_wine():
    away(opposite)
    mm = 0.001
    top, gx, gy = 0.98, 1.42, -0.72
    bench = wood('bench', linear('#c9a276'), along='x', line=0.006, fleck=0.0014, flecks=0.4, late=0.34, roughness=0.42, coat=0.25, boards=0.12)
    box('bench', (1.2, -0.72, top - 0.02), (3.4, 0.62, 0.04), bench, 0.004)
    def at(points): return [(r * mm, z * mm) for r, z in points]
    out_ = at([(0, 0), (33, 0), (34.5, 0.8), (34.2, 1.8), (22, 3.4), (9, 6.2), (4.8, 12), (3.9, 26), (3.7, 60), (4.2, 82), (7, 90), (16, 96.5), (28, 108), (36.5, 124), (39.6, 142), (39.2, 160), (36.2, 180), (32.6, 199), (32.3, 200), (31.6, 200)])
    in_ = at([(0, 95.0), (8, 95.8), (17, 99.5), (27.2, 109.8), (35.3, 124.8), (38.3, 142), (37.9, 160), (34.9, 180), (31.5, 199.2), (31.4, 206), (0, 206)])
    def blown(line): return [(max(0.0, v.x), v.z) for v in smooth([(a, 0, b) for a, b in line], 7)]   # no corner was ever blown
    out_, in_ = out_[:4] + blown(out_[4:-2]) + out_[-2:], blown(in_[:-2]) + in_[-2:]
    cup = turned('glass', out_ + [(0, 200 * mm)], glass('wine-glass', color=(0.99, 1, 0.99, 1), wave=0.0001), sides=96)
    hollow = turned('hollow', in_, None, sides=96)
    carved(cup, hollow, keep=True)
    wine = poured('wine', cup, hollow, 134 * mm, liquid('red', linear('#a01c30'), depth=0.075))
    for o in (cup, wine): o.location = (gx, gy, top)
    cork = turned('cork', at([(0, 0), (11.6, 0), (12.1, 1.2), (12.0, 40), (11.4, 43), (0, 43)]), stone('cork', linear('#c79a68'), grain=0.0011, speck=0.3, roughness=0.9), axis='x', at=(gx - 0.115, gy - 0.05, top + 0.0121), sides=48)
    cork.rotation_euler.z = math.radians(28)
def light_wine(hour):
    sky((0.42, 0.5, 0.75, 1), 0.10)
    lamp('spot', (2.25, -0.75, 2.45), (1.62, 0, 1.12), power=62, color=(1.0, 0.74, 0.46, 1), size=0.12)
    lamp('area', (2.1, -0.5, 2.0), (1.35, -0.7, 1.0), power=5, color=(1.0, 0.78, 0.52, 1), size=0.3)
    lamp('area', (-0.4, -1.1, 2.6), (0.6, 0, 1.4), power=1.6, color=(1.0, 0.76, 0.5, 1), size=0.4)
    pane((2.05, -1.05, 1.22), (1.42, -0.72, 1.12), 0.14, 0.5, bright=1.6, color=(1.0, 0.85, 0.65, 1))
def shot_wine(p):
    level(None, 0.1)
    camera((1.29, -1.50, 1.115), (1.29, 0, 1.075), lens=50, focus=(1.42, -0.72, 1.1), sharp=0.09)
    bpy.context.scene.camera.data.shift_y = 0.03

# ---------- the quiet end of the rail: Monday, two aprons
def set_monday():
    away(opposite)
    # Two of the ties come through the next apron, and here one would see it.
    for o in HUNG:
        if o.name.startswith(('shift-0-Joe', 'shift-1-Priya')): away([c for c in o.children if c.name.startswith('tie-')])
light_monday = lambda hour: light('')
def shot_monday(p):
    camera((-2.62, -1.95, 1.50), (-2.62, 0, 1.36), lens=50)
    bpy.context.scene.camera.data.shift_y = 0

# ---------- a pocket on the hip: the order pad and the pen
def set_pocket():
    away(opposite)
    seed = 1                                                             # the one cloth whose pocket hangs flat
    away([*HUNG, nell])
    one = hang(dict(pegs[4], who='pad', role='floor'), seed, turn=math.radians(-24))
    bpy.context.view_layer.update()
    away([c for c in one.children if c.name.startswith(('pocket', 'tie-'))])
    _, verts = CUTS[seed]
    rows, cols = list(range(29, 42)), list(range(24, 36))
    n_all = normals(verts); w = len(cols)
    g_ = verts.reshape(NY + 1, NX + 1, 3)
    # The pocket stands open round what is in it.
    full = verts.copy()
    for b, j in enumerate(rows):
        for a, i in enumerate(cols):
            deep = 0.013 * math.sin(math.pi * a / (w - 1)) ** 0.8 * (1 - 0.75 * (b / (len(rows) - 1)) ** 2)
            full[j * (NX + 1) + i] = verts[j * (NX + 1) + i] + n_all[j * (NX + 1) + i] * deep
    bag = patch('pocket-full', full, rows, cols, 0.0032)
    bag.data.materials.append(TWILL['floor']); bag.parent = one
    top, mid = Vector(g_[29, 29]), (Vector(g_[29, 27]) + Vector(g_[29, 32])) / 2
    side = (Vector(g_[29, 34]) - Vector(g_[29, 25])).normalized(); up = (Vector(g_[29, 30]) - Vector(g_[36, 30])).normalized()
    out_ = Vector(n_all[29 * (NX + 1) + 30]); out_ = (out_ - up * out_.dot(up)).normalized()
    frame = Matrix((side, up, out_)).transposed()
    def put(o, x, y, z, tilt=0.0):
        o.matrix_local = Matrix.Translation(mid + side * x + up * y + out_ * z) @ frame.to_4x4() @ Matrix.Rotation(math.radians(tilt), 4, 'Z'); return o
    leaf_ = material('leaf', linear('#f4f0e2'), roughness=0.9)
    card = cloth('card', role('ground'), thread=0.0005)
    for name, size, at, mat in (('pad', (0.074, 0.115, 0.0058), (0, 0, 0), leaf_), ('cover', (0.076, 0.117, 0.0008), (0, 0, 0.0034), card), ('back', (0.076, 0.117, 0.0012), (0, 0, -0.0036), card), ('tape', (0.0765, 0.013, 0.0082), (0, 0.0525, 0), material('tape-black', role('ink'), roughness=0.6))):
        o = box(name, (0, 0, 0), size, mat, 0.0005); o.parent = one; put(o, at[0] - 0.012, at[1] - 0.012, at[2] + 0.0072, 5)
    ink = cast('pen', role('ink'), roughness=0.25)
    pen = turned('pen', [(0.0, -0.06), (0.0044, -0.06), (0.0044, 0.052), (0.0040, 0.056), (0.0, 0.0565)], ink, sides=32); pen.parent = one; put(pen, 0.040, -0.002, 0.0078, -4); pen.matrix_local = pen.matrix_local @ Matrix.Rotation(math.radians(-90), 4, 'X')
    clip = box('clip', (0, 0, 0), (0.0032, 0.040, 0.0009), nickel, 0.0003); clip.parent = one; put(clip, 0.0385, 0.030, 0.0135, -4)
    set_pocket.at = one.matrix_world @ (mid + up * -0.02)
light_pocket = lambda hour: light('')
def shot_pocket(p):
    c = set_pocket.at
    camera((c.x + 0.02, -0.72, c.z + 0.05), (c.x, c.y, c.z - 0.015), lens=60, focus=(c.x, c.y, c.z), sharp=0.09)
    bpy.context.scene.camera.data.shift_y = 0

# ---------- the kitchen door
def set_door(): pass
def shot_door(p):
    level(None, 1)
    camera((-5.35, -0.86, 1.42), (-8.6, -0.86, 1.42), lens=46)
    bpy.context.scene.camera.data.shift_y = 0.03
def light_door(hour):
    light('')
    lamp('spot', (-8.45, DOOR, 1.55), (-6.6, DOOR, 0), power=14, color=(1.0, 0.78, 0.5, 1), size=0.17)

# ---------- closing: the lamps of the passage go out one after another, and the kitchen's window stays
LAMPS = [1.55, -0.9, -3.5, -6.2]
def set_night():
    nell.hide_render = False
    for c in nell.children: c.hide_render = False
def light_night(hour):
    sky((0.30, 0.40, 0.72, 1), 0.3)
    for k, x in enumerate(LAMPS): lamp('area', (x, -1.05, 3.6), (x, -0.1, 1.2), power=30, color=(1.0, 0.80, 0.55, 1), size=0.3).name = f'bulb-{k}'
    lamp('spot', (-8.45, DOOR, 1.55), (-6.2, DOOR, 0.2), power=20, color=(1.0, 0.78, 0.5, 1), size=0.17)
def shot_night(p, tall=False):
    s = (TALL if tall else FROM)[0]
    camera(s[0], s[1], lens=s[2]); bpy.context.scene.camera.data.shift_y = s[3]
    left = 0
    for k in range(4):
        on = 1 - ease((p * 1.12 - 0.05 - k * 0.24) / 0.24)
        D.objects[f'bulb-{k}'].data.energy = 5.0 + 8 * on if k else 6.0 + 2.5 * on
        left += on / 4
    back = next(n for n in bpy.context.scene.world.node_tree.nodes if n.type == 'BACKGROUND')
    back.inputs['Strength'].default_value = 0.26 + 0.08 * left
    level(None, 0.10 + 0.08 * left)

# ---------- wages: the rail straight on, and each apron by itself in the same light (--clear)
FAR, WIDE = 20.0, 6.5
def flat_light():
    sky((0.95, 0.965, 1.0, 1), 1.5)
    lamp('sun', (-2.2, -4, 4.4), (0, 0, 1.4), power=1.7, color=(1.0, 0.90, 0.76, 1), size=9)
def light_line(hour): flat_light()
def light_one(hour): flat_light()
def set_line(): away([nell, *HUNG, *SHADES, *opposite]); away([o for o in everything() if o.name.startswith(('day-', 'plate-', 'pin-'))])
def shot_line(p):
    level(None, 1)
    camera((0, -FAR, 1.275), (0, 0, 1.275), lens=36 * FAR / WIDE)
def set_one(): away([o for o in everything()])
def shot_one(p):
    k = round(p * 27)
    s = pegs[k]
    for o in (*HUNG, nell):
        mine = o is nell if s['bare'] else abs(o.location.x - s['x']) < 1e-4 and o is not nell
        for c in o.children: c.hide_render = not mine
    if s['bare']: nell.location, nell.rotation_euler = NELL, (0, 0, math.radians(4))
    for i in range(28): D.objects[f'peg-{i}'].hide_render = i != k
    camera((s['x'], -FAR, RAIL + 0.05 - 0.70), (s['x'], 0, RAIL + 0.05 - 0.70), lens=36 * FAR / 1.4)

# ---------- prices: a rail with a peg for each of your people. 12, 20 and 40 of them
def set_plans():
    away([nell, *HUNG, *SHADES, *opposite]); away([o for o in everything() if o.name.startswith(('day-', 'plate-', 'pin-', 'rail-', 'screw-', 'peg-'))])
    pick = random.Random(5)
    for n in (12, 20, 40):
        group = D.objects.new(f'plan-{n}', None); link(group)
        long = n * STEP + 0.12
        r = box(f'plan-rail-{n}', (0, -0.011, RAIL), (long, 0.022, 0.098), oak, 0.004); r.parent = group
        for k in range(n):
            x = (k - (n - 1) / 2) * STEP
            q = D.objects.new(f'plan-peg-{n}-{k}', first.data); link(q); q.location = (x, -0.021, RAIL); q.parent = group
            h = hang(dict(x=x, day=f'p{n}', who=str(k), role=pick.choice(['kitchen', 'floor', 'floor', 'kitchen', 'bar', 'floor'])), (k * 7 + n + k // 10 * 3) % 10, turn=math.radians(pick.uniform(-9, 9)), flip=pick.random() > 0.5)
            h.parent = group
light_plans = light_line
def shot_plans(p):
    n = (12, 20, 40)[round(p * 2)]
    for m in (12, 20, 40):
        for c in D.objects[f'plan-{m}'].children_recursive: c.hide_render = m != n
    camera((0, -FAR, 1.27), (0, 0, 1.27), lens=36 * FAR / 7.5)
