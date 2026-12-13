# Inventing concepts

A concept is a decision about what the page *is*, made from this product. The 3D, the layout and the
scroll motion exist to show that decision. Nothing in this skill has a default look: no default palette,
no default layout, no default object, no default line. If two products get pages that look alike, the
skill has failed.

Invent three concepts in `.depthsmith/concepts.md`, recommend the strongest, and build only that one as a
complete example (`example.md`). The other two stay on paper: one line each for the user, who can ask for
one of them instead. Inventing three is how you avoid shipping your first, most habitual idea; building
three is not needed for that, and a fragment of three pages says less than one finished page.

## The chain: truth ==> metaphor ==> object ==> story ==> composition

1. **Truth.** Pick a product truth from the brief: "the one thing", a verb from its process, a real number,
   a constraint, or the positioning statement (`copy.md`).
2. **Metaphor.** Find a physical thing or action that behaves like that truth. Ask:
   - What does the product *do* to its nouns? (sorts, joins, untangles, lights up, carries, folds, filters,
     translates, compresses, protects, grows)
   - What would its work look like if it were matter? (threads, water, light, paper, beads, gears, magnets,
     glass, sound, sand, smoke, ice, ink, cells, roots, tiles)
   - What is the before and after? (tangled ==> straight, scattered ==> stacked, noise ==> tone, dark ==> lit,
     heavy ==> light, slow ==> instant, many ==> one)
   - What object does the customer already associate with the job? Then twist it.
3. **Object.** Turn the metaphor into one hero object or system that three.js can build. It must read as a
   silhouette at 375px.
4. **Story.** Map the product's process steps onto scroll chapters, so scrolling shows the product working.
5. **Composition.** Decide how the page is laid out *because of* the object and story, not from habit.
6. **Continuity device.** One element that carries the eye from the first screen to the last and ends at
   the final action. It comes from the metaphor; it is not automatically a line.
7. **World.** The place the object lives in: the set, its props at three depths, the light and how it
   changes by chapter, the atmosphere, the surface detail, the camera's moves (`craft.md`, section 4). An
   object on the page ground with nothing around it is not a concept yet.
8. **The product shown.** For every dense section, the product vignette that proves its claim, framed in
   the concept's language, and the section's composition (`craft.md`, sections 3 and 5).

Each concept, in this form:

```
## A. <name>
Idea: <one sentence: product truth + metaphor>
Hero object: <what it is, what it is made of, how it moves at rest>
Story: <structure from the catalogue; chapter by chapter, the product step and the object's state>
Composition: <pattern from the catalogue, and why it suits this object>
Continuity: <the device, where it starts, where it ends>
World: <the set, props near / mid / far, the light and how it changes, atmosphere, surface, camera moves>
Product shown: <per dense section: the vignette (which real screen, what state change) and the composition>
Motif techniques: <from the catalogue, with the blocks or recipes that build them>
Palette: <roles, from the metaphor's material and the product's world; see palette.md>
Type: <voice, and why it fits the product>
Energy: <calm, crisp, playful...>
Carries: <which sections of content.md the story carries naturally, and which it must hold as dense
sections>
Risk: <what could make it fail, and how the example tests it>
```

## Catalogues of mechanisms

These are mechanisms, not styles. Combine them per product. Across A, B and C, no two concepts may share
more than two of: composition, story structure, motif technique, ground, type voice.

### Composition patterns

| Pattern | Suits |
| --- | --- |
| Split: words one side, object the other | A single strong object, a lot to say |
| Centred object, words orbiting or around it | A hero object that is the brand |
| Full-bleed object, words over a quiet zone | Environments, materials, spaces |
| Type as the stage: giant words with objects passing through letters | Short, bold names and claims |
| Horizontal track inside vertical scroll | A sequence, a timeline, a production line |
| Stacked cards that peel, fan or flip | Many items, plans, documents, messages |
| Camera journey through one continuous space | A system, a place, a workflow with stations |
| Before and after split that slides | Transformation products |
| Grid of live tiles that assemble into one object | Many parts making a whole (integrations, teams) |
| Zoom: from macro to micro or the reverse | Scale stories (one record to millions, one cell to a body) |
| Editorial: long-form text with objects as figures | Considered, trust-heavy products |
| Single-screen stage that changes in place | Very focused products, demos |

### Story structures

| Structure | Scroll shows |
| --- | --- |
| One object transforming | The product changing its input into its output |
| Assembly | Parts arriving and joining into the product |
| Disassembly | The product opening to show how it works inside |
| Journey | The object travelling through stations (process steps) |
| Accumulation | Small units piling into a big result (counts, savings, reach) |
| Sorting | Chaos becoming order |
| Reveal | A cover lifting: hidden value becoming visible |
| Conversation | Two objects exchanging signals (messages, calls, requests) |
| Growth | Something small growing, branching, spreading |
| Comparison | The old way and the new way running side by side |
| Countdown or clock | Time saved, speed, scheduling |
| Map | Coverage, places, networks lighting up |

### Motif techniques

