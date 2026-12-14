---
name: depthsmith
description: >-
    Invents and builds an original 3D scroll-animated landing page for the user's own product, held to the
  level of the best sites in its field. It reads the product's niche, shows three rendered design
  directions, builds the chosen one, keeps everything the current page says, ports the page into the
  project's stack with SEO built in, and verifies it in a real browser with a critic loop. Use it for a
  3D, three.js or WebGL landing page, a scroll story, an immersive or award-level site, a premium homepage,
  or a redesign with motion and depth.
---

# depthsmith

Agent-built 3D landing pages fail in five ways:

- an object that means nothing (a glossy blob, an orb) and could sell anything;
- a redesign that loses the old page's plans, numbers, questions and links;
- a page that keeps everything and still looks simple: one object on a flat ground, then section after
  section of cards;
- devices carried from one project to the next, so different products get the same page;
- one design decided in text, so the user never sees the directions it beat.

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
- Keep `.depthsmith/state.md` (from `templates/state.md`) current: the step, the last review's score and open
  fixes, the user's decisions and rules, and what comes next. Update it at the end of every step and every review
  round. A new session reads it first and starts from there, instead of reading the run again.
- Read the product's styling once, with `scripts/tokens.mjs`, into `.depthsmith/product.md`, instead of opening
  its theme and component files one by one.
- Find before you read. `scripts/outline.mjs <file>` maps a page or module by line, so you read only the lines you
  will change. Head each group of rules and each part of a script with a one-line comment, so the map names it,
  and keep the example in a few files by job (`example.md`).
- A study is one first screen, and the chosen one grows into the example, so nothing is built twice.
- Look at screenshots as contact sheets (`shoot.mjs --sheet`), and at one part with `--clip`. Open a single full
  shot only to inspect a problem. Reuse one `--out` folder per purpose (`shots/desktop`, `shots/phone`,
  `shots/rm`), so each run replaces the last; keep a sheet in `review/` only when a round needs it.
- Change files with targeted edits. Do not re-read a file you just wrote.
- Long outputs (the inventory, the bar, the layout plan, the theme report, audit reports) live in `.depthsmith/`
  files. Chat gets the decisions and the numbers.
- Check the caps yourself before you pay for a review round (`critique.md`, Loop). The reviewer gets the contact
  sheets and `critique.md`, nothing else, and answers in the report's shape, briefly.

## The run

Do the steps in order. Steps 1 and 2 decide whether the page will be any good; do not skip to building.

| Step | Produces in `.depthsmith/` | Read |
| --- | --- | --- |
| 1. Research | `content.md`, `bar/` and `bar.md`, `product.md`, `brief.md`, `state.md` | `research.md`, `copy.md` |
| 2. Directions | `concepts.md` (the niche and three concepts), `study-a.html` to `study-c.html`, `directions.html` | `concept.md`, `palette.md`, `three.md`, `craft.md` |
| 3. Example | `layout.md`, `kit.css` and `kit.html`, `example.html` and its files, `sheet.html` | `example.md`, `motion.md`, `phones-a11y.md`, `verify.md`, `seo.md` (fonts) |
| 4. Port | the page in the project's stack | `port.md`, `seo.md` |
| 5. Verify | measured results, parity with the example | `verify.md`, `critique.md` (the loop) |

### 1. Research the product and record the current page

Follow `references/research.md`. Record everything the current page says: it is the floor for the new one.
Read the product's real screens, its theme (`scripts/tokens.mjs`) and the proof that may be published, scan
the category for its clichés, shoot the bar, and write the brief.

Ask the user only when a missing fact blocks the work. Otherwise decide, and state your reading in one
line.

### 2. Read the niche, invent three concepts, and show them

Follow `references/concept.md`, starting with the history and the niche. Each concept bets on a different
reason this buyer would choose the product, and has:

- an idea;
- a hero object;
- a story;
- a world;
- the product shown;
- two or three signature interactions invented from this product's verbs;
- a palette and a type voice.

The three differ in kind, one is bolder than asked for, and one invents what no catalogue lists. Build the
first screen of each as a study, show the three side by side in `directions.html` with your recommendation,
and ask which to build. If the user named a direction, or asked you to go straight through, build the
recommendation.

### 3. Build the recommended example

Follow `references/example.md`:

1. Write the words first.
2. Plan `layout.md` and the system.
3. Build the product's kit from its code, and check it against the real screens.
4. Grow the chosen study's first screen to the bar before building the rest.
5. Build the whole page.
6. Append the history line.
7. Verify it, do the detail pass, and run the critic loop to 9.
8. Present the review sheet and ask one question: build it into the project as it is, or change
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
- Choose from three rendered first screens, then build one finished page, never three half pages
  (`concept.md`, `example.md`).
- No style or device is banned. Each comes in when this product gives the reason and the page looks better
  with it, shot both ways (`concept.md`).
- Hold every screen to the bar. Keeping everything is the floor, not the finish (`craft.md`).
- Show the product; do not describe it (`craft.md`).
- Every product frame is built from the product's own kit, read from its code, and matches its real screens
  (`craft.md`, `verify.md`).
- Build a world, not an object on a flat ground (`craft.md`, `three.md`).
- Invent this product's signature interactions. A device from the history comes back only for a reason this
  product gives (`concept.md`).
- The scene never covers a word or makes one unreadable, at any size (`three.md`).
- Phones and reduced motion get the same story, with no gaps (`phones-a11y.md`).
- Every colour has a role, starts from the product's theme, is measured, and is chosen from rendered options
  (`palette.md`).
- Measure, then claim (`verify.md`).

## Scripts and templates

| File | What it does |
| --- | --- |
| `scripts/shoot.mjs` | Headless shots at any width, page position or chapter progress. `--sheet` writes a contact sheet, `--clip` shoots one element, `--styles` prints computed styles, `--audit` runs the audit, `--content` captures the inventory, `--sample` reads rendered colour and `--no-3d` loads the page without WebGL |
| `scripts/tokens.mjs` | The product's theme from its source: colours by use, theme variables per theme, type, radii, shadows, motion, icons and UI primitives |
| `scripts/outline.mjs` | A map of a long page or module by line, so you read only what you change |
| `scripts/content-diff.mjs` | Lists what the old page said that the new page does not |
| `scripts/contrast.mjs` | Prints the contrast table for the palette roles, and checks the page's colours against the product's (`--product`) |
| `scripts/audit.js` | In-page audit: targets, overflow, alt text, layout shift and what moved, headings, metadata, frame timing |
| `scripts/serve.mjs` | Static server |
| `templates/` | `brief.md`, `content.md`, `state.md` (the run's memory), `example.html` (the unstyled scaffold, and the start of each study), `directions.html` (the three studies side by side), `sheet.html` (the review sheet) |
| `templates/blocks/` | Engine (with smoothed progress), stage (with warm-up and adaptive resolution), materials, shapes, points, labels, lines (text that arrives by line or word), stills, world (a studio set), post (the finish), path-draw (a line through stations, drawn by length or by the reading line), sequence (pre-rendered frames scrubbed by scroll) |
