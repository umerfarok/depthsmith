# depthsmith model, the half that runs inside Blender. Start it with model.mjs, which explains the options.
import json, math, os, re, glob, shutil, sys, threading, zlib
import bpy
import numpy as np
from mathutils import Matrix, Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True  # the skill's folder is read, never written to
import matter, shape

# model.mjs holds the other end of this pipe. However it ends, killed too, the pipe closes, and this Blender ends with it: one that
# renders on alone holds the graphics card for nobody.
def follow():
    os.read(0, 1)
    os._exit(1)
threading.Thread(target=follow, daemon=True).start()

args = sys.argv[sys.argv.index('--') + 1:]
def say(line): print('| ' + line, flush=True)
def fail(line): raise SystemExit(line)
def flag(name, default=None):
    if '--' + name not in args: return default
    value = args[args.index('--' + name) + 1:][:1]
    if not value or value[0].startswith('--'): fail(f'--{name} needs a value: the head of model.mjs says which')
    return value[0]
if bpy.app.version < (4, 2, 0): fail(f'This is Blender {bpy.app.version_string}, and 4.2 or newer is needed. BLENDER_PATH names another one')
source, out = os.path.abspath(args[0]), os.path.abspath(flag('out', 'model' if os.path.basename(os.getcwd()) == '.depthsmith' else '.depthsmith/model'))
matter.folder, shape.kept = os.path.dirname(source), os.path.join(out, 'hung')

