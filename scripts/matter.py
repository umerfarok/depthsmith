# depthsmith matter: what things are made of, as Blender materials that hold up close. model.py hands these to a build script.
#
#   wood('ash', linear('#d9b98a'), along='z')              growth lines, pores and flecks along the part's own axis
#   brushed('steel', linear('#d2d4d6'), along='x')         sheet and bar: straight marks one way, and the hands since
#   lathed('brass', linear('#e6cd92'), axis='z')           whatever is round: fine rings about its axis, and a fan of light
#   wood('top', linear('#c49a62'), along='x', boards=0.15)  anything wider than a hand is glued from boards
#   cast('body', role('object'))                           paint or enamel over a casting: a skin that is not quite flat. More coat is
#                                                          more mirror, and washes a colour that has to stay the brand's
#   paint('door', role('object'))                          a large flat panel, sprayed: a car, a fridge, a machine. cast() makes clouds there
#   stone('step', linear('#b9b2a6'))                       a ground of grains and specks
#   cloth('apron', role('object'), uneven=0.6)             a weave: 1 is linen, 0 with sheen=0.25 is felt
#   bricks('wall', linear('#a4553a'), linear('#cfc4b2'))   courses, each brick a tone of its own
#   glass('bottle')                                        clear, and never quite flat. A colour tints it, roughness frosts it
#   liquid('tea', linear('#b8651c'), depth=0.06)           the colour you see through that much of it: poured() puts it in a glass
#   printed('label', 'label.png', 0.06, 0.04)              a picture beside the script, that wide and high, on a label() or a sheet()
#   worn(ash, edge=0.4, dirt=0.4)                          any of them, or your own material(): edges rubbed lighter, corners darker
#
# Metal is paler than it looks, since most of what you see in it is the room: brass is about #e6cd92, copper #efb394, steel #d2d4d6,
# gold #ffdf9b. Sizes are metres, measured on the part itself, so a pattern is as fine on a spoon as it is on a door: look at a photograph of the
# real thing beside a ruler, and set it. Every object starts its pattern at another place: no two boards are the same board.
# The patterns are worked out as the picture is made. For a live scene, model.mjs --skin writes them into textures.
import math, os
import bpy

folder = '.'  # model.py says where the script lies

def nodes_of(m):
    if not m.node_tree: m.use_nodes = True
    nodes = m.node_tree.nodes
    return m.node_tree, next(n for n in nodes if n.type == 'BSDF_PRINCIPLED')

