# An eight-sided stovetop coffee pot: boiler, waist, top with a spout, lid, knob, handle, valve.
steel = material('steel', linear('#d4d6d8'), metallic=1, roughness=0.22)
grip = material('grip', linear('#1b1715'), roughness=0.35, coat=0.6)
brass = material('brass', linear('#c79a4a'), metallic=1, roughness=0.25)
def ring_mesh(name, rings, sides=8, mat=steel, bevel=0.0022):
    verts, faces = [], []
    for r, z in rings:
        for k in range(sides):
            a = 2 * math.pi * (k + 0.5) / sides
            verts.append((r * math.cos(a), r * math.sin(a), z))
    for i in range(len(rings) - 1):
        for k in range(sides):
            a, b = i * sides + k, i * sides + (k + 1) % sides
            faces.append((a, b, b + sides, a + sides))
    faces.append(tuple(reversed(range(sides)))); faces.append(tuple(range((len(rings) - 1) * sides, len(rings) * sides)))
    mesh = bpy.data.meshes.new(name); mesh.from_pydata(verts, [], faces)
    o = bpy.data.objects.new(name, mesh); bpy.context.scene.collection.objects.link(o)
    return finish(o, mat, bevel=bevel, angle=20)
boiler = ring_mesh('boiler', [(0.050, 0), (0.0505, 0.004), (0.041, 0.070)])
waist = ring_mesh('waist', [(0.0425, 0.071), (0.0425, 0.081)], sides=64, bevel=0.0012)
top = ring_mesh('top', [(0.039, 0.082), (0.052, 0.158), (0.052, 0.161)])
lid = ring_mesh('lid', [(0.0535, 0.1615), (0.0535, 0.164), (0.030, 0.174), (0.010, 0.178)])
bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=0.006, radius2=0.010, depth=0.018, location=(0, 0, 0.187)); finish(bpy.context.object, grip, bevel=0.0015).name = 'knob'
# The spout: a wedge out of the front of the top.
mesh = bpy.data.meshes.new('spout')
mesh.from_pydata([(-0.018, -0.044, 0.158), (0.018, -0.044, 0.158), (0, -0.074, 0.161), (0, -0.0405, 0.110), (-0.018, -0.030, 0.158), (0.018, -0.030, 0.158)], [], [(0, 2, 3), (2, 1, 3), (0, 1, 2), (0, 3, 4), (1, 5, 3), (0, 4, 5, 1), (4, 3, 5)])
o = bpy.data.objects.new('spout', mesh); bpy.context.scene.collection.objects.link(o); mesh.update(); finish(o, steel, bevel=0.0012, angle=15)
# The handle: a curve with an oval section.
curve = bpy.data.curves.new('handle', 'CURVE'); curve.dimensions = '3D'; curve.bevel_depth = 0.0075; curve.bevel_resolution = 5; curve.use_fill_caps = True
line = curve.splines.new('BEZIER'); line.bezier_points.add(3)
for p, co in zip(line.bezier_points, [(0, 0.045, 0.150), (0, 0.083, 0.154), (0, 0.090, 0.120), (0, 0.078, 0.078)]): p.co = co; p.handle_left_type = p.handle_right_type = 'AUTO'
h = bpy.data.objects.new('handle', curve); bpy.context.scene.collection.objects.link(h); h.data.materials.append(grip); h.scale.x = 1.35
bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.0045, depth=0.008, rotation=(0, math.pi / 2, 0), location=(0.046, 0, 0.040)); finish(bpy.context.object, brass, bevel=0.0008).name = 'valve'
