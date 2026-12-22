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

Agent-built 3D landing pages fail in seven ways. Every step below exists to stop one of them:

- an object that means nothing (a glossy blob, an orb) and could sell anything;
- a redesign that loses the old page's plans, numbers, questions and links;
- a page that keeps everything and still looks simple: one object on a flat ground, then section after
  section of cards;
- devices carried from one project to the next, so different products get the same page;
- a first screen that belongs to the product, and under it the same sections every website has;
- one design decided in text, so the user never sees the directions it beat;
- colours and a look the user was never asked about, so a finished page is rebuilt for its palette.

## Conventions

- `<skill>` is this folder. Quote it in every command (`node "<skill>/scripts/serve.mjs"`): a home folder may have a space in its
  name. The run's files go in `.depthsmith/` at the project root. Create it first, and keep it out of
  the repository unless the user wants it there.
- `trade.md` alone is the guide; what you collect for this product is `.depthsmith/trade.md`. Any other working file named
  alone (`content.md`, `brief.md`, `state.md`) is the one in `.depthsmith/`.
- A product with no page yet has a list of facts, `facts.txt`, where the guides say `content.md` (`research.md`, section 1).
- The scripts install nothing and need Node 18+; `shoot.mjs`, `sheet.mjs` and `perf.mjs` need Node 22+ and Chrome, Edge or
  Chromium (`CHROME_PATH` picks one). `model.mjs` uses Blender where there is one; nothing else needs it. Each script's head
  explains its options.
- Pages are served, never opened as files: `node <skill>/scripts/serve.mjs .depthsmith --port 4477`, left running from step 2 on.
- "Look in the browser" means any browser tool you have, or `scripts/shoot.mjs`. This run rests on pictures: if you can
  neither shoot a page nor open an image, say so before you start, and claim nothing you did not see.
- A run stops for the user at most three times: the identity, the direction and the finished example. Ask everything in one
  message, with what you recommend and why. "Go", a request to go straight through, or nobody there to answer takes your
  recommendation at every stop that is left; say in the end what you chose for them. A user who wants more say gets more
  stops: the words and the layout, before step 4 builds them.
- "An independent reviewer" is a subagent, another session, or at least a fresh context that has not seen
  your reasoning. With none, see the end of the Loop in `critique.md`.
- In PowerShell, quote any argument with a `#` in it (`--ink "#14231b"`, `--at '0,#chapter:0.5'`). An
  unquoted `#` starts a comment and silently drops the rest of the command.

## Spend tokens on the page

- Start what does not depend on something else at the same time: the bar's sites, the page's inventory and the theme report
  are separate commands, three shoots at most together; the three studies are separate files, one subagent each if you have
  them. `perf.mjs` runs alone.
- Settle the cheap things first. A colour changed on the identity board costs a minute; on a finished page, a day.
- Read each reference once, when its step starts (the table below). A section whose heading is not about this product can wait
  until it is.
- In `examples/`, read only a block's test bench (`blocks.html`, `world.html`, `moves.html`, `layers.html`, `outdoors.html`,
  `surfaces.html`, `model.html`, `matter.html`, `light.html`), when you are about to use that block, and `history.md`. The folders are samples for
  people; they show neither the level nor devices to reuse.
- Keep `state.md` current: the step, the last review, the user's decisions, what comes next. Update it at the end of every
  step and review round. A new session reads it first and goes on from there.
- Find before you read: `scripts/outline.mjs <file>` maps a page or module by line. Head each group of rules and each part of a
  script with a one-line comment, so the map names it.
- Look at screenshots as contact sheets (`--sheet`), and at one part with `--clip`. Open a full shot only to inspect a problem.
  Every run writes its sheet as `sheet.jpg`, so give each purpose its own `--out` folder (`shots/desktop`, `shots/phone`), and
  reuse it.
- Change files with targeted edits. Do not re-read a file you just wrote.
- Long outputs live in `.depthsmith/` files. Chat gets the decisions and the numbers.

## The run

Do the steps in order. Steps 1 to 3 decide whether the page will be any good; do not skip to building.

| Step | Produces in `.depthsmith/` | Read |
| --- | --- | --- |
| 1. Research | `content.md` or `facts.txt`, `bar/` and `bar.md`, `trade.md`, `product.md`, `brief.md`, `state.md` | `research.md`, `trade.md`, `copy.md` |
| 2. Identity | `palettes.json`, `identity.html`, then `palette.css` and `brand.md` | `identity.md`, `palette.md`, `type.md` |
| 3. Directions | `concepts.md` (the niche and three concepts), `study-a.html` to `study-c.html`, `directions.html` | `concept.md`, `craft.md`, `three.md` |
| 4. Example | `layout.md`, `kit.css` and `kit.html` when the product has an interface, `example.html` and its files, `sheet.html` | `example.md`, `motion.md`, `phones-a11y.md`, `verify.md`, `critique.md`, `seo.md` (to Speed) |
| 5. Port | the page in the project's stack | `port.md`, `seo.md` (the rest) |
| 6. Verify | measured results, parity with the example | nothing new |