class Graph:
    """Nodes, written as sums. Every method gives a socket."""
    def __init__(self, m):
        self.tree, self.shader = nodes_of(m)
        self.metres = None
    def add(self, kind, _out=0, _set=None, **inputs):
        n = self.tree.nodes.new(kind)
        for key, value in (_set or {}).items(): setattr(n, key, value)
        for key, value in inputs.items():
            socket = n.inputs[int(key[1:])] if key[0] == 'i' and key[1:].isdigit() else n.inputs[key.replace('_', ' ')]
            self.put(value, socket)
        return n.outputs[_out]
    def put(self, value, socket):
        if hasattr(value, 'links'): self.tree.links.new(value, socket)
        else: socket.default_value = value
    def math(self, op, a, b=0.0, c=0.0): return self.add('ShaderNodeMath', _set={'operation': op}, i0=a, i1=b, i2=c)
    def step(self, value, low, high, to_low=0.0, to_high=1.0):
        return self.add('ShaderNodeMapRange', _set={'interpolation_type': 'SMOOTHSTEP'}, Value=value, From_Min=low, From_Max=high, To_Min=to_low, To_Max=to_high)
    def either(self, a, b, amount): return self.math('ADD', self.math('MULTIPLY', a, self.math('SUBTRACT', 1.0, amount)), self.math('MULTIPLY', b, amount))
    def mix(self, amount, a, b):
        n = self.tree.nodes.new('ShaderNodeMix')
        n.data_type = 'RGBA'
        self.put(amount, n.inputs[0]); self.put(a, n.inputs[6]); self.put(b, n.inputs[7])
        return n.outputs[2]
    def noise(self, at, size, detail=3.0, rough=0.55, bend=0.0):
        return self.add('ShaderNodeTexNoise', Vector=at, Scale=1 / size, Detail=detail, Roughness=rough, Distortion=bend)
    def own(self):
        """The part's own space, in metres: a cube of 1 that is scaled to 0.1 has a grain as wide as one built at that size."""
        if not self.metres:
            sides = [self.add('ShaderNodeVectorMath', _out=1, _set={'operation': 'LENGTH'}, i0=self.add('ShaderNodeVectorTransform', _set={'vector_type': 'VECTOR', 'convert_from': 'OBJECT', 'convert_to': 'WORLD'}, Vector=axis)) for axis in ((1, 0, 0), (0, 1, 0), (0, 0, 1))]
            self.metres = self.add('ShaderNodeVectorMath', _set={'operation': 'MULTIPLY'}, i0=self.add('ShaderNodeTexCoord', _out=3), i1=self.add('ShaderNodeCombineXYZ', X=sides[0], Y=sides[1], Z=sides[2]))
        return self.metres
    def place(self, along=None, stretch=1.0):
        """The same, moved for every object, and drawn out along one axis."""
        own = self.own()
        lot = self.add('ShaderNodeObjectInfo', _out=5)
        shift = self.add('ShaderNodeCombineXYZ', X=self.math('MULTIPLY', lot, 7.3), Y=self.math('MULTIPLY', lot, 13.1), Z=self.math('MULTIPLY', lot, 3.7))
        at = self.add('ShaderNodeVectorMath', _set={'operation': 'ADD'}, i0=own, i1=shift)
        if along is None: return at
        scale = [1.0, 1.0, 1.0]
        scale['xyz'.index(along)] = 1 / stretch
        return self.add('ShaderNodeVectorMath', _set={'operation': 'MULTIPLY'}, i0=at, i1=tuple(scale))
    def bump(self, height, depth):
        old = self.shader.inputs['Normal']
        under = old.links[0].from_socket if old.links else None
        n = self.tree.nodes.new('ShaderNodeBump')
        n.inputs['Distance'].default_value = depth
        self.put(height, n.inputs['Height'])
        if under: self.tree.links.new(under, n.inputs['Normal'])
        self.tree.links.new(n.outputs[0], old)
    def set(self, name, value): self.put(value, self.shader.inputs[name])
    def get(self, name):
        s = self.shader.inputs[name]
        return s.links[0].from_socket if s.links else (tuple(s.default_value) if hasattr(s.default_value, '__len__') else s.default_value)

def tint(color, by, warm=0.0): return (min(1, color[0] * by * (1 + warm)), min(1, color[1] * by), min(1, color[2] * by * (1 - warm)), 1.0)

def make(name):
    m = bpy.data.materials.new(name)
    return m, Graph(m)