| Technique | Blocks and recipes |
| --- | --- |
| Extruded mark or symbol | `shapes.extrudeSvg` + a material |
| Primitive object built from the product's world | rounded boxes, lathes, tubes (`shapes.js`) |
| Particles that form shapes | `points.js` |
| Ribbons, cables, threads in 3D | `shapes.tube` along curves |
| Stacked planes or cards | rounded boxes or planes with textures of real UI |
| Instanced field (many small copies) | `InstancedMesh`, positions from progress |
| Procedural shader surface (water, cloth, terrain, noise) | a `ShaderMaterial` on a plane |
| Typography as object | layered HTML text with the canvas between (`three.md`) |
| Wireframe or blueprint | `materials.edges`, tubes along edges |
| Real product UI in 3D | HTML or texture panels on planes, tilted and arranged |
| Drawn path in 2D | `path-draw.js` over the page |
| Light as the subject | emissive objects, light sweeping across materials |

### Grounds, type and energy

- **Ground:** dark, light, a saturated colour field, alternating chapters, a gradient that changes by chapter,
  a photographed or textured surface.
- **Type voice:** giant tight grotesk, editorial serif, rounded friendly sans, technical mono accents, condensed
  display, handwritten accent. Free fonts only unless the brand owns one.
- **Energy:** calm and slow, crisp and precise, playful and springy, cinematic and heavy.

## The variety guard

1. **Differ in kind.** Check the "no more than two shared" rule above. Count each concept's main choice in
   each column (its hero technique, its layout); a secondary motif does not count.
2. **Thumbnail test.** Here, write each first screen in one line (ground, where the object sits, how big the
   type is) and compare the three lines; if two read alike, replace one concept, not its colours. The pixel
   test comes with the example: the review sheet shows its first screen at 200px beside the current page's
   and the category sites'. If it could pass for any of them, the concept is not invented yet.
3. **History.** Read two files if they exist: `.depthsmith/history.md` in this project, and
   `~/.depthsmith/history.md`, your history across every project. Do not reuse a previous concept's
   composition and motif together, and do not repeat the ground, display face or action hue family of the
   last two cross-project entries unless this product gives the reason. After the user approves the example,
   append one line to both files:

   ```
   2026-12-13 · Ledgerline · The ruled line · split · primitive objects · light paper · Fraunces · action #1f6b47
   ```
4. **Bold option.** At least one concept is bolder than the user would have asked for. One may be the safe,
   clear option.
5. **Your own habits.** Agents drift to the same picks whatever the product: a near-black ground, a condensed
   grotesk display face, a pale blue or orange button, warm glows in the dark. Each of these is allowed
   only when the product gives the reason (a bakery at dawn might; flour, paper and morning light might argue
   for a light ground instead). The reason must come from the product (its customers' hours, its material,
   its setting), not from the metaphor chosen to show it: "a departures board is dark by nature" is the
   metaphor talking, and a light board works too. Across the three concepts, at least one uses a light or colour-field ground,
   no two share a display face, and no two share an action hue family. Blue is the usual trap: it is the
   complement of every warm object, so warm objects pull every concept towards a blue button. Pick the
   action from the product's world first (jam, a field, a signal lamp, a stamp's ink) and check its distance
   from the object afterwards.

## The competitor test

For each concept ask: could a competitor in the same category use it unchanged? If yes, it is a category
idea. Push the metaphor closer to this product's specific truth (its numbers, its process, its name, its
constraint) until the answer is no.

## Recommending one

Score each concept against the brief, then recommend the highest and say why in two sentences:

- **Truth:** does it carry "the one thing" from the brief, or a secondary feature?
- **Reach:** how much of `content.md` can its story carry as chapters? A concept that explains one feature
  beautifully and leaves the rest to plain sections is weaker than one whose story walks through most of
  the product.
- **Ownership:** would it fail the competitor test for anyone else in the category?
- **Risk:** what could make it fail, and can the example settle it?

Recommend; do not ask the user to choose between descriptions. If the user named a direction, that
direction is the recommendation and the other two are the alternatives.

## Anti-defaults

Do not use these unless the concept truly needs them and you can say why in one line:

- a generic glossy blob, torus knot or "AI orb";
- particles that form nothing and mean nothing;
- neural-network lines or a glowing brain for anything with AI;
- an isometric city or office;
- logos floating in glass cards;
- a tilted dashboard screenshot as the hero (product vignettes belong in the sections, built in HTML,
  cropped and layered: see `craft.md`);
- one object on the flat page ground with nothing around it;
- sections made of a heading, a paragraph and a grid of bordered text cards;
- a gradient mesh as the main visual;
- neon on black as the whole palette;
- headline left and object right, by habit rather than by decision;
- an orange line or any device carried over from another project;
- copying a reference site's look, objects or layout.

## Respect the brand

If the brand has a logo, the hero object may be built from it, but the logo is not a concept on its own:
say what the logo *does* in the story. Fixed brand colours go into palette roles (`palette.md`); if one
fails contrast in a role, a neutral takes that role and the brand colour keeps the one it passes.
