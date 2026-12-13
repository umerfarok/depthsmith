---
name: depthsmith
description: >-
  Invents and builds an original, premium 3D scroll-animated landing page for the user's own product.
  It researches the product and records everything the current page says, invents concepts from what is
  true about that product, recommends one and builds it as one complete, polished example page that keeps
  every claim, number, plan, question and link, then ports it into the project's stack with SEO built in,
  and verifies it in a real browser (nothing lost, smooth frame rate, phones, reduced motion, contrast, 44px
  targets) with a critic loop. Use it whenever someone asks for a 3D landing page, a scroll-animated,
  immersive or "Awwwards-level" site, a three.js or WebGL hero, a premium or "million dollar" homepage, a
  scroll story, or a redesign with motion and depth. It never ships a fixed look and never loses information.
---

# depthsmith

Most 3D landing pages built by an agent look the same: a glossy blob turning in a gradient, some particles,
a headline beside it. The object means nothing, the scroll animates nothing about the product, and the page
could belong to any company. Most redesigns also lose things: the old page's plans, numbers, questions and
links quietly disappear behind a beautiful hero. And a page that avoids both can still look simple: one
object on a flat ground, then section after section of text in cards, nothing like the best sites in its
field.

depthsmith works the other way round:

1. **Research the product, record what the current page says and set the bar,** until you can say what
   only this product does, you hold every claim, number and link the page must keep, and you have shot the
   best-in-class pages it will be judged beside.
2. **Invent three concepts that differ in kind, and recommend one.** Each is a metaphor taken from the
   product, a 3D motif and a scroll story that walks through what the product really does.
3. **Build the recommended one as a complete example:** every section, every word from the old page and
   the brief, the hero in its world, the chapters, and dense sections that show the product working,
   verified and reviewed against the bar until it scores 9.
4. **Port the example into the project's own stack** without changing what it says or how it looks.
5. **Verify in a real browser and loop with a critic** until the page explains the product, keeps
   everything, ranks, and runs smoothly on a phone and a desktop.

The recipes in `references/` and the building blocks in `templates/blocks/` are means, not a style. Glass,
a scroll-drawn path or a particle morph is used only when the concept calls for it.

## Conventions

- `<skill>` is this skill's folder. Working files go in `.depthsmith/` at the project root.
- The scripts need Node 18+ and install nothing. `scripts/shoot.mjs` needs Node 22+ and Chrome, Edge or Chromium.
- **Any agent can run this skill.** Where it says "look in the browser", use the browser tool you have
  (a browser extension, a Playwright or Chrome MCP, a built-in browser pane). If you have none, use
  `node <skill>/scripts/shoot.mjs`, which takes headless screenshots at any width and scroll position.
- Where it says "an independent reviewer", use a subagent, a second agent session, or at least a fresh
  context that has not seen your reasoning.
- In PowerShell, quote any argument that contains `#` (`--ink "#14231b"`, `--at '0,#chapter:0.5'`): an
  unquoted `#` starts a comment and silently drops the rest of the command.

## The run

Do the steps in order. Steps 1 and 2 decide whether the page will be any good; do not skip to building.

### 1. Research the product and inventory the current page

Follow `references/research.md`:

- Read what exists, in this order: the project's code (README, routes, pricing, feature flags, existing
  copy, docs), the live site if there is one, then what the user said.
- **If a page exists, record everything it says.** Run
  `node <skill>/scripts/shoot.mjs <live url> --widths 1440,375 --content --out .depthsmith/before` and fill
  `templates/content.md` as `.depthsmith/content.md`: every section in order, with its claims, details,
  numbers, plans, questions, links and actions. This is the floor for the new page: everything on it comes
  across, regrouped and rephrased as the story needs, and a long, detailed page stays long and detailed.
  Correct what is out of date from the source; dropping anything is the user's decision.
- Read the product's real screens for every feature the page will show (field names, statuses, labels),
  and collect the proof that may be published (logos, quotes, counts).
- Scan three to five competitor or category sites and list the visual clichés they share.
- **Set the bar** (`references/craft.md`): shoot three to five best-in-class pages (the user's references
  first, then an award-level scroll or 3D site, then best-in-class product sites) and write
  `.depthsmith/bar.md`: what each does on each screen, and the devices this page must reach.
- Write `.depthsmith/brief.md` from `templates/brief.md`:
  - the product in one sentence, the audience and the one action the page must get;
  - 8 to 12 truths with proof;
  - the product's verbs, nouns, process steps, numbers and constraints;
  - the brand assets that exist;
  - the category clichés;
  - the search terms its customers use;
  - the positioning: alternatives, unique attributes, value, best-fit customers, category
    (`references/copy.md`).

