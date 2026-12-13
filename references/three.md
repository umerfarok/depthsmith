# three.js recipes

Plain three.js covers everything here. Use a framework wrapper only if the project already has one.
`templates/blocks/stage.js`, `materials.js`, `shapes.js`, `points.js` and `stills.js` implement the
recipes below.

## The stage

- One renderer per canvas, `antialias: true`, `alpha: true` so the page ground shows through.
- Pixel ratio capped at 2 (1.5 on weak devices). Output colour space sRGB, tone mapping ACES or AgX with
  exposure around 1.
- Lighting from an environment, not a pile of point lights: `RoomEnvironment` through `PMREMGenerator`
  gives glass and metal real reflections for a few kilobytes. Add one key light for a clear highlight.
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