def wood(name, color, dark=None, along='z', line=0.0045, fleck=0.001, flecks=0.3, late=0.26, roughness=0.42, coat=0.1, boards=0):
    """line: between two growth lines; fleck: how long a fleck is wide, near 0; flecks and late: how dark the flecks and the lines are.
    Close woods (maple, pear): fleck 0.0007, flecks 0.15. Open ones (oak, ash, walnut): fleck 0.0015, flecks 0.45, late 0.4.
    boards: the width of the boards that a wide thing is glued from, 0.12 to 0.18. No tree gives a table top in one piece."""
    m, g = make(name)
    dark = dark or tint(color, 0.5, 0.18)
    # A tree is rings about a heart, and a board is cut beside it: lines close together at its edges, wide arches in its middle where
    # the heart leans. Each part, and each board of a wide one, has a heart of its own, some twenty lines away.
    own = [g.add('ShaderNodeSeparateXYZ', _out=i, Vector=g.own()) for i in range(3)]
    length = own.pop('xyz'.index(along))
    lot, seam = g.add('ShaderNodeObjectInfo', _out=5), None
    if boards:
        each = [g.math('FLOOR', g.math('ADD', g.math('DIVIDE', side, boards), 0.5)) for side in own]
        own = [g.math('SUBTRACT', side, g.math('MULTIPLY', n, boards)) for side, n in zip(own, each)]
        lot = g.add('ShaderNodeTexWhiteNoise', _set={'noise_dimensions': '3D'}, Vector=g.add('ShaderNodeCombineXYZ', X=each[0], Y=each[1], Z=g.math('MULTIPLY', lot, 97.0)))
        seam = g.step(g.math('MAXIMUM', *(g.math('ABSOLUTE', side) for side in own)), boards / 2 - 0.0007, boards / 2 - 0.0002)
    turn = g.math('MULTIPLY', lot, 2 * math.pi)
    away = g.math('ADD', g.math('ADD', line * 16, g.math('MULTIPLY', g.math('FRACT', g.math('MULTIPLY', lot, 17.0)), line * 10)), g.math('MULTIPLY', length, 0.035))
    off = []
    for side, way, size in zip(own, ('COSINE', 'SINE'), (0.31, 0.23)):
        sway = g.math('MULTIPLY', g.math('SUBTRACT', g.noise(g.place(along, 6.0), size * line * 90, detail=2, rough=0.45), 0.5), line * 9)
        off.append(g.math('ADD', g.math('SUBTRACT', side, g.math('MULTIPLY', g.math(way, turn), away)), sway))
    years = g.math('DIVIDE', g.math('SQRT', g.math('ADD', g.math('POWER', off[0], 2.0), g.math('POWER', off[1], 2.0))), line)
    # Good years and lean ones.
    ring = g.math('FRACT', g.math('ADD', years, g.math('MULTIPLY', g.noise(g.add('ShaderNodeCombineXYZ', X=years, Y=g.math('MULTIPLY', lot, 50.0)), 5.0, detail=1), 3.0)))
    lines = g.math('SUBTRACT', g.step(ring, 0.35, 0.94), g.step(ring, 0.94, 1.0))
    def near_line(pattern, by): return g.math('ADD', pattern, g.math('MULTIPLY', lines, by))
    # No two flecks are cut alike: long ones, short faint ones, and places with hardly any.
    crowd = g.step(g.noise(g.place(along, 1.8), 0.017, detail=2, rough=0.6), 0.36, 0.68)
    depth = g.step(g.noise(g.place(along, 3.0), fleck * 2.6, detail=1), 0.32, 0.7, 0.25, 1.0)
    long_ = g.step(near_line(g.noise(g.place(along, 4.6), fleck, detail=1.6, rough=0.5), 0.05), 0.625, 0.7)
    short = g.step(near_line(g.noise(g.place(along, 2.7), fleck * 0.62, detail=2.2, rough=0.6), 0.04), 0.63, 0.74)
    marks = g.math('MULTIPLY', depth, g.math('ADD', g.math('MULTIPLY', long_, crowd), g.math('MULTIPLY', short, g.math('SUBTRACT', 0.85, g.math('MULTIPLY', crowd, 0.5)))))
    pores = g.step(near_line(g.noise(g.place(along, 15.0), fleck * 0.24, detail=2, rough=0.6), 0.06), 0.55, 0.72)
    slow = g.step(g.noise(g.place(along, 3.5), 0.085, detail=2.5), 0.3, 0.7)
    tone = g.mix(slow, tint(color, 0.93, 0.03), tint(color, 1.05, -0.02))
    if boards: tone = g.mix(g.math('FRACT', g.math('MULTIPLY', lot, 7.0)), tone, tint(color, 0.86, 0.04))
    tone = g.mix(g.math('MULTIPLY', lines, late), tone, dark)
    if boards: tone = g.mix(g.math('MULTIPLY', seam, 0.45), tone, tint(dark, 0.6))
    tone = g.mix(g.math('MULTIPLY', pores, 0.22), tone, dark)
    g.set('Base Color', g.mix(g.math('MULTIPLY', marks, flecks), tone, tint(dark, 0.85)))
    g.set('Roughness', g.math('ADD', g.math('MULTIPLY', pores, 0.14), g.step(slow, 0.0, 1.0, roughness - 0.05, roughness + 0.06)))
    g.set('Coat Weight', coat); g.set('Coat Roughness', 0.14)
    g.bump(g.math('SUBTRACT', 0.0, pores), fleck * 0.03)
    return m

