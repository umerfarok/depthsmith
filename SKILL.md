---
name: depthsmith
description: >-
  Invents and builds an original, premium 3D scroll-animated landing page for the user's own product.
  It researches the product first (codebase, docs, live site, category), invents three distinct concepts
  from what is true about that product, builds a small runnable sample of each in minutes so the user can
  pick, then blends the chosen one into the complete page in the project's stack, with SEO built in, and
  verifies it in a real browser (smooth frame rate, phones, reduced motion, contrast, 44px targets) with a
  critic loop. Use it whenever someone asks for a 3D landing page, a scroll-animated, immersive or
  "Awwwards-level" site, a three.js or WebGL hero, a premium or "million dollar" homepage, a scroll story,
  or a redesign with motion and depth. It never ships a fixed look: every design comes from the product.
---

# depthsmith

Most 3D landing pages built by an agent look the same: a glossy blob turning in a gradient, some particles,
a headline beside it. The object means nothing, the scroll animates nothing about the product, and the page
could belong to any company.

depthsmith works the other way round:

1. **Research the product** until you can say what only it does.
2. **Invent three concepts that differ in kind.** Each is a metaphor taken from the product, a 3D motif and
   a scroll story that walks through what the product really does.
3. **Build a minimal sample of each:** one hero object, one scroll chapter, the real words, the palette. It
   is small (300 to 450 lines), runs in a browser, and is enough to choose by.
4. **Blend the chosen sample into the full page** in the project's own stack. Every section carries a
   product truth, one continuity device runs from the first screen to the last, and search engines and
   assistants can read every word.
5. **Verify in a real browser and loop with a critic** until the page explains the product, ranks, and runs
   smoothly on a phone and a desktop.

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

Do the steps in order. Steps 1 to 3 decide whether the page will be any good; do not skip to building.

### 1. Research the product

Follow `references/research.md`:

- Read what exists, in this order: the project's code (README, routes, pricing, feature flags, existing
  copy, docs), the live site if there is one, then what the user said.
- Scan three to five competitor or category sites and list the visual clichés they share.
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

### 2. Invent three concepts

Follow `references/concept.md`. Each concept is:

- **an idea:** one sentence tying a product truth to a physical metaphor;
- **a hero object:** the 3D thing seen first, built from that metaphor;
- **a scroll story:** chapters mapped to the product's real process, so scrolling shows the product working;
- **a continuity device** that carries the eye through the whole page and ends at the final action;
- **a palette and type voice,** with roles assigned (`references/palette.md`).

There is no house style. `concept.md` has catalogues of mechanisms (compositions, story structures, motif
techniques, grounds, type voices), and the three concepts may share at most two of them. Pass its variety
guard: one line per first screen (the pixel thumbnail test comes with the samples), the histories in
`.depthsmith/history.md` and `~/.depthsmith/history.md`, your own habits, and one bold option. If a
competitor could use a concept unchanged, it is not invented yet.

### 3. Build minimal samples, then let the user pick

Follow `references/samples.md`:

1. Copy `templates/blocks/` to `.depthsmith/blocks/`. Copy `templates/sample.html` to
   `.depthsmith/samples/a.html`, `b.html` and `c.html`. The scaffold is grey and unstyled on purpose: it holds
   the scroll engine and a stage, never a look.
2. In each, replace every part marked CONCEPT: the palette and type, the composition, the hero object and its
   motion, one scroll chapter, and the real headline and copy. Keep each to about 300 to 450 lines.
3. Serve them with `node <skill>/scripts/serve.mjs .depthsmith`. Check each at 1440px and 375px, forwards
   and backwards, and after a reload mid-chapter. Fix anything broken before showing.
4. Fill `templates/sheet.html` as `.depthsmith/sheet.html` to show the three side by side, with the contrast
   table from `node <skill>/scripts/contrast.mjs`. Its strip of 200px first screens is the thumbnail test:
   if two look alike, replace one concept before showing anything.
5. Show the user the sheet or screenshots, one plain line per concept, your recommendation and its reason.
   Ask one question: which one, or which mix ("A's object with B's palette").

If the user rejects all three, return to step 2 with new metaphors. Do not tweak the rejected ones.

### 4. Blend the chosen sample into the full page

Follow `references/blend.md`:

- Write the words first (`references/copy.md`): the positioning, the message hierarchy, and the sections as
  the visitor's questions with claims and proof. A section with no claim does not exist. The page must sell
  with the 3D turned off.
