# three.js recipes and pitfalls

Plain three.js covers everything here. The blocks in `templates/blocks/` implement these recipes, and the head of each explains
its options; this file keeps what goes wrong. `craft.md` says what the scene must reach.

For the opening, read The stage, Where the canvas lives, Where the object comes from (with Matter), The scene never covers a
word, and Budget. Read any other section when the concept uses what its heading names.

## The stage (`stage.js`)

- The renderer has `antialias` and `alpha`, so the page ground shows through, a pixel ratio of 2 at most (`maxDpr`), and
  `NeutralToneMapping`, which keeps brand colours close to their hex. ACES gives a filmic contrast but turns every saturated
  colour duller and redder, so it is for a scene with no brand colour in it.
- Light comes from an environment, not a pile of point lights. The default, a bright white room, lifts dark and saturated
  materials toward grey: for a dark or deeply coloured object, lower `envMapIntensity` (0.2 to 0.5), or the whole scene's with
  `createStage(el, { environmentIntensity })`.
- Light still moves a colour. A mark that must match the page's colour exactly uses `MeshBasicMaterial` with `toneMapped: false`.
  Lit whites and creams render greyer than their hex, sometimes darker than the paper behind them: measure the rendered body
  (`palette.md`).
- A light object on a light ground needs a shadow to stand on: `createStage(el, { shadows: 'soft' })`,
  `castShadow` on its meshes, and `stage.shadowGround({ y })` under it. On a coloured ground, give the shadow that
  ground's own colour: `theme.shade(stage.shadowGround({ y, opacity: 0.5 }).material, 'paper')`.
- The stage sizes the canvas from its container and draws only while it is on screen. Reserve the container's size in CSS so
  the page never shifts. `stage.dispose()` frees everything it made, the context too: a browser allows about 16 on a page, so a
  single-page app that forgets loses its oldest scenes (`port.md`, "Mounting").
- Give a light of your own to `createStage()` as a function (`environment`): the stage makes it again after a change of palette
  (`stage.relight()`) and after a lost graphics context.
- **The version.** three.js 0.170, through the import map. A project that already has a newer one keeps it: put that version in
  the import map before the opening, since shadows, glass and light changed. 0.175 to 0.180 fill the holes of a mark. From
  0.181 the first light a page makes holds it still for about 100 ms on a desktop and 500 on a phone: that is the library's own
  cost, so report it and do not chase it.

## Where the canvas lives

Decide it with the opening: moving it later means building the page again.

- **Pinned in its section** (`position: sticky`), when the scene belongs to one stretch of the page and the rest is paper.
- **Fixed behind the whole page,** when the scene comes back further down, or has several places. Each section then either
  paints its own ground over the canvas or leaves a window onto it.
  - A sticky or a transformed parent keeps everything inside it on its own level: words in a pinned section are either all
    above the canvas or all below it. For words that stand behind an object, use `type-stage.js`, or put that layer outside
    the pin.
  - Words that scroll over a scene which stands still pass from one ground to another on the way. Where that hurts, let the
    words stand still too and open the section over them: `clip-path: inset(0)` on the section, `position: fixed` on its words.

## Several scenes on one page

They share one renderer and one canvas; a second renderer costs a second context and compiles every shader again.

- `stage.layer({ scene, camera, section })` adds a scene. With a `section`, it shows only inside that element's box, so two
  scenes meet on the line where their sections meet and scroll with it. Without one, it is drawn over the scene before it,
  with a depth of its own: a map laid over a landscape.
- `stage.render()`, `warm()`, `createPost()`, `renderStill()` and `dispose()` take every layer. Bloom takes one scene only.
- Give each layer a `pose()`: it runs only while the layer is on screen, so places out of sight cost nothing, and one scene
  can stand in two sections, posed differently in each (a square empty, then on market day).

## Studio light (`studio.js`)

A glossy object is what it reflects. In the plain room it looks like grey plastic; under a few softboxes it gets long highlights,
a bright edge and a dark side. Use `studioEnvironment()` for a mark, a product, glass, metal and lacquer; keep the room for matte
sets, and an HDRI for a real place.

- `ambient` is the ground the object stands on, so its shadow side belongs to the page. `rim` is the palette's object
  colour, or the action where the object is about acting.
- One environment lights every object in the scene. When the page's ground changes, let the function read the ground of the moment
  (`ambient: theme.get(ground)`), and call `stage.relight()` once at the change: 1 ms on a desktop. A light set on
  `scene.environment` by hand is gone after a phone has taken the graphics context away, unless it is a picture file.
- **Metal on a light page needs a lit floor.** Its lower faces mirror what is under it, and in a studio with no floor they go a
  dull taupe. `floor: 0.9` lights the ground like paper; `examples/model.html` shows steel with it.
- A flat face turned to the camera reflects only the box behind it. If a white face reads grey, raise `front`; if it
  washes out, turn the object a few degrees before touching the light.
- A flat polished face (a tray, a mirror, a screen) reflects one spot of the room, so it is pure white or pure black by
  chance. Do not hunt for the spot: `mirrorPanel(camera, normal, point)` returns the panel that face reflects. Give it a small
  `shift`, so the light falls off across the face.

