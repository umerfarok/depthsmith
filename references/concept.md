# Inventing concepts

A concept is a decision about what the page *is*, made from this product. Nothing in this skill has a
default look, layout, object or device. If two products get pages that look alike, the skill has failed.

Write three concepts in `.depthsmith/concepts.md`, recommend one, and build only that one (`example.md`).
Inventing three gets you past your first, most habitual idea. The other two stay as one line each, so the
user can ask for one of them instead.

## First, read the history

Read `.depthsmith/history.md` and `~/.depthsmith/history.md` if they exist. The second is your history across
every project. Unless this product gives the reason (its material, its customers, its setting, its own brand
colours, not the metaphor), no concept may:

- reuse any entry's signature interactions or page-length device;
- reuse an entry's composition and motif together;
- repeat the ground, display face or action hue family of the last two entries.

As soon as the example is built (`example.md`), append one line to both files, and create them if they
are missing. A guard with no record guards nothing:

```
<date> · <product> · <concept> · <composition> · <motif technique> · <ground> · <display face> · action <hex> · signatures: <each in a few words> · page-length device: <none, or what it was>
```

## The concept

```
## A. <name>
Idea:          <one sentence: a product truth + the matter that behaves like it>
Hero object:   <what it is, what it is made of, how it moves at rest>
Story:         <chapter by chapter: the product's process step and what the object shows>
World:         <the place, props near / mid / far, the light and how it changes, atmosphere, surface, camera moves>
Product shown: <per dense section: what proves the claim, and what changes as you scroll>
Signatures:    <2 or 3: what the visitor does or watches, the product verb it is, what it proves, where it lives>
Composition:   <the pattern, and why this object and story need it>
Palette:       <roles, from the metaphor's material and the product's world (palette.md)>
Type:          <the voice and the faces, and why they fit this product>
Motion:        <the energy, and the easing and pace that carry it>
Carries:       <the content.md sections the story carries; the ones that become dense sections>
Risk:          <what the example must settle>
```

- **Idea.** Start from a truth in the brief: the one thing, a process verb, a real number, a constraint,
  the positioning (`copy.md`). Then find matter that behaves like it:
  - What does the product do to its nouns? It sorts, joins, carries, filters, folds, protects or grows
    them.
  - What would its work look like as matter? Thread, water, light, paper, glass, sand, ink, roots, tiles.
  - What is the before and after? Tangled ==> straight, noise ==> tone, many ==> one.
  - Which object does the customer already tie to the job? Twist it.
- **Hero object.** It reads as a silhouette at 375px.
- **Story.** Scrolling shows the product working. Each chapter is one process step, and each changes
  what the object shows, not only where it is.
- **World and product shown** follow `craft.md`, sections 2 and 3. A concept with an object on the page
  ground and nothing around it is not finished.
- **Composition** follows from the object and the story, never from habit.

## Signature interactions

A page is remembered for what you did on it. Invent the signatures from this product's verbs:

1. List what a customer does in the product, and what the product does back.
2. For each, find the smallest version a visitor could do or watch on this page in five seconds, with
   nothing to sign up for.
3. Keep the two or three that prove the brief's strongest truths. Give each a home: the hero, a chapter
   or a dense section.

Build them from these mechanisms. The examples come from unrelated products on purpose; never reuse one
as given.

| Mechanism | For example |
| --- | --- |
| Do the job in miniature | A type foundry: type a word and watch it set in metal |
| Scrub a state | A solar installer: drag the sun across a day and watch the meter run |
| Toggle a mode | Noise-cancelling headphones: switch them on and the page goes quiet |
| Accumulate | A savings app: each scroll step drops a coin, and the total is real arithmetic |
| Compare | A code reviewer: one pull request read the old way and the new, finishing at different times |
| Inspect | A jeweller: a loupe reads the hallmark only up close |
| Sort or route | An email filter: messages fall into the right folders as rules switch on |
| Hand over | A ticketing app: the ticket tears off and is yours |
| Respond to the visitor | A weather app: the scene shows the visitor's own sky, kept honest |

Rules:

- No device has to run the length of the page. Unity comes from the world, the palette, the type and the
  story's data.
- A mark that follows the scroll down the whole page is a habit, not a signature, and is not used: a
  drawn line, a thread, a progress gauge, a corner counter. A line drawn inside one section is fine when it
  is the product's own output, such as a chart or a route on a map.
- Every signature is a real control with a label (a button, a slider, a toggle). It works with a mouse, a
  finger and the keyboard, shows its end state under reduced motion, and never hides a word the page must
  say.

## Catalogues

These are mechanisms, not styles; combine them per product. No two of the three concepts may share more
than two of: composition, story structure, motif technique, ground and type voice. Count each concept's
main choice only.

**Compositions**

