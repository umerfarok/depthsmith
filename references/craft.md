# Craft: the bar a page is held to

A page can keep every word, pass every check and still look simple: one object on a flat ground, then
sections of text in bordered cards. That is what this skill produced on a real run (a parcel on a belt,
then eight sections of cards), and the user called it what it was: not professional.

Shot at the same widths and scroll positions, best-in-class pages differ from it in the same few ways,
every time:

| They have | The simple page had |
| --- | --- |
| The product itself in nearly every section: real UI, real data, layered panels | Text describing the product, in cards |
| A world: a lit set with depth, atmosphere and material detail | One object on a flat colour |
| A different composition in each section, and a change of ground every few sections | The same heading, paragraph and card grid, eight times |
| Two levels in every headline, metadata in small type, numbers set as display | One heading style, one body style |
| Proof near the top: logos, numbers, quotes | No proof until the pricing |
| Small details everywhere: hairlines, indices, captions, icons from one system | Nothing below the paragraph level |

This file is how to get from the right column to the left. `concept.md` decides what the page is; this
decides how finished it looks. Neither replaces the other.

## 1. Set the bar before designing

During research (`research.md`), shoot three to five best-in-class pages at the widths you will build for:

```bash
node <skill>/scripts/shoot.mjs <url> --widths 1440,375 --at 0,0.12,0.25,0.4,0.55,0.7,0.85 --settle 2500 --out .depthsmith/bar/<name>
```

Choose them in this order: the sites the user named; then one award-level scroll or 3D site (Awwwards
sites of the day in a related field); then one or two best-in-class product sites in or near the category
(the companies whose pages people copy: their product sections are the model for dense content).

Write `.depthsmith/bar.md`: for each site, for each screen, one line per layer (section 2) saying what it
does, then the three devices you most want this page to reach. Take the *level* and the *devices*, never
the look: no palette, layout, object or wording comes across (`concept.md`, anti-defaults). If the user
named references, their visual language is the brief; see section 9.

The bar shots go to the critic with yours, at the same positions (`critique.md`).

## 2. Every screen has layers

Count them on every screen of the example, at desktop and phone:

1. **Ground:** not a flat fill. A texture (paper grain, noise), a soft gradient or light falloff, a grid
   of hairline guides, a photographed surface, or the 3D world itself.
2. **Structure:** what holds the layout: hairline rules and frames, a visible column grid, section
   indices (01 to 12), a running header or footer line, registration or crop marks if the concept is
   print.