1. **Research the product and record the current page:** its real screens, theme and proof, the trade's own things, the bar, the
   brief. Do not stop to ask here: what only the user can answer goes with the identity, unless a missing fact blocks the
   research itself.
2. **Settle the brand identity with the user.** What the brand has fixed stays. The rest is offered on one rendered board:
   reference routes, four or five palettes that already pass their checks, two or three type voices. Ask once.
3. **Read the niche, invent three concepts, and show them.** Each bets on a different reason this buyer would choose the product.
   Build the opening of each in the identity just chosen, its first screen and the one scroll move that makes its case. Show them
   side by side with your recommendation, and ask which to build.
4. **Build the chosen one as a complete example,** words first, checked and reviewed to a score of 9. Present it and ask one
   question: build it into the project as it is, or change something. Another direction is built to the same finish, never patched
   into the first.
5. **Port the example into the project:** the same sections, words, object and motion, in its own stack.
6. **Verify** the ported page (`verify.md`), then its parity with the example (`critique.md`, Loop). It is done when the checks
   pass, not when it renders once.

## Rules that hold on every page

Each rule has one home, which says how:

- Nothing the current page says is lost. Dropping anything is the user's decision (`research.md`, `verify.md`).
- The page looks like the trade it serves, not like its category's websites, right down to the price list, with nothing an
  insider would laugh at (`trade.md`).
- The brand's own colours, logo and type are kept; what does not exist is offered as rendered options, never decided or changed
  in silence (`identity.md`, `palette.md`).
- Three rendered openings, then one finished page, never three half pages (`concept.md`, `example.md`).
- No style or device is banned. Each comes in when this product gives the reason and the page looks better
  with it, shot both ways (`concept.md`).
- The third dimension means something: a flat picture could not say it (`concept.md`).
- The making is where a page loses to the bar, not the idea: the hero object holds when it fills the screen, before any section is
  built (`example.md`, `three.md`).
- Every screen is held to the bar, and shows the product instead of describing it, in a world instead of on a flat ground
  (`craft.md`).
- Every product frame is built from the product's own kit, read from its code, and matches its real screens
  (`craft.md`, `verify.md`).
- The signature interactions are this product's own. One from the history comes back only for a reason this product gives
  (`concept.md`).
- The scene never covers a word or makes one unreadable, at any size (`three.md`).
- Phones and reduced motion get the same story, with no gaps (`phones-a11y.md`).
- Every colour has a role, is measured, and is written once: `palette.css`, which the scene reads too (`palette.md`).
- Measure, then claim (`verify.md`).

## Scripts and templates

| File | What it does |
| --- | --- |
| `scripts/shoot.mjs` | Shots at any width, page position or chapter progress, on contact sheets; the audit, the content inventory, computed styles, rendered colour, the legibility of every line of words, the whole page on one picture, and runs without words, motion or WebGL |
| `scripts/sheet.mjs` | Pictures from different pages on one contact sheet |
| `scripts/perf.mjs` | What the page costs a visitor on a throttled phone and a desktop, and what a visit leaves running in an app |
| `scripts/model.mjs` | With Blender: builds an object or a place from a script, in real matter (`scripts/matter.py`: wood, metal, stone, cloth, brick, wear) and made shapes (`scripts/shape.py`: turned, cut, bent, gears, screws, springs), exports it for the live scene with its surfaces or its light in pictures, shows any part close up, and films it for the scroll (`scripts/model.py` is its half inside Blender) |
| `scripts/tokens.mjs` | The product's theme from its source |
| `scripts/outline.mjs` | A map of a long page or module by line |
| `scripts/content-diff.mjs` | What the old page, or a list of facts, says that the new page does not |
| `scripts/palettes.mjs`, `scripts/contrast.mjs` | Role palettes solved until every contrast pair passes; the contrast table of one |
| `scripts/audit.js` | In-page audit, for `shoot.mjs --audit` or a browser console |
| `scripts/serve.mjs` | Static server |
| `templates/` | `brief.md`, `content.md`, `brand.md`, `state.md`; `type.html` (the type bench), `identity.html` (the board), `example.html` (the unstyled scaffold every study starts from), `directions.html` (the three studies side by side), `sheet.html` (the review sheet) |
| `templates/blocks/` | engine (progress, the one loop), stage (renderer, warm-up, several scenes on one canvas), theme (the scene reads the palette), studio (softbox light), materials, model (a GLB, sized, its parts by name, under live or baked light), shapes (a logo in 3D, boxes, tubes), wire (outlines drawn by progress), type-stage (giant words with objects between the letters), moves (a horizontal track, stacked cards), points (particles), labels, lines (text by line or word), stills, world (a set indoors), outdoors (a sun, crowds, one weather), post (the finish), path-draw (a line through stations), sequence (pre-rendered frames scrubbed by scroll) |

`scripts/check-skill.mjs` is for work on the skill itself.