## The mark (`shapes.js`, `wire.js`)

What it is for, and its two finishes, is in `identity.md`, section 5.

- `extrudeSvg(svg, { size, depth, bevel })` takes the whole SVG, a path, or a list of paths. `depth` and `bevel` are in
  the SVG's units: start at a fifth and a twentieth of its width. A bevel wider than half the narrowest stroke is refused with
  an error: lower it, or thicken the mark.
- `extrudeParts()` returns one geometry per path with its colour, all sharing one centre: for marks in several colours,
  and for parts that move on their own.
- `createWire()` draws the mark's outline by progress: a blueprint before it is built, or the last frame at the close.
  Give it a geometry with `bevel: 0`.
- Show its thickness: a mark seen straight on is a flat logo. Rest it turned by 20 to 35 degrees.

## Materials (`materials.js`)

The presets (glass, satin, clay, metal, pearl, emissive, edges) are starting points; tune them to the concept.

- Transmission is expensive. Keep glass to a few objects, in one canvas.
- Glass shows what is behind it, and behind a transparent canvas there is nothing: it turns to milk on a dark page. Set
  `scene.background` to the ground's colour, or stand a set behind it. Thick glass smears dark letters into a stain: lower
  `thickness`, or keep them out from behind it.
- A clearcoat draws a broken black line round a glossy object, where its smoothed normals turn past the edge. The presets
  are cured of it; give a glossy material of your own the same with `coated(material)`.
- **`touched(material, …)` is what stops an object reading as plastic.** It lets colour, shine and curve drift a little
  across the surface. Stretched, the same block is the grain of wood or brushed steel; `examples/surfaces.html` shows each beside
  the plain one. Leave it off lit screens, printed faces and glass.
- A rounded box has no sharp edges, so `materials.edges` draws nothing on it. Outline a plain
  `BoxGeometry` of the same size instead.

## The studio kit (`world.js`, `post.js`)

One kit, for when the concept's world is a set.

- **Set.** `cyclorama()` is a floor that curves into a back wall, with no horizon line. Give it the ground
  colour, and set `scene.background` and `haze()` to the same colour, so the set dissolves into the page
  at its edges.
- **Light.** `lightRig()` gives a spot key with a soft edge, a rim from behind, and a fill. Lower `environmentIntensity` to about
  0.25 when the rig is on, or the room light flattens it. The key must be a spot: a directional light has no falloff, so no pool
  of light. For a set, `shadows: true`: with `'soft'`, a shadow vanishes on whatever does not also cast.
- **Surface.** `noiseTexture()` belongs in a `bumpMap`. As the `roughnessMap` of a matte surface, a floor reads as wet. A box's
  own UVs stretch it into streaks on anything longer than a cube: lay it out in world units with `worldUv(geometry, tile)`.
- **Finish.** `createPost()` replaces `stage.render()`: grain around 0.03, a vignette around 0.25, and
  bloom only with a threshold near 0.9, on things that emit light.
  - Bloom renders to a target, which three.js tone-maps only at the end: `toneMapped: false` is ignored, fog no longer matches the
    page, and alpha is lost. Use it only with a set that fills the frame. Without bloom all three hold.
  - Where the set dissolves into the page, set the vignette to 0, or it draws an edge there. Where the
    canvas is transparent above the set, extend the set in the page colour, or the grain ends on a line.
  - Pass a fixed seed under reduced motion. Draw stills with `post.still()`, which also draws off screen.
- **Atmosphere.** `haze()` separates depths. `dust()` drifts on time at rest; skip its `update` under
  reduced motion.

## A lit interior

- **Lamps light things.** Each lamp gets a real `SpotLight` (no shadow, `decay` 2, penumbra about 0.9)
  aimed at what is under it. A pool texture on the floor only adds to it.
- **Light volumes** show only against something darker. Draw the cone as an open, double-sided cylinder that is bright face on and
  gone at its silhouette: `gl_FragColor = vec4(color * strength * pow(abs(dot(normal, view)), 2.2) * uv.y * uv.y, 1.0)`, with
  additive blending and no depth write.
- **The set separates from the page.** Darken the walls low down, where the camera sees them behind the
  lamps, and leave the top on the paper colour where the page's words sit. Joints and fine ribbing
  keep a wall from reading as a flat fill. Haze sets in at the depth of the back wall.
- **Contact shadows everywhere.** An instanced plane with a radial-gradient texture under every instanced
  object, built from the same positions, costs one draw call.
- **Matter.** Card and board are a mottle, darker cut edges and a few scuffs, plus what is printed on them. A glossy strip
  (tape, varnish) is a low value in the `roughnessMap`.

## A place outdoors (`outdoors.js`)

A harbour, a field, a street, a slope. Start the stage with `keyLight: 0`, `shadows: true` and `far` at 300 to 500.

- **One sun.** `sun(scene, { from, target, box })` lights the place, and fits its shadow to the part near the camera. Move
  it with `aim()` when the hour or the camera changes. A low sun gives long shadows and shape; a high one flattens.
