# Craft: building to the bar

`concept.md` decides what the page is; this file decides how finished it looks. The level is the bar: the
best-in-class pages shot in `.depthsmith/bar/` during research (`research.md`). The samples in `examples/`
show mechanics, never the level.

Shot at the same widths and scroll positions, best-in-class pages differ from a simple page in the same
ways:

| They have | A simple page has |
| --- | --- |
| The product itself in nearly every section | Text describing the product, in cards |
| A world with depth, light and material | One object on a flat colour |
| A different composition in each section, and the ground changing every few sections | The same heading, paragraph and card grid, again and again |
| A type system with several levels, each with a job | One heading style and one body style |
| Proof near the top | No proof until the pricing |
| Detail at every scale | Nothing smaller than a paragraph |

## 1. Layers on every screen

A finished screen works at several levels at once. On every screen, name each layer and the job it does:

1. **Ground:** not a flat fill. A texture, light falloff, a photograph, the 3D world, or a colour field
   that shifts.
2. **Structure:** what makes the layout feel intended: a grid you can sense, frames, a running element.
3. **Words in two levels or more:** a statement and a quieter continuation. Display, body and small type
   each have a job.
4. **The product:** section 2.
5. **Detail:** small things that are true: a caption, a count, a timestamp, an icon in the page's one icon
   style.
6. **Motion:** one move on this screen that means something.

These are jobs, not a look. The concept's language decides how each is drawn. Hairlines, mono labels and
numbered indices are one language among many; on every page, they become a house style.

A layer counts only when it does a job this screen needs; a hairline added to reach four does not. A
screen with fewer than four working layers is a simple screen. One or two screens a page may be simple on purpose, as the
rest between two dense ones: say which in `layout.md`, and make the one thing on them exact.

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
- The join: something of this screen (a shape, an edge, a colour, the light) becomes something in the next.

## 2. Show the product; do not describe it

Every section that makes a claim shows the product doing it. What "the product" is depends on what is
sold:

- **Software:** its real screens, rebuilt in HTML and CSS as vignettes.
- **A physical product:** the thing itself, modelled or photographed, in use, in its packaging, at its
  true scale, with material close-ups.
- **A service:** what the customer receives or sees (the schedule, the report, the message, the result),
  and the people or place, where they can be shown truthfully.

Vignettes (software screens, and any artefact built in HTML):

- **Faithful.** Build them from the product's real field names, statuses, labels, columns, currencies and
  limits. A vignette that invents a feature is worse than none.
- **Styled as the product.** Inside its frame, a vignette wears the product's own interface, not the
  page's palette: its colours, type, radii, borders, shadows, icons and components, from the product kit
  (below). A customer who signs up must recognise the screen. The page's colour rules dress only the frame
  around it.
  - **Themeable surfaces.** Where the customer chooses the look (store themes, templates, brand colours,
    light and dark), render the surface in one of the product's real themes, named in the vignette, and
    show a second theme elsewhere or behind a control that switches it. Never present one invented look
    as the product's look. The switch changes the whole surface at once: a transition on the container's
    colours, while its contents change instantly, shows dark text on a dark ground halfway.
- **One real screen each.** A vignette is a screen the product has, at its route. The address bar shows
  the real path, the navigation shows where that screen sits, and the screen holds only what it renders.
  A dialog sits over the screen that opens it. An action the product lacks never appears.
  - **Read the screen before building it.** From each screen's file take its route, title, headings,
    columns, button labels, status values and the tone each status uses, quoted exactly. A read-only agent
    briefed with that list does this well. Keep the source file's name in a comment beside the vignette.
- **Only the product inside the frame.** Marketing copy (feature lists, claims, "Learn more" links) stays
  outside the frame, in the page's type. Feature cards dressed in the product's chrome read as a template.
  Feedback inside the frame uses the product's own components (its badge, its toast), never one of the
  page's own signature effects.
- **Composed like a photograph.** Crop to the part that proves the claim. Layer two or three panels with
  real overlap (a list, a detail over it, a notification over that), and let one run off the frame. A
  dialog or popover never covers the record it acts on: its name and amount stay readable, under the
  scrim the product uses.
- **One story's data.** The same customer, item, amounts and dates run through every vignette and every
  3D label, from one data module, so the page reads as one product. That includes what a storefront sells
  and the currency it prices in. Only the product's own demo copy keeps its own data, word for word.
  Make the data look lived in: rows that differ (amounts, times, names from the market the product serves,
  `example.com` addresses), counts that agree (a badge reading 128 sits over a list with a page footer, not
  over eight rows that simply end), totals that add up, and times that follow the story's clock. Inside a product frame,
  names, times and amounts are example data, and one line on the page says so. Outside it, a number is a claim, and comes from
  the brief.
