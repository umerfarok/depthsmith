# depthsmith model, the half that runs inside Blender. Start it with model.mjs, which explains the options.
import math, os, re, shutil, sys, zlib
import bpy
import numpy as np
from mathutils import Matrix, Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True  # the skill's folder is read, never written to
import matter, shape

args = sys.argv[sys.argv.index('--') + 1:]
def flag(name, default=None): return args[args.index('--' + name) + 1] if '--' + name in args else default
def say(line): print('| ' + line, flush=True)
def fail(line): raise SystemExit(line)
source, out = os.path.abspath(args[0]), os.path.abspath(flag('out', '.depthsmith/model'))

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
    return (*put, 1.0)

# A place brings light of its own: light(hour) in the script sets it with these two.
# seen: what the camera sees where nothing stands, whatever the sky gives in light: role('paper'), and a film melts into the page.
def sky(color, strength=1.0, seen=None):
    world = bpy.data.worlds.new('sky')
    if not world.node_tree: world.use_nodes = True
    back = next(n for n in world.node_tree.nodes if n.type == 'BACKGROUND')
    back.inputs['Color'].default_value, back.inputs['Strength'].default_value = color, strength
    if seen:
        tree, end = world.node_tree, next(n for n in world.node_tree.nodes if n.type == 'OUTPUT_WORLD').inputs['Surface']
        page, both, ray = (tree.nodes.new(k) for k in ('ShaderNodeBackground', 'ShaderNodeMixShader', 'ShaderNodeLightPath'))
        page.inputs['Color'].default_value = untoned(seen)
        tree.links.new(ray.outputs['Is Camera Ray'], both.inputs[0])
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

# The camera of a shot, for shot(p) in the script: where it stands, what it looks at, what is sharp (focus) and how deep the sharp
# part is, in metres (sharp): a finger's width for a close-up, nothing said for all of it.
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
        cam.data.dof.focus_distance, cam.data.dof.aperture_fstop = away, max(0.1, sharp * (lens / 1000) ** 2 / (2 * 0.00003 * away ** 2))

light = shot = apart = None
if source.endswith('.blend'): bpy.ops.wm.open_mainfile(filepath=source)
else:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if source.endswith(('.glb', '.gltf')): bpy.ops.import_scene.gltf(filepath=source)
    elif source.endswith('.py'):
        code = compile(open(source, encoding='utf-8').read(), source, 'exec')
        build = {'bpy': bpy, 'math': math, 'Vector': Vector, 'role': role, 'linear': linear, 'material': material, 'finish': finish, 'sky': sky, 'lamp': lamp, 'camera': camera, **matter.ALL, **shape.ALL, '__file__': source, '__name__': 'build'}
        exec(code, build)
        light, shot, apart = build.get('light'), build.get('shot'), build.get('apart')
    else: fail('model.mjs takes a .py that builds the object, a .blend or a .glb')
scene = bpy.context.scene
bpy.context.view_layer.update()
KINDS = {'MESH', 'CURVE', 'SURFACE', 'FONT', 'META'}
things = [o for o in scene.objects if o.type in KINDS and not o.hide_render]
if not things: fail('Nothing was built: the scene has no meshes')

# What was made: the size in millimetres and the triangles of every part, heaviest first.
graph = bpy.context.evaluated_depsgraph_get()
low, high, counts = Vector((1e9,) * 3), Vector((-1e9,) * 3), []
for o in things:
    made = o.evaluated_get(graph)
    mesh = made.to_mesh()
    mesh.calc_loop_triangles()
    counts.append((len(mesh.loop_triangles), o))
    for v in mesh.vertices:
        p = made.matrix_world @ v.co
        low, high = Vector(map(min, low, p)), Vector(map(max, high, p))
    made.to_mesh_clear()
size, middle, total = high - low, (low + high) / 2, sum(n for n, _ in counts)
say(f'size      {size.x * 1000:.0f} x {size.y * 1000:.0f} x {size.z * 1000:.0f} mm (wide, deep, high), standing on z = {low.z * 1000:.1f} mm')
say(f'triangles {total}: ' + ', '.join(f'{o.name} {n}' for n, o in sorted(counts, key=lambda c: -c[0])[:8]))
bare = [o.name for _, o in counts if not any(s.material for s in o.material_slots)]
if bare: say(f'no material on {", ".join(bare[:8])}')

