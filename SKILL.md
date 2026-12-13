---
name: depthsmith
description: >-
  Invents and builds an original 3D scroll-animated landing page for the user's own product, held to the
  level of the best sites in its field. It keeps everything the current page says, ports the page into
  the project's stack with SEO built in, and verifies it in a real browser with a critic loop. Use it for a
  3D, three.js or WebGL landing page, a scroll story, an immersive or award-level site, a premium homepage,
  or a redesign with motion and depth.
---

# depthsmith

Agent-built 3D landing pages fail in four ways:

- an object that means nothing (a glossy blob, an orb) and could sell anything;
- a redesign that loses the old page's plans, numbers, questions and links;
- a page that keeps everything and still looks simple: one object on a flat ground, then section after
  section of cards;
- devices carried from one project to the next, so different products get the same page.

Every step below exists to stop one of them.

## Conventions

- `<skill>` is this folder. Working files go in `.depthsmith/` at the project root.
- The scripts need Node 18+ and install nothing; `scripts/shoot.mjs` needs Node 22+ and Chrome, Edge or
  Chromium.
- "Look in the browser" means any browser tool you have. With none, use `node <skill>/scripts/shoot.mjs`.
- "An independent reviewer" is a subagent, another session, or at least a fresh context that has not seen
  your reasoning.
- In PowerShell, quote any argument with a `#` in it (`--ink "#14231b"`, `--at '0,#chapter:0.5'`). An
  unquoted `#` starts a comment and silently drops the rest of the command.

## Spend tokens on the page, not the process

- Read each reference when its step starts (the table below), once.
- Read only the two test benches in `examples/` (`blocks.html`, `world.html`). The other folders are
  samples for people; they show neither the level nor devices to reuse.
- Look at screenshots as contact sheets (`shoot.mjs --sheet`). Open a single shot only to inspect a
  problem.
- Change files with targeted edits. Do not re-read a file you just wrote.
- Long outputs (the inventory, the bar, the layout plan) live in `.depthsmith/` files. Chat gets the
  decisions and the numbers.
- The reviewer gets the contact sheets and `critique.md`, nothing else.

## The run

Do the steps in order. Steps 1 and 2 decide whether the page will be any good; do not skip to building.

| Step | Produces in `.depthsmith/` | Read |
| --- | --- | --- |
| 1. Research | `content.md`, `bar/` and `bar.md`, `brief.md` | `research.md`, `copy.md` |
| 2. Concepts | `concepts.md`: three concepts, one recommended | `concept.md`, `palette.md` |
| 3. Example | `layout.md`, `example.html`, `sheet.html` | `example.md`, `craft.md`, `three.md`, `motion.md`, `phones-a11y.md`, `verify.md`, `seo.md` (fonts) |
| 4. Port | the page in the project's stack | `port.md`, `seo.md` |
| 5. Verify | measured results, parity with the example | `verify.md`, `critique.md` (the loop) |

### 1. Research the product and record the current page

Follow `references/research.md`. Record everything the current page says: it is the floor for the new
one. Read the product's real screens and the proof that may be published, scan the category for its
clichés, shoot the bar, and write the brief.

Ask the user only when a missing fact blocks the work. Otherwise decide, and state your reading in one
line.

### 2. Invent three concepts and recommend one

Follow `references/concept.md`, starting with the history. Each concept has:

- an idea;
- a hero object;
- a story;
- a world;
- the product shown;
- two or three signature interactions invented from this product's verbs;
- a palette and a type voice.

The three differ in kind, and one is bolder than asked for. Recommend one and build only that one. If the
user named a direction, it is the recommendation.

### 3. Build the recommended example

Follow `references/example.md`:

1. Write the words first.
2. Plan `layout.md` and the system.
3. Hold the first screen to the bar before building the rest.
4. Build the whole page.
5. Append the history line.
6. Verify it, do the detail pass, and run the critic loop to 9.
7. Present the review sheet and ask one question: build it into the project as it is, or change
   something.

If the user asks for another direction, build it to the same finish. Do not patch the first into it.

### 4. Port the example into the project

Follow `references/port.md`: the same sections, words, object and motion, in the project's own stack.

### 5. Verify

Run `references/verify.md` on the ported page, then the parity check in `references/critique.md`. A page
is done when these checks pass, not when it renders once.

Changes to the concept or the palette go back to the user as rendered options, never as a silent switch.

## Rules that hold on every page

Each rule has one home, which says how:

- Nothing the current page says is lost. Dropping anything is the user's decision (`research.md`,
  `verify.md`).
- Build one finished page, never fragments of three (`example.md`).
- Hold every screen to the bar. Keeping everything is the floor, not the finish (`craft.md`).
- Show the product; do not describe it (`craft.md`).
- Build a world, not an object on a flat ground (`craft.md`, `three.md`).
- Invent this product's signature interactions. Never carry a device over from the history
  (`concept.md`).
- The scene never covers a word or makes one unreadable, at any size (`three.md`).
- Phones and reduced motion get the same story, with no gaps (`phones-a11y.md`).
- Every colour has a role, is measured, and is chosen from rendered options (`palette.md`).
- Measure, then claim (`verify.md`).

## Scripts and templates

| File | What it does |
| --- | --- |
| `scripts/shoot.mjs` | Headless shots at any width, page position or chapter progress. `--sheet` writes a contact sheet, `--audit` runs the audit, `--content` captures the inventory and `--sample` reads rendered colour |
| `scripts/content-diff.mjs` | Lists what the old page said that the new page does not |
| `scripts/contrast.mjs` | Prints the contrast table for the palette roles |
| `scripts/audit.js` | In-page audit: targets, overflow, alt text, layout shift and what moved, headings, metadata, frame timing |
| `scripts/serve.mjs` | Static server |
| `templates/` | `brief.md`, `content.md`, `example.html` (the unstyled scaffold), `sheet.html` (the review sheet) |
| `templates/blocks/` | Engine, stage, materials, shapes, points, labels, stills, world (a studio set), post (the finish), path-draw |
