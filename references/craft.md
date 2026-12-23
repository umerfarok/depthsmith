# Craft: building to the bar

`concept.md` decides what the page is; this file decides how finished it looks. The level is the bar: the best-in-class pages in
`.depthsmith/bar/`. Sections 1 to 6 are what they have at every position, down to the footer, and a simple page lacks.

## 1. One thing on every screen

A finished screen is clear first and rich second. Before building one, write in `layout.md` the one thing it says. Whatever does not
say it goes to a screen of its own, behind a disclosure, or out. A photograph, a line and a button can be a complete screen.

Three measures, on the shot:

- At 200px wide, one thing is seen, then the words that belong to it.
- Outside the product's own frames, about forty words are on the screen, and never two paragraphs side by side that both ask to be read.
- The largest empty area is as large as the largest thing.

Then finish what is there. These are places to look, not a list to fill: the **ground** (a photograph, a texture, light that falls off, a
colour field), the **structure** (a grid you can sense), the **words** (a statement and a quieter continuation), the **product**
(section 2), one true **detail** (a caption, a count, a timestamp), and one **move** that means something.

A long old page does not make a crowded new one: about ten sections, the first reading short, and the rest a tap away, in the HTML.

**Compose each screen as a picture,** not as a stack of parts:

- One thing is by far the largest. The next is about a third of it, the detail a tenth. Three things of one size are a list.
- The order in which the eye lands is the order of the claim. Look at the screen at 200px wide: what is seen first, second,
  third?
- The words stand on a line the picture gives: an edge, a horizon, the axis of the object. The picture meets the words'
  margin somewhere.
- One tension: something cropped, overlapping, off the grid or far too big. A screen where everything sits politely inside
  its box is forgotten.
- Empty space is one large piece on one side, not an even gap around everything.
- The action's colour appears once.
- The join: what this screen ends with is what the next one starts with (`motion.md`, "Hand-offs").

## 2. Show the product; do not describe it

Every section that makes a claim shows the product doing it. What "the product" is depends on what is
sold:

- **Software:** its real screens, rebuilt in HTML and CSS as vignettes.
- **Software without a screen** (a command, an API, a library): the call somebody types, its real output, and the file, the diff or
  the alert it leaves behind, set as text in the page's own type.
- **A physical product:** the thing itself, modelled or photographed, in use, in its packaging, at its
  true scale, with material close-ups.
- **A service or a place:** what the customer receives or sees (the schedule, the report, the dish, the result),
  and the people and rooms, in their own photographs. Never a stock or generated person shown as staff or a customer.
- **Anything with animals, people, plants or food in it:** photographs (`three.md`, "Where the object comes from").

**Product imagery.** The things inside a vignette (the prints in a photo lab's order list, the plants in a nursery's stock
screen) are photographs: the user's own, or a licensed set shot in the same light, crop and ground. Renders from the page's 3D
stage also work. Never draw them as flat vector glyphs: they read as placeholders and lose every blind pair.

### Vignettes

For software screens, and any artefact built in HTML:

- **Faithful.** One real screen each, at its real route, with the product's own field names, statuses, labels, columns,
  currencies and limits. From each screen's file take its route, title, headings, columns, button labels, status values and the
  tone each status uses, quoted exactly, and name the source file in a comment beside the vignette. The address bar shows the
  real path, the navigation shows where the screen sits, and a dialog sits over the screen that opens it. A feature or an action
  the product lacks never appears. Where the page wants to point at something in the screen, its mark and its words stand outside the
  frame. Where the product writes a figure in another way than the page, the frame keeps the product's, and the owner is told.
- **Styled as the product.** Inside its frame, a vignette wears the product's own interface, from the product kit (below), not
  the page's palette. A customer who signs up must recognise the screen.
  - Where the customer chooses the look (store themes, light and dark), render the surface in one of the product's real themes,
    named in the vignette, and show a second one elsewhere or behind a switch. The switch changes the whole surface at once: a
    transition on the container's colours alone shows dark text on a dark ground halfway.
- **Only the product inside the frame.** Marketing copy (feature lists, claims, "Learn more" links) stays
  outside, in the page's type. Feedback inside the frame uses the product's own components (its badge, its toast), never one of
  the page's signature effects.