- **A crowd in one call.** `copies(geometry, material, places)` draws hundreds of posts, trees or houses at once, and
  `copiesOf(model.object, places)` a whole model, one call a part. Turn, scale and tone each a little. The far ones take a simpler
  geometry and cast nothing.
- **One weather on every material.** `weather({ uniforms, body })` returns a function that wraps each material: mist in a
  valley, water that tints what is under it, snow on what faces up. Wrap them all, or one thing stands in different air. The
  far end of the place dissolves into the colour of the sky, which is the page's ground. A body that cuts pixels away (`discard`)
  does not cut the shadow: give the mesh the same cut in a `customDepthMaterial`.
- **Water** is three things: a level in the weather (what is under it takes its colour, more with depth), a surface that
  reflects the sky at a flat angle and shows the bottom at a steep one, and a broken line of light where it meets things.
- **Move a horizon with the lens, not the camera:** tilting to make room for words bends every upright. Use
  `camera.setViewOffset()` ("The scene never covers a word").
- Freeze the shadows while nothing moves: `renderer.shadowMap.autoUpdate = false`, and `needsUpdate = true` on the frames
  that change.

## A world made of photographs

For a place, a dish, a garment or a person, the photograph is the truth, and the 3D gives it room. Nothing in the scene pretends
to be what a photograph should show.

- **Keep it the photograph.** `MeshBasicMaterial` with `toneMapped: false`, the texture's `colorSpace` set to `SRGBColorSpace`.
  The finish (`post.js`) lies over the picture and the objects alike.
- **Give it depth.** Stand cut-outs from one picture on planes at two to four distances, each scaled so that from the opening
  camera they line up as they were taken. A mask is an SVG path drawn along the edge (as an `alphaMap`), or a cut-out the user
  has. The camera then moves only as far as the cut can hide: look at every edge at both ends of the move. Where nothing can be
  cut cleanly, whole pictures stand at different depths, as large as what each has to say.
- **What is built stands in its light.** Match the picture's lens (`fov`), the height of its horizon, the side its light comes
  from, how hard its shadows are, and its warmth. A `shadowGround()` on the photographed table is what puts an object there.
- **A photograph can hand over to a model.** The picture shows the living thing, and the made thing it wears, holds or uses comes out of
  it: a helmet from a rider's hand, a bell from a collar. Model that one thing in the picture's own colours and proportions. Put the
  model where the thing is in the picture, at its size and angle, and paint the thing out beneath it, so there is only ever one. Then
  it grows toward the visitor while the picture darkens behind it. Such a film has a clear ground (`--clear`). Show the user every
  change made to their photograph.
- **Its size is its limit.** Never wider than its own pixels: a full screen needs 1600 or more, and a small picture is shown
  small and close. A phone gets a crop of its own.
- Never invent the part of a real place, dish or person that the picture does not show.

## Where the object comes from

Decide it for the hero object before the opening, and for each other thing as it comes. One page often uses all three.

**Living things are photographed, never modelled.** An animal, a person, a hand, hair, fur, a leaf seen close, a dish of food: everybody
knows these by heart, so one made by a script is an alien or a toy, and polishing it only takes longer. Use, in this order:

1. the user's own pictures, those on the old page and inside the product included (`research.md`, section 1);
2. a licensed photograph, once the user has agreed to the download;
3. the made thing that stands for it, which a model does well: the collar, the saddle, the glove, the laid table; or the trace it
   leaves: the print in the sand, the dent in the cushion;
4. a flat drawing in the brand's own style, which nobody takes for real.

With none of the four, choose another concept. A crowd so far off that each one is a few pixels high may be shapes.

**Size decides what is believed.** A thing you could hold passes for a photograph, and so does a part of a large one that fills the
picture. A whole vehicle, house, street or landscape looks like a model of itself, however long you work on it. Show the winch and
not the boat, the window and not the house. A room holds while it is nearly empty and the light does the work, and not when it is full of
things. Soft things are the hardest: one folded blanket seen close is believed, a shop full of them is not. The whole is for a photograph, a
drawing that does not pretend, or a small place far down the page.

**Watched or touched?** What the visitor turns, sets, opens or colours is live. Everything else may be filmed, and a film has
what a live scene never will: light that goes round corners, metal that mirrors its room, a lens that leaves the rest soft. A
page led by a made thing usually wants both: filmed where it comes close, live where it is handled, one model behind the two.

| Way | For | Made with |
| --- | --- | --- |
| **Drawn in code** | Marks, paper, boards, boxes, rows of the same thing, anything the scroll bends, cuts or fills | `shapes.js`, `wire.js`, `points.js` |
| **Modelled** | The hero object and anything seen close: seams, spouts, handles, castings, cloth, a real silhouette | The product's own GLB, or `scripts/model.mjs` with Blender, brought in with `blocks/model.js` |
| **Filmed** | The close-ups, the peak, anything polished, soft or lit through: whatever the visitor only watches | `scripts/model.mjs --film`, played by the scroll with `blocks/sequence.js`; `--still` for the poster, the phone and the social picture; or the user's own photographs |