def handled(g, color, size):
    # Handling dulls metal here and there. It does not change what metal it is.
    hands = g.noise(g.place(), size, detail=4, rough=0.6)
    g.set('Metallic', 1.0)
    g.set('Base Color', g.mix(g.step(hands, 0.35, 0.72), tint(color, 1.02), tint(color, 0.92, 0.01)))
    return g.step(hands, 0.52, 0.72, 0.0, 0.08)

def brushed(name, color, along='z', mark=0.0001, roughness=0.25, spread=0.09):
    m, g = make(name)
    dull = handled(g, color, 0.012)
    marks = g.noise(g.place(along, 90.0), mark * 3, detail=3, rough=0.7)
    g.set('Roughness', g.math('ADD', g.step(marks, 0.3, 0.7, roughness - spread / 2, roughness + spread / 2), dull))
    g.bump(marks, mark * 0.35)
    return m

def lathed(name, color, axis='z', mark=0.00008, roughness=0.24, spread=0.09, sheen=0.55):
    m, g = make(name)
    dull = handled(g, color, 0.016)
    own = g.tree.nodes.new('ShaderNodeSeparateXYZ'); g.put(g.own(), own.inputs[0])
    i = 'xyz'.index(axis)
    u, v = (own.outputs[k] for k in range(3) if k != i)
    out = g.math('SQRT', g.math('ADD', g.math('MULTIPLY', u, u), g.math('MULTIPLY', v, v)))
    marks = g.noise(g.add('ShaderNodeCombineXYZ', X=out, Y=own.outputs[i], Z=0.0), mark * 2.4, detail=3, rough=0.7)
    g.set('Roughness', g.math('ADD', g.step(marks, 0.3, 0.7, roughness - spread / 2, roughness + spread / 2), dull))
    # The light runs across the rings, and stands in the fan that says "turned" from any distance.
    g.set('Anisotropic', sheen)
    g.set('Tangent', g.add('ShaderNodeTangent', _set={'direction_type': 'RADIAL', 'axis': axis.upper()}))
    g.bump(marks, mark * 0.3)
    return m

def cast(name, color, grain=0.0009, roughness=0.42, coat=0.15):
    m, g = make(name)
    skin, slow = g.noise(g.place(), grain * 3, detail=2), g.noise(g.place(), grain * 90, detail=3)
    g.set('Base Color', g.mix(g.step(slow, 0.3, 0.7), tint(color, 0.95), tint(color, 1.04)))
    g.set('Roughness', g.step(slow, 0.3, 0.72, roughness - 0.07, roughness + 0.1))
    g.set('Coat Weight', coat); g.set('Coat Roughness', 0.08)
    g.bump(skin, grain * 0.06)
    return m

def paint(name, color, roughness=0.38, coat=1.0):
    # The colour is even: what moves over a painted panel is the room, a little broken by a skin that dried as it ran.
    m, g = make(name)
    g.set('Base Color', color); g.set('Roughness', roughness)
    g.set('Coat Weight', coat); g.set('Coat Roughness', 0.04)
    skin = g.tree.nodes.new('ShaderNodeBump')
    skin.inputs['Distance'].default_value = 0.000012
    g.put(g.noise(g.place(), 0.005, detail=1), skin.inputs['Height'])
    g.set('Coat Normal', skin.outputs[0])
    return m

