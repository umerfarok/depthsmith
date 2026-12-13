# three.js recipes

Plain three.js covers everything here. Use a framework wrapper only if the project already has one.
`templates/blocks/stage.js`, `materials.js`, `shapes.js`, `points.js`, `world.js`, `post.js` and
`stills.js` implement the recipes below. `craft.md` says what the scene must reach; this file says how.

## The stage

- One renderer per canvas, `antialias: true`, `alpha: true` so the page ground shows through.
- Pixel ratio capped at 2 (1.5 on weak devices). Output colour space sRGB, tone mapping ACES or AgX with
  exposure around 1.
- Lighting from an environment, not a pile of point lights: `RoomEnvironment` through `PMREMGenerator`
  gives glass and metal real reflections for a few kilobytes. Add one key light for a clear highlight, or,
  when the object stands in a set, the designed rig below.
- `RoomEnvironment` is a bright white room: it lifts dark and saturated materials toward light grey. For a
  dark or deeply coloured object, lower `envMapIntensity` on its material (0.2 to 0.5), or the whole scene's
  with `createStage(el, { environmentIntensity })`, and compare in a screenshot.
- Tone mapping (ACES, AgX) shifts saturated colours: a cobalt or lapis turns lavender, a red turns orange. A
  mark that must match the page's action or brand colour exactly (a vein, a highlight, a logo stroke) uses
  `MeshBasicMaterial` with `toneMapped: false`. Lit objects keep tone mapping.
- Lit whites and creams render greyer and cooler than their hex: a `#fffdf5` tile can render as `#ecebea`,
  darker than the paper behind it. Measure the rendered body, not the base colour:
  `shoot.mjs <url> --sample x,y,w,h` prints the median colour of a box in every screenshot.
- A light object on a light ground needs a shadow to stand on: `createStage(el, { shadows: true })`, set
  `castShadow` on its meshes, and add `stage.shadowGround({ y })` under it. `stage.key` is the key light if
  you need to move it.
- Labels on 3D objects (callouts, depths, values) are HTML, not text meshes: `blocks/labels.js` pins an
  element to a point on an object and moves it each frame after the render. The words stay readable and
  indexed, and they follow the type system. Pin a label beside the part it names, with a short leader line,
  never on it: a marker on top covers the very key, screen or print it points to.
- Size the canvas from its container with a `ResizeObserver`. Reserve the container's size in CSS so the
  page never shifts.
- Render only when visible (`IntersectionObserver`) and only when something changed.
- Dispose everything on unmount: geometries, materials, textures, the PMREM target, the renderer.

## Materials

`materials.js` has presets; tune them to the concept.

| Look | Recipe |
| --- | --- |
| Glass | `MeshPhysicalMaterial` with `transmission: 1`, `thickness` 0.4 to 1.2, `ior` 1.3 to 1.5, `roughness` 0.05 to 0.2, `attenuationColor` set to the accent and `attenuationDistance` around 1 |
| Satin plastic | `MeshPhysicalMaterial` with `roughness` 0.35, `clearcoat` 1, `clearcoatRoughness` 0.15 |
| Clay or matte | `MeshStandardMaterial` with `roughness` 0.8 to 0.9, no metalness |
| Metal | `MeshStandardMaterial` with `metalness` 1, `roughness` 0.2 to 0.35, needs the environment |
| Pearl | satin plus `sheen` 1 and a faint `iridescence` 0.2 to 0.4 |
| Wireframe | `EdgesGeometry` with `LineBasicMaterial`, or a thin tube along the edges for real width. A rounded box (`shapes.roundedBox`) has no sharp edges, so `materials.edges` draws nothing on it: outline a plain `BoxGeometry` of the same size instead |

Transmission is expensive: limit it to a few objects on screen, and render glass objects in one canvas.
Thick glass refracts whatever is behind it; if dark letters sit behind glass they smear into a dark stain,
so lower `thickness` or keep letters out from behind thick parts.

## A set, light and finish

An object alone on the page ground looks like a demo (`craft.md`, section 4). `world.js` and `post.js`
build the place it lives in; `examples/world.html` is the test bench.

- **Set.** `cyclorama({ width, depth, height, radius, color, detail })` is a floor that curves into a back
  wall, with no horizon line. Give it the ground colour and set `scene.background` and `haze()` to the same
  colour, so the set dissolves into the page at its edges. Add props at three depths from the metaphor
  (near ones may cross the frame; far ones are soft in the haze).
- **Light.** `lightRig(scene, { key, rim, fill, target })`: a spot key with a soft edge lays a pool of light
  that falls off into the corners; a rim from behind draws a light edge; a fill keeps shadows from going
  black. Warm the key and cool the rim slightly (`#fff3e2`, `#e6eeff`) for depth without a colour cast. Use
  `PCFSoftShadowMap`; VSM shadows vanish on receivers that do not also cast. Lower
  `environmentIntensity` to about 0.25 when the rig is on, or the room light flattens it.
- **Surface detail.** `noiseTexture({ scale, contrast, repeat })` as a `bumpMap` gives paper, card, plaster
  or concrete a surface. Never use it as the `roughnessMap` of a matte surface: the low values make it
  glossy and a floor reads as wet.
- **Printed detail.** Labels, stamps, screens and signs are canvas textures drawn with the page's own font
  (`await document.fonts.load('700 40px <Font>')` before drawing) and the story's data (the same order
  number and amount as the page). Draw at 2x the size they show at, and keep text out of the bevel.