baked, skin, film = flag('bake'), flag('skin'), flag('film')
pictures = bool({'--look', '--turn', '--still', '--close', '--film'} & set(args))
if film and not shot: fail('--film: the script has no shot(p) to call')
if skin and not flag('glb'): fail('--skin writes the surfaces into the model: name it with --glb')
hours = flag('hours', '').split(',') if flag('hours') else ['']
if flag('hours') and not light: fail('--hours: the script has no light(hour) to call')
if baked and not flag('glb'): fail('--bake writes the light beside the model: name it with --glb')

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
    say(f'rendering on the {"graphics card" if cycles.device == "GPU" else "processor: slow, so keep --samples and --turn low"}')

# The light: what light(hour) sets, or the studio of blocks/studio.js, sized to the object. three.js has y up: (x, y, z) there is
# (x, -z, y) here. The file's own lamps stay dark.
reach = max(size) / 2
stand = bpy.data.objects.new('camera', bpy.data.cameras.new('camera'))
scene.collection.objects.link(stand)
scene.camera = stand
stand.data.clip_start = reach / 500
def relight(hour):
    for o in [o for o in scene.objects if o.type == 'LIGHT']: bpy.data.objects.remove(o)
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

# Baked light: what reaches every surface, written into one picture on a second set of texture coordinates. The page multiplies its
# colours by it (blocks/model.js, light), so shadows are soft and true and cost nothing to draw.
BRIGHTEST = 2.0  # this much light is white in the picture; model.js has the same number
def principled(m): return next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
def used(): return list(dict.fromkeys(s.material for o in things for s in o.material_slots if s.material))
def unwrap():
    # Every part gets a mesh of its own, as it is seen: rounded edges are real, and two copies of a chair stand in different light.
    bpy.ops.object.select_all(action='DESELECT')
    for o in things: o.select_set(True)
    bpy.context.view_layer.objects.active = things[0]
    bpy.ops.object.make_single_user(object=True, obdata=True)
    bpy.ops.object.convert(target='MESH')
    for o in things: o.data.uv_layers.active = o.data.uv_layers.new(name='light')
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(72), island_margin=0.002)
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.average_islands_scale()
    # A part the camera comes close to asks for more of the picture: knob['close'] = 3 in the script is three times as fine.
    bpy.ops.object.mode_set(mode='OBJECT')
    for o in things:
        if o.get('close'):
            for corner in o.data.uv_layers['light'].data: corner.uv = corner.uv * float(o['close'])
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(rotate=True, margin_method='SCALED', margin=0.003)
    bpy.ops.object.mode_set(mode='OBJECT')
# Baked as one: Blender starts again for every object, and a room has a hundred. Each part remembers its own space and its own lot,
# which the patterns of matter.py ask an object for, so no two boards become the same board on the way.
def remember():
    for o in things:
        lot, own = o.data.attributes.new('lot', 'FLOAT', 'POINT'), o.data.attributes.new('own', 'FLOAT_VECTOR', 'POINT')
        lot.data.foreach_set('value', [zlib.crc32(o.name.encode()) / 2 ** 32] * len(o.data.vertices))
        own.data.foreach_set('vector', [c for v in o.data.vertices for c in v.co])
    for m in used():
        tree = m.node_tree
        for n in list(tree.nodes):
            kind = {'TEX_COORD': (3, 'own', 1), 'OBJECT_INFO': (5, 'lot', 2)}.get(n.type)
            if not kind or not n.outputs[kind[0]].links: continue
            kept = tree.nodes.new('ShaderNodeAttribute')
            kept.attribute_name = kind[1]
            for link in list(n.outputs[kind[0]].links): tree.links.new(kept.outputs[kind[2]], link.to_socket)
def joined():
    for o in things: o.hide_render = False
    bpy.ops.object.select_all(action='DESELECT')
    for o in things: o.select_set(True)
    bpy.context.view_layer.objects.active = things[0]
    bpy.ops.object.duplicate()
    bpy.ops.object.join()
    for o in things: o.hide_render = True
    return bpy.context.view_layer.objects.active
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
def grid(image, px):
    got = np.empty(px * px * 4, dtype=np.float32)
    image.pixels.foreach_get(got)
    return got.reshape(px, px, 4)