- Map every section to a chapter of the story. Run the continuity device from the first screen to the
  final call to action; it never stops mid-page.
- Port into the project's stack (React or Next, Vue, Svelte, Astro, plain HTML), using the rules in
  `blend.md`.
- Motion is a pure function of scroll position (`references/motion.md`), so it reverses cleanly and a reload
  mid-page shows the right state.
- 3D follows `references/three.md`. Phones and reduced motion follow `references/phones-a11y.md`: stills
  rendered from the same scenes, the same story, no empty gaps.
- SEO follows `references/seo.md`:
  - every word is real HTML, rendered on the server or at build time;
  - the largest paint is text or a still, never a canvas waiting for WebGL;
  - complete metadata, social images and structured data.

### 5. Verify in a real browser

Run every check in `references/verify.md`:

- desktop 1440 and 1280, phone 375 by 812 and 375 by 667;
- frame timing in a focused window;
- `scripts/audit.js` in the page: targets under 44px, overflow, missing alt, layout shift, headings,
  metadata, canvases hidden from assistive tech;
- contrast of every text and object role;
- the SEO checklist;
- the project's own build command.

A page is not done because it renders once. It is done when these checks pass.

### 6. Critique and improve

Follow `references/critique.md`:

1. Send screenshots of every section, desktop and phone, to an independent reviewer with the rubric.
2. Fix the top three problems and verify again.
3. Repeat until the score is 9 or higher. After three rounds, tell the user what is left.

Changes to the concept or the palette go back to the user as rendered side-by-side options, never as a
silent switch.

## Lessons that apply to every concept

Learned on real builds, from measured failures:

- **A 3D object beside dark letters must be light.** A dark object against black type disappears; aim for
  7:1 or more between the object body and the letters it meets.
- **The action colour and the object colour must not merge.** A button or device in the objects' hue blends
  into them. Keep them far apart in hue.
- **No text ever sits under the hero object.** Size and place it so the headline stays clear at 1280, 1440
  and 1920.
- **The continuity device must arrive somewhere.** One that stops mid-page reads as a bug.
- **Phones get the story, not a hole.** Where the desktop has a 3D stage, the phone has a still from the
  same scene, sized so no empty gap is left.
- **Colour is chosen from rendered options,** never from one swatch. The three samples are the first
  options; a later change is rendered as two or three palettes side by side, measured, then picked.
- **Measure, then claim.** Contrast, frame timing, target sizes, overflow and Lighthouse scores are measured,
  not estimated.

## Files

| File | What it is for |
| --- | --- |
| `references/research.md` | Product research and the category scan |
| `references/concept.md` | Inventing concepts: truth, metaphor, object, story, composition; catalogues of mechanisms; the variety guard; anti-defaults |
| `references/copy.md` | Positioning, message hierarchy, the argument, conversion details |
| `references/samples.md` | Fast minimal samples and the comparison sheet |
| `references/blend.md` | Turning a sample into the full page, per stack |
| `references/motion.md` | The scroll engine: progress, chapters, pinning, drawn paths, reversibility |
| `references/three.md` | three.js recipes: stage, materials, extruded shapes, type layered with objects, particles, performance |
| `references/palette.md` | Palette roles, inventing a palette from the product, measuring it |
| `references/phones-a11y.md` | Phones, reduced motion, stills, accessibility |
| `references/seo.md` | Search and assistant visibility for a 3D page |
| `references/verify.md` | The browser checklist |
| `references/critique.md` | The critic loop and rubric |
| `templates/brief.md` | The research brief to fill |
| `templates/sample.html` | Unstyled sample scaffold: scroll engine, three.js stage, one chapter, no look |
| `templates/sheet.html` | Side-by-side comparison of the samples |
| `templates/blocks/*.js` | Building blocks: engine, stage, materials, shapes, path drawing, particles, 3D-pinned labels, stills |
| `scripts/serve.mjs` | Tiny static server |
| `scripts/shoot.mjs` | Headless screenshots at any width, page position or chapter progress; audit; rendered-colour sampling |
| `scripts/contrast.mjs` | Contrast table for a palette |
| `scripts/audit.js` | In-page audit to paste or inject |
| `examples/` | Three samples made by following the skill, with their concepts: read them for the level of finish, never to copy a look |