- **Alive.** One state change each, driven by scroll (`motion.md`). It moves the way the product moves: its
  own transitions (the durations and easings in `product.md` or the component's source), its pressed state,
  spinner and toast, its dialog opening over its scrim. Under reduced motion, it shows the end state. Where
  one window shows several screens, it holds still while its screens change (`motion.md`, "Product tours").
- **Accessible.** Real HTML text. Mark it `aria-hidden="true"` when the same claim is in the section's
  text; otherwise give it the roles and labels a reader needs.
- **Framed in the concept's language.** The frame is where the concept reaches the dense sections.
- **Sized.** The largest thing in its section on a desktop (40 to 60% of the width) and full width on a
  phone, with text at least 12px rendered. Build it at the product's own sizes (its type, paddings and row
  heights) and crop it; scale the whole frame down only a little (to about 0.85), never its parts one by one.
  On a phone, show the screen as the product lays it out on a phone, not the desktop screen shrunk. Build each
  one once as a component, so the port reuses it.

**The product kit.** A vignette looks real when every part of it is the product's own part. Before the first
vignette, build those parts once, in `.depthsmith/kit.css`, scoped under one class (`.ui-<product>`):

1. List the parts the vignettes need. Usually: the shell (navigation, top bar, breadcrumb, page header), buttons
   in each variant, an input, a select, a switch, tabs, a status badge in every tone, a table with its header and
   a row, a card, a dialog over its scrim, a toast, an empty state, and the icons.
2. For each, open its source from the primitives `product.md` lists, and copy its values resolved through the
   theme report: colours, radius, height, padding, type, border, shadow and transition. Name the source file in a
   comment beside the part. Form controls (`button`, `input`, `select`) do not inherit the font: set it.
3. Icons come from the product's own set, by the same names, at its size and stroke width. Copy their paths from
   the package the product imports; never redraw them.
4. Put every part, in each tone and state, on `.depthsmith/kit.html`, and check it against the real screens
   (`verify.md`, "Product parity") before any vignette uses it. A kit of six parts or fewer needs no page of its own: check
   it where it is first used.

Everything inside a product frame anywhere on the page is made of kit parts: the vignettes, the result a
signature shows, an overlay in the scroll story, a label drawn into a canvas. A part the kit lacks is added to the
kit from its source first, never drawn once in place. In the 3D, a screen of the product is the kit's HTML placed
in the scene, or a canvas drawn with the kit's values (`three.md`, "Product screens in the world").

In the 3D, each chapter changes what the object shows (`three.md`).

