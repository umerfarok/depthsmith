---
name: depthsmith
description: >-
  Turns a project into a brand identity and an original landing page with 3D and scroll animation, held to the
  level of the best sites in its field. Give it only the project: it works out what the product is and who
  buys it, keeps the brand colours that exist or offers rendered palettes to choose from, proposes real
  reference sites, asks once for what only the owner knows, shows three design directions live, builds the
  chosen one, keeps everything the current page says, ports it into the project's stack with SEO, and verifies
  it in a real browser with a critic loop. Use it for a landing page, homepage or redesign that should look
  premium, immersive or award-level, a brand identity for a site, a scroll story, or a three.js or WebGL page.
---

# depthsmith

Agent-built 3D landing pages fail in seven ways:

- an object that means nothing (a glossy blob, an orb) and could sell anything;
- a redesign that loses the old page's plans, numbers, questions and links;
- a page that keeps everything and still looks simple: one object on a flat ground, then section after
  section of cards;
- devices carried from one project to the next, so different products get the same page;
- a first screen that belongs to the product, and under it the same sections every website has;
- one design decided in text, so the user never sees the directions it beat;
- colours and a look the user was never asked about, so a finished page is rebuilt for its palette.

Every step below exists to stop one of them.

## Conventions

- `<skill>` is this folder. Working files go in `.depthsmith/` at the project root.
- The scripts need Node 18+ and install nothing; `shoot.mjs` and `perf.mjs` need Node 22+ and Chrome, Edge
  or Chromium. `model.mjs` uses Blender where there is one; nothing else needs it.
- "Look in the browser" means any browser tool you have. With none, use `node <skill>/scripts/shoot.mjs`.
- When a step asks the user something, ask it all in one message, with what you recommend and why. A run has at
  most three such stops: the identity, the direction and the finished example. "Go", or a request to go straight
  through, takes the recommendation at every one that is left.
- "An independent reviewer" is a subagent, another session, or at least a fresh context that has not seen
  your reasoning.
- In PowerShell, quote any argument with a `#` in it (`--ink "#14231b"`, `--at '0,#chapter:0.5'`). An
  unquoted `#` starts a comment and silently drops the rest of the command.

## Spend time and tokens on the page, not the process

- Start everything that does not depend on something else at the same time: the bar's sites, the current page's
  inventory and the theme report are separate commands; the three studies are separate files, one subagent each
  if you have them. Never wait for one shoot to start the next.
- Settle the cheap things first. A colour changed on the identity board costs a minute; changed on a finished
  page, it costs a day.
- Read each reference when its step starts (the table below), once.
- Read only the test benches in `examples/` (`blocks.html`, `world.html`, `moves.html`, `layers.html`, `outdoors.html`, `surfaces.html`, `model.html`), and only for a block you are
  about to use. The other folders are samples for people; they show neither the level nor devices to reuse.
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

Do the steps in order. Steps 1 to 3 decide whether the page will be any good; do not skip to building.

| Step | Produces in `.depthsmith/` | Read |
| --- | --- | --- |
| 1. Research | `content.md` (or `facts.txt` when there is no page yet), `bar/` and `bar.md`, `trade.md`, `product.md`, `brief.md`, `state.md` | `research.md`, `trade.md`, `copy.md` |
| 2. Identity | `palettes.json`, `identity.html`, then `palette.css` and `brand.md` | `identity.md`, `palette.md`, `type.md` |
| 3. Directions | `concepts.md` (the niche and three concepts), `study-a.html` to `study-c.html`, `directions.html` | `concept.md`, `three.md`, `craft.md` |
| 4. Example | `layout.md`, `kit.css` and `kit.html` when the product has an interface, `example.html` and its files, `sheet.html` | `example.md`, `motion.md`, `phones-a11y.md`, `verify.md`, `seo.md` (fonts) |
| 5. Port | the page in the project's stack | `port.md`, `seo.md` |
| 6. Verify | measured results, parity with the example | `verify.md`, `critique.md` (the loop) |

### 1. Research the product and record the current page

Follow `references/research.md`. Record everything the current page says: it is the floor for the new one.
Read the product's real screens, its theme (`scripts/tokens.mjs`) and the proof that may be published, scan
the category for its clichés, collect the trade's own things (`references/trade.md`), shoot the bar, and write the brief.

Do not stop to ask here. Collect what only the user can answer, and ask it with the identity, unless a missing
fact blocks the research itself.

### 2. Settle the brand identity with the user

Follow `references/identity.md`:

1. Find what the brand already has, and whether it is fixed, partial or none. What is fixed is kept.
2. Propose three reference routes from the bar, or use the sites the user named.
3. Derive four or five palettes (`scripts/palettes.mjs`): the brand's own colour in different jobs, and two or
   three from the product's world. Set two or three type voices.
4. Render them all on one board, `identity.html`, with the real headline and the brand's mark in 3D.
5. Ask once: is my reading right, which route, palette and type, and the few facts only the user knows.