def stone(name, color, grain=0.0016, speck=0.25, roughness=0.75):
    m, g = make(name)
    at = g.place()
    cells = g.tree.nodes.new('ShaderNodeTexVoronoi')
    cells.inputs['Scale'].default_value = 1 / (grain * 1.6)
    g.put(at, cells.inputs['Vector'])
    each = g.add('ShaderNodeSeparateColor', Color=cells.outputs['Color'])
    slow = g.noise(at, grain * 60, detail=5, rough=0.6)
    tone = g.mix(g.step(slow, 0.3, 0.7), tint(color, 0.88), tint(color, 1.06))
    tone = g.mix(g.math('MULTIPLY', g.step(each, 0.74, 0.8), speck * 2), tone, tint(color, 0.45))
    tone = g.mix(g.math('MULTIPLY', g.step(each, 0.2, 0.14), speck * 1.6), tone, tint(color, 1.35))
    g.set('Base Color', tone)
    g.set('Roughness', g.step(each, 0.0, 1.0, roughness - 0.12, roughness + 0.12))
    g.bump(g.noise(at, grain * 2.2, detail=6, rough=0.65), grain * 0.35)
    return m

def flat_of(g): return g.add('ShaderNodeUVMap', _set={'uv_map': 'flat'})

def cloth(name, color, thread=0.0006, roughness=0.95, flat=False, uneven=0.6, sheen=0.0):
    """flat: woven in the measure of a sheet(), so the threads go over the edge and down the folds with it.
    uneven: from 0 (silk, felt) by 0.6 (cotton) to 1 (linen): yarns thick and thin, a hand long. From further than an arm's length
    they are all one sees of a weave, and cloth without them looks like wax. sheen: a pale edge, for felt and velvet alone."""
    m, g = make(name)
    at = flat_of(g) if flat else g.place()
    def threads(axis, other):
        n = g.tree.nodes.new('ShaderNodeSeparateXYZ'); g.put(at, n.inputs[0])
        across, on = n.outputs['XYZ'.index(axis)], n.outputs['XYZ'.index(other)]
        turn = 3.14159265 / thread
        over = g.math('SINE', g.math('ADD', g.math('MULTIPLY', on, turn), g.math('MULTIPLY', g.math('FLOOR', g.math('DIVIDE', across, thread)), 3.14159265)))
        return g.math('MULTIPLY', g.math('ABSOLUTE', g.math('SINE', g.math('MULTIPLY', across, turn))), g.math('MULTIPLY_ADD', over, 0.5, 0.5))
    # Woven on the two axes that lie in the surface: x and y on a table, x and z on a curtain, y and z on the arm of a chair.
    facing = g.tree.nodes.new('ShaderNodeSeparateXYZ'); g.put(g.add('ShaderNodeTexCoord', _out=1), facing.inputs[0])
    ahead, aside, up = (g.math('ABSOLUTE', facing.outputs[k]) for k in (1, 0, 2))
    def laid(woven):
        if flat: return woven('X', 'Y')
        hung = g.either(woven('X', 'Z'), woven('Y', 'Z'), g.step(g.math('SUBTRACT', aside, ahead), -0.1, 0.1))
        return g.either(hung, woven('X', 'Y'), g.step(up, 0.6, 0.75))
    weave = laid(lambda a, b: g.math('MAXIMUM', threads(a, b), threads(b, a)))
    slub = g.noise(g.place(), thread * 30, detail=3)
    g.set('Base Color', g.mix(weave, tint(color, 0.55), g.mix(g.step(slub, 0.3, 0.7), tint(color, 0.93), tint(color, 1.07))))
    g.set('Roughness', roughness); g.set('Sheen Weight', sheen)
    g.bump(weave, thread * 0.5)
    if uneven:
        def drawn(axis, other):
            n = g.tree.nodes.new('ShaderNodeSeparateXYZ'); g.put(at, n.inputs[0])
            along = g.add('ShaderNodeCombineXYZ', X=g.math('DIVIDE', n.outputs['XYZ'.index(axis)], 0.0022), Y=g.math('DIVIDE', n.outputs['XYZ'.index(other)], 0.065), Z=g.math('MULTIPLY', g.add('ShaderNodeObjectInfo', _out=5), 9.0))
            return g.step(g.add('ShaderNodeTexNoise', Vector=along, Scale=1.0, Detail=2.5, Roughness=0.6), 0.28, 0.72)
        yarn = laid(lambda a, b: g.math('MULTIPLY', g.math('ADD', drawn(a, b), drawn(b, a)), 0.5))
        g.set('Base Color', g.add('ShaderNodeHueSaturation', Hue=0.5, Fac=1.0, Color=g.get('Base Color'),
            Saturation=g.math('MULTIPLY_ADD', yarn, -0.22 * uneven, 1 + 0.11 * uneven), Value=g.math('MULTIPLY_ADD', yarn, 0.36 * uneven, 1 - 0.16 * uneven)))
        g.bump(yarn, 0.0011 * uneven)
        g.bump(g.noise(g.place(), 0.045, detail=3, rough=0.5, bend=1.2), 0.002 * uneven)  # washed, and not ironed
    return m