- **Composed like a photograph.** Crop to the part that proves the claim. Layer two or three panels with
  real overlap (a list, a detail over it, a notification over that), and let one run off the frame. A
  dialog or popover never covers the record it acts on: its name and amount stay readable.
- **One story's data.** The same customer, item, amounts and dates run through every vignette and every
  3D label, from one data module. It looks lived in: rows that differ, names from the market the product serves, `example.com`
  addresses, counts that agree (a badge reading 128 sits over a list with a page footer), totals that add up, times that follow
  the story's clock. Only the product's own demo copy keeps its own data. Inside a product frame, names, times and amounts are
  example data, and one line on the page says so. Outside it, a number is a claim, and comes from the brief.
- **Alive.** One state change each, driven by scroll. It moves the way the product moves: its own durations and easings
  (`product.md`), its pressed state, spinner and toast. Under reduced motion, it shows the end state. Where
  one window shows several screens, it holds still while its screens change (`motion.md`, "Product tours").
- **Accessible.** Real HTML text. Mark it `aria-hidden="true"` when the same claim is in the section's
  text; otherwise give it the roles and labels a reader needs.
- **Framed in the concept's language.** The frame is where the concept reaches the dense sections.
- **Sized.** The largest thing in its section on a desktop (40 to 60% of the width) and full width on a
  phone, with text at least 12px rendered. Build it at the product's own sizes and crop it; scale the whole frame down only a
  little (to about 0.85), never its parts one by one. On a phone, show the screen as the product lays it out on a phone.

### The product kit

A vignette looks real when every part of it is the product's own part. Before the first vignette, build those parts once, in
`.depthsmith/kit.css`, scoped under one class (`.ui-<product>`):

1. List the parts the vignettes need. Usually: the shell (navigation, top bar, breadcrumb, page header), buttons
   in each variant, an input, a select, a switch, tabs, a status badge in every tone, a table with its header and
   a row, a card, a dialog over its scrim, a toast, an empty state, and the icons.
2. For each, open its source from the primitives `product.md` lists, and copy its values resolved through the
   theme report: colours, radius, height, padding, type, border, shadow and transition. Name the source file in a
   comment beside the part. Form controls (`button`, `input`, `select`) do not inherit the font: set it. Without the source, take
   the values from the live screen (`shoot.mjs --styles`), or measure them in the screenshots.
3. Icons come from the product's own set, by the same names, at its size and stroke width. Copy their paths from
   the package the product imports; never redraw them.
4. Put every part, in each tone and state, on `.depthsmith/kit.html`, and check it against the real screens
   (`verify.md`, "Product parity") before any vignette uses it. A kit of six parts or fewer is checked where it is first used.

Everything of the product anywhere on the page is made of kit parts: the vignettes, the result a signature shows, an overlay in
the scroll story, a label drawn into a canvas, a screen in the 3D (`three.md`, "Product screens in the world"). A part the kit
lacks is added to it from its source first, never drawn once in place.

### Marks of other companies

Wherever the page names a connector, channel or partner (a payment service, a chat app, a courier), show its official mark beside
the name, the way the product's own screens show it:

- From the project first (its icon components, its assets, an installed icon package), so the page and the product match.
  Otherwise from the brand's press kit, or Simple Icons (CC0). With no official mark, set the name in text, never a lookalike.
- The official path and the brand's own colour, or the mono version its guidelines allow. Never redraw, recolour into the page
  palette, stretch or restyle it. In the 3D, the same path is drawn into the canvas texture.
- From the size of the name's cap height up to a 24px tile, beside the name, never in its place. The mark is
  `aria-hidden="true"`.

## 3. A world, not an object

An object on a flat colour reads as a three.js demo. The concept decides what the world is, and it is not
always a studio:

- a set: a curved backdrop, a floor, a table top, a counter;
- a landscape or an interior the metaphor implies;
- an abstract space made of the product's material: a field of type, paper, light or water;
- full-bleed photography or film that the 3D sits into.

Whatever it is, it has:

- **depth:** forms at near, mid and far, with the near ones crossing the frame edge;
- **designed light:** one light with an edge and a direction, and most of the picture falling away from it. Where everything is
  equally visible, nothing is looked at. It separates the thing from the ground, and changes by chapter when the story says so;