`node <skill>/scripts/model.mjs --which` says whether this machine has Blender. Where it finds none but you have a connector to a
running Blender, model and photograph there, and export a GLB. With neither, draw in code to the same detail (`craft.md`, "A thing
you want to touch").

### Modelling with a script

Only where there is a Blender. Write `.depthsmith/model/<object>.py`; the head of `model.mjs` says what it finds ready, and
`examples/model/pot.py` is a whole one: a coffee pot in under sixty lines, with a lip, a hinge and a valve that hold up close.

```bash
node <skill>/scripts/model.mjs .depthsmith/model/<object>.py --palette .depthsmith/palette.css --look
```

1. Take the real thing's measurements from a maker's page or a photograph, and work in metres. Wrong proportions are what the eye
   catches first, and no material hides them.
2. `scripts/shape.py` has what made things are made with: `turned()` off a lathe, `cut()` out of sheet with its holes, `loft()`,
   `bent()` for wire and pipe, `flowing()` for the outline of a moulding, and `wheel()`, `screw()`, `coil()`. Build the silhouette
   from few parts, each with a name the page can use (`lid`, `door`, `arm`). Parts that move on the page are objects of their own.
   What opens or is looked into is hollow: `carved()` takes the inside out, and with it the mouth and the holes. Two parts that
   meet go a little into each other: two faces in exactly one place come out black.
3. Run it with `--look` after every change and look at the four pictures. Fix the outline before any detail. `--without lid`
   takes a part away, to see what it hides. Then `--close lid,valve`: each part in its place, filling the picture, from the side
   it is on. That is where a page is judged, and where a model gives itself away.
4. Give every edge a bevel through `finish()`, a millimetre or two on a thing you can hold, and then the details of `craft.md`.
5. Three to five materials from the matter library (below), named for what they are. Their colours are `role()`s of the palette
   where the page's colour belongs, and the real matter's elsewhere.
6. `--glb <file> --skin 1024` exports it with its surfaces, and prints the triangles by part: keep the hero to its share (Budget,
   below). Load it with `loadModel()`: any light falls on it as on the original. 2048 where the live camera comes close, and
   `part['close'] = 3` for a small part it goes to. What opens on the page is recorded open: a function `apart()` in the script
   moves the lid away, or its inside stays black. Something sticks out to one side (a key, a handle)? Name the body in `about`, or
   it swings round as it turns.
7. Take the stills from the same file, `--on` the role they lie on. Light, lens and shadow colour match the stage, so a still can
   stand where the live scene was.

### Matter

One smooth colour is what makes a thing look computed, however well it is shaped. `scripts/matter.py` has what real things are
made of, ready in any build script: `wood()`, `brushed()` (sheet and bar), `lathed()` (whatever is round), `cast()` (a casting,
plastic, small enamelled things), `paint()` (large flat panels: a car, a fridge), `stone()`, `cloth()`, `bricks()`, `glass()`, `liquid()`, `printed()`, and `worn()`, which rubs the edges of
any of them and darkens the corners. Its head says what each takes.

- Sizes are real: the width between two growth lines, of a thread, of a brick. Take them from a photograph with something in it
  whose size you know. Grain at three times its size is what turns a box into a toy.
- Grain runs the length of a board: one material for each direction (`along`), and the ends of a board show the rings. Whatever is
  wider than a hand is glued from boards: `boards=0.15`.
- Metal is the picture of its room. Give it lamps with edges, a dark side, and something of the page's colour to mirror; and pale
  colours, since brass in the hand is lighter than the word.
- Every object starts its pattern somewhere else, so a row of things is a row of different things. Vary the shape a little too.
- Two matters beside each other differ in shine before they differ in colour.
- **Cloth** is believed by its yarns and by its fall. `cloth(uneven=...)` has the yarns: 1 for linen, 0.6 for cotton, 0 for silk and felt.
  `hang(sheet(...), held, onto=[...])` lets a sheet fall: from a hook, gathered along a rail, over a table. What lies across a rail or an arm
  is held along the line where it touches, or it slides off; held a little narrower than it is, it makes folds. A minute or two a piece, once. Let three or four pieces fall, each held a
  little differently, before one is used twice, and turn or mirror the second.
- **See-through things** (a bottle, a jar, a drink, a sweet): `examples/glass/bottle.py` is one, whole. Take the inside out with
  `carved(bottle, inside, keep=True)` and fill it with `poured()`. `liquid()` takes the colour you see through so much of it: hold
  the real thing to a window. Glass is the picture of its room and of what is behind it, so light it with two panes: a window
  to one side, tall enough to run the height of the thing, and a card behind it, out of sight, which makes what is inside glow. A
  label shuts that light out where it stands. `glass()` lets a lamp shine through onto what stands in it, which Cycles by itself does not.
  A powder is its own grains: push the points of a real mesh about by a millimetre, or it is a grey card in a jar.
- Film what is see-through, above all full. Live, glass is good and a liquid is one glowing colour: right for a thing to
  turn in the hand beside the film, not for the picture that has to convince.
- **Print** is made as a page: the label in HTML at its own proportions, in the product's typeface and real words, 20 px to a
  millimetre, shot with `shoot.mjs` and laid on with `label()` and `printed()`. On cloth or paper that folds, `sheet()`;
  `cloth(..., flat=True)` then follows the folds.
- What the library lacks (leather, bread, skin of a fruit, wet asphalt) is built in the same way: two or three noises of real
  sizes for colour, shine and relief. Look at the head of each function, and at the photograph.

### A film

The script's own camera, moved by the scroll: a function `shot(p)`, called for every p from 0 to 1. `examples/matter/box.py` is
one.

```python
def shot(p):                                                  # also shot(p, tall), to frame an upright phone its own way
    lid.rotation_euler.x = math.radians(-70 * p)               # move whatever moves
    camera((-0.1 + 0.2 * p, -0.3, 0.2), (0, 0, 0.13), lens=60, focus=(0, 0, 0.13), sharp=0.03)
```

```bash
node <skill>/scripts/model.mjs .depthsmith/model/<thing>.py --palette .depthsmith/palette.css --film 60 --at 0,0.5,1 --widths 1600     # the places it rests, first
node <skill>/scripts/model.mjs .depthsmith/model/<thing>.py --palette .depthsmith/palette.css --film 60 --widths 1600    # then all of it
node <skill>/scripts/model.mjs .depthsmith/model/<thing>.py --palette .depthsmith/palette.css --film 40 --height 1.9     # for phones
```

- **The places it rests come before the film.** Make them with `--at`, at full size, and open each one as large as the visitor sees it.
  Look at the edges, at the small things far off, at what stands behind the words, and for twins in a row. Only when nothing in them is
  wrong is anything filmed: a fault found afterwards costs every frame again.
- **Frames** come to 15 to 40 KB at 1600px, twice that where the picture is full of detail, so 60 of them are 1 to 4 MB: load
  them near their chapter, with frame 0 as the poster in the HTML. 40 to 60 for a slow move, 90 for a turn. Above 2 MB for one film,
  take fewer frames first, then `--quality 72`: nobody sees either while it moves. A few seconds each to make, and many times that
  while something else uses the graphics card. Run it in the background: a second one waits until the first is done. `--resume` goes
  on with one that stopped halfway.
- **One script, many films.** A page needs several, and they share their things. `set_night()` builds and hides, and is undone for the next
  film; a colour or a material changed there stays changed, so give a thing its colour in `shot_night(p)`. Name them: `shot_night(p)`, with its own
  `light_night(hour)` and `set_night()` where it needs them, filmed by `--shot night` into a folder of that name.
  `--shot night,close` makes both, and builds the scene once.
- **Drafts until the last review.** Every change to the scene makes its whole film again, and that is where a run waits. While the page
  is still changing, play the film small and coarse (`--widths 800 --samples 24`), and make only the places where the scroll rests at
  full size: `--widths 1600 --sharp 0,0.5,1`. Those are what a reviewer sees. After the last review's fixes, run the full line once,
  with `--resume`, which keeps the sharp pictures already there. Change the scene after that, and they are all made again.
- **On a phone,** frames 1000px high are enough. Nothing masks a moving film there (`mask-image`, `clip-path`): the phone masks every frame
  again. Where its edge should fade into the ground, lay a gradient over it.
- **It stands on the page.** `--stands` lays the thing's shadow on the ground. Without it, a film floats: right for a thing in
  the air.
- **Sharp where it rests.** A film is a little soft, which nobody sees while it moves and everybody sees when it stops. Once the
  frames are made, run the same line again with `--sharp 0,0.5,1`, the places where the words hold the scroll, and give the
  pictures to `createSequence()` as `sharp`. They take the film's place at rest, half as large again.
- **Drawn beside filmed.** A drawer, a label or a machine made of CSS is the cheapest thing on a page that also shows the filmed one.
  Take a still of it from the same script, and lay the words on that.
- **On an upright screen** the words stand above the thing. Film it on a plain ground with room over it, and let the picture hang lower in
  its box; the ground goes on upwards. Work out how low from where the words end (`offsetTop + offsetHeight` of their box, read again when
  the size changes) and from how high in the film the thing begins. An offset set by eye fits one phone and one text.
- **An upright tablet** gets the phone's tall film, cropped at its top or its foot. Look at 820 by 1180, and give
  `createSequence()` the point that has to stay in view (`at`).
- **Live beside filmed.** The two stand on one page and are compared: the live scene takes the same model with its `--skin`, the
  same matter, the same lamps' places and warmth in its studio, and keeps the distance at which it holds. Where it still looks
  poorer, film the section and let the hand choose the frame.
- **The ground is the page's own.** `sky(role('paper'), 0.5, seen=role('paper'))` shows the paper to the camera and any light
  you like to the thing, so the film has no edge. Or `--clear`, and lay it over the page: always on pure white or a bright pure
  colour, which no lit picture reaches.
- **One move, one thing learnt.** The camera starts on a detail and ends on what it belongs to, or the other way round. `sharp` is
  how deep the sharp part is: a finger for a close-up, a hand for a thing, nothing for a place. A soft background behind something large
  turns it into a toy.
- **A loop** (an arm that swings, a wheel that turns) is a film played by time instead of by the scroll: `shot(p)` goes once
  round and ends where it began, the page counts through the frames while the thing is on the screen, and it rests as
  `phones-a11y.md` says.
- **A film can answer a hand.** Dragging a slide or pressing a button can choose the frame, as the scroll does. It is live enough
  where the thing has one way to move.
- **Words** stand beside it in the page, never in the film. What the film shows is described in the section's text.
- Reduced motion and no script show the frame that says most, as an image. Where the film changes what is said (shut, then open), both
  ends stand in the HTML, each beside its words.

A film cannot follow the pointer, open at a tap or change its colour: where the visitor acts on the object, it is live. What is
written on it can change all the same:

### Words on a filmed thing

A label that is filled in line by line, a price that changes, the product's real screen on a filmed phone: `blocks/print.js` lets the
page print on the photograph, at any angle and in the light that falls on it. The thing keeps the look only a film has, and its words are
the page's own, sharp at every size. `examples/print.html` is a jar and a phone.

- In the build script, leave the surface blank and name it: `label('tag', wide, high, paper, r=radius, live=True)`, round with a radius
  and flat without. Paper is white; a screen is black glass, and is printed as light, under the reflections that were filmed.
- `--film` then writes `track.json` beside the frames: the camera and the surface in each. Hand it to `createPrinter()`, and the printer to
  `createSequence()` as `painter`. Nothing is matched by eye.
- Give two drawings, the form and the values, and `done()` says how far each line is written: one number a line as the scroll goes on, and
  no new drawing. Draw them once the typeface is there (`document.fonts.load()`).
- Whatever turns round its own axis (a vial, a tin, a bottle) can be turned by its label alone. Two such things side by side, the same in
  front and different behind, make a peak from one film.
- On a plain ground give the printer that colour (`ground`): packing leaves faint squares there, which a reviewer sees and you do not.
- Nothing may stand before the surface in the film, and a screen reader hears none of it: the words are in the HTML as well.
- Where `canPrint()` says no, leave the painter out: the film shows with its blank label, and the page has to read without the print.

**A story in one take.** Films that share a camera at their ends join without a cut: the last frame of the one and the first of the next
are the same picture in another light, laid over each other for a third of a screen of scrolling. Go so close that one surface fills the
picture, and the place behind it can change unseen: in by daylight, out into a cellar. The next words come in once the ground they are
read on is there, and not only by the scroll: on a slow line the film arrives later than the visitor.

### A place with baked light

The most a page can get out of a room, a street, a landscape or a cutaway: Blender works out where the light goes, round corners
and off the floor, and writes it into one picture. The page draws colour times that picture. The shadows are soft and true,
there is not one lamp in the scene, and a phone shows the same thing. `examples/light.html` is one: fifty lines of script, and
220 KB in all.

```bash
node <skill>/scripts/model.mjs .depthsmith/model/<place>.py --palette .depthsmith/palette.css --look
node <skill>/scripts/model.mjs .depthsmith/model/<place>.py --palette .depthsmith/palette.css --glb .depthsmith/<place>.glb --bake 2048 --hours noon,night
```

- Give the script a function `light(hour)`, made with `sky()` and `lamp()`. The hour is part of the story: the time at which
  this buyer needs the product. With two, `loadModel(url, { width, light: [first, second] })` gives an `hour` from 0 to 1, and
  the scroll takes the place from one to the other.
- The stage gets no light of its own: `createStage(el, { environment: false, keyLight: 0 })`. Metal and glass still need an
  environment to mirror.
- It is for what stands still while the camera moves. What turns, opens or drives off takes its shadow along: light that live, or
  leave its shadow out of the bake.
- Model only what the camera sees, and give the triangles to what it goes close to. 1024 is enough for a room seen whole, 2048 for
  one the camera enters. Phones take the `-phone` picture.
- Fine pattern (brick, boards, plaster) comes from the matter library, with `--skin 2048` in the same line: the colour in one
  picture, the soft light in another, half as large.

## Models and real assets

- Bring a GLB in with `loadModel()` (`blocks/model.js`): it sizes it, stands it on the ground, and hands you its parts and
  materials by name. About 500 KB or less each. Draco pays from about half a megabyte, since its decoder is 60 KB. Textures go
  in as KTX2 (read by `KTX2Loader`) once they pass about 1 MB together: they stay compressed on the GPU, so a phone does not run
  out of memory. `gltf-transform optimize` does all of it in one step; installing it needs the user's yes.
- Use a licensed or scanned model of the real thing, or make one. Never a lookalike of another brand's product.
- An HDRI goes through `PMREMGenerator`, in the stage's `environment` function. Keep `scene.background` as the page ground unless
  the concept shows the place itself.
- **Words drawn into the scene** (labels, stamps, signs) are canvas textures in the page's own font, with the story's data,
  drawn at twice the size shown and kept out of the bevel. A piece of the product's interface takes the kit's font and values.
- **Whatever draws words draws them twice.** The scene never waits for a web font, so the first drawing is in the fallback
  face: put the drawing in `theme.onChange(draw, { text: true })`, and call `theme.retype()` and `engine.wake()` on the
  `loadingdone` event of `document.fonts`.
- **The object shows the product's state.** Each chapter changes what it shows: a reading on a gauge, a printed label, a
  message, a status tag. Build these as planes with canvas textures, parented to the object and faded by chapter progress.

## Product screens in the world

When the scene holds a screen of the product (a monitor, a phone on the counter, a till), show the kit's real HTML in it, not a
picture of it: it stays sharp at any size and changes state with the story.

`CSS3DRenderer` (`three/addons/renderers/CSS3DRenderer.js`) places a DOM element in the scene with the WebGL
camera. Put its layer under the canvas and cut a hole in the canvas where the screen is: WebGL objects in front
still cover the screen, and the screen hides what is behind it.

```js
const css = new CSS3DRenderer();                    // its element sits under the canvas (a lower z-index)
const screen = new CSS3DObject(kitScreen);          // the kit's HTML for that screen, aria-hidden
screen.scale.setScalar(S);                          // world units per CSS pixel
cssScene.add(screen);
const hole = new THREE.Mesh(new THREE.PlaneGeometry(width * S, height * S), new THREE.MeshBasicMaterial({
  color: 0x000000, opacity: 0, blending: THREE.NoBlending, side: THREE.DoubleSide, fog: false,
}));                                                // writes transparent pixels: the HTML shows through
scene.add(hole);
// every frame: the hole on the screen's pose, both drawn with the same camera
hole.position.copy(screen.position); hole.quaternion.copy(screen.quaternion);
renderer.render(scene, camera); css.render(cssScene, camera);
```

- No bloom: it drops alpha.
- Give the hole the element's outline, its rounded corners too (a `ShapeGeometry`), or keep the screen's corners square.
- The HTML is not lit by the scene. That is right for a screen, which gives its own light, and for nothing else.
- Build the screen at the product's own size and scale it in the scene; never shrink its type to fit.
- Stills show the hole as empty: give it an opaque colour there, and show the kit's HTML beside the still as a vignette.

## The scene never covers a word

Not the hero object, nor its props, nor its scenery. In type layered with objects on purpose (below) the letters stay whole and
legible, with their contrast measured.

Framing by eye holds at 1440 by 900 and runs into the words at 1280 by 720. Solve it instead:

1. Measure, from layout, where the chapter's words end inside the pinned screen (`offsetTop` plus
   `offsetHeight` of the last block), and re-measure in a `ResizeObserver` on every block that can reflow.