def bricks(name, color, mortar, size=(0.215, 0.065), joint=0.01, roughness=0.88):
    m, g = make(name)
    own = g.tree.nodes.new('ShaderNodeSeparateXYZ'); g.put(g.own(), own.inputs[0])
    # Laid along x on a wall that looks ahead and on a floor, along y on a wall that looks aside.
    facing = g.tree.nodes.new('ShaderNodeSeparateXYZ'); g.put(g.add('ShaderNodeTexCoord', _out=1), facing.inputs[0])
    aside, up = (g.math('GREATER_THAN', g.math('ABSOLUTE', facing.outputs[k]), 0.7) for k in (0, 2))
    wall = g.add('ShaderNodeCombineXYZ', X=g.either(own.outputs[0], own.outputs[1], aside), Y=g.either(own.outputs[2], own.outputs[1], up), Z=0.0)
    n = g.tree.nodes.new('ShaderNodeTexBrick')
    g.put(wall, n.inputs['Vector'])
    for key, value in {'Color1': (0, 0, 0, 1), 'Color2': (1, 1, 1, 1), 'Mortar': (0.5, 0.5, 0.5, 1), 'Scale': 1.0, 'Mortar Size': joint / 2, 'Mortar Smooth': 0.25, 'Bias': 0.0, 'Brick Width': size[0] + joint, 'Row Height': size[1] + joint}.items(): n.inputs[key].default_value = value
    clay, soot = g.noise(g.place(), 0.006, detail=5, rough=0.65), g.noise(g.place(), 0.7, detail=4)
    each = g.mix(n.outputs['Color'], tint(color, 0.72, 0.05), tint(color, 1.16, 0.02))
    each = g.mix(g.step(clay, 0.45, 0.75, 0.0, 0.35), each, tint(color, 0.6))
    tone = g.mix(n.outputs['Fac'], each, g.mix(g.step(clay, 0.3, 0.7), tint(mortar, 0.85), tint(mortar, 1.05)))
    g.set('Base Color', g.mix(g.step(soot, 0.45, 0.8, 0.0, 0.3), tone, tint(color, 0.35)))
    g.set('Roughness', roughness)
    g.bump(g.math('SUBTRACT', 0.0, n.outputs['Fac']), joint * 0.45)
    g.bump(clay, 0.0009)
    return m

def glass(name, color=(1, 1, 1, 1), roughness=0.0, wave=0.0002, ior=1.5):
    m, g = make(name)
    for key, value in {'Base Color': color, 'Roughness': roughness, 'Transmission Weight': 1.0, 'IOR': ior}.items(): g.set(key, value)
    if wave: g.bump(g.noise(g.place(), 0.018, detail=1.5), wave)
    # Cycles lets no lamp shine through glass, and what stands in it (a powder, a sweet, a card) goes flat and grey. So a shadow ray passes.
    through = g.add('ShaderNodeBsdfTransparent', Color=tuple(0.94 * c for c in color[:3]) + (1,))
    end = next(n for n in g.tree.nodes if n.type == 'OUTPUT_MATERIAL').inputs['Surface']
    was = end.links[0].from_socket
    both = g.add('ShaderNodeMixShader', i0=g.add('ShaderNodeLightPath', _out=1), i1=was, i2=through)
    g.tree.links.new(both, end)
    return m