- **atmosphere** that separates depths and is felt, not seen;
- **surface detail** on every material: no flat colour;
- **a finish:** tone mapping, grain, a vignette, and bloom only on light sources;
- **a camera language:** one move per chapter, chosen for what the chapter says (a crane up for the
  overview, a dolly in to read a detail, an orbit to show a second side, a rack focus).

`world.js` and `post.js` are one kit, for a studio set; `three.md` has its recipes. When the concept needs
a different world, build a different one.

**Objects at the bar's level.** Judge the hero object at 1280 by 720 beside the bar's shots. If it reads
as primitives (plain boxes, spheres, lathes) where the bar shows modelled, textured objects, raise it
before going on: model it where this machine has a 3D program, adapt a CC0 model or scan, or build it in code to the same detail
(`three.md`, "Where the object comes from").

**A thing you want to touch.** Objects made by a script, in code or in a 3D program, fail in one way: right shape, plastic surface.
Open a photograph of the real one first and work from it:

1. Model the part the money goes into. A buyer of the thing knows what is inside it, or behind the lid, and looks there first: a
   plain box in its place says the maker has never opened one.
2. Name five details in the photograph that nobody would invent (the rolled lip, the seam, the screw, the worn corner, the
   maker's plate) and build at least three.
3. No edge is sharp. Every edge the light crosses gets a bevel, however small, and catches a line of light. It is a millimetre or two on
   a door as on a box: the eye reads size from it, and fat round edges are how toys are made.
4. No surface is one value. Its colour drifts by a few per cent, and its roughness more: smoother where hands and cloths go,
   duller where nobody wipes. `touched()` in `materials.js` does this with no picture file, wood grain and brushed metal
   included.
5. Parts of different matter meet with a gap, a lip or a shadow line, never as two colours of one skin.
6. Give a glossy thing something to reflect (`three.md`, "Studio light"): in an even room, enamel, glass and lacquer all
   turn to plastic.
7. It stands on something: a thin dark line where it touches, then the soft shadow. The ground answers with a little of its
   colour.
8. Its shadow is the ground with less light on it, never black laid over: black over yellow turns olive, over pink turns
   grey. In the scene `theme.shade(material, 'paper')`, in CSS `oklch(from var(--paper) calc(l * 0.82) c h)`. A dark yellow leans
   towards ochre: the block turns it, in CSS take about 15 off its `h`.
9. No two copies are one copy. A row, a street, a shelf: each has its own tone, grain, turn and wear, and one is out of line.
10. Somebody was just here. A thing alone on a clean floor is a showroom; the cup, the wet ring, the glove, the open page beside it
    say what it is for, and the maker's pencil mark inside says whose hands it came from. One or two, where the eye goes second.
11. Crop the render at full size beside the photograph (`model.mjs --close <part>`). Name what gives it away, fix that, and crop
    again. The page may go no closer than the last crop that held.

**Draw one set of things, and use it all the way down the page.** The hero's object comes back smaller, from above, by night,
in a row, cut open, as the price list. It costs one model, keeps the page one world, and lets each be drawn properly. Change
its scale, angle and light each time, and let it say something new each time: the same object behind three sections as scenery is
wallpaper.

## 4. A different composition in each section

Plan before building, in `.depthsmith/layout.md`, from `templates/layout.md`:

- **The storyboard,** a row for each part of the page, the prices and the close too: how the thread (`concept.md`) comes in, what
  changes it here, what the product does, what the visitor knows now, and what it goes on as. What a row hands on is what the next
  one starts with, in the same words. A row in which nothing changes is joined to its neighbour, or is a rest, with
  `rest` under Changes: one in four at most.
  Two rows that could change places say that there is no story yet.
- **The form,** a row for each part again: its pattern, its ground, its shot, its picture and its one motion.
- **Keyframes** for each chapter of the story (start, middle and end): where the object, the camera and the words are. Mark the peak
  (`concept.md`) and the rests.

An hour of building costs more than the whole plan. `done.mjs --step 4` reads it, and says what is open. Then check:

- every section but the nearly empty one has a picture, written with where it comes from: a photograph, a product frame, a still of the hero object from a new
  side, a chart of true figures. It is planned for all of them now: the story takes the work, and what is left for the second half is
  words. Two in a row without one is where a reader stops;
- no pattern appears twice in a row. A chapter is one row, and chapters that share one stage are one pattern;
- the ground changes at least every three sections: a ground variant, a full-bleed image or band, or the
  3D world (`palette.md`);
- density alternates: a dense section is followed by an open one;
- where two neighbours show the same object, its side, scale and angle all change;
- the words do not always stand at the left with the picture at the right: a third of the sections at most;
- a thing stands somewhere. Cut out on flat colour it is a shop listing, in the price list too: give it a shelf, a bench, a wall;
- one section in three has a full-bleed moment, and one on the page is nearly empty;
- the first screen's device comes back at the close, changed by what the visitor now knows. A page that spends its idea in the first
  act ends on a button.

**The shots,** as in a film: *wide* (the place), *whole* (the thing), *close* (a part fills the screen), *detail* (a part of a part,
soft before and behind). A page that shows the whole thing nine times is a catalogue. At most a third of the screens are whole, at
least two are close or nearer, and no two neighbours use the same one from the same side. A close shot is lit for that part and
framed on it: a small thing at the edge of a wide one is not a close shot. Whatever the live scene cannot carry at that distance is
filmed (`three.md`, "A film").

Take each section's shape from the trade first (`trade.md`, section 3). Where the trade has none, or it reads badly on a
phone, these are patterns for dense content:

| Pattern | Holds |
| --- | --- |
| Bento: tiles in mixed spans, each a small vignette and one line | Many features, each with something to show |
| Split with overlapping panels breaking the column | One feature in depth |
| Sticky stack: cards that pin and stack as you scroll | A sequence of modules or plans |
| Horizontal gallery inside the vertical scroll | Templates, examples, integrations, case studies |
| Full-bleed band with one big number or sentence | A proof point, a promise |
| Stat row: three to five numbers in display type | Scale, limits, speed |
| Logo row or marquee | Customers, integrations, channels |
| Editorial: a pull quote, a portrait or a product photo, a long caption | Trust, a story, a founder note |
| Comparison table with the product's column lit | Plans, alternatives |
| Tabs or a selector driving one vignette | Several modes of one feature |
| Accordion in two columns | Questions |

## 5. A system, not one-off choices

Before the first section, write the concept's system as custom properties, and use it in every one:

- a type scale (`type.md`);
- a grid at 375, 768 and 1440, and a spacing scale;
- two or three named easings, each with a duration, from the concept's energy: a heavy page moves differently from a playful one
  (`motion.md`).

Vignettes change state with scroll, layers inside a panel move at slightly different rates, the ground shifts between sections
with the scroll and not by a hard cut, and hover gives depth. Nothing loops for decoration.

## 6. Proof near the top

Put a row of the proof you collected within the first two screens and a fuller block before the pricing. If
there is none yet, the product's own facts are the proof (prices, limits, counts and channels, set as a
stat row), and the missing proof goes to the user as a question.

## 7. The detail pass, then the removal pass

Once the page is complete, look at the whole page on one picture (`shoot.mjs --walk`): do the grounds, the scale
and the density change, does each frame differ from its neighbours, and could you tell where you are in the story from the
pictures alone? Then walk it section by section with its bar shot beside it at the same position:

1. Say its one thing. Cut what does not serve it, and finish what does (section 1).
2. Name one thing the bar does better here, and do it.
3. Check the product shown against the real product, and the story's data.
4. Check that every caption says something true and specific.

Then open every shot at full size, 1440 and 375, one after another, and hunt faults: what floats, is cut off, ends in the air or
says another number than its neighbour. Read `layout.md` against the page: what was planned and is not there?

Then remove anything that serves neither the claim nor the concept: a decoration, a second idea, a move
that means nothing. `critique.md`, "What holds a page back", says what a finished page may not show.

## 8. When the user names references

The user's references, or the route they chose on the identity board, set the visual language: the level, the type, the density,
the quality of motion, and how the product is shown. Write each one's palette, type, motion and 3D devices in `bar.md`, and
map each to a section of this page.

Build in that language with this product's concept, objects, signatures and content. Never copy a layout,
an asset or wording. A critic's "too close to the reference" does not override the user's choice.