# Skins: the patterns of matter.py live in Blender only. Here they are written into three textures that all parts share: the colour,
# then crevices, roughness and metal in one, then the relief. The model carries them, and any light falls on them as on the original.
def dress(px):
    margin, names = max(4, px // 256), used()
    def baked_as(kind, image, **how):
        clear = onto(image)
        bpy.ops.object.bake(type=kind, margin=margin, use_clear=True, **how)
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
    value_of('Base Color', colour); value_of('Roughness', rough); value_of('Metallic', metal)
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
    colour, relief, pack = kept('skin', grid(colour, px)[..., :3], seen=True), kept('relief', grid(relief, px)[..., :3]), \
        kept('pack', np.stack([grid(i, px)[..., 0] for i in (hollow, rough, metal)], axis=2))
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
        parts = tree.nodes.new('ShaderNodeSeparateColor')
        tree.links.new(picture(pack), parts.inputs[0])
        tree.links.new(picture(colour), shader.inputs['Base Color'])
        tree.links.new(parts.outputs[1], shader.inputs['Roughness'])
        tree.links.new(parts.outputs[2], shader.inputs['Metallic'])
        bent = tree.nodes.new('ShaderNodeNormalMap')
        tree.links.new(picture(relief), bent.inputs['Color'])
        tree.links.new(bent.outputs[0], shader.inputs['Normal'])
        group = tree.nodes.new('ShaderNodeGroup'); group.node_tree = gltf
        tree.links.new(parts.outputs[0], group.inputs['Occlusion'])
    say(f'skin      three pictures, {px}px, on {len(names)} materials')

def bake(px):
    shiny = False
    raw = canvas('raw', px)
    kept = []
    for m in used():
        node = m.node_tree.nodes.new('ShaderNodeTexImage')
        node.image, m.node_tree.nodes.active = raw, node
        shader = principled(m)
        # Metal and glass have no colour of their own to light, and would bake black. Only the light is wanted here.
        for key in ('Metallic', 'Transmission Weight'):
            if shader and shader.inputs[key].default_value:
                shiny = True
                kept.append((shader.inputs[key], shader.inputs[key].default_value))
                shader.inputs[key].default_value = 0
        kept.append((m.node_tree.nodes, node))
    cycles.samples = int(flag('samples', 256))
    stem = os.path.splitext(os.path.abspath(flag('glb')))[0]
    for hour in hours:
        relight(hour)
        bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=max(4, px // 256), use_clear=True)
        got = np.empty(px * px * 4, dtype=np.float32)
        raw.pixels.foreach_get(got)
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
    for place, value in kept:
        if hasattr(place, 'remove'): place.remove(value)
        else: place.default_value = value
    return shiny

shiny = True
if baked or skin:
    unwrap()
    remember()
    if baked:
        whole = joined()
        shiny = bake(int(baked))
        bpy.data.objects.remove(whole)
    if skin:
        # A lid that is shut has a dark side, and would keep it when it opens: apart() moves such things out of each other's way.
        stood = [(o, o.matrix_basis.copy()) for o in scene.objects]
        if apart: apart(); bpy.context.view_layer.update()
        whole = joined()
        for o, place in stood: o.matrix_basis = place
        dress(int(skin))
        bpy.data.objects.remove(whole)
    for o in things:
        o.hide_render = False
        for name in ('lot', 'own'): o.data.attributes.remove(o.data.attributes[name])
if flag('glb'):
    target = os.path.abspath(flag('glb'))
    os.makedirs(os.path.dirname(target), exist_ok=True)
    bpy.ops.object.select_all(action='DESELECT')
    for o in things:
        while o: o.select_set(True); o = o.parent  # with the groups it hangs in: a lid made of three pieces moves as one part
    # Which way a face looks matters only to live light: a place whose light is baked goes without.
    bpy.ops.export_scene.gltf(filepath=target, export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_normals=shiny, export_tangents=False, export_image_format='WEBP' if skin else 'AUTO', export_image_quality=84, export_draco_mesh_compression_enable='--draco' in args)

if not pictures: raise SystemExit(0)
for name in filter(None, flag('without', '').split(',')):
    part = next((o for o in things if o.name == name), None)
    if not part: fail(f'--without: no part "{name}". One of {", ".join(sorted(o.name for o in things))}')
    for o in (part, *part.children_recursive): o.hide_render = True

cycles.use_denoising = True
scene.render.use_persistent_data = True
scene.view_settings.view_transform = 'Khronos PBR Neutral'
scene.render.image_settings.file_format = 'WEBP'
scene.render.image_settings.quality = int(flag('quality', 82))

def lit(path):
    picture = bpy.data.images.load(path)
    px = np.empty(picture.size[0] * picture.size[1] * 4, dtype=np.float32)
    picture.pixels.foreach_get(px)
    bpy.data.images.remove(picture)
    return px.reshape(-1, 4)[:, :3].max() > 0.02

# A film: the script's own camera, moved by the scroll. shot(p) sets it for every p from 0 to 1, and moves what moves.
if film:
    relight(hours[0])
    shape = float(flag('height', 0.5625))
    tall = shape > 1
    count, asked, sharp = int(film), flag('at') or flag('sharp'), '--sharp' in args
    scene.render.image_settings.color_mode = 'RGBA' if '--clear' in args else 'RGB'
    scene.render.film_transparent = '--clear' in args
    cycles.samples = int(flag('samples', 384 if sharp else 128))
    if sharp: scene.render.image_settings.quality = int(flag('quality', 90))
    for width in map(int, flag('widths', '780' if tall else '1600').split(',')):
        named = width
        if sharp: width = round(width * 1.5)
        scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = width, round(width * shape), 100
        folder, shown = os.path.join(out, ('try' if asked and not sharp else f'film{"-tall" if tall else ""}-w{named}')), []
        if not sharp: shutil.rmtree(folder, ignore_errors=True)  # frames of an earlier film would play on in this one
        for i, p in enumerate(map(float, asked.split(','))) if asked else ((i, i / max(1, count - 1)) for i in range(count)):
            shot(p, tall) if shot.__code__.co_argcount > 1 else shot(p)
            path = os.path.join(folder, (f'sharp-{p:.2f}' if sharp else f'{"tall-" if tall else ""}{p:.2f}' if asked else f'{i:03}') + '.webp')
            scene.render.filepath = path
            bpy.ops.render.render(write_still=True)
            # A busy graphics card can give back an empty frame and call it done.
            if not lit(path):
                bpy.ops.render.render(write_still=True)
                if not lit(path): fail(f'film: frame {i} came out black twice. Is anything else using the graphics card? {path}')
            shown.append(os.path.getsize(path))
        say(f'film      {len(shown)} frames at {width}px, {sum(shown) / 1024 / len(shown):.0f} KB each, {sum(shown) / 1048576:.1f} MB: {folder}')
    if not {'--look', '--turn', '--still', '--close'} & set(args): raise SystemExit(0)

turn = bpy.data.objects.new('turn', None)
turn.location = (middle.x, middle.y, 0)
scene.collection.objects.link(turn)
bpy.context.view_layer.update()
# Everything that stands on its own turns: a group (an empty, a rig) takes its parts along.
for o in scene.objects:
    if o.parent is None and o is not turn and o.type not in ('CAMERA', 'LIGHT'): o.parent, o.matrix_parent_inverse = turn, turn.matrix_world.inverted()
relight(hours[0])
# A floor that shows only what the object keeps from the light.
bpy.ops.mesh.primitive_plane_add(size=reach * 40, location=(middle.x, middle.y, low.z))
floor = bpy.context.object
floor.is_shadow_catcher = True

scene.render.film_transparent = True
scene.render.image_settings.color_mode = 'RGBA'

camera = stand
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
    def render(to, count, bounces):
        cycles.samples, cycles.max_bounces, scene.render.filepath = count, bounces, to
        bpy.ops.render.render(write_still=True)
    # Once more without the floor, cheaply: how much of each pixel is the object. Its edge and the shadow behind it share pixels.
    alone = path + '.alone.webp'
    floor.hide_render = True
    render(alone, 16, 0)
    floor.hide_render = False
    render(path, samples, 12)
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

# One part alone fills the picture, as near as the page will ever go: what gives it away shows here and nowhere else.
if flag('close'):
    for name in flag('close').split(','):
        part = next((o for o in things if o.name == name), None)
        if not part: fail(f'--close: no part "{name}". One of {", ".join(sorted(o.name for o in things))}')
        turn.rotation_euler.z = 0
        bpy.context.view_layer.update()
        box = [part.matrix_world @ Vector(c) for c in part.bound_box]
        heart, wide = sum(box, Vector()) / 8, max((a - b).length for a in box for b in box) / 2
        for side, across, up in (('a', 28, 14), ('b', -50, 34)):
            e, w = math.radians(up), math.radians(across)
            back = Vector((-math.sin(w) * math.cos(e), -math.cos(w) * math.cos(e), math.sin(e)))
            camera.location, camera.rotation_euler = heart + back * wide / math.tan(camera.data.angle / 2) * 0.95, back.to_track_quat('Z', 'Y').to_euler()
            shoot(os.path.join(out, 'close', f'{name}-{side}.webp'), 1100, 64)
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