| Pattern | Suits |
| --- | --- |
| Split: words one side, object the other | One strong object and a lot to say |
| Centred object, words around it | A hero object that is the brand |
| Full-bleed object, words over a quiet zone | Environments, materials, spaces |
| Type as the stage: giant words with objects passing through the letters | Short, bold names and claims |
| Horizontal track inside the vertical scroll | A sequence, a timeline, a production line |
| Stacked cards that peel, fan or flip | Many items, plans, documents, messages |
| Camera journey through one continuous space | A system, a place, a workflow with stations |
| Before and after split that slides | Transformation products |
| Live tiles that assemble into one object | Many parts making a whole |
| Zoom from macro to micro, or the reverse | Scale stories |
| Editorial: long-form text with objects as figures | Considered, trust-heavy products |
| One stage that changes in place | Very focused products, demos |

**Story structures:** one object transforming; assembly; disassembly; a journey through stations;
accumulation; sorting chaos into order; a reveal; a conversation between two objects; growth; a
comparison of the old way and the new; a countdown or clock; a map lighting up.

**Motif techniques**

| Technique | Built with |
| --- | --- |
| Extruded mark or symbol | `shapes.extrudeSvg` and a material |
| An object from the product's world | A model, or rounded boxes, lathes and tubes (`shapes.js`) |
| Particles that form shapes | `points.js` |
| Ribbons, cables or threads in 3D | `shapes.tube` along curves |
| Stacked planes or cards | Planes with textures of the product |
| Instanced field of many small copies | `InstancedMesh`, with positions from progress |
| Procedural surface (water, cloth, terrain) | A `ShaderMaterial` on a plane |
| Typography as an object | HTML layers with the canvas between them (`three.md`) |
| Wireframe or blueprint | `materials.edges`, tubes along edges |
| Light as the subject | Emissive objects, light sweeping across materials |

**Grounds:** dark, light, a saturated colour field, alternating chapters, a gradient that changes by
chapter, a photographed or textured surface.

**Type voices:** a giant tight grotesk, an editorial serif, a rounded friendly sans, technical mono
accents, a condensed display, a handwritten accent. Use free fonts unless the brand owns one.

**Energy:** calm and slow, crisp and precise, playful and springy, cinematic and heavy.

## The variety guard

1. **Differ in kind,** by the catalogue rule above.
2. **Thumbnail test.** Write each first screen in one line: the ground, where the object sits, how big
   the type is. If two read alike, replace one concept, not its colours. The review sheet repeats the
   test in pixels.
3. **The history,** above.
4. **A bold option.** At least one concept is bolder than the user would have asked for. One may be the
   safe, clear option.
5. **Your own habits.** Agents drift to the same picks whatever the product:
   - a near-black ground;
   - a condensed grotesk display face;
   - a pale blue or orange button;
   - warm glows in the dark;
   - hairlines with mono labels and numbered indices.

   Each needs a reason from the product, not from the metaphor: "a departures board is dark by nature" is the
   metaphor talking. Across the three concepts, at least one uses a light or colour-field ground, no two share
   a display face, and no two share an action hue family. Blue is the usual trap: it complements every warm
   object. At least one concept takes its action colour from the product's own theme (`palette.md`). The
   others pick theirs from the product's world (jam, a field, a signal lamp, a stamp's ink). Each checks its
   distance from the object.
6. **Competitor test.** Could a competitor use this concept unchanged? Then push it closer to this
   product's numbers, process, name and constraints until the answer is no.

## Recommending one

Score each concept:

- **Truth:** does it carry the one thing from the brief, or a secondary feature?
- **Reach:** how much of `content.md` can its story carry as chapters? A concept that explains one feature
  beautifully and leaves the rest to plain sections is weaker.
- **Ownership:** would it fail the competitor test for everyone else in the category?
- **Ambition:** would its first screen hold its own beside the award-level site on the bar?

Risk is not a score. It is what the example settles, and a bold concept with a risk the example can test
beats a safe one. Recommend the highest and say why in two sentences. Do not ask the user to choose between
descriptions. If the user named a direction, that direction is the recommendation.

## Anti-defaults

Do not use these unless this product gives the reason, in one line:

- a glossy blob, a torus knot or an "AI orb";
- particles that form nothing;
- neural-network lines or a glowing brain for anything with AI;
- an isometric city or office;
- logos floating in glass tiles;
- a gradient mesh as the main visual;
- neon on black as the whole palette;
- a tilted dashboard screenshot as the hero;
- the headline left and the object right, by habit;
- a page-length mark that follows the scroll (signature interactions, above);
- anything in the history.

Never copy a reference site's layout, objects, signatures or wording. Building in a visual language the
user named is a different matter (`craft.md`, section 8).

## Respect the brand

If the brand has a logo, the hero object may be built from it, but a logo is not a concept on its own: say
what the logo *does* in the story. Fixed brand colours go into palette roles (`palette.md`).
