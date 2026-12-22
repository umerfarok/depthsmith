# A loft with one window: a place whose light is baked. Noon comes in from the left, and at night one bulb hangs over the table.
wall = stone('wall', role('ground'), grain=0.004, speck=0.03, roughness=0.95)               # plaster is a very quiet stone
boards = wood('boards', linear('#b98d5f'), along='y', line=0.009, late=0.35, roughness=0.6)
timber = wood('timber', linear('#8a5f3c'), along='x', line=0.007, roughness=0.5)
paint = worn(cast('paint', role('object'), coat=0), edge=0.7, size=0.006)
bulb = material('bulb', (1, 0.8, 0.5, 1), emission=(1, 0.72, 0.4, 1), emission_strength=1.2)

def box(name, at, size, mat, bevel=0.006, turn=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at, rotation=(0, 0, math.radians(turn)))
    o = bpy.context.object
    o.name, o.scale = name, size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(o, mat, bevel=bevel, segments=2)

# The room, open toward the front. The window is a gap between four pieces of the left wall.
for k in range(12): box(f'board{k}', (-1.83 + k * 0.333, 0, -0.02), (0.327, 3.36, 0.04), boards, 0.003)   # on under the walls, as a floor goes
box('joists', (0, 0, -0.07), (4, 3.36, 0.05), timber, 0)
box('back', (0, 1.65, 1.175), (4, 0.1, 2.45), wall, 0)   # down to the joists, or the page shows between two boards
for name, y, z, deep, high in (('under', 0, 0.425, 3.2, 0.95), ('over', 0, 2.2, 3.2, 0.4), ('near', -1.05, 1.45, 1.1, 1.1), ('far', 1.1, 1.45, 1.0, 1.1)):
    box(name, (-2.05, y, z), (0.1, deep, high), wall, 0)
for y in (-0.5, 0.05, 0.6): box('bar', (-2.05, y, 1.45), (0.05, 0.04, 1.1), timber)
box('sill', (-1.97, 0.05, 0.9), (0.16, 1.2, 0.04), timber)

# What hides the joint of wall and floor in every room, and here as well.
box('skirting', (0, 1.585, 0.06), (4, 0.03, 0.12), timber)
box('skirting', (-1.985, 0, 0.06), (0.03, 3.17, 0.12), boards)

# A table, two stools, three crates and a bulb on its wire.
box('top', (0.35, 0.35, 0.74), (1.5, 0.75, 0.05), timber)
for x in (-0.32, 1.02):
    for y in (0.05, 0.65): box('leg', (x, y, 0.36), (0.055, 0.055, 0.71), timber)
for x, y, turn in ((-0.05, -0.45, 18), (1.0, -0.38, -24)):
    box('seat', (x, y, 0.46), (0.36, 0.36, 0.05), paint, 0.012, turn)
    for dx in (-0.13, 0.13):
        for dy in (-0.13, 0.13): box('leg', (x + dx, y + dy, 0.22), (0.035, 0.035, 0.43), timber, 0.003, turn)
box('crate', (1.45, 1.25, 0.2), (0.6, 0.45, 0.4), boards, 0.008, 6)
box('crate', (1.5, 1.27, 0.55), (0.5, 0.4, 0.3), paint, 0.008, -8)
box('book', (0.6, 0.35, 0.785), (0.26, 0.19, 0.04), paint, 0.004, 22)
bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.006, depth=0.75, location=(0.35, 0.35, 2.02)); finish(bpy.context.object, timber).name = 'wire'
bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=0.055, location=(0.35, 0.35, 1.6)); finish(bpy.context.object, bulb).name = 'bulb'

def light(hour):
    if hour == 'night':
        sky(linear('#20304a'), 0.25)
        lamp('point', (0.35, 0.35, 1.5), power=28, color=(1, 0.66, 0.36, 1), size=0.05)
    else:
        sky(linear('#dbe7f2'), 0.7)
        lamp('sun', (-4, -1.4, 3.1), (0, 0.3, 0.3), power=4.5, color=(1, 0.9, 0.74, 1), size=0.6)
