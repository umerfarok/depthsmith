# three.js recipes and pitfalls

Plain three.js covers everything here. Use a framework wrapper only if the project already has one. The
blocks in `templates/blocks/` implement these recipes, and their comments carry the details; this file
keeps what goes wrong. `craft.md` says what the scene must reach.

## The stage (`stage.js`)

- One renderer per canvas, with `antialias` and `alpha` so the page ground shows through. Cap the pixel
  ratio at 2 (1.5 on weak devices). Use sRGB output and `NeutralToneMapping` (the stage's default) with exposure 1: it
  keeps brand colours close to their hex. ACES gives a filmic contrast but turns every saturated colour duller and
  redder, so it is for a scene with no brand colour in it.
- Light from an environment, not a pile of point lights. `RoomEnvironment` through `PMREMGenerator` gives
  glass and metal real reflections, and an HDRI gives a real place.
- `RoomEnvironment` is a bright white room that lifts dark and saturated materials toward grey. For a dark
  or deeply coloured object, lower `envMapIntensity` (0.2 to 0.5), or the whole scene's with
  `createStage(el, { environmentIntensity })`.
- Light still moves a colour a little under Neutral, and a lot under ACES (cobalt turns lavender). A mark that must match
  the page's action or brand colour exactly uses `MeshBasicMaterial` with `toneMapped: false`.
- Lit whites and creams render greyer and cooler than their hex, sometimes darker than the paper behind
  them. Measure the rendered body (`palette.md`), not the base colour.
- A light object on a light ground needs a shadow to stand on: `createStage(el, { shadows: true })`,
  `castShadow` on its meshes, and `stage.shadowGround({ y })` under it. On a coloured ground, give the shadow that
  ground's own colour: `theme.shade(stage.shadowGround({ y, opacity: 0.5 }).material, 'paper')`.
- Size the canvas from its container with a `ResizeObserver`, and reserve the container's size in CSS so
  the page never shifts. Render only when visible and when something changed. Dispose everything on
  unmount (`stage.dispose()`): geometries, materials, textures, the environment, the renderer, and the context itself. A
  browser allows about 16 on a page, so a single-page app that forgets loses its oldest scenes. `stage.dispose()` and
  `engine.dispose()` are safe at any moment, also while the scene is still loading (`port.md`, "Mounting").
- **The version.** three.js 0.170, through the import map. A project that already has a newer one keeps it: put that version in
  the import map before the first study, since shadows, glass and light changed between versions. 0.175 to 0.180 fill the holes of
  a mark (`shapes.js` says so). From 0.181 the first light a page makes (`studio.js`, a room, an HDRI) holds it still for about
  100 ms on a desktop and 500 on a phone, against 30 and 100: that is the library's own cost, so report it and do not chase it.
- When you replace the environment, dispose the old one first. It holds a megabyte or more on the graphics chip.

## Where the canvas lives

Decide it with the first study: moving it later means building the page again.

- **Pinned in its section** (`position: sticky`), when the scene belongs to one stretch of the page and the rest is paper.
- **Fixed behind the whole page,** when the scene comes back further down, or has several places. Each section then either
  paints its own ground over the canvas or leaves a window onto it.
  - A sticky or a transformed parent keeps everything inside it on its own level: words in a pinned section are either all
    above the canvas or all below it. For words that stand behind an object, use `type-stage.js`, or put that layer outside
    the pin.
  - Words that scroll over a scene which stands still pass from one ground to another on the way. Where that hurts, let the
    words stand still too and open the section over them: `clip-path: inset(0)` on the section, `position: fixed` on its words.

## Several scenes on one page

A story often has more than one place: a doorstep, a workbench, a wall. They share one renderer and one canvas; a second
renderer costs a second context and compiles every shader again.

- `stage.layer({ scene, camera, section })` adds a scene. With a `section`, it shows only inside that element's box, so two
  scenes meet on the line where their sections meet and scroll with it. Without one, it is drawn over the scene before it,
  with a depth of its own: a sheet of paper over a room.
- `stage.render()`, `warm()`, `createPost()`, `renderStill()` and `dispose()` take every layer. Bloom takes one scene only.
- Give each layer a `pose()`: it runs only while the layer is on screen, so places out of sight cost nothing, and one scene
  can stand in two sections, posed differently in each (a doorstep at night and again at dawn).
- `examples/layers.html` is the test bench, and `examples/burr/` a whole page built this way.

## Studio light (`studio.js`)

A glossy object is what it reflects. In the plain room it reflects white walls and looks like grey plastic; under a few
softboxes it gets long highlights, a bright edge and a dark side, and reads as made. Use `studioEnvironment()` for a
mark, a product, glass, metal and lacquer; keep the room for matte sets, and an HDRI for a real place.

- `ambient` is the ground the object stands on, so its shadow side belongs to the page. `rim` is the palette's object
  colour, or the action where the object is about acting.
- One environment lights every object in the scene. When the page's ground changes, build one for each ground and swap
  or blend them (`scene.environmentIntensity`) while the ground changes.
- **Metal on a light page needs a lit floor.** Its lower faces mirror what is under it, and in a studio with no floor they go a
  dull taupe. `floor: 0.9` lights the ground like paper; `examples/model.html` shows steel with it.
- A flat face turned to the camera reflects only the box behind it. If a white face reads grey, raise `front`; if it
  washes out, turn the object a few degrees before touching the light.
- A flat polished face (a blade, a tray, a screen) mirrors one spot of the room, so it is pure white or pure black by
  chance, and changes with every camera. Do not hunt for the spot: `mirrorPanel(camera, normal, point)` returns the panel
  that face reflects. Give it a small `shift`, so the light falls off across the face.

## The mark (`shapes.js`, `wire.js`)

What the mark is for, and its two finishes, is in `identity.md` ("The mark, in three dimensions"). To build it:

- `extrudeSvg(svg, { size, depth, bevel })` takes the whole SVG, a path, or a list of paths. It keeps counters open and
  curves smooth, and groups faces and rim, so `new THREE.Mesh(geometry, [face, rim])` works. `depth` and `bevel` are in
  the SVG's units: start at a fifth and a twentieth of its width.
- A bevel wider than half the narrowest stroke is refused with an error: lower it, or thicken the mark.
- `extrudeParts()` returns one geometry per path with its colour, all sharing one centre: for marks in several colours,
  and for parts that move on their own.
- `createWire()` draws the mark's outline by progress: a blueprint before it is built, or the last frame at the close.
  Give it a geometry with `bevel: 0`.
- Show its thickness: a mark seen straight on is a flat logo. Rest it turned by 20 to 35 degrees.

## Materials (`materials.js`)

The presets (glass, satin, clay, metal, pearl, edges) are starting points; tune them to the concept.

- Transmission is expensive. Keep glass to a few objects, in one canvas.
- Glass shows what is behind it, and behind a transparent canvas there is nothing: three.js fills in white, and the
  glass turns to milk on a dark page. Set `scene.background` to the ground's colour, or stand a set behind it.
- Thick glass refracts what is behind it, so dark letters behind it smear into a stain. Lower `thickness`,
  or keep letters out from behind the thick parts.
- A clearcoat draws a broken black line round a glossy object, where its smoothed normals turn past the edge. The presets
  are cured of it; give a glossy material of your own the same with `coated(material)`.
- **`touched(material, …)` is what stops an object reading as plastic.** It lets colour, shine and curve drift a little
  across the surface, with no picture file. Stretched, the same block is the grain of wood or brushed steel; its options
  are explained above it in the file, and `examples/surfaces.html` shows each beside the plain one. Leave it off lit
  screens, printed faces and glass.
- A rounded box has no sharp edges, so `materials.edges` draws nothing on it. Outline a plain
  `BoxGeometry` of the same size instead.

## The studio kit (`world.js`, `post.js`)

One kit, for when the concept's world is a set (`craft.md`, section 3). `examples/world.html` is its test
bench.

- **Set.** `cyclorama()` is a floor that curves into a back wall, with no horizon line. Give it the ground
  colour, and set `scene.background` and `haze()` to the same colour, so the set dissolves into the page
  at its edges.
- **Light.** `lightRig()` gives a spot key with a soft edge (a pool of light that falls off into the
  corners), a rim from behind, and a fill.
  - The stage sets the soft shadow type. VSM shadows vanish on receivers that do not also cast.
  - Lower `environmentIntensity` to about 0.25 when the rig is on, or the room light flattens it.
  - Directional lights have no falloff; the key must be a spot for the pool to exist.
- **Surface.** `noiseTexture()` belongs in a `bumpMap`. As the `roughnessMap` of a matte surface, its low
  values make the surface glossy, and a floor reads as wet. A box's own UVs stretch it into streaks on anything longer
  than a cube: lay it out in world units with `worldUv(geometry, tile)`.
- **Finish.** `createPost()` replaces `stage.render()`: grain around 0.03, a vignette around 0.25, and
  bloom only with a threshold near 0.9, on things that emit light.
  - Without bloom, the scene keeps its own tone mapping and the grain is multiplied over it, so
    `toneMapped: false` materials and fog matched to the page hold, and transparent pixels stay clear.
  - Bloom renders to a target, and three.js tone-maps a target only at the end: `toneMapped: false` is
    ignored, fog no longer matches the page, and alpha is lost. Use bloom only with a set that fills the
    frame.
  - Where the set dissolves into the page, set the vignette to 0, or it draws an edge there. Where the
    canvas is transparent above the set, extend the set in the page colour, or the grain ends on a line.
  - Pass a fixed seed under reduced motion. Draw stills with `post.still()`, which also draws off screen.
- **Atmosphere.** `haze()` separates depths. `dust()` drifts on time at rest; skip its `update` under
  reduced motion.

## A lit interior

A built place (a hall, a shop, a workshop) on a light page ground:

- **Lamps light things.** Each lamp gets a real `SpotLight` (no shadow, `decay` 2, penumbra about 0.9)
  aimed at what is under it. A pool texture on the floor only adds to it.
- **Light volumes.** Additive light shows only against something darker. Draw the cone as an open,
  double-sided cylinder with a view-angle fade, so it is bright face on and gone at its silhouette:
  `gl_FragColor = vec4(color * strength * pow(abs(dot(normal, view)), 2.2) * uv.y * uv.y, 1.0)`, with
  additive blending and no depth write.
- **The set separates from the page.** Darken the walls low down, where the camera sees them behind the
  lamps, and leave the top on the paper colour where the page's words sit. Panel joints and fine ribbing
  keep a wall from reading as a flat fill.
- **Contact shadows everywhere.** An instanced plane with a radial-gradient texture under every instanced
  object, built from the same positions, costs one draw call.
- **Materials.** Canvas noise drawn as short horizontal strokes reads as wood grain. Board and card are a
  mottle, darker cut edges and a few scuffs, plus printed marks (handling arrows, a box spec). Tape is a
  strip in the map with a low value in the `roughnessMap`, so it catches the light. Bevel boxes
  (`roundedBox`, radius about 0.035) so their edges take highlights.
- **Haze** sets in at the depth of the set's back wall from the chapter cameras, not only at the horizon.

## A place outdoors (`outdoors.js`)

A harbour, a field, a street, a slope. `examples/outdoors.html` is its test bench. Start the stage with `keyLight: 0`,
`shadows: true` and `far` at 300 to 500.

- **One sun.** `sun(scene, { from, target, box })` lights the place, and fits its shadow to the part near the camera. Move
  it with `aim()` when the hour or the camera changes. A low sun gives long shadows and shape; a high one flattens.
- **A crowd in one call.** `copies(geometry, material, places)` draws hundreds of posts, trees or houses at once. Turn,
  scale and tone each a little. The far ones take a simpler geometry and cast nothing.
- **One weather on every material.** `weather({ uniforms, body })` returns a function that wraps each material: mist in a
  valley, water that tints what is under it, snow on what faces up. Wrap them all, or one thing stands in different air. The
  far end of the place dissolves into the colour of the sky, which is the page's ground.
- **Water** is three things: a level in the weather (what is under it takes its colour, more with depth), a surface that
  reflects the sky at a flat angle and shows the bottom at a steep one, and a broken line of light where it meets things.
- **Move a horizon with the lens, not the camera.** Tilting the camera to make room for words bends every upright. Shift
  the picture with `camera.setViewOffset()` instead (below): masts, walls and trunks stay upright.
- Freeze the shadows while nothing moves: `renderer.shadowMap.autoUpdate = false`, and `needsUpdate = true` on the frames
  that change.

## Where the object comes from

Decide it for the hero object before the study, and for each other thing as it comes. One page often uses all three.

| Way | For | Made with |
| --- | --- | --- |
| **Drawn in code** | Marks, paper, boards, boxes, rows of the same thing, anything the scroll bends, cuts or fills | `shapes.js`, `wire.js`, `points.js` |
| **Modelled** | The hero object and anything seen close: seams, spouts, handles, castings, cloth, a real silhouette | The product's own GLB, or `scripts/model.mjs` with Blender, brought in with `blocks/model.js` |
| **Photographed** | What the live scene cannot reach (polished metal, glass, food), the poster, the phone's stills, the social picture | `scripts/model.mjs --still` or `--turn`, shown with an `<img>` or `blocks/sequence.js` |

`node <skill>/scripts/model.mjs --which` says whether this machine has Blender. With only a connector to a running Blender,
model there, export a GLB, and give that to the script. With neither, draw in code to the same detail (`craft.md`, "A thing you
want to touch").

**Modelling with a script.** Write `.depthsmith/model/<object>.py`; the head of `model.mjs` says what it finds ready, and
`examples/model/pot.py` is a whole one in forty lines.

1. Take the real thing's measurements from a maker's page or a photograph, and work in metres. Wrong proportions are what the eye
   catches first, and no material hides them.
2. Build the silhouette from few parts, each with a name the page can use (`lid`, `door`, `blade`): turned profiles, a curve with
   a thickness, a box cut by another. Parts that move on the page are objects of their own.
3. Run it with `--look` after every change and look at the four pictures. Fix the outline before any detail. `--without lid`
   takes a part away, to see what it hides.
4. Give every edge a bevel through `finish()`, a millimetre or two on a thing you can hold, and then the details of `craft.md`.
5. Three to five materials, named for what they are. Their colours are `role()`s of the palette where the page's colour belongs,
   and the real matter's elsewhere.
6. `--glb` prints the triangles by part: keep the hero to its share (Budget, below). Load it with `loadModel()` and put
   `touched()` materials on it by name. Something sticks out to one side (a key, a handle)? Name the body in `about`, or it
   swings round as it turns.
7. Take the photographs from the same file, `--on` the role they lie on. Light, lens and shadow colour match the stage, so a
   still can stand where the live scene was.

A photographed turn cannot follow the pointer, open a lid or change its colour: where the visitor acts on the object, it is live.

## Models and real assets

- Bring a GLB in with `loadModel()` (`blocks/model.js`): it sizes it, stands it on the ground, and hands you its parts and materials
  by name. About 500 KB or less each. Draco pays from about half a megabyte, since its decoder is 60 KB. Textures
  go in as KTX2 (Basis Universal, read by `KTX2Loader`) once they pass about 1 MB together: they stay
  compressed on the GPU, which is what keeps a phone from running out of memory. glTF-Transform
  (`gltf-transform optimize`) compresses, resizes and welds in one step; installing it needs the user's yes.
- The model of a physical product is its own CAD or GLB (`research.md`), or one built to its measurements and checked beside its
  photographs. For anything else, model it, or use a licensed or scanned model of the real thing. Never a
  lookalike of another brand's product.
- Load an HDRI through `PMREMGenerator` and use it as the environment. Keep `scene.background` as the
  page ground unless the concept shows the place itself.
- Draw labels, stamps and signs as canvas textures, in the page's own font; a piece of the product's interface
  (its badge, its message card) in the kit's font and values; a whole screen as the kit's HTML (Product screens
  in the world, below). Use the story's data, draw at twice the size shown, and keep text out of the bevel.
- **Whatever draws words draws them twice.** The scene never waits for a web font, so the first drawing is in the fallback
  face: put the drawing in `theme.onChange(draw, { text: true })`, and call `theme.retype()` and `engine.wake()` on the
  `loadingdone` event of `document.fonts`.

## The object shows the product's state

Each chapter changes what the object shows, not only where it is: a reading on a gauge, a printed label, a
message, a status tag. Build these as planes with canvas textures, parented to the object, faded in and out by
chapter progress, and drawn with the same data as the page's words. When what it shows is a piece of the
product's interface (its status badge, its notification), draw it with the product kit's values: its font,
colours, radius and icon (`craft.md`, "The product kit").

## Product screens in the world

When the scene holds a screen of the product (a monitor in the shop, a phone on the counter, a till), show the
kit's real HTML in it, not a picture of it. It stays sharp at any size, wears the product's own components, and
changes state with the story, so the world and the vignettes show one product.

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

- The canvas needs `alpha: true` (the stage has it) and no bloom, which drops alpha (the studio kit, above).
- Give the hole the element's outline, its rounded corners too (a `ShapeGeometry` of a rounded rectangle), or keep
  the screen's corners square.
- The HTML is not lit by the scene. A screen gives its own light, so that reads right; never use it where the
  scene's light should fall on a surface.
- Build the screen at the product's own size and scale it in the scene; never shrink its type to fit.
- Stills (`stills.js`) are drawn by WebGL alone and show the hole as empty. For stills, give the hole an opaque
  colour, and show the kit's HTML beside the still as a vignette.

## The scene never covers a word

No word is covered or made unreadable by the scene: the hero object, its props or its scenery. Type
layered with objects on purpose (below) is different: there, the letters stay whole and legible, with
their contrast measured.

Framing by eye holds at one size and fails at the next: a camera tuned at 1440 by 900 runs into the words
at 1280 by 720. Solve it instead:

1. Measure, from layout, where the chapter's words end inside the pinned screen (`offsetTop` plus
   `offsetHeight` of the last block), and re-measure in a `ResizeObserver` on every block that can reflow.
2. Pick the scene point that must stay below them, such as the top edge of the set.
3. In the frame loop, find the lowest camera height that projects that point below the words (a binary
   search of about 16 steps), and blend to it as the chapter arrives:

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
points (a lamp's cable, a rack's top) and drop the view until all of them clear the words:

```js
if (camera.view) camera.clearViewOffset();   // first, before anything projects this frame
// ... pose the camera ...
let drop = 0;
for (const p of highPoints) {
  probe.copy(p).project(camera);
  if (probe.z < 1) drop = Math.max(drop, wordsBottom - ((1 - probe.y) / 2) * height);
}
if (drop > 0) camera.setViewOffset(width, height, 0, -drop * wide, width, height);
```

Keep tall props off any path that passes under the words: a sign standing on the path rises into the text
above it. Attach the prop to the object so it rides along, or put it beside the path.

HTML labels pinned to objects (`labels.js`) sit beside the part they name, with a short leader line,
never on top of it.

**Text in the scene.** A sign or label belongs to one station. Fade it in while the camera is at that
station, or in a shot of the whole set, so a neighbour's sign is never left half in the frame. Put it on
the side of the object that the framing leaves room for.

## Type and objects together

Giant words with objects moving through them are layers, not text in WebGL. `type-stage.js` builds and measures them,
and tells the scene where each letter is:

1. a back layer of HTML text;
2. the canvas;
3. a front copy of the same text, clipped to the letters that sit in front, and `aria-hidden`.

Keep whole letters on one side: half a letter in front looks like a rendering error.

## Shapes, particles and camera rails

- `points.js` samples the same number of points from each target and morphs on the GPU by a progress
  uniform. Particles must form a meaningful shape at rest.
- A camera rail moves along a `CatmullRomCurve3` by progress. Keep turns gentle: fast swings cause motion
  sickness.

## A physical product

The page sells the thing itself, so the thing must look like itself:

- **True to it.** Its real model, at its real proportions. Put a render beside the product photographs at the
  same angle, the way `verify.md` checks a screen ("Product parity"): the same silhouette, the same colours
  under neutral light, the same finish.
- **Its materials.** `MeshPhysicalMaterial`: clearcoat for lacquer and paint, transmission and thickness for
  glass, sheen for fabric, iridescence for coated lenses, anisotropy for brushed metal. One close-up chapter
  shows the material the product is proudest of.
- **Photoreal past the live scene.** When a live scene cannot reach the realism (a phone's glass, a watch face,
  food), scrub frames rendered offline (`model.mjs --turn 72`, then `blocks/sequence.js`): 60 to 120 frames, sized for the slot (about
  1600px wide on a desktop, 800px on a phone), WebP or AVIF at 30 to 80 KB each. Frame 0 is the poster.
- **Look closer.** Hotspots are labels (`labels.js`) holding real buttons on the points they explain (a hinge:
  rated for 20,000 openings); they move with the object and hide behind it.
- **Configure.** Colour and material swatches are a real radio group. A choice changes the object, every view
  of it, and the price where the price changes.
- **Place it.** With a real model, a "See it in your room" link on phones: `<a rel="ar" href="model.usdz">`
  wrapping an image opens Quick Look on iOS, and a Scene Viewer intent with the GLB opens it on Android.
  `<model-viewer>` wraps both, and makes the USDZ from the GLB, if the project accepts the dependency.

## Budget

- The numbers are in `verify.md` (Performance), and `scripts/perf.mjs` measures them.
- Build the scene in short steps, with `await breathe()` between its parts (`slices()` in `engine.js`): one long task while
  the page loads leaves a phone deaf to the first tap.
- Under about 100k triangles and 100 draw calls on screen, and textures at most 2048px. Share it out before modelling, since
  every light that casts a shadow counts each thing again: a hero 20k triangles and 6 materials, every other thing 3k and 3.
  Write the count beside each builder and check it as it is made. Detail hides in small things: a rounded box at 6 segments has 2,000 triangles, and fifty bricks, rivets or keys of it are the whole
  budget, half as many where they cast a shadow. Give small parts 1 or 2 segments, draw repeated ones with `InstancedMesh`, and
  merge a set's still parts into one draw call a material with `mergeStatic(group, { keep })`. Two costs show in no count: a
  material shared by single and instanced meshes, and a mirror pass with lights of its own. Both make three.js choose the
  shader again on every draw: give the instances a material of their own, and leave mirrors to desktops.
- Every light that casts a shadow draws the whole scene once more, even at intensity 0. While a light is off, set its
  `shadow.autoUpdate` to false; the shader stays as it is. Let only what is seen to cast a shadow cast one.
- three.js loads only on pages that use it, after the first paint, with a dynamic import. It never blocks
  the text.
- The scene shows soon after the words. Name its modules in `<link rel="modulepreload">`, or each import waits for the one
  before it. Never hold it for a web font (Models and real assets, above). `perf.mjs` prints when the scene shows.
- `Object3D.clone()` copies `userData` through JSON. A material or a mesh kept in there turns every one of its textures into
  text, and stalls the page: keep such references in your own object.
- Draw each texture once. Four knives share one drawing of steel, and noise at 512px looks like noise at 1024px in a
  quarter of the time.
- Build every object the page will show before the first frame, hidden until its chapter, pose the first frame, then
  `await stage.warm()` behind the poster, then `engine.wake()`. `stage.render()` draws nothing before that. It compiles the scene as it stands: a colour, a light or
  a texture first set in the frame loop is another shader, and the page stops for it. Warmed, no chapter stalls the first
  time it appears and no control waits on a shader to answer (INP, `verify.md`).
- Every mix of features (a map, a bump, a clearcoat, both sides, fog) is a shader of its own, once for each set of lights,
  and a first visit compiles them all. `MeshStandardMaterial` unless the surface has a clearcoat, a sheen or transmission;
  the same lights in every scene where that costs nothing. `perf.mjs` prints the count: 35 is a rich page.
- A shader lives as long as a material that uses it. Keep a material and change its texture or colour; one thrown away and
  made again compiles again. A page that makes its own rooms awaits `openStudio()` first (`studio.js`).
- Fade a light by its intensity, never by `visible` or by adding it late: the number of lights is part of
  every material's shader, so a change recompiles them all mid-scroll.
- The stage lowers its pixel ratio by steps when frames run long for about a second, and never raises it
  again (`adaptive`). A phone that cannot hold its frames at 2x usually can at 1.5x.
- Without WebGL (`canRender3D()` in `engine.js` is false: a locked-down machine, an old phone, a disabled GPU), the page shows
  its stills and every word, and every control that does not need the scene still works (`port.md`).
- Phones get a simplified live scene when it holds the frame budget; otherwise, stills
  (`phones-a11y.md`).

## Stills (`stills.js`)

`stills.js` renders a scene at a given progress to a WebP of a chosen size, for phones, reduced motion and
social images, so they match the desktop exactly. To save them as files (the poster, the social image, a phone's stills),
write a small `stills.html` that builds the scenes and offers a function which returns `{ 'hero.webp': <data URL>, ... }`,
and run `shoot.mjs <its url> --widths 1440 --eval 'stills()' --out .depthsmith/stills`. Save them again whenever the scene
changes: a poster that differs from the scene jumps when it goes.

Under reduced motion, the page can make them itself at load. For each beat:

1. Pose the scene at the beat's rest, with a centred framing (the object in the middle, not offset for
   the words).
2. Render, and set `img.src = canvas.toDataURL('image/webp', 0.85)` on the beat's `<img alt="" hidden>`.

Then pose the stage back to the opening frame.

Stills from the same scene also give a dense section a layer tied to the world: render each once at load,
from a pose of its own (the shelf behind an ads card, the line behind a support thread, the object on a
receipt, the object at its destination for the close). Restore the pose and the lights afterwards, and
give a still that ends the story its own framing rather than reusing a chapter's.

A still earns its place by showing the state its section talks about: the bakery's collection shelf full
at 07:00 beside the section on pick-up times. The same room behind the prices, the questions and the close
means nothing, and costs the Idea row.