2. Pick the scene point that must stay below them, such as the top edge of the set.
3. In the frame loop, find the lowest camera height that projects that point below the words, and blend to it as the chapter
   arrives:

```js
const clear = (y) => { place(y); probe.set(cx, edgeY, edgeZ).project(camera); return ((1 - probe.y) / 2) * height; };
let lo = ty, hi = ty + 3;
if (clear(ty) < wordsBottom) {
  for (let i = 0; i < 16; i++) { const mid = (lo + hi) / 2; if (clear(mid) < wordsBottom) lo = mid; else hi = mid; }
  ty = lerp(ty, hi, arrive);
}
place(ty);
```

An establishing shot keeps its perspective: shift the lens, not the camera. Project the scene's highest
points (a mast, a lamp's cable) and drop the view until all of them clear the words:

```js
if (camera.view) camera.clearViewOffset();   // first, before anything projects this frame
// ... pose the camera ...
let drop = 0;
for (const p of highPoints) {
  probe.copy(p).project(camera);
  if (probe.z < 1) drop = Math.max(drop, wordsBottom - ((1 - probe.y) / 2) * height);
}
if (drop > 0) camera.setViewOffset(width, height, 0, -drop * wide, width, height);   // wide: 1 for a wide shot, 0 where it ends
```

- Keep tall props off any path that passes under the words. Attach the prop to the object so it rides along, or put it beside
  the path.
- HTML labels pinned to objects (`labels.js`) sit beside the part they name, with a short leader line,
  never on top of it.
- A sign or label in the scene belongs to one station. Fade it in while the camera is there, or in a shot of the whole set, so a
  neighbour's sign is never left half in the frame.

## Type and objects together

Giant words with objects moving through them are layers, not text in WebGL: HTML text, the canvas, and a front copy of the text
clipped to the letters that sit in front. `type-stage.js` builds and measures them, and tells the scene where each letter is.
Keep whole letters on one side: half a letter in front looks like a rendering error.

## Particles and camera rails

- `points.js` samples the same number of points from each target and morphs on the GPU by a progress
  uniform. Particles must form a meaningful shape at rest.
- A camera rail moves along a `CatmullRomCurve3` by progress. Keep turns gentle: fast swings make people sick.

## A physical product

- **True to it.** Its own CAD or GLB, or a model built to its measurements. Put a render beside the product photographs at the
  same angle: the same silhouette, the same colours under neutral light, the same finish.
- **Its materials.** `MeshPhysicalMaterial`: clearcoat for lacquer and paint, transmission and thickness for
  glass, sheen for fabric, iridescence for coated lenses, anisotropy for brushed metal (its texture coordinates must run with the
  brushing, round a reel or along a bar, or the light breaks into facets). One close-up chapter
  shows the material the product is proudest of.
- **Photoreal past the live scene.** A film (above), or `model.mjs --turn 72` for a full turn on the page's ground.
- **Look closer.** Hotspots are labels (`labels.js`) holding real buttons on the points they explain (a hinge:
  rated for 20,000 openings). They move with the object; give `add()` the `normal` of the surface, and one on the far side hides.
- **Configure.** Colour and material swatches are a real radio group. A choice changes the object, every view
  of it, and the price where the price changes.
- **Place it.** With a real model, a "See it in your room" link on phones: `<a rel="ar" href="model.usdz">`
  wrapping an image opens Quick Look on iOS, and a Scene Viewer intent with the GLB opens it on Android.
  `<model-viewer>` wraps both, and makes the USDZ from the GLB, if the project accepts the dependency.

## Budget

`verify.md` (Performance) has the numbers, and `scripts/perf.mjs` measures them.

**Arriving.** three.js loads only on pages that use it, after the first paint, with a dynamic import; it never blocks the text.

- Name the scene's modules in `<link rel="modulepreload">`, or each import waits for the one before it.
- Build the scene in short steps, with `await breathe()` between its parts (`slices()` in `engine.js`): one long task while
  the page loads leaves a phone deaf to the first tap.
- One graphics context serves the whole page: several scenes draw on it in turn, and each lays its picture on a plain canvas of its own.
  Every further context compiles the same shaders again; six made at once held a page up for two seconds. Large drawings (labels, screens)
  are printed one by one, each in a quiet moment (`requestIdleCallback`).
- A page led by films does all of it in a worker: `transferControlToOffscreen()` hands it the canvases, the page sends only how far the
  scroll is, and the worker loads, unpacks and draws. A phone then scrolls while a frame is still being unpacked. Where a browser has no
  such canvas, the same code runs on the page.
- Build every object the page will show before the first frame, hidden until its chapter. Pose the first frame, then
  `await stage.warm()` behind the poster, then `engine.wake()`. `stage.render()` draws nothing until the warm-up is done, and is
  an error where it was never called.
- Warm-up compiles the scene as it stands: a colour, a light or a texture first set in the frame loop is another shader, and the
  page stops for it. Fade a light by its intensity, never by `visible` or by adding it late.

**Drawing.** Under about 100k triangles and 100 draw calls on screen, and textures at most 2048px.

- Share the triangles out before modelling: a hero 20k and 6 materials, every other thing 3k and 3. Every light that casts a
  shadow draws the whole scene once more, even at intensity 0: while one is off, set its `shadow.autoUpdate` to false, and let
  only what is seen to cast a shadow cast one.
- Copies count in full: a part of 5,000 triangles standing 25 times is 125,000, and twice that with a shadow. Make a light version
  of a thing that repeats, and keep the full one for the copy the camera goes to.
- Detail hides in small things: a rounded box at 6 segments has 2,000 triangles, and fifty bricks of it are the whole budget. Give
  small parts 1 or 2 segments, draw repeated ones with `InstancedMesh`, and merge a set's still parts into one draw call a
  material with `mergeStatic(group, { keep })`.
- Two costs show in no count, because three.js chooses the shader again on every draw: a material shared by single and instanced
  meshes (give the instances their own), and a mirror pass with lights of its own (leave mirrors to desktops).
- Draw each texture once and share it. Noise at 512px looks like noise at 1024px in a quarter of the time.
- `Object3D.clone()` copies `userData` through JSON: a material or a mesh kept in there turns its textures into text and stalls
  the page. Keep such references in your own object.

**Shaders.** Every mix of features (a map, a bump, a clearcoat, both sides, fog) is a shader of its own, once for each set of
lights, and a first visit compiles them all. `perf.mjs` prints the count: 35 is a rich page.

- `MeshStandardMaterial` unless the surface has a clearcoat, a sheen or transmission, and the same lights in every scene where
  that costs nothing.
- Keep a material and change its texture or colour; one thrown away and made again compiles again. A page that makes its own
  rooms awaits `openStudio()` first (`studio.js`).

**Slow machines.** The stage lowers its pixel ratio by steps when frames run long for about a second (`adaptive`). Without WebGL
(`canRender3D()` is false), the page shows its stills and every word, and every control that does not need the scene still works.

## Stills (`stills.js`)

`renderStill()` draws the scene in a given pose at a chosen size, for phones, reduced motion and social images, so they match the
desktop exactly. To save them as files (the poster, the social image, a phone's stills), write a small `stills.html` that builds
the scenes and puts an async function on `window` which returns `{ 'hero.webp': <data URL>, ... }` (`renderStill()` gives a Blob:
read it with a `FileReader`), and run `shoot.mjs <its url> --widths 1440 --eval 'stills()' --out .depthsmith/stills`. Save them
again whenever the scene changes: a poster that differs from the scene jumps when it goes.

Under reduced motion, the page can make them itself at load, as the scaffold does: for each beat, the scene at the beat's rest, in
a centred framing (not offset for the words). Then pose the stage back to the opening frame.

Stills also give a dense section a layer tied to the world. One earns its place by showing the state its section talks about: a
nursery's benches empty in March beside the section on ordering early. The same room behind the prices, the questions and the
close means nothing.
