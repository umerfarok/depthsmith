# A square bottle of walnut oil: glass, what stands in it, a printed label and a cork. What is see-through is filmed, since only a
# film bends light. Its light is a window to one side, and a card behind the bottle that nobody sees and that makes it glow.
mm = 0.001
def square(half, r, z): return [(x, y, z * mm) for x, y in rounded([(a * half * mm, b * half * mm) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], r * mm, steps=15)]
def neck(r, z): return ring(r * mm, 64, start=math.pi, z=z * mm)

# The outside and the inside are two solids of 64 points round. The one is taken out of the other, and then filled to the shoulder.
bottle = loft('bottle', [square(26, 8, 0), square(28.4, 9, 0.8), square(29, 9, 3), square(29, 9, 104), square(28.6, 10, 110), square(26.5, 12, 116), square(21, 13, 122.5),
                         neck(16, 128), neck(14.2, 134), neck(13.8, 140), neck(13.8, 156), neck(16.4, 157.5), neck(16.8, 160), neck(16.8, 165), neck(16, 166.6), neck(12, 167)], glass('glass', color=(0.985, 1, 0.985, 1)))
inside = loft('inside', [square(20, 9, 8.6), square(23.6, 8, 7), square(25.2, 8, 9.5), square(25.4, 8, 104), square(25, 9, 109.5), square(23, 11, 115), square(18, 12, 121),
                         neck(12.4, 127), neck(10.6, 134), neck(10.2, 140), neck(10.2, 170)], None)
carved(bottle, inside, keep=True)
poured('oil', bottle, inside, 112 * mm, liquid('oil', linear('#c98a12'), depth=0.05, haze=0.02, ior=1.47))

label('label', 44 * mm, 58 * mm, printed('label', 'label.png', 44 * mm, 58 * mm), at=(0, -29 * mm, 52 * mm))
bark = stone('cork', linear('#c79a68'), grain=0.0011, speck=0.3, roughness=0.9)
turned('cork', [(0, 148 * mm), (9.6 * mm, 148 * mm), (10.1 * mm, 160 * mm), (10.9 * mm, 178 * mm), (10.4 * mm, 179 * mm), (0, 179 * mm)], bark, bevel=0.5 * mm)

def light(hour):
    sky(role('paper'), 0.65, seen=role('paper'))
    lamp('area', (-0.5, 0.42, 0.5), (0, 0, 0.06), power=11, color=linear('#fff0dc'), size=0.25)                     # the sun side, from behind
    lamp('area', (0.4, -0.8, 0.6), (0, 0, 0.08), power=6, size=0.6)                                                  # what the room gives back
    for k in (0, 1): pane((-0.62 + 0.13 * k, -0.42 - 0.13 * k, 0.16), (0, 0, 0.09), 0.13, 0.5, bright=4)              # a window of two lights
    pane((0, 0.11, 0.06), (0, 0, 0.06), 0.09, 0.1, bright=1.5, color=linear('#fff3dd'))                               # the card

bottle_and_all = bpy.data.objects.new('stand', None)
bpy.context.scene.collection.objects.link(bottle_and_all)
for o in list(bpy.context.scene.objects):
    if o is not bottle_and_all: o.parent = bottle_and_all
def shot(p):
    e = p * p * (3 - 2 * p)
    bottle_and_all.rotation_euler.z = math.radians(-30 + 64 * e)
    camera((0, -0.82 + 0.4 * e, 0.2 - 0.07 * e), (0.03 * (1 - e), 0, 0.085 - 0.02 * e), lens=70, focus=(0, -0.03, 0.06), sharp=0.12 - 0.07 * e)