def liquid(name, color, depth, haze=0.0, ior=1.34, glass=1.5):
    """haze: how cloudy it is over that depth (honey 0.1, juice 2). What nobody sees into (milk, cream, paint) is a material() of its
    own, poured in the same way. glass: what it stands in; 1 for a
    drop, ice, a sweet, which stand in nothing. ior: water and tea 1.34, oil 1.47, syrup 1.45."""
    m, g = make(name)
    air = g.add('ShaderNodeAttribute', _out=2, _set={'attribute_name': 'air'})  # poured() marks the surface that touches no glass
    for key, value in {'Base Color': (1, 1, 1, 1), 'Roughness': 0.0, 'Transmission Weight': 1.0}.items(): g.set(key, value)
    g.set('IOR', g.math('MULTIPLY_ADD', air, ior - ior / glass, ior / glass))
    lost = [-math.log(max(c, 0.002)) / depth for c in color[:3]]
    most = max(max(lost), 1e-6)
    inside = g.add('ShaderNodeVolumeAbsorption', Color=(*(1 - v / most for v in lost), 1), Density=most)
    if haze: inside = g.add('ShaderNodeAddShader', i0=inside, i1=g.add('ShaderNodeVolumeScatter', Color=(1, 1, 1, 1), Density=haze / depth, Anisotropy=0.6))
    g.tree.links.new(inside, next(n for n in g.tree.nodes if n.type == 'OUTPUT_MATERIAL').inputs['Volume'])
    m['seen'] = color[:3]  # what a live page shows of it
    return m

def printed(name, picture, wide, high, roughness=0.75, coat=0.0, fibre=0.00008):
    path = os.path.join(folder, picture)
    if not os.path.exists(path): raise SystemExit(f'printed "{name}": no picture {path}')
    m, g = make(name)
    at = g.add('ShaderNodeVectorMath', _set={'operation': 'MULTIPLY'}, i0=flat_of(g), i1=(1 / wide, 1 / high, 1))
    ink = g.add('ShaderNodeTexImage', _set={'image': bpy.data.images.load(path)}, Vector=at)
    pulp = g.noise(g.place(), 0.0006, detail=5, bend=2)
    g.set('Base Color', g.mix(g.step(pulp, 0.38, 0.68, 0.0, 0.08), ink, (0.3, 0.24, 0.16, 1)))
    g.set('Roughness', roughness); g.set('Coat Weight', coat); g.set('Coat Roughness', 0.1)
    if fibre: g.bump(pulp, fibre)
    return m

def worn(m, edge=0.35, dirt=0.35, size=0.003):
    g = Graph(m)
    # Where the surface turns: the normal of a rounder edge against its own.
    round_, own = g.add('ShaderNodeBevel', Radius=size), g.add('ShaderNodeNewGeometry', _out=1)
    turn = g.add('ShaderNodeVectorMath', _out=1, _set={'operation': 'DOT_PRODUCT'}, i0=round_, i1=own)
    hollow = g.add('ShaderNodeAmbientOcclusion', _out=1, _set={'samples': 8}, Distance=size * 5)
    patchy = g.step(g.noise(g.place(), size * 5, detail=4, rough=0.65), 0.36, 0.62)
    rubbed = g.math('MULTIPLY', g.math('MULTIPLY', g.step(turn, 0.997, 0.94), g.step(hollow, 0.55, 0.9)), g.math('MULTIPLY', patchy, edge))
    dark = g.math('MULTIPLY', g.step(hollow, 0.8, 0.3), dirt)
    was, shine = g.get('Base Color'), g.get('Roughness')
    lighter = g.add('ShaderNodeHueSaturation', Hue=0.5, Saturation=0.82, Value=1.45, Fac=1.0, Color=was)
    darker = g.add('ShaderNodeHueSaturation', Hue=0.5, Saturation=0.9, Value=0.42, Fac=1.0, Color=was)
    g.set('Base Color', g.mix(dark, g.mix(rubbed, was, lighter), darker))
    g.set('Roughness', g.math('ADD', shine, g.math('SUBTRACT', g.math('MULTIPLY', dark, 0.25), g.math('MULTIPLY', rubbed, 0.08))))
    return m

ALL = {f.__name__: f for f in (wood, brushed, lathed, cast, paint, stone, cloth, bricks, glass, liquid, printed, worn)}