Ask the user only when a missing fact blocks the work. Otherwise decide, and state your reading in one line.

### 2. Invent three concepts and recommend one

Follow `references/concept.md`. Each concept is:

- **an idea:** one sentence tying a product truth to a physical metaphor;
- **a hero object:** the 3D thing seen first, built from that metaphor;
- **a scroll story:** chapters mapped to the product's real process, so scrolling shows the product working;
- **a continuity device** that carries the eye through the whole page and ends at the final action;
- **a world:** the set the object lives in, its light, atmosphere, surface and camera moves;
- **the product shown:** for every dense section, the vignette of the real product that proves its claim;
- **a palette and type voice,** with roles assigned (`references/palette.md`).

There is no house style. `concept.md` has catalogues of mechanisms (compositions, story structures, motif
techniques, grounds, type voices), and the three concepts may share at most two of them. Pass its variety
guard: one line per first screen, the histories in `.depthsmith/history.md` and `~/.depthsmith/history.md`,
your own habits, and one bold option. If a competitor could use a concept unchanged, it is not invented yet.

Then score the three for truth, reach (how much of `content.md` the story carries), ownership and risk, and
recommend one. Build only that one. The other two stay in `concepts.md` as one line each, for the user to
ask for instead. If the user already named a direction, it is the recommendation.

### 3. Build the recommended example

Follow `references/example.md`:

1. Write the words first: the page as the visitor's questions, each with a claim and proof
   (`references/copy.md`), and a home for every item in `content.md`. The page must sell with the 3D
   turned off, and it has at least as many words as the old page unless the user agreed to cut. Then plan
   `.depthsmith/layout.md`: each section's composition, ground, product vignette and motion, with no
   composition twice in a row.
2. Copy `templates/blocks/` to `.depthsmith/blocks/` and `templates/example.html` to
   `.depthsmith/example.html`. The scaffold is grey and unstyled on purpose: it holds the scroll engine, a
   stage, one chapter and empty content sections, never a look. Replace every part marked CONCEPT: the
   palette and type, the composition, the hero object, its world and its motion, every chapter, the product
   vignettes, the dense sections in the concept's own language, the proof, the close and the footer.
3. Serve it with `node <skill>/scripts/serve.mjs .depthsmith`. Run every check in `references/verify.md`,
   including the content diff against the old page, then the detail pass against the bar
   (`references/craft.md`), then the critic loop (`references/critique.md`) until it scores 9 or more.
4. Fill `templates/sheet.html` as `.depthsmith/sheet.html`: the example live at desktop and phone width,
   before and after first screens beside the category's, the palette and contrast, the content coverage,
   and the two concepts not built. Show the user the sheet or screenshots, the idea in one plain line, why
   this one, and ask one question: build it into the project as it is, or change something.

If the user asks for another direction, build that one to the same finish. Do not patch the first into it.

### 4. Port the example into the project

Follow `references/port.md`: same sections, words, object and motion, in the project's own stack
(React or Next, Vue, Svelte, Astro, plain HTML).

- Motion is a pure function of scroll position (`references/motion.md`), so it reverses cleanly and a reload
  mid-page shows the right state.
- 3D follows `references/three.md`. Phones and reduced motion follow `references/phones-a11y.md`: stills
  rendered from the same scenes, the same story, no empty gaps.
- SEO follows `references/seo.md`:
  - every word is real HTML, rendered on the server or at build time;
  - the largest paint is text or a still, never a canvas waiting for WebGL;
  - complete metadata, social images and structured data.
- Facts the example corrected are corrected everywhere the site repeats them.

### 5. Verify in a real browser

Run every check in `references/verify.md` on the ported page:

- desktop 1440 and 1280, phone 375 by 812 and 375 by 667;
- the content diff against the old page and against the example: nothing lost;
- frame timing in a focused window;
- `scripts/audit.js` in the page: targets under 44px, overflow, missing alt, layout shift, headings,
  metadata, canvases hidden from assistive tech;
- contrast of every text and object role;
- the SEO checklist;
- the project's own build command.

A page is not done because it renders once. It is done when these checks pass.

### 6. Critique and improve

Follow `references/critique.md`:

1. Send screenshots of every section, desktop and phone, with the bar's shots at the same positions, to an
   independent reviewer with the rubric. Its caps hold: a page with a text-and-cards section, or no
   product UI, cannot score above 6.
2. Fix the top three problems and verify again.
3. Repeat until the score is 9 or higher. After three rounds, tell the user what is left.

Changes to the concept or the palette go back to the user as rendered options, never as a silent switch.

## Lessons that apply to every concept

Learned on real builds, from measured failures:

- **A redesign never loses information.** Everything the old page said is on the new one: every plan and
  its limits, every number, every question, every link. A beautiful page that says less is a worse page.
  `content-diff.mjs` proves it; dropping anything is the user's decision.