3. **Words in two levels:** a statement and a quieter continuation in the same line or block ("Build on a
   shared foundation. *Structured context for your teams.*" with the second sentence in the muted role).
4. **A product visual:** the product working (section 3) or the 3D object in a product state.
5. **Detail:** captions, metadata in small caps or mono, tiny status dots, timestamps, counts, an icon
   drawn in the page's one icon style, a cursor in a mock-up.
6. **Motion:** one move that means something on this screen (section 6).

A screen with fewer than four is a simple screen. Count them in the review sheet; the critic does too.

## 3. Show the product; do not describe it

Every section that makes a claim about the product shows the product doing it. Build these as **product
vignettes** in HTML and CSS, not screenshots:

- **Faithful.** Use the product's real screens as the source: its field names, statuses, menu labels,
  table columns, currencies and limits, from the codebase or the live app. A vignette that invents a
  feature is worse than none.
- **Composed like a photograph.** Crop to the part that proves the claim. Layer two or three panels (a
  table, a detail drawer over it, a toast or a message bubble over that) with real overlap and soft
  shadows. Let one panel run off the edge of its frame.
- **One story's data.** The same customer, order, amount and dates run through every vignette on the
  page (order #1042, Rs 4,500, the same names), so the page reads as one product, not a set of mock-ups.
- **Alive, and driven by scroll.** One state change per vignette: a row lands, a status pill turns from
  "Pending" to "Confirmed", a toggle flips, a counter runs to its number, a chart line draws. Each is a
  pure function of scroll progress (`motion.md`), and at rest under reduced motion it shows the end state.
- **Crisp and accessible.** HTML text stays sharp at any zoom and translates. Mark the vignette
  `aria-hidden="true"` when the same claim is in the section's real text next to it; otherwise give it
  the role and labels a reader needs.
- **Framed in the concept's language.** A browser frame, a phone, a printed ticket, a sheet of paper, a
  device the metaphor provides: the frame is where the concept's look reaches the dense sections.

Sizes: a vignette is the largest thing in its section on desktop (40 to 60% of the width) and full width
on a phone, with text at least 12px rendered. Build the frame and the data once as components, so the
port reuses them (`port.md`).

The 3D can show product states too: a texture of real UI on a panel, a printed label, a reply bubble, a
status tag. Each chapter of the story changes *what the object shows*, not only where it is.

## 4. A world, not an object

An object on a flat colour reads as a demo of three.js. A world reads as a place where the product lives.
`templates/blocks/world.js` builds the parts; `three.md` has the recipes.

- **A set.** A backdrop the object stands in: a curved cyclorama, a floor with material detail, walls or
  horizon, props at three depths (near, mid, far) that belong to the metaphor. The far props are soft and
  low in contrast; the near ones may cross the frame edge.
- **Lighting design.** A key, a rim that separates the object from the ground, a fill, an environment map
  for reflections, soft shadows and a contact shadow under everything that touches the floor. Light can
  change by chapter (morning to evening, a work lamp switching on) when the story says so.
- **Atmosphere.** Fog or height haze to separate depths, dust or particles in the light, a light shaft or
  a glow where the action is. Keep it quiet: it is felt, not seen.
- **Surface detail.** No material is one flat colour: noise in roughness, a printed texture, decals and
  labels drawn on canvas, worn edges, fibres, grain. Close-ups (a camera dolly) need this most.
- **A finish.** Tone mapping, a light film grain and a soft vignette over the canvas, bloom only on what
  emits light (`templates/blocks/post.js`).
- **A camera language.** Decide the moves per chapter: a crane up for the overview, a dolly in to read a
  detail, an orbit to show a second side, a rack focus between two objects. One move per chapter, eased,
  as a function of progress.
- **Better geometry when primitives look primitive.** If rounded boxes and lathes read as a toy, model the
  hero and its props in a 3D tool (or a modelling MCP if you have one), export GLB with Draco or meshopt
  compression, and keep the whole scene under the budget in `three.md`.

The world never sits under words: the camera keeps it clear of them at every chapter (`three.md`,
keeping the scene clear of the words).

## 5. Vary the compositions

Plan every section's composition before building, in `.depthsmith/layout.md`: one line per section with its
pattern, its ground and its product visual. Then check:

- No two consecutive sections share a pattern.
- The ground changes (light, dark, a colour field, the 3D world) at least every three sections.
- Density alternates: a dense section is followed by an open one.
- At least one full-bleed moment in every three sections.

Patterns for dense content:

| Pattern | Holds |
| --- | --- |
| Bento: a grid of tiles in mixed spans (2x2, 1x2, 1x1), each tile a small vignette and one line | Many features, each with something to show |
| Split with overlapping panels: words on one side, a vignette of two or three layered panels breaking the column | One feature shown in depth |
| Sticky stack: cards that pin and stack as you scroll, each one a step or a module | A sequence of modules or plans |
| Horizontal gallery inside vertical scroll | Templates, examples, integrations, case studies |
| Full-bleed band with one big number or one sentence | A proof point, a promise |
| Stat row: three to five numbers in display type with captions | Scale, limits, speed |
| Logo row or marquee | Customers, integrations, channels |
| Editorial: a pull quote, a portrait or product photo, a long caption | Trust, a story, a founder note |
| Comparison table with the product's column lit | Plans, alternatives |
| Tabs or a selector driving one vignette | Several modes of one feature (an assistant, a dashboard) |
| Accordion in two columns | Questions |

## 6. Type and motion devices

Type:

- Two levels in headlines (section 2). Display at least four times the body size on desktop.
- Small type with a job: section indices, metadata, captions, labels in caps or mono, tabular figures for
  prices and numbers.
- One typographic signature the concept owns: an outsized number, a word set across the full width, a
  wordmark that fills the footer.

Motion, beyond the 3D:

- Headlines reveal by line behind a mask; captions and tiles stagger in.
- Vignettes change state with scroll (section 3); numbers count to their value once.
- Depth inside panels: layers of a vignette move at slightly different rates.
- The ground changes colour between sections as a scroll-driven blend, not a hard cut.
- Hover gives depth: a card lifts, its vignette shifts, a link's underline draws.
- Every move means something; nothing loops for decoration. Reduced motion shows every end state.

## 7. Proof near the top

Collect proof in research: customer logos the user may show, numbers (orders handled, sellers, uptime,
countries), quotes with names, press, ratings. Put a row of it within the first two screens and a fuller
block before pricing. Never invent proof. If there is none yet, the product's own facts are the proof
(the prices, limits, counts, couriers and channels, set as a stat row), and the missing proof goes to the
user as a question.

## 8. The detail pass

After the example is complete and verified, walk it once more, section by section, with `bar.md` open:

1. List the section's layers. Add what is missing until it has at least four.
2. Put the matching bar screenshot beside it at the same position. Name one thing the bar does here that
   this section does not, and do it in the concept's language.
3. Check the vignette's data against the product and the story's data.
4. Check the small type: every caption says something true and specific.

Signs a page is still simple (any one means it is not done):

- a flat single-colour ground behind a single object;
- a section of only text and bordered cards;
- no product UI anywhere on the page;
- the same composition in two consecutive sections;
- every heading in one style and weight, with nothing smaller than body text except labels;
- no proof before the pricing;
- a footer that is only a list of links.

## 9. When the user names references

Their references are the visual brief, not a mood board to subvert. Write down, for each, the palette, the
type, the motion and the 3D devices, map each to a section of this page, and build in that language with
this product's content. Show a first-screen and one-chapter prototype for approval before the full page.
A critic's "too close to the reference" does not override the user's choice; keep the style and make the
content and the objects this product's own.
