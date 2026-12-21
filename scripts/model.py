# depthsmith model, the half that runs inside Blender. Start it with model.mjs, which explains the options.
import math, os, re, sys
import bpy
import numpy as np
from mathutils import Vector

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

if source.endswith('.blend'): bpy.ops.wm.open_mainfile(filepath=source)
else:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if source.endswith(('.glb', '.gltf')): bpy.ops.import_scene.gltf(filepath=source)
    elif source.endswith('.py'):
        code = compile(open(source, encoding='utf-8').read(), source, 'exec')
        exec(code, {'bpy': bpy, 'math': math, 'Vector': Vector, 'role': role, 'linear': linear, 'material': material, 'finish': finish, '__file__': source, '__name__': 'build'})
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

if flag('glb'):
    target = os.path.abspath(flag('glb'))
    os.makedirs(os.path.dirname(target), exist_ok=True)
    bpy.ops.object.select_all(action='DESELECT')
    for o in things: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=target, export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_draco_mesh_compression_enable='--draco' in args)

if not ({'--look', '--turn', '--still'} & set(args)): raise SystemExit(0)
for name in filter(None, flag('without', '').split(',')):
    part = next((o for o in things if o.name == name), None)
    if not part: fail(f'--without: no part "{name}". One of {", ".join(sorted(o.name for o in things))}')
    for o in (part, *part.children_recursive): o.hide_render = True

# The studio of blocks/studio.js, sized to the object. three.js has y up: (x, y, z) there is (x, -z, y) here.
reach = max(size) / 2
ambient = role('ground') if 'ground' in roles else (1, 1, 1, 1)
rim = role('object') if 'object' in roles else (1, 1, 1, 1)
turn = bpy.data.objects.new('turn', None)
turn.location = (middle.x, middle.y, 0)
scene.collection.objects.link(turn)
bpy.context.view_layer.update()
for o in scene.objects:
    if o.type in KINDS and o.parent is None: o.parent, o.matrix_parent_inverse = turn, turn.matrix_world.inverted()
world = bpy.data.worlds.new('room')
if not world.node_tree: world.use_nodes = True
back = next(n for n in world.node_tree.nodes if n.type == 'BACKGROUND')
back.inputs['Color'].default_value, back.inputs['Strength'].default_value = ambient, 0.35
scene.world = world
for at, wide, colour, power in [((0.5, 6, 2.5), (7, 4), (1, 1, 1, 1), 4.6), ((-6, 1, 3), (1.6, 7), (1, 1, 1, 1), 2.6), ((5.5, 1.5, -4), (2.2, 8), rim, 6), ((1.5, 2.5, 9), (14, 9), (1, 1, 1, 1), 1.7)]:
    # Lamps, not glowing panels: a panel is a thing in the scene, and the floor would count its light instead of the shadow.
    box = bpy.data.objects.new('softbox', bpy.data.lights.new('softbox', 'AREA'))
    box.data.shape, box.data.size, box.data.size_y = 'RECTANGLE', wide[0] * reach, wide[1] * reach
    box.data.color, box.data.energy = colour[:3], power * math.pi * box.data.size * box.data.size_y  # so its face is as bright as studio.js has it
    box.location = middle + Vector((at[0], -at[2], at[1])) * reach
    box.rotation_euler = (middle - box.location).to_track_quat('-Z', 'Y').to_euler()
    scene.collection.objects.link(box)
# The stage's key light, from the same side and as strong, and a floor that shows only what the object keeps from it.
key = bpy.data.objects.new('key', bpy.data.lights.new('key', 'SUN'))
key.data.energy, key.data.angle = 1.4, math.radians(12)
key.rotation_euler = Vector((-3, 5, -4)).to_track_quat('-Z', 'Y').to_euler()
scene.collection.objects.link(key)
bpy.ops.mesh.primitive_plane_add(size=reach * 40, location=(middle.x, middle.y, low.z))
floor = bpy.context.object
floor.is_shadow_catcher = True

scene.render.engine = 'CYCLES'
cycles = scene.cycles
prefs = bpy.context.preferences.addons['cycles'].preferences
for kind in ('OPTIX', 'CUDA', 'HIP', 'METAL', 'ONEAPI'):
    try: prefs.compute_device_type = kind
    except TypeError: continue
    prefs.get_devices()
    if any(d.type == kind for d in prefs.devices):
        for d in prefs.devices: d.use = d.type == kind
        cycles.device = 'GPU'
        break
say(f'rendering on the {"graphics card" if cycles.device == "GPU" else "processor: slow, so keep --samples and --turn low"}')
cycles.use_denoising = True
scene.render.film_transparent = True
scene.render.use_persistent_data = True
scene.view_settings.view_transform = 'Khronos PBR Neutral'
scene.render.image_settings.file_format = 'WEBP'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.image_settings.quality = 82

camera = bpy.data.objects.new('camera', bpy.data.cameras.new('camera'))
scene.collection.objects.link(camera)
scene.camera = camera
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
    picture.save(filepath=path, quality=82)
    bpy.data.images.remove(picture)
    bpy.data.images.remove(mask)
    os.remove(alone)

if '--look' in args:
    for name, across, up in (('front', 0, 6), ('turned', 35, 18), ('side', 90, 6), ('above', 20, 62)):
        look(across, up)
        shoot(os.path.join(out, 'look', name + '.webp'), 640, 24)
    say(f'pictures  {os.path.join(out, "look")}')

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