### 3. Read the niche, invent three concepts, and show them

Follow `references/concept.md`, starting with the history and the niche. All three concepts wear the identity just
chosen. Each bets on a different reason this buyer would choose the product, and has:

- an idea;
- a hero object;
- a story;
- a world;
- the product shown;
- two or three signature interactions invented from this product's verbs;
- a composition of its own.

The three differ in kind, one is bolder than asked for, and one invents what no catalogue lists. Build the
first screen of each as a study, show the three side by side in `directions.html` with your recommendation,
and ask which to build. If the user named a direction, or asked you to go straight through, build the
recommendation.

### 4. Build the recommended example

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

### 5. Port the example into the project

Follow `references/port.md`: the same sections, words, object and motion, in the project's own stack.

### 6. Verify

Run `references/verify.md` on the ported page, then the parity check in `references/critique.md`. A page
is done when these checks pass, not when it renders once.

Changes to the concept or the palette go back to the user as rendered options, never as a silent switch.

## Rules that hold on every page

Each rule has one home, which says how:

- Nothing the current page says is lost. Dropping anything is the user's decision (`research.md`,
  `verify.md`).
- The page looks like the trade it serves, not like its category's websites: its forms, letters, marks and habits, right down
  to the price list, with nothing an insider would laugh at (`trade.md`).
- The brand's own colours, logo and type are kept where they exist; what does not exist is offered as rendered
  options, never decided in silence (`identity.md`).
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
- Every colour has a role, is measured, and is written once: `palette.css`, which the scene reads too
  (`palette.md`).
- Measure, then claim (`verify.md`).

## Scripts and templates

| File | What it does |
| --- | --- |
| `scripts/shoot.mjs` | Headless shots at any width, page position or chapter progress. `--sheet` writes a contact sheet, `--clip` shoots one element, `--styles` prints computed styles, `--audit` runs the audit, `--content` captures the inventory, `--sample` reads rendered colour, `--legible` measures every line of words against what is behind it and finds hidden and crossing ones, `--eval` runs a control or saves the page's own stills, `--walk` puts the whole page on one picture and finds empty stretches, `--no-words` hides the words for the trade test, `--no-3d` loads the page without WebGL; `--clean` and `--wheel` are for other people's sites |
| `scripts/sheet.mjs` | Pictures from different pages on one contact sheet: the studies together, or ours beside the bar |
| `scripts/perf.mjs` | What the page costs a visitor on a throttled phone and a desktop: load, when the scene shows, scroll frames, draw calls, how fast controls answer, redraws at rest, leaks, and with `--away` what a visit leaves running in an app. `scripts/chrome.mjs` is the browser both scripts share |
| `scripts/model.mjs` | With Blender: builds the object from a script, shows it from four sides, exports it for the live scene, and photographs it, still or turning, in the stage's own light. `scripts/model.py` is its half inside Blender |
| `scripts/tokens.mjs` | The product's theme from its source: colours by use, theme variables per theme, type, radii, shadows, motion, icons and UI primitives |
| `scripts/outline.mjs` | A map of a long page or module by line, so you read only what you change |
| `scripts/content-diff.mjs` | Lists what the old page, or a list of facts, says that the new page does not |
| `scripts/palettes.mjs` | Complete role palettes from the brand's own colour and from seeds, solved until every contrast pair passes; `--pick` writes the chosen one as `palette.css` |
| `scripts/contrast.mjs` | Prints the contrast table for the palette roles (`--css palette.css`), and checks the page's colours against the product's (`--product`) |
| `scripts/audit.js` | In-page audit: targets, overflow, alt text, layout shift and what moved, headings, metadata |
| `scripts/serve.mjs` | Static server |
| `scripts/check-skill.mjs` | For work on the skill itself: its frontmatter, links and syntax |
| `templates/` | `brief.md`, `content.md`, `brand.md` (the identity the user chose), `state.md` (the run's memory), `type.html` (the type bench: the real words in many faces), `identity.html` (the board: routes, palettes and type, with the mark in 3D), `example.html` (the unstyled scaffold, and the start of each study), `directions.html` (the three studies side by side, in any of the palettes), `sheet.html` (the review sheet) |
| `templates/blocks/` | Engine (with smoothed progress), stage (with warm-up, adaptive resolution, and several scenes on one canvas), theme (the scene reads the page's palette), studio (softbox light for glossy objects), materials, model (a real GLB: sized, on its ground, its parts and materials by name), shapes (a logo in 3D, with its face and rim), wire (outlines drawn by progress), type-stage (giant words with objects between the letters), moves (a horizontal track, stacked cards), points, labels, lines (text that arrives by line or word), stills, world (a set indoors), outdoors (a sun, crowds, one weather), post (the finish), path-draw (a line through stations), sequence (pre-rendered frames scrubbed by scroll) |