# Colours: Blender's shaders want linear light, a palette is written in sRGB.
def linear(hex):
    c = [int(hex.lstrip('#')[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (1.0,)
roles = {}
if flag('palette'): roles = dict(re.findall(r'--([\w-]+)\s*:\s*(#[0-9a-fA-F]{6})\b', open(flag('palette'), encoding='utf-8').read()))
def role(name):
    if name not in roles: fail(f'role: no --{name} in {flag("palette") or "a palette: pass --palette palette.css"}')
    return linear(roles[name])

SOCKETS = {'coat': 'Coat Weight', 'coat_roughness': 'Coat Roughness', 'transmission': 'Transmission Weight', 'sheen': 'Sheen Weight',
           'emission': 'Emission Color', 'emission_strength': 'Emission Strength', 'ior': 'IOR', 'roughness': 'Roughness', 'metallic': 'Metallic', 'alpha': 'Alpha'}
def material(name, color, **values):
    m = bpy.data.materials.new(name)
    if not m.node_tree: m.use_nodes = True  # Blender 5 gives every material its nodes
    shader = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    shader.inputs['Base Color'].default_value = color
    for key, value in values.items():
        if key not in SOCKETS: fail(f'material: no "{key}". One of {", ".join(SOCKETS)}')
        shader.inputs[SOCKETS[key]].default_value = value
    return m

def principled(m): return next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
def used(these=None): return list(dict.fromkeys(s.material for o in these or things for s in o.material_slots if s.material))
def clear(o):
    ways = [principled(s.material).inputs['Transmission Weight'] for s in o.material_slots if s.material and principled(s.material)]
    return bool(ways) and all(w.default_value > 0.9 and not w.links for w in ways)
def has(shader, key): return bool(shader.inputs[key].links or shader.inputs[key].default_value)

def finish(obj, mat=None, bevel=0.0, smooth=0, segments=3, angle=35):
    if mat: obj.data.materials.clear(); obj.data.materials.append(mat)
    if obj.type != 'MESH': return obj
    if bevel:
        m = obj.modifiers.new('edges', 'BEVEL')
        m.width, m.segments, m.limit_method, m.angle_limit, m.harden_normals = bevel, segments, 'ANGLE', math.radians(angle), True
    if smooth:
        m = obj.modifiers.new('round', 'SUBSURF')
        m.levels = m.render_levels = smooth
    obj.data.shade_smooth()
    if not smooth: obj.data.set_sharp_from_angle(angle=math.radians(angle))
    return obj

shape.finish = finish

# The tone curve of the stage and of these pictures (Khronos PBR Neutral), and what to put in for a colour to come out as it is.
def neutral(c):
    c = np.array(c, dtype=float)
    low = c.min()
    c = c - (low - 6.25 * low * low if low < 0.08 else 0.04)
    peak = c.max()
    if peak < 0.76: return c
    top = 1 - 0.0576 / (peak - 0.52)
    fade = 1 - 1 / (0.15 * (peak - top) + 1)
    return c * top / peak * (1 - fade) + top * fade
def untoned(color):
    want = np.minimum(np.array(color[:3], dtype=float), 0.97)
    put = want.copy()
    for _ in range(200): put += want - neutral(put)
    if np.abs(neutral(put) - want).max() > 0.01: fail('sky: a ground as bright and pure as that cannot come through the tone curve. Leave seen out, film with --clear, and lay the film over the page')
    return (*put, 1.0)

# A place brings light of its own: light(hour) in the script sets it with these two.
# seen: what the camera sees where nothing stands, through glass as well, whatever the sky gives in light: role('paper'), and a film
# melts into the page.
def sky(color, strength=1.0, seen=None):
    world = bpy.data.worlds.new('sky')
    if not world.node_tree: world.use_nodes = True
    back = next(n for n in world.node_tree.nodes if n.type == 'BACKGROUND')
    back.inputs['Color'].default_value, back.inputs['Strength'].default_value = color, strength
    if seen:
        tree, end = world.node_tree, next(n for n in world.node_tree.nodes if n.type == 'OUTPUT_WORLD').inputs['Surface']
        page, both, ray, either = (tree.nodes.new(k) for k in ('ShaderNodeBackground', 'ShaderNodeMixShader', 'ShaderNodeLightPath', 'ShaderNodeMath'))
        page.inputs['Color'].default_value = untoned(seen)
        either.operation = 'MAXIMUM'
        for k, kind in enumerate(('Is Camera Ray', 'Is Transmission Ray')): tree.links.new(ray.outputs[kind], either.inputs[k])
        tree.links.new(either.outputs[0], both.inputs[0])
        tree.links.new(back.outputs[0], both.inputs[1])
        tree.links.new(page.outputs[0], both.inputs[2])
        tree.links.new(both.outputs[0], end)
    bpy.context.scene.world = world
def lamp(kind, at, to=(0, 0, 0), power=10.0, color=(1, 1, 1, 1), size=0.1):
    o = bpy.data.objects.new('lamp', bpy.data.lights.new('lamp', kind.upper()))
    o.data.energy, o.data.color = power, color[:3]
    if kind == 'sun': o.data.angle = math.radians(size)
    elif kind == 'area': o.data.size = size
    else: o.data.shadow_soft_size = size
    o.location, o.rotation_euler = at, (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.collection.objects.link(o)
    return o

# A window, or the card behind a bottle: a lamp as bright as it is told, whatever its size. Seen in glass and metal, never by the camera.
def pane(at, to, wide, high, bright=3.0, color=(1, 1, 1, 1)):
    o = lamp('area', at, to, bright * math.pi * wide * high, color)
    o.data.shape, o.data.size, o.data.size_y, o.visible_camera = 'RECTANGLE', wide, high, False
    return o

# The camera of a shot, for shot(p) in the script: where it stands, what it looks at, what is sharp (focus) and how deep the sharp
# part is, in metres (sharp): a finger's width for a close-up, nothing said for all of it.
toys = set()
def camera(at, to, lens=50, focus=None, sharp=None, roll=0.0):
    cam = scene.camera
    cam.location = at
    cam.rotation_euler = ((Vector(to) - Vector(at)).to_track_quat('-Z', 'Y') @ Matrix.Rotation(math.radians(roll), 3, 'Z').to_quaternion()).to_euler()
    cam.data.sensor_fit, cam.data.lens = 'AUTO', lens
    # Where the lens blurs, the denoiser's own guides are blurred too, and draw a dark rim round things. The picture alone is better.
    scene.cycles.denoising_input_passes = 'RGB_ALBEDO_NORMAL' if sharp is None else 'RGB'
    cam.data.dof.use_dof = sharp is not None
    if sharp is not None:
        away = (Vector(focus or to) - Vector(at)).length
        # From where a whole van fits the picture, no lens leaves the wall behind it soft. Only a model on a table is photographed like that.
        wide = 0.036 * away / (lens / 1000)
        if wide > 1.5 and sharp < away / 2 and not toys:
            toys.add(wide)
            say(f'camera    {wide:.1f} m of the place are in the picture and only {sharp:.2g} m of it are sharp: that makes it look like a toy. sharp={away / 2:.1f} or more, or leave it out')
        cam.data.dof.focus_distance, cam.data.dof.aperture_fstop = away, max(0.1, sharp * (lens / 1000) ** 2 / (2 * 0.00003 * away ** 2))

light = shot = apart = None
shots, sets = flag('shot', '').split(',') if flag('shot') else [''], {}
if source.endswith('.blend'): bpy.ops.wm.open_mainfile(filepath=source)
else:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if source.endswith(('.glb', '.gltf')): bpy.ops.import_scene.gltf(filepath=source)
    elif source.endswith('.py'):
        code = compile(open(source, encoding='utf-8').read(), source, 'exec')
        build = {'bpy': bpy, 'math': math, 'Vector': Vector, 'role': role, 'linear': linear, 'material': material, 'finish': finish, 'sky': sky, 'lamp': lamp, 'pane': pane, 'camera': camera, **matter.ALL, **shape.ALL, '__file__': source, '__name__': 'build'}
        exec(code, build)
        light, shot, apart = build.get('light'), build.get('shot'), build.get('apart')
        # One script, many films: shot_night(p) is filmed by --shot night, under light_night(hour) where there is one, and set_night() builds
        # and hides what only that film has. Every set is made now, and put away until its turn comes.
        for name in filter(None, shots):
            if f'shot_{name}' not in build:
                there = [k[5:] for k in build if k.startswith('shot_')]
                fail(f'--shot {name}: the script has no shot_{name}(p). ' + (f'It has {", ".join(there)}' if there else 'It has none by name'))
            before = {o: (o.hide_render, o.matrix_basis.copy()) for o in bpy.data.objects}
            build.get(f'set_{name}', lambda: None)()
            bpy.context.view_layer.update()
            sets[name] = {o: (o.hide_render, o.matrix_basis.copy()) for o in bpy.data.objects if o.type != 'LIGHT'}  # light() has its own
            for o in bpy.data.objects:
                o.hide_render, o.matrix_basis = before[o] if o in before else (True, o.matrix_basis)
        bpy.context.view_layer.update()
    else: fail('model.mjs takes a .py that builds the object, a .blend or a .glb')
scene = bpy.context.scene
if bpy.context.mode != 'OBJECT': bpy.ops.object.mode_set(mode='OBJECT')  # a .blend saved in the middle of an edit
KINDS = {'MESH', 'CURVE', 'SURFACE', 'FONT', 'META'}
# What a render shows, and all of that: a collection that is switched off stays away, and what is only hidden from the screen is
# taken along, though nothing can be done to a thing while it is hidden.
def drawn(layer):
    if layer.exclude or layer.collection.hide_render: return
    layer.hide_viewport = layer.collection.hide_viewport = False
    for o in layer.collection.objects:
        if o.hide_render: continue
        o.hide_viewport = o.hide_select = False
        o.hide_set(False)
        yield o
    for inner in layer.children: yield from drawn(inner)
things = [o for o in dict.fromkeys(drawn(bpy.context.view_layer.layer_collection)) if o.type in KINDS]
bpy.context.view_layer.update()
if not things:
    copies = [o.name for o in scene.objects if o.type == 'EMPTY' and o.instance_type == 'COLLECTION']
    fail(f'The scene holds only instances of collections ({", ".join(copies[:3])}): give it one real mesh too, or make them real' if copies else 'Nothing was built: the scene has no meshes')

# What was made: the size in millimetres and the triangles of every part, heaviest first.
def measure(these):
    graph = bpy.context.evaluated_depsgraph_get()
    low, high, counts = Vector((1e9,) * 3), Vector((-1e9,) * 3), []
    for o in these:
        made = o.evaluated_get(graph)
        mesh = made.to_mesh()
        mesh.calc_loop_triangles()
        counts.append((len(mesh.loop_triangles), o))
        for v in mesh.vertices:
            p = made.matrix_world @ v.co
            low, high = Vector(map(min, low, p)), Vector(map(max, high, p))
        made.to_mesh_clear()
    return low, high, counts
low, high, counts = measure(things)
size, middle, total = high - low, (low + high) / 2, sum(n for n, _ in counts)
say(f'size      {size.x * 1000:.0f} x {size.y * 1000:.0f} x {size.z * 1000:.0f} mm (wide, deep, high), standing on z = {low.z * 1000:.1f} mm')
say(f'triangles {total}: ' + ', '.join(f'{o.name} {n}' for n, o in sorted(counts, key=lambda c: -c[0])[:8]))
bare = [o.name for _, o in counts if not any(s.material for s in o.material_slots)]
if bare: say(f'no material on {", ".join(bare[:8])}')
def named(option, name):
    # A part, or a group (an empty) and the parts that hang in it.
    found = scene.objects.get(name)
    parts = [found] if found in things else [o for o in (found.children_recursive if found else ()) if o in things]
    if not parts: fail(f'--{option}: no part "{name}". One of {", ".join(sorted(o.name for o in things))}')
    return parts

baked, skin, film = flag('bake'), flag('skin'), flag('film')
pictures = bool({'--look', '--turn', '--still', '--close', '--film'} & set(args))
if flag('shot') and not film: fail('--shot names a film: say of how many frames, as in --film 60 --shot night')
if film and not shot and not sets: fail('--film: the script has no shot(p) to call' + (', but others: name them with --shot' if source.endswith('.py') and any(k.startswith('shot_') for k in build) else ''))
if '--resume' in args and (not film or flag('at')): fail('--resume goes on with a film that was cut short: name it, with its number of frames, as in --film 60')
if '--stands' in args and not film: fail('--stands puts a floor under a film. A still and a turn have theirs')
if film and int(film) < 2: fail('--film: how many frames? It takes two or more')
if (flag('at') or flag('sharp')) and not film: fail('--at and --sharp say which frames of a film: name it, with its number of frames, as in --film 60')
if skin and not flag('glb'): fail('--skin writes the surfaces into the model: name it with --glb')
hours = flag('hours', '').split(',') if flag('hours') else ['']
if flag('hours') and not light: fail('--hours: the script has no light(hour) to call')
if baked and not flag('glb'): fail('--bake writes the light beside the model: name it with --glb')
if flag('glb'): os.makedirs(os.path.dirname(os.path.abspath(flag('glb'))), exist_ok=True)

if baked or skin or pictures:
    scene.render.engine = 'CYCLES'
    cycles = scene.cycles
    prefs = bpy.context.preferences.addons['cycles'].preferences
    # worn() feels for edges and corners with rays of its own, which some drivers cannot build for OptiX.
    feels = any(n.type in ('BEVEL', 'AMBIENT_OCCLUSION') for m in bpy.data.materials if m.node_tree for n in m.node_tree.nodes)
    for kind in ('CUDA', 'HIP', 'METAL', 'ONEAPI') if feels else ('OPTIX', 'CUDA', 'HIP', 'METAL', 'ONEAPI'):
        try: prefs.compute_device_type = kind
        except TypeError: continue
        prefs.get_devices()
        if any(d.type == kind for d in prefs.devices):
            for d in prefs.devices: d.use = d.type == kind
            cycles.device = 'GPU'
            break
    # Through a full bottle light passes a dozen surfaces; stopped halfway, the picture is black there.
    deep = 32 if any(m.node_tree and principled(m) and has(principled(m), 'Transmission Weight') for m in bpy.data.materials) else 12
    cycles.max_bounces = cycles.transmission_bounces = deep
    if deep > 12: cycles.transparent_max_bounces, cycles.volume_bounces, cycles.sample_clamp_indirect = 32, 16, 8
    say(f'rendering on the {"graphics card" if cycles.device == "GPU" else "processor: slow, so keep --samples and --turn low"}')

# The light: what light(hour) sets, or the studio of blocks/studio.js, sized to the object. three.js has y up: (x, y, z) there is
# (x, -z, y) here. The file's own lamps stay dark.
reach = max(size) / 2
stand = bpy.data.objects.new('camera', bpy.data.cameras.new('camera'))
scene.collection.objects.link(stand)
scene.camera = stand
stand.data.clip_start = reach / 500
hour_now = ''
def relight(hour):
    global hour_now
    hour_now = hour
    for o in [o for o in scene.objects if o.type == 'LIGHT']: bpy.data.objects.remove(o)
    scene.world = None  # the sky of one hour does not light the next
    if light: light(hour); return
    sky(role('ground') if 'ground' in roles else (1, 1, 1, 1), 0.35)
    rim = role('object') if 'object' in roles else (1, 1, 1, 1)
    for at, wide, colour, power in [((0.5, 6, 2.5), (7, 4), (1, 1, 1, 1), 4.6), ((-6, 1, 3), (1.6, 7), (1, 1, 1, 1), 2.6), ((5.5, 1.5, -4), (2.2, 8), rim, 6), ((1.5, 2.5, 9), (14, 9), (1, 1, 1, 1), 1.7)]:
        # Lamps, not glowing panels: a panel is a thing in the scene, and the floor would count its light instead of the shadow.
        box = lamp('area', middle + Vector((at[0], -at[2], at[1])) * reach, middle, 1, colour)
        box.data.shape, box.data.size, box.data.size_y = 'RECTANGLE', wide[0] * reach, wide[1] * reach
        box.data.energy = power * math.pi * box.data.size * box.data.size_y  # so its face is as bright as studio.js has it
    # The stage's key light, from the same side and as strong.
    lamp('sun', (3, -5, 4), power=1.4, size=12)

# A busy graphics card can give back an empty picture and call it done: once more, and then it is said.
def black(what):
    if light and not scene.world and not any(o.type == 'LIGHT' for o in scene.objects): fail(f'{what} is black: light("{hour_now}") sets no sky and no lamp. --hours names an hour it knows')
    fail(f'{what} came out black twice. Is the camera inside something, or is anything else using the graphics card?')
def lit(path, channels=slice(0, 3)):
    picture = bpy.data.images.load(path)
    px = np.empty(picture.size[0] * picture.size[1] * 4, dtype=np.float32)
    picture.pixels.foreach_get(px)
    bpy.data.images.remove(picture)
    return px.reshape(-1, 4)[:, channels].max() > 0.02
def draw(path, what, channels=slice(0, 3)):
    scene.render.filepath = path
    for _ in range(2):
        bpy.ops.render.render(write_still=True)
        if lit(path, channels): return
    black(f'{what} ({path})')
def write(image, what, **how):
    for _ in range(2):
        bpy.ops.object.bake(use_clear=True, **how)
        if grid(image)[..., :3].max() > 0: return
    black(what)

# Baked light: what reaches every surface, written into one picture on a second set of texture coordinates. The page multiplies its
# colours by it (blocks/model.js, light), so shadows are soft and true and cost nothing to draw.
BRIGHTEST = 2.0  # this much light is white in the picture; model.js has the same number
def unwrap():
    # Every part gets a mesh of its own, as it is seen: rounded edges are real, and two copies of a chair stand in different light.
    bpy.ops.object.select_all(action='DESELECT')
    for o in things: o.select_set(True)
    bpy.context.view_layer.objects.active = things[0]
    bpy.ops.object.make_single_user(object=True, obdata=True)
    bpy.ops.object.convert(target='MESH')
    things[:] = [o for o in bpy.context.selected_objects if o.type == 'MESH']  # a metaball comes back as another object
    # At their real size, so that each gets its share of the picture; and what was mirrored is turned the right way out.
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    for o in things:
        # Joined, the parts have one set of coordinates for the pictures they brought: the one each showed them by, under one name.
        layers = o.data.uv_layers
        shown = next((l.name for l in layers if l.active_render), None)
        if shown: layers.active = layers[shown]; o['shown'] = shown
        layers.new(name='shown')
        layers['shown'].active_render = True
        layers.new(name='light')
        layers.active = layers['light']
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(72), island_margin=0.002)
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.average_islands_scale()
    # A part the camera comes close to asks for more of the picture: knob['close'] = 3 in the script is three times as fine.
    bpy.ops.object.mode_set(mode='OBJECT')
    for o in things:
        share = float(o.get('close', 0.05 if clear(o) and not baked else 1))  # glass has no use for a skin
        if share != 1:
            for corner in o.data.uv_layers['light'].data: corner.uv = corner.uv * share
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(rotate=True, margin_method='SCALED', margin=0.003)
    bpy.ops.object.mode_set(mode='OBJECT')
# Baked as one: Blender starts again for every object, and a room has a hundred. Each part remembers what a pattern asks an object
# for: its own space, the way it faces there, the box it fills and its own lot. So no two boards become the same board on the way.
def remember():
    for o in things:
        mesh = o.data
        co, facing = np.empty(len(mesh.vertices) * 3, dtype=np.float32), np.empty(len(mesh.loops) * 3, dtype=np.float32)
        mesh.vertices.foreach_get('co', co)
        mesh.corner_normals.foreach_get('vector', facing)
        corners = co.reshape(-1, 3)
        low = corners.min(axis=0)
        box = (corners - low) / np.maximum(corners.max(axis=0) - low, 1e-9)
        for name, kind, where, values in (('own', 'FLOAT_VECTOR', 'POINT', co), ('box', 'FLOAT_VECTOR', 'POINT', box.ravel()), ('facing', 'FLOAT_VECTOR', 'CORNER', facing)):
            mesh.attributes.new(name, kind, where).data.foreach_set('vector', values)
        mesh.attributes.new('lot', 'FLOAT', 'POINT').data.foreach_set('value', [zlib.crc32(o.name.encode()) / 2 ** 32] * len(mesh.vertices))
    for m in used():
        tree = m.node_tree
        def kept(name, out=1):
            n = tree.nodes.new('ShaderNodeAttribute')
            n.attribute_name = name
            return n.outputs[out]
        for n in list(tree.nodes):
            asked = {'TEX_COORD': ((0, 'box', 1), (1, 'facing', 1), (3, 'own', 1)), 'OBJECT_INFO': ((5, 'lot', 2),)}.get(n.type, ())
            for of, name, out in asked:
                for link in list(n.outputs[of].links): tree.links.new(kept(name, out), link.to_socket)
            # A pattern that names no coordinates takes the box.
            if n.type in ('TEX_NOISE', 'TEX_VORONOI', 'TEX_WAVE', 'TEX_MAGIC', 'TEX_BRICK', 'TEX_CHECKER', 'TEX_GRADIENT', 'TEX_GABOR') and not n.inputs['Vector'].links:
                tree.links.new(kept('box'), n.inputs['Vector'])
def joined(these):
    for o in things: o.hide_render = o not in these
    bpy.ops.object.select_all(action='DESELECT')
    for o in these: o.select_set(True)
    bpy.context.view_layer.objects.active = these[0]
    bpy.ops.object.duplicate()
    # It stands in no group and at no scale of its own, so the metres of each part are written into it.
    for o in bpy.context.selected_objects:
        own = o.data.attributes['own'].data
        co = np.empty(len(own) * 3, dtype=np.float32)
        own.foreach_get('vector', co)
        own.foreach_set('vector', (co.reshape(-1, 3) * np.abs(o.matrix_world.to_scale())).ravel())
    bpy.ops.object.join()
    whole = bpy.context.view_layer.objects.active
    whole.data.transform(whole.matrix_world)
    whole.parent, whole.matrix_world = None, Matrix()
    for o in things: o.hide_render = True
    return whole
def canvas(name, px, colour=False, deep=True):
    image = bpy.data.images.new(name, px, px, float_buffer=deep)
    image.colorspace_settings.name = 'sRGB' if colour else 'Non-Color'
    return image
def onto(image):
    made = []
    for m in used():
        node = m.node_tree.nodes.new('ShaderNodeTexImage')
        node.image, m.node_tree.nodes.active = image, node
        made.append((m, node))
    return lambda: [m.node_tree.nodes.remove(node) for m, node in made]
def grid(image):
    wide, high = image.size
    got = np.empty(wide * high * 4, dtype=np.float32)
    image.pixels.foreach_get(got)
    return got.reshape(high, wide, 4)

# Skins: the patterns of matter.py live in Blender only. Here they are written into three textures that all parts share: the colour,
# then crevices, roughness and metal in one, then the relief. The model carries them, and any light falls on them as on the original.
# plain: its light is baked too and nothing in it shines, so a page shows the colour alone, and the rest would be carried for nothing.
def dress(px, plain, these):
    margin, names = max(4, px // 256), used(these)
    for m in names:
        lost = [k for k in ('Alpha', 'Transmission Weight', 'Emission Color', 'Emission Strength') if principled(m).inputs[k].links]
        if lost: fail(f'--skin: the {" and ".join(lost)} of "{m.name}" is a pattern, and a skin holds colour, relief, roughness and metal only. Give it one value')
    def baked_as(kind, image):
        clear = onto(image)
        if image in (rough, metal): bpy.ops.object.bake(type=kind, margin=margin, use_clear=True)  # a mirror, or no metal at all, is black
        else: write(image, f'--skin: the {image.name}', type=kind, margin=margin)
        clear()
    def value_of(socket, image):
        # Shown as light, a socket can be photographed. The pattern is the same whatever the lamps do.
        put_back = []
        for m in names:
            tree, shader = m.node_tree, principled(m)
            end = next(n for n in tree.nodes if n.type == 'OUTPUT_MATERIAL' and n.is_active_output).inputs['Surface']
            glow = tree.nodes.new('ShaderNodeEmission')
            source_ = shader.inputs[socket]
            if source_.links: tree.links.new(source_.links[0].from_socket, glow.inputs['Color'])
            else:
                v = source_.default_value
                glow.inputs['Color'].default_value = tuple(v) if hasattr(v, '__len__') else (v, v, v, 1)
            put_back.append((tree, end, end.links[0].from_socket, glow))
            tree.links.new(glow.outputs[0], end)
        baked_as('EMIT', image)
        for tree, end, was, glow in put_back: tree.links.new(was, end); tree.nodes.remove(glow)
    cycles.samples = 16
    colour, rough, metal, relief, hollow = (canvas(n, px) for n in ('colour', 'rough', 'metal', 'relief', 'hollow'))
    value_of('Base Color', colour)
    if not plain:
        value_of('Roughness', rough); value_of('Metallic', metal)
        baked_as('NORMAL', relief)
        cycles.samples = 64
        baked_as('AO', hollow)
    # Measured in light, kept in eight bits: the colour as a screen has it, the rest as it is.
    def kept(name, data, seen=False):
        image = canvas(name, px, colour=seen, deep=False)
        v = np.clip(data, 0, 1)
        whole = np.ones((px, px, 4), dtype=np.float32)
        whole[..., :3] = np.where(v <= 0.0031308, v * 12.92, 1.055 * v ** (1 / 2.4) - 0.055) if seen else v
        image.pixels.foreach_set(whole.ravel())
        image.pack()
        return image
    colour = kept('skin', grid(colour)[..., :3], seen=True)
    if not plain:
        shine = grid(metal)[..., 0]
        # A part in the dark all over will be black on the page, and nothing in the pictures of Blender says so.
        shade = grid(hollow)[..., 0]
        for o in these:
            uv = o.data.uv_layers['light'].data
            at = [sum((uv[i].uv for i in f.loop_indices), Vector((0, 0))) / f.loop_total * px for f in list(o.data.polygons)[::max(1, len(o.data.polygons) // 400)]]
            if np.quantile([shade[min(px - 1, int(y)), min(px - 1, int(x))] for x, y in at], 0.9) < 0.04:
                say(f'dark      "{o.name}" will be black on the page: its faces look inward (recalculate its normals), or something shuts it in (move that away in apart())')
        relief, pack = kept('relief', grid(relief)[..., :3]), kept('pack', np.stack([grid(hollow)[..., 0], grid(rough)[..., 0], shine], axis=2))
        # What is metal nowhere has to say so in a number: a viewer that finds a picture alone takes the thing for metal. Where the
        # material has only a number that is known, and where it has a pattern the picture tells.
        metals = {m for m in names if not principled(m).inputs['Metallic'].links and principled(m).inputs['Metallic'].default_value > 0}
        for o in these:
            uv, own = o.data.uv_layers['light'].data, [s.material for s in o.material_slots]
            for face in o.data.polygons if own else ():
                m = own[face.material_index]
                if not m or m in metals or not principled(m).inputs['Metallic'].links: continue
                x, y = sum((uv[i].uv for i in face.loop_indices), Vector((0, 0))) / face.loop_total * px
                if shine[min(px - 1, int(y)), min(px - 1, int(x))] > 0.02: metals.add(m)
    # The parts keep one set of coordinates, the one these pictures are laid out on.
    for o in things:
        for layer in [l for l in o.data.uv_layers if l.name != 'light']: o.data.uv_layers.remove(o.data.uv_layers[layer.name])
    gltf = bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree')
    gltf.interface.new_socket('Occlusion', in_out='INPUT', socket_type='NodeSocketFloat')
    for m in names:
        tree = m.node_tree
        for n in [n for n in tree.nodes if n.type not in ('BSDF_PRINCIPLED', 'OUTPUT_MATERIAL')]: tree.nodes.remove(n)
        shader = principled(m)
        # Live, the fan of light on turned metal would follow the layout of the pictures, and break at every seam of it.
        shader.inputs['Anisotropic'].default_value = 0
        def picture(image):
            n = tree.nodes.new('ShaderNodeTexImage'); n.image = image
            return n.outputs[0]
        tree.links.new(picture(colour), shader.inputs['Base Color'])
        if plain: continue
        parts, much = tree.nodes.new('ShaderNodeSeparateColor'), tree.nodes.new('ShaderNodeMath')
        much.operation, much.inputs[1].default_value = 'MULTIPLY', 1.0 if m in metals else 0.0
        tree.links.new(picture(pack), parts.inputs[0])
        tree.links.new(parts.outputs[1], shader.inputs['Roughness'])
        tree.links.new(parts.outputs[2], much.inputs[0])
        tree.links.new(much.outputs[0], shader.inputs['Metallic'])
        bent = tree.nodes.new('ShaderNodeNormalMap')
        tree.links.new(picture(relief), bent.inputs['Color'])
        tree.links.new(bent.outputs[0], shader.inputs['Normal'])
        group = tree.nodes.new('ShaderNodeGroup'); group.node_tree = gltf
        tree.links.new(parts.outputs[0], group.inputs['Occlusion'])
    say(f'skin      {"the colour alone, since the light is baked and nothing shines" if plain else "three pictures"}, {px}px, on {len(names)} materials')

def bake(px):
    raw = canvas('raw', px)
    kept, nodes = [], []
    for m in used():
        node = m.node_tree.nodes.new('ShaderNodeTexImage')
        node.image, m.node_tree.nodes.active = raw, node
        shader = principled(m)
        # Metal and glass have no colour of their own to light, and would bake black. Only the light is wanted here.
        for key in ('Metallic', 'Transmission Weight'):
            if shader and has(shader, key):
                socket = shader.inputs[key]
                kept.append((m.node_tree, socket, socket.default_value, [l.from_socket for l in socket.links]))
                for link in list(socket.links): m.node_tree.links.remove(link)
                socket.default_value = 0
        nodes.append((m.node_tree, node))
    cycles.samples = int(flag('samples', 256))
    stem = os.path.splitext(os.path.abspath(flag('glb')))[0]
    for hour in hours:
        relight(hour)
        write(raw, f'--bake: the light{" of " + hour if hour else ""}', type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=max(4, px // 256))
        got = grid(raw).ravel()
        v = got.reshape(px, px, 4)[..., :3]
        lit = v.max(axis=2)
        over = float((lit > BRIGHTEST).sum()) / max(1, int((lit > 0).sum()))
        # A single bright grain is noise: the middle of every nine neighbours.
        v = np.median(np.stack([np.roll(v, (y, x), (0, 1)) for y in (-1, 0, 1) for x in (-1, 0, 1)]), axis=0)
        v = np.clip(v / BRIGHTEST, 0, 1)
        got.reshape(px, px, 4)[..., :3] = np.where(v <= 0.0031308, v * 12.92, 1.055 * v ** (1 / 2.4) - 0.055)
        got.reshape(px, px, 4)[..., 3] = 1
        picture = bpy.data.images.new('light', px, px)
        picture.pixels.foreach_set(got)
        picture.file_format = 'WEBP'
        sizes = []
        for name, wide in (('', px), ('-phone', px // 2)):
            path = f'{stem}-light{"-" + hour if hour else ""}{name}.webp'
            if wide != px: picture.scale(wide, wide)
            picture.save(filepath=path, quality=86)
            sizes.append(f'{os.path.getsize(path) / 1024:.0f} KB at {wide}px')
        say(f'light     {hour or "one"}: {", ".join(sizes)}: {stem}-light{"-" + hour if hour else ""}.webp')
        if over > 0.02: say(f'          {over:.0%} of it is brighter than the picture can hold: turn the lamps down')
    for tree, node in nodes: tree.nodes.remove(node)
    for tree, socket, value, links in kept:
        socket.default_value = value
        for link in links: tree.links.new(link, socket)

def stood(): return [(o, o.matrix_basis.copy()) for o in scene.objects]
def put_back(places):
    for o, at in places: o.matrix_basis = at

shiny = True
if baked or skin:
    for m in used():
        if not m.node_tree: m.use_nodes = True
    odd = [m.name for m in used() if not principled(m)]
    if skin and odd: fail(f'--skin reads a Principled shader, and {", ".join(odd)} has none')
    unwrap()
    remember()
    if baked:
        shiny = any(has(principled(m), k) for m in used() if m.name not in odd for k in ('Metallic', 'Transmission Weight'))
        whole = joined(things)
        bake(int(baked))
        bpy.data.objects.remove(whole)
    if skin:
        # A lid that is shut has a dark side, and would keep it when it opens: apart() moves such things out of each other's way.
        places = stood()
        if apart: apart(); bpy.context.view_layer.update()
        # Glass has no pattern to write down. Left in, it would keep the light from what stands in it.
        these = [o for o in things if not clear(o)]
        if not these: fail('--skin: everything here is see-through, and has no surface to write down. Leave --skin out')
        whole = joined(these)
        put_back(places)
        dress(int(skin), bool(baked) and not shiny, these)
        bpy.data.objects.remove(whole)
    for o in things:
        # What it remembers it keeps: its patterns read it from now on, in the pictures too. A model file leaves it behind.
        o.hide_render = False
        layers = o.data.uv_layers
        if 'shown' in layers: layers.remove(layers['shown'])
        layers[o.get('shown', 'light') if not skin else 'light'].active_render = True
if flag('glb'):
    target = os.path.abspath(flag('glb'))
    bpy.ops.object.select_all(action='DESELECT')
    for o in things:
        while o: o.select_set(True); o = o.parent  # with the groups it hangs in: a lid made of three pieces moves as one part
    # A model file knows a colour for sheen and no strength: a quarter of it would arrive as all of it.
    for shader in [principled(m) for m in used() if m.node_tree and principled(m)]:
        much, tint = shader.inputs['Sheen Weight'], shader.inputs['Sheen Tint']
        if much.default_value and not much.links and not tint.links:
            tint.default_value, much.default_value = (*(c * much.default_value for c in tint.default_value[:3]), 1), 1
    # Which way a face looks matters only to live light: a place whose light is baked goes without.
    # In a browser a see-through thing does not show another one behind it. What stands in a glass is drawn as the colour it has, and
    # glows a little, as light from behind makes it.
    swapped = [(s, s.material) for o in things for s in o.material_slots if s.material and 'seen' in s.material]
    solid_ = {}
    for slot, m in swapped:
        if m not in solid_:
            name, m.name = m.name, m.name + ' in the pictures'
            solid_[m] = material(name, (*m['seen'], 1), roughness=0.06, emission=(*m['seen'], 1), emission_strength=0.35)
        slot.material = solid_[m]
    bpy.ops.export_scene.gltf(filepath=target, export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_normals=shiny, export_tangents=False, export_image_format='WEBP' if skin else 'AUTO', export_image_quality=84, export_draco_mesh_compression_enable='--draco' in args)
    for slot, m in swapped: slot.material = m
    for m, copy in solid_.items():
        name = copy.name
        bpy.data.materials.remove(copy); m.name = name
    glasses = [m.name for m in dict.fromkeys(m for o in things if clear(o) for m in used([o])) if m not in solid_]
    if glasses or solid_:
        say(f'see-through {", ".join(glasses + [m.name for m in solid_])}: live, glass needs scene.background or a set behind it, and a liquid is one glowing colour. Where it counts, film it')

if not pictures: raise SystemExit(0)
for name in filter(None, flag('without', '').split(',')):
    for part in named('without', name):
        for o in (part, *part.children_recursive): o.hide_render = o.hide_viewport = True
if flag('without'):
    # What is left fills the picture.
    left = [o for o in things if not o.hide_render]
    if not left: fail('--without: that leaves nothing to show')
    low, high, _ = measure(left)
    size, middle = high - low, (low + high) / 2
    reach = max(size) / 2

cycles.use_denoising = True
scene.render.use_persistent_data = True
scene.view_settings.view_transform = 'Khronos PBR Neutral'
scene.render.image_settings.file_format = 'WEBP'
scene.render.image_settings.quality = int(flag('quality', 82))

# Where the page prints: each label or screen made with live=True, and the camera that looks at it, for every frame. blocks/print.js
# sends one ray through each pixel and meets it with that surface, so what it prints lies on the thing at any angle.
def seen_now():
    bpy.context.view_layer.update()
    cam, line = scene.camera, lambda m: [round(v, 6) for row in m[:3] for v in row]
    return {'eye': line(cam.matrix_world), 'lens': round(cam.data.lens / cam.data.sensor_width, 6),
            'prints': {o['print']: line(o.matrix_world.inverted()) for o in scene.objects if 'print' in o and not o.hide_render}}

# A film: the script's own camera, moved by the scroll. shot(p) sets it for every p from 0 to 1, and moves what moves.
for name in shots if film else ():
    usual = light
    if name: shot, light = build[f'shot_{name}'], build.get(f'light_{name}', light)
    relight(hours[0])
    places, shown_before = stood(), [(o, o.hide_render) for o in scene.objects]
    for o, (hidden, at) in sets.get(name, {}).items(): o.hide_render, o.matrix_basis = hidden, at
    # Things that stand on the page need a floor that shows their shadow and nothing else, and that no glass or metal mirrors.
    if '--stands' in args:
        bpy.ops.mesh.primitive_plane_add(size=reach * 40, location=(middle.x, middle.y, low.z - reach / 2000))
        bpy.context.object.is_shadow_catcher, bpy.context.object.visible_glossy = True, False
        bpy.context.object.name = 'film-floor'
    shape = float(flag('height', 0.5625))
    tall = shape > 1
    count, asked, sharp = int(film), flag('at') or flag('sharp'), '--sharp' in args
    scene.render.image_settings.color_mode = 'RGBA' if '--clear' in args else 'RGB'
    scene.render.film_transparent = '--clear' in args
    cycles.samples = int(flag('samples', 384 if sharp else 128))
    if sharp: scene.render.image_settings.quality = int(flag('quality', 90))
    for wide in map(int, flag('widths', '780' if tall else '1600').split(',')):
        width = round(wide * 1.5) if sharp else wide
        scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = width, round(width * shape), 100
        folder, shown, track = os.path.join(out, name, f'{"try" if asked and not sharp else "film"}{"-tall" if tall else ""}-w{wide}'), [], []
        if '--resume' in args:
            # The last one may have been cut off as it was written.
            done = sorted(glob.glob(os.path.join(folder, '[0-9][0-9][0-9].webp')), key=os.path.getmtime)
            if done: os.remove(done[-1])
        elif not sharp: shutil.rmtree(folder, ignore_errors=True)  # frames of an earlier film would play on in this one
        for i, p in enumerate(map(float, asked.split(','))) if asked else ((i, i / (count - 1)) for i in range(count)):
            path = os.path.join(folder, (f'sharp-{p:.2f}' if sharp else f'{p:.2f}' if asked else f'{i:03}') + '.webp')
            # A sharp picture lies over the frame the page shows at p, so it is taken where that frame was.
            if sharp: p = math.floor(p * (count - 1) + 0.5) / (count - 1)
            shot(p, tall) if shot.__code__.co_argcount > 1 else shot(p)
            track.append(seen_now())
            if '--resume' in args and os.path.exists(path): shown.append(path); continue
            draw(path, f'film: the picture at {p:.2f}')
            shown.append(path)
        sizes = [os.path.getsize(path) for path in shown]
        say(f'film      {len(shown)} frames at {width}px, {sum(sizes) / 1024 / len(shown):.0f} KB each, {sum(sizes) / 1048576:.1f} MB: {folder}')
        if asked: say(f'          {", ".join(map(os.path.basename, shown))}')
        elif any(t['prints'] for t in track):
            live = {o['print']: [round(o['r'], 6), round(o['wide'], 6), round(o['high'], 6)] for o in scene.objects if 'print' in o}
            with open(os.path.join(folder, 'track.json'), 'w') as f: json.dump({'surfaces': live, 'frames': track}, f, separators=(',', ':'))
            say(f'prints    {", ".join(live)}: track.json, beside the frames, says where the page prints (blocks/print.js)')
    put_back(places)
    for o, hidden in shown_before: o.hide_render = hidden
    light = usual
    if 'film-floor' in bpy.data.objects: bpy.data.objects.remove(bpy.data.objects['film-floor'])
if film and not {'--look', '--turn', '--still', '--close'} & set(args): raise SystemExit(0)

turn = bpy.data.objects.new('turn', None)
turn.location = (middle.x, middle.y, 0)
scene.collection.objects.link(turn)
bpy.context.view_layer.update()
# Everything that stands on its own turns: a group (an empty, a rig) takes its parts along.
for o in scene.objects:
    if o.parent is None and o is not turn and o.type not in ('CAMERA', 'LIGHT'): o.parent, o.matrix_parent_inverse = turn, turn.matrix_world.inverted()
relight(hours[0])
# A floor that shows only what the object keeps from the light. A hair lower, or a ground the object brings would flicker with it.
bpy.ops.mesh.primitive_plane_add(size=reach * 40, location=(middle.x, middle.y, low.z - reach / 2000))
floor = bpy.context.object
floor.is_shadow_catcher = True

scene.render.film_transparent = True
scene.render.image_settings.color_mode = 'RGBA'

camera = stand
camera.data.dof.use_dof, cycles.denoising_input_passes = False, 'RGB_ALBEDO_NORMAL'  # what a film before it may have left
aspect = float(flag('height', 1))  # of the width
camera.data.sensor_fit = 'VERTICAL'
camera.data.angle = math.radians(float(flag('lens', 32)))
# As near as leaves a twelfth of the picture free on every side, at any angle of the turn.
half = math.tan(camera.data.angle / 2)
sweep = max(math.hypot(x - middle.x, y - middle.y) for x in (low.x, high.x) for y in (low.y, high.y))
rims = [Vector((sweep * math.cos(k * math.pi / 12), sweep * math.sin(k * math.pi / 12), z - middle.z)) for k in range(24) for z in (low.z, high.z)]
# The camera and the lights stand still, and the object turns, as in a studio and as on the stage.
def look(across, up):
    turn.rotation_euler.z = -math.radians(across)
    e = math.radians(up)
    back = Vector((0, -math.cos(e), math.sin(e)))
    turned = back.to_track_quat('Z', 'Y')
    right, over = turned @ Vector((1, 0, 0)), turned @ Vector((0, 1, 0))
    far = max(p @ back + max(abs(p @ over) / half, abs(p @ right) * aspect / half) * 1.2 for p in rims)
    camera.location, camera.rotation_euler = middle + back * far, turned.to_euler()
# The shadow, in the colour of the ground it falls on (theme.shade(), blocks/theme.js): its hue kept, less light on it, yellows
# leaning to ochre. The floor holds how much light is missing; a page lays the picture on in sRGB, so that becomes a lightness.
DEEP = 0.4
def shade(rgb, depth):
    light = np.array([[0.4122, 0.5363, 0.0514], [0.2119, 0.6807, 0.1074], [0.0883, 0.2817, 0.63]]) @ rgb
    L, A, B = np.array([[0.2105, 0.7936, -0.0041], [1.978, -2.4286, 0.4506], [0.0259, 0.7828, -0.8087]]) @ np.cbrt(light)
    hue, chroma = math.atan2(B, A), math.hypot(A, B)
    hue -= 0.32 * min(1, chroma / 0.1) * max(0, 1 - abs(math.degrees(hue) - 102) / 35)
    a, b = chroma * depth * math.cos(hue), chroma * depth * math.sin(hue)
    cones = (np.array([[1, 0.3963, 0.2158], [1, -0.1056, -0.0639], [1, -0.0895, -1.2915]]) @ np.array([L * depth, a, b])) ** 3
    out = np.clip(np.array([[4.0767, -3.3077, 0.231], [-1.2685, 2.6098, -0.3413], [-0.0042, -0.7034, 1.7076]]) @ cones, 0, 1)
    return np.where(out <= 0.0031308, out * 12.92, 1.055 * out ** (1 / 2.4) - 0.055)
on = flag('on', 'ground' if 'ground' in roles else None)
dark = shade(np.array(role(on)[:3]), DEEP) if on else np.zeros(3)
def pixels(path):
    picture = bpy.data.images.load(path)
    px = np.empty(picture.size[0] * picture.size[1] * 4, dtype=np.float32)
    picture.pixels.foreach_get(px)
    return picture, px.reshape(picture.size[1], picture.size[0], 4)
def shoot(path, width, samples):
    scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = width, round(width * aspect), 100
    # Once more without the floor, cheaply: how much of each pixel is the object. Its edge and the shadow behind it share pixels.
    alone = os.path.join(bpy.app.tempdir, 'alone.webp')
    floor.hide_render = True
    cycles.samples, cycles.max_bounces = 16, 0
    draw(alone, 'the outline of the object', channels=3)
    floor.hide_render = False
    cycles.samples, cycles.max_bounces = samples, deep
    draw(path, 'the picture')
    mask, only = pixels(alone)
    picture, px = pixels(path)
    thing, both = only[..., 3], px[..., 3]
    missing = np.clip((both - thing) / np.maximum(1 - thing, 1e-3), 0, 1)
    shadow = np.clip((1 - np.cbrt(1 - missing)) / (1 - DEEP), 0, 1)
    # It has gone before the picture ends: the object keeps a twelfth of it free all round.
    high, wide = thing.shape
    x, y = np.minimum(np.arange(wide), np.arange(wide)[::-1]) / wide, np.minimum(np.arange(high), np.arange(high)[::-1]) / high
    edge = np.clip(np.minimum(x[None, :], y[:, None]) * 6, 0, 1)
    shadow *= edge * edge * (3 - 2 * edge) * (1 - thing)
    alpha = thing + shadow
    px[..., :3] = (px[..., :3] * both[..., None] + dark * shadow[..., None]) / np.maximum(alpha, 1e-3)[..., None]
    px[..., 3] = alpha
    picture.pixels.foreach_set(np.clip(px, 0, 1).ravel())
    picture.save(filepath=path, quality=int(flag('quality', 82)))
    bpy.data.images.remove(picture)
    bpy.data.images.remove(mask)
    os.remove(alone)

if '--look' in args:
    for name, across, up in (('front', 0, 6), ('turned', 35, 18), ('side', 90, 6), ('above', 20, 62)):
        look(across, up)
        shoot(os.path.join(out, 'look', name + '.webp'), 640, 24)
    say(f'pictures  {os.path.join(out, "look")}')

# One part fills the picture, as near as the page will ever go: what gives it away shows here and nowhere else.
def points_of(parts):
    graph, points = bpy.context.evaluated_depsgraph_get(), []
    for o in parts:
        made = o.evaluated_get(graph)
        mesh = made.to_mesh()
        points += [made.matrix_world @ mesh.vertices[i].co for i in range(0, len(mesh.vertices), max(1, len(mesh.vertices) // 150))]
        made.to_mesh_clear()
    return points
def covered(points, eye, names):
    # How much of it lies behind something else, or inside it.
    graph, hits = bpy.context.evaluated_depsgraph_get(), 0
    for p in points:
        hit, *_, thing, _ = scene.ray_cast(graph, eye, (p - eye).normalized(), distance=(p - eye).length * 0.999)
        hits += hit and thing.name not in names
    return round(hits / len(points), 1)
if flag('close'):
    for name in flag('close').split(','):
        parts = named('close', name)
        names, plain_name = {o.name for o in parts}, re.sub(r'[^\w.-]+', '_', name)  # "a/b: c" is no file
        def seen_from(side, across, up):
            turn.rotation_euler.z = -side
            bpy.context.view_layer.update()
            box = [o.matrix_world @ Vector(c) for o in parts for c in o.bound_box]
            heart = Vector((max(c) + min(c)) / 2 for c in zip(*box))
            e, w = math.radians(up), math.radians(across)
            back = Vector((-math.sin(w) * math.cos(e), -math.cos(w) * math.cos(e), math.sin(e)))
            far = max((c - heart).length for c in box) / math.tan(camera.data.angle / 2) * max(1, aspect) * 0.95
            camera.location, camera.rotation_euler = heart + back * far, back.to_track_quat('Z', 'Y').to_euler()
            return heart
        # The side of the object it is on comes to the front, and turns further where something stands before it there.
        outward = seen_from(0, 0, 0) - middle
        front = math.atan2(outward.x, -outward.y) if outward.xy.length > reach / 10 else 0
        for which, across, up in (('a', 28, 14), ('b', -50, 34)):
            def hidden(more):
                seen_from(front + math.radians(more), across, up)
                return covered(points_of(parts), camera.location, names)
            tried = {more: hidden(more) for more in (0, 40, -40, 80, -80, 130, -130, 180)}
            best = min(tried, key=tried.get)
            seen_from(front + math.radians(best), across, up)
            away = [o for o in things if o not in parts and not o.hide_render] if tried[best] > 0.9 else []
            if away and which == 'a': say(f'close     {name} is out of sight from every side: here it is without the rest')
            for o in away: o.hide_render = True
            shoot(os.path.join(out, 'close', f'{plain_name}-{which}.webp'), 1100, 64)
            for o in away: o.hide_render = False
    say(f'close     {os.path.join(out, "close")}')

if '--turn' in args or '--still' in args:
    across, up = map(float, flag('view', '25,12').split(','))
    count, samples = int(flag('turn', 1)), int(flag('samples', 96))
    for width in map(int, flag('widths', '1600,800').split(',')):
        folder, bytes = os.path.join(out, f'w{width}'), 0
        for i in range(count):
            look(across - 360 * i / count, up)
            path = os.path.join(folder, f'{i:03}.webp')
            shoot(path, width, samples)
            bytes += os.path.getsize(path)
        say(f'frames    {count} at {width}px, {bytes / 1024 / count:.0f} KB each: {folder}')