- **Build one finished page, not three fragments.** Fragments hide the hard part, carrying a long, detailed
  page through one idea, and the user cannot judge a page they cannot read to the end.
- **A 3D object beside dark letters must be light.** A dark object against black type disappears; aim for
  7:1 or more between the object body and the letters it meets.
- **The action colour and the object colour must not merge.** A button or device in the objects' hue blends
  into them. Keep them far apart in hue, and use the action colour for actions only: a button in the ink
  colour reads as one more label.
- **Keeping everything is the floor, not the finish.** A page that keeps every word and passes every check
  can still be a box on a flat ground followed by cards. Hold it to the bar, screen by screen.
- **Show the product; do not describe it.** Every claim gets a vignette of the real product, layered, with
  one story's data, changing state as you scroll. In the 3D, each chapter changes what the object shows.
- **A world, not an object.** A set, light with falloff and a rim, atmosphere, surface detail and a finish
  (`world.js`, `post.js`). An object alone on the page ground reads as a demo.
- **Solve the camera, do not tune it.** Measure where the words end and compute the camera that keeps the
  scene below them; a framing tuned at 1440 by 900 runs into the words at 1280 by 720.
- **Reduced motion is the same page, still.** The hero holds the first frame; every beat gets its own still
  from the same scene. Moving the stage below the hero leaves half the first screen empty.
- **Status in words, never by fading.** A faded row fails contrast; a badge that says "Waiting" does not.
- **No text ever sits under the 3D scene,** the hero object or its props and scenery (rails, posts, shelves,
  floors). Size and place them so the words stay clear at 1280, 1440 and 1920, and on phones.
- **The continuity device must arrive somewhere.** One that stops mid-page reads as a bug.
- **Phones get the story, not a hole.** Where the desktop has a 3D stage, the phone has a still or a framed
  live scene from the same story, sized so no empty gap is left.
- **Colour is measured, then shown rendered.** The example's palette is measured with `contrast.mjs` and the
  rendered object's colour; a later change is rendered as two or three palettes side by side, then picked.
- **Measure, then claim.** Contrast, coverage, frame timing, target sizes, overflow and Lighthouse scores
  are measured, not estimated.

## Files

| File | What it is for |
| --- | --- |
| `references/research.md` | Product research, the inventory of the current page, the category scan, setting the bar |
| `references/craft.md` | The bar: layers per screen, product vignettes, the world, composition variety, type and motion devices, proof, the detail pass |
| `references/concept.md` | Inventing concepts: truth, metaphor, object, story, composition; catalogues of mechanisms; the variety guard; recommending one; anti-defaults |
| `references/copy.md` | Positioning, message hierarchy, the argument, conversion details |
| `references/example.md` | Building the recommended concept as one complete example page, and presenting it |
| `references/port.md` | Porting the example into the project's stack without losing anything |
| `references/motion.md` | The scroll engine: progress, chapters, pinning, horizontal tracks, drawn paths, reversibility |
| `references/three.md` | three.js recipes: stage, materials, extruded shapes, type layered with objects, particles, labels, performance |
| `references/palette.md` | Palette roles, inventing a palette from the product, measuring it |
| `references/phones-a11y.md` | Phones, reduced motion, stills, accessibility |
| `references/seo.md` | Search and assistant visibility for a 3D page, font loading without layout shift |
| `references/verify.md` | The browser checklist |
| `references/critique.md` | The critic loop and rubric |
| `templates/brief.md` | The research brief to fill |
| `templates/content.md` | The inventory of the current page, and where each item goes |
| `templates/example.html` | Unstyled example scaffold: scroll engine, three.js stage, one chapter, empty content sections, no look |
| `templates/sheet.html` | The review sheet: the example at desktop and phone, before and after, palette, coverage, alternatives |
| `templates/blocks/*.js` | Building blocks: engine, stage, materials, shapes, path drawing, particles, 3D-pinned labels, stills, the world (backdrop, light rig, haze, dust, surface noise) and the finish (grain, vignette, bloom) |
| `scripts/serve.mjs` | Tiny static server |
| `scripts/shoot.mjs` | Headless screenshots at any width, page position or chapter progress; audit; content inventory; rendered-colour sampling |
| `scripts/content.js` | In-page content inventory to paste or inject |
| `scripts/content-diff.mjs` | What the old page said that the new page does not |
| `scripts/contrast.mjs` | Contrast table for a palette |
| `scripts/audit.js` | In-page audit to paste or inject |
| `examples/` | First-screen and one-chapter studies made with the skill, and test benches for the blocks (`blocks.html`, `world.html`): read them for the mechanics; the level of finish is the bar, never these |