- **Atmosphere.** `haze()` separates depths; `dust()` adds motes drifting in the light (time-based drift is
  allowed at rest; skip `update` under reduced motion). Both should be felt, not seen.
- **Finish.** `createPost(stage, { grain, vignette, bloom })` replaces `stage.render()`: grain around 0.03
  and a vignette around 0.25 make the render read as a photograph; bloom only with a threshold near 0.9
  and only when something emits light. Grain stays off transparent pixels, but bloom does not keep alpha:
  use it with a set that fills the frame. Pass a fixed seed under reduced motion and for stills.
- **Models.** When rounded boxes and lathes read as a toy, model the hero and its props in a 3D tool (or a
  modelling MCP if one is available), export GLB with Draco or meshopt compression, load it with
  `GLTFLoader`, and keep the scene inside the budget below.

## The object shows the product's state

Each chapter changes what the object shows, not only where it is: a reply bubble above a parcel when the
customer confirms, a printed label read up close when the courier is booked, a tracking tag when it moves,
a stamp when the cash is in. Build these as planes with canvas textures parented to the object, fade them
in and out by chapter progress, and draw them with the same data as the page's words.

Keep tall props off any path that passes under the words: an arch or a sign standing on the belt rises
into the text above it. Attach the prop to the object (it rides with it) or put it beside the path.

## Keeping the scene clear of the words

No word ever sits on the scene (`SKILL.md`, lessons). Framing by eye holds at one size and fails at the
next: a camera tuned at 1440 by 900 runs the scene into the step chips at 1280 by 720. Solve it instead:

1. Measure, from layout, where the chapter's words end inside the pinned screen (`offsetTop` and
   `offsetHeight` of the last block, re-measured in a `ResizeObserver`).
2. Pick the scene point that must stay below them: the top edge of the set or the far rail of a track.
3. In the frame loop, find the lowest camera height that projects that point at least that many pixels
   down (`vector.project(camera)`, a binary search of about 16 steps), and blend from the framed height
   to it as the chapter arrives.

```js
const clear = (y) => { place(y); probe.set(cx, edgeY, edgeZ).project(camera); return ((1 - probe.y) / 2) * height; };
let lo = ty, hi = ty + 3;
if (clear(ty) < wordsBottom) {
  for (let i = 0; i < 16; i++) { const mid = (lo + hi) / 2; if (clear(mid) < wordsBottom) lo = mid; else hi = mid; }
  ty = lerp(ty, hi, arrive);
}
place(ty);
```

Then check every chapter at 1280 by 720 and 1440 by 900, not only the size you built at.

## Shapes from SVG (logos, marks, icons)

`shapes.js` `extrudeSvg(svgPathD, { depth, bevel })`:

- Parse with `SVGLoader`, `ExtrudeGeometry` with a bevel that stays inside the outline (bevel size smaller
  than half the narrowest stroke, or the bevel closes counters and swells the mark).
- Centre the geometry and normalise its size so every object uses the same scale rules.
- Separate parts (a logo and its symbol) become separate meshes so they can move on their own.

Rounded boxes (`RoundedBoxGeometry`), lathed profiles (`LatheGeometry`) and tubes along curves
(`TubeGeometry` on a `CatmullRomCurve3`) cover most product objects without loading a model.

## Type and objects together

Giant words with 3D objects moving through them are made with layers, not by rendering text in WebGL:

1. a back layer of HTML text;
2. the canvas;
3. a front layer with the same text, clipped (`clip-path` or a mask) to the letters that should sit in front.

The text stays real, selectable and indexable. Decide per letter whether it is in front or behind, and keep
whole letters on one side: half a letter in front looks like a rendering error.

## Particles that form things

`points.js` samples points from geometries or SVG outlines, and morphs one set into another by progress:

- Sample the same number of points from each target shape (`MeshSurfaceSampler` for meshes, along the path
  for outlines).
- Store each target as a buffer attribute and blend in the vertex shader by a `uProgress` uniform, so the
  morph costs nothing on the CPU.
- Particles must form a meaningful shape at rest; a cloud that forms nothing is the cliché to avoid.

## Camera rails

To travel through a space, move the camera along a `CatmullRomCurve3` by progress
(`curve.getPointAt(p)`) and look at a second curve or a fixed target. Keep turns gentle; fast camera swings
cause motion sickness.

## Performance budget

- 60fps on a mid-range laptop; no long frames while scrolling.
- Under about 100k triangles on screen, a handful of draw calls per canvas, textures at most 2048px.
- three.js loaded only on pages that use it, after the first paint (a dynamic import), never blocking text.
- Phones get stills, not live scenes (`phones-a11y.md`), unless the concept truly needs interaction there
  and it measures smoothly on a real phone.

## Stills

`stills.js` renders a scene at a given progress to a WebP blob at a chosen size. Use it to make the phone
and reduced-motion images from the same scenes, so they match the desktop exactly.

Under reduced motion the page can also make them itself, at load, from the live scene: for each chapter,
pose the scene at the chapter's rest, render, and set `img.src = canvas.toDataURL('image/webp', 0.85)` on
an `<img alt="" hidden>` inside that chapter's words. Pose them with a centred framing (the object in the
middle, not offset for words beside it), then pose the stage back to the opening frame
(`phones-a11y.md`).