**Product imagery.** The products inside a vignette (a bakery's loaves on its order screen, a sensor in a
cooperative's device list) are photographs: the user's own, or a licensed set shot in the same light, crop
and ground. Renders of the product from the page's 3D stage also work. Never draw them as flat vector
glyphs, such as a gradient icon of a loaf: they read as placeholders and lose every blind pair. Ask for
photographs during research (`research.md`).

**Third-party marks.** Wherever the page names a connector, channel or partner (WhatsApp, Meta, Google
Ads, TikTok, Stripe, Shopify, a courier), show its official mark beside the name, the way the product's own
screens show it:

- **Source.** Take the mark from the project first: its icon components, its assets, or an installed icon
  package such as `simple-icons` or `react-icons/si`, so the page and the product match. Otherwise use the
  brand's press kit, or Simple Icons (CC0).
- **Exact.** Use the official path and the brand's own colour, or the mono version its guidelines allow.
  Never redraw, simplify, recolour into the page palette, stretch or restyle a mark. The page's colour
  rules do not apply to a brand mark: WhatsApp stays WhatsApp green.
- **Placement.** Show the mark at the size of the name's cap height up to a 24px tile, beside the name,
  never in its place: the name stays real text. Mark it `aria-hidden="true"`.
- **No mark, no lookalike.** When no official mark is available in a usable form, set the name in text.
  An invented or approximated logo reads as fake, and a wrong one is worse than none.
- **In the 3D,** a message, label or sign from that service carries the same mark, drawn into its canvas
  texture from the same path.

## 3. A world, not an object

An object on a flat colour reads as a three.js demo. The concept decides what the world is, and it is not
always a studio:

- a set: a curved backdrop, a floor, a table top, a counter;
- a landscape or an interior the metaphor implies;
- an abstract space made of the product's material: a field of type, paper, light or water;
- full-bleed photography or film that the 3D sits into.

Whatever it is, it has:

- **depth:** forms at near, mid and far, with the near ones crossing the frame edge;
- **designed light:** falloff, separation from the ground, and changes by chapter when the story says
  so;
- **atmosphere** that separates depths and is felt, not seen;
- **surface detail** on every material: no flat colour;
- **a finish:** tone mapping, grain, a vignette, and bloom only on light sources;
- **a camera language:** one move per chapter, chosen for what the chapter says (a crane up for the
  overview, a dolly in to read a detail, an orbit to show a second side, a rack focus).

`world.js` and `post.js` are one kit, for a studio set; `three.md` has its recipes. When the concept needs
a different world, build a different one.

**Objects at the bar's level.** Judge the hero object at 1280 by 720 beside the bar's shots. If it reads
as primitives (plain boxes, spheres, lathes) where the bar shows modelled, textured objects, raise it
before going on:

- model it, when this machine has a 3D program (`three.md`, "Where the object comes from");
- adapt a CC0 model or scan from a free library to the concept;
- or build it in code to the same detail, as below.

**A thing you want to touch.** Objects made by a script, in code or in a 3D program, fail in one way: right shape, plastic surface.
Open a photograph of the real one first and work from it:

1. Name five details in the photograph that nobody would invent (the rolled lip, the seam, the screw, the worn corner, the
   maker's plate) and build at least three.
2. No edge is sharp. Every edge the light crosses gets a bevel, however small, and catches a line of light.
3. No surface is one value. Its colour drifts by a few per cent, and its roughness more: smoother where hands and cloths go,
   duller where nobody wipes. `touched()` in `materials.js` does this with no picture file, wood grain and brushed metal
   included.
4. Parts of different matter meet with a gap, a lip or a shadow line, never as two colours of one skin.
5. Give a glossy thing something to reflect (`three.md`, "Studio light"): in an even room, enamel, glass and lacquer all
   turn to plastic.
6. It stands on something: a thin dark line where it touches, then the soft shadow. The ground answers with a little of its
   colour.
7. Its shadow is the ground with less light on it, never black laid over: black over yellow turns olive, over pink turns
   grey. In the scene `theme.shade(material, 'paper')`, in CSS `oklch(from var(--paper) calc(l * 0.82) c h)`, and both lean a
   dark yellow towards ochre.
8. Crop the render at full size beside the photograph. Name what gives it away, fix that, and crop again.

**Draw one set of things, and use it all the way down the page.** The hero's object comes back smaller, from above, by night,
in a row, cut open, as the price list. It costs one model, keeps the page one world, and lets each be drawn properly. Change
its scale, angle and light each time.

Stay inside the budget in `three.md`.

## 4. A different composition in each section

Plan before building, in `.depthsmith/layout.md`. Write one line per section: its pattern, its ground,
the product it shows and its one motion. For each story chapter, add three keyframes (start, middle and
end): where the object, the camera and the words are. Then check:

- no pattern appears twice in a row;
- the ground changes at least every three sections: a ground variant, a full-bleed image or band, or the
  3D world (`palette.md`);
- density alternates: a dense section is followed by an open one;
- where two neighbours show the same object, its side, scale and angle all change;
- every three sections have at least one full-bleed moment.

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

Before the first section, write the concept's system as custom properties:

- a type scale, with display at least four times the body size on a desktop;
- a grid at 375, 768 and 1440;
- a spacing scale;
- two or three named easings, each with a duration (`motion.md`).

Every section uses them.

**Type** is chosen and set as `type.md` says, down to the figures, the line breaks and the one gesture the concept owns.

**Motion.** Choose the vocabulary from the concept's energy: a heavy page moves differently from a playful one.
Pick each section's move from what it says (`motion.md`, "Scroll moves").

- Vignettes change state with scroll.
- Layers inside a panel move at slightly different rates.
- The ground shifts between sections with the scroll, not by a hard cut.
- Hover gives depth.
- Every move means something. Nothing loops for decoration.

The same fade-up on every section is a template, not a vocabulary.

## 6. Proof near the top

Research collects the proof: logos the user may show, real numbers, quotes with names, press, ratings. Put
a row of it within the first two screens and a fuller block before the pricing. Never invent proof. If
there is none yet, the product's own facts are the proof (prices, limits, counts and channels, set as a
stat row), and the missing proof goes to the user as a question.

## 7. The detail pass, then the removal pass

After the example passes `verify.md`, look at the whole page on one picture (`shoot.mjs --walk`): do the grounds, the scale
and the density change, does each frame differ from its neighbours, and could you tell where you are in the story from the
pictures alone? Then walk it section by section with its bar shot beside it at the same position:

1. Name its layers and their jobs. Add what is missing, in the concept's language.
2. Name one thing the bar does here that this section does not, and do it.
3. Check the product shown against the real product (`verify.md`, "Product parity") and the story's data.
4. Check that every caption says something true and specific.

Then remove anything that serves neither the claim nor the concept: a decoration, a second idea, a move
that means nothing.

The page is not done while it shows any of these:

- a flat single-colour ground behind a single object;
- a section of only text and bordered cards;
- a page that never shows the product;
- the same composition in two sections in a row;
- one heading style, with nothing smaller than body text except labels;
- the same entrance on every section;
- no proof before the pricing;
- a footer that is only a list of links.

## 8. When the user names references

The user's references, or the reference route they chose on the identity board (`identity.md`), set the visual
language: the level, the type, the density, the quality of motion, and how the product is shown. Write each reference's palette, type, motion and 3D devices in `bar.md`, and
map each to a section of this page.

Build in that language with this product's concept, objects, signatures and content. Never copy a layout,
an asset or wording. A critic's "too close to the reference" does not override the user's choice. Hold the
first screen to the references before building the rest (`example.md`).
