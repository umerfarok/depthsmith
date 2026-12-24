---
name: depthsmith
description: >-
  Turns a project into an original landing page with 3D and scroll animation, held to the level of the best sites in
  its field. Give it only the project: it works out what the product is and who buys it, keeps the brand that exists
  or offers rendered palettes and type to choose from, asks once for what only the owner knows, shows the opening
  before the rest is built, carries one thing through the whole page, uses photographs for living things and 3D for
  made ones, keeps everything the current page says, builds in the project's own stack with SEO, and checks it in a
  real browser with an independent review.
  Use it for a landing page, homepage or redesign that should look premium, immersive or award-level, a brand
  identity for a site, a scroll story, or a three.js or WebGL page.
---

# depthsmith

Agent-built 3D landing pages fail in eight ways. Every step below exists to stop one of them:

- an object that means nothing (a glossy blob, an orb) and could sell anything;
- a living thing made by a script: an animal, a face or a hand that looks like an alien, however long it is polished;
- a redesign that loses the old page's plans, numbers, questions and links;
- a page with everything at the same volume: every screen so full that nothing on it is seen, or section after section of cards;
- devices carried from one project to the next, so different products get the same page;
- a first screen that belongs to the product, and under it the same sections every website has: the opening's thing is gone after two
  screens, and nothing goes through the page;
- a run that skips its steps and calls the page finished because its tests pass;
- hours of work on colours or a picture the user was never shown.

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
- **The page** is built where it will live. When the project runs on this machine, that is its own stack from the opening on, on a
  branch or in a copy, never over somebody's uncommitted work (`port.md`). Only when there is no project, or it cannot run here, is it
  `.depthsmith/example.html`, to be ported later. The guides say "the example" for both; in a command, put the page's own address.
- **Finished is what `scripts/done.mjs` says is finished.** It reads the run's files, the readers' answers and the receipts of the
  checks. Run it at the end of every step (`--step 3`) and do what it says is owed; its last lines go into the report to the user
  as they are. What does not apply here is waived in writing, never in silence: a line `- <key>: <why>` in
  `.depthsmith/waived.md`, with the key it prints in brackets.
- Asked to improve a page, or to make it premium: the run starts at step 1 all the same, and the old page is content, not layout.
  One more pass over its sections is not this skill. Asked again: `critique.md`, "When the user says it is not good enough".
- A run stops for the user twice: at the opening and at the finished page. A brand that has not settled its look adds one stop
  before them, the identity. Ask everything in one message, with what you recommend and why. "Go", a request to go straight
  through, or nobody there to answer takes your recommendation; still send the opening, go on, and take the answer in when it comes.
- "An independent reviewer" is a subagent, another session, or at least a fresh context that has not seen
  your reasoning. With none, see the end of `critique.md`, The review. Its answers are saved word for word in `.depthsmith/readers/`.
- In PowerShell, quote any argument with a `#` in it (`--ink "#14231b"`, `--at '0,#chapter:0.5'`). An
  unquoted `#` starts a comment and silently drops the rest of the command.

## Spend time and tokens on the page

- Start what does not depend on something else at the same time: the bar's sites, the page's inventory and the theme report
  are separate commands, three shoots at most together. `perf.mjs` runs alone.
- Settle the cheap things first. A colour changed on the identity board costs a minute; on a finished page, a day.
- Never sit and wait. Long renders wait for each other by themselves: start them in the background and write the next section. Collect the changes to a scene and
  render them together, and keep films as drafts until the last review (`three.md`, "A film").
- Look at the clock at the end of every step, and write the time into `state.md`. Aim to show the opening within the first hour and
  the finished page within three. A step that runs over is cut to what matters, not continued.
- Read each reference once, when its step starts (the table below). A section whose heading is not about this product can wait
  until it is.
- In `examples/`, read only a block's test bench (`blocks.html`, `world.html`, `moves.html`, `layers.html`, `outdoors.html`,
  `surfaces.html`, `model.html`, `matter.html`, `light.html`, `print.html`), when you are about to use that block, and `history.md`. The folders are samples for
  people; they show neither the level nor devices to reuse.
- Keep `state.md` current: the step, the last review, the user's decisions, what comes next. Update it at the end of every
  step. A new session reads it first and goes on from there.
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
| 2. Identity | `palette.css` and `brand.md`; before them `palettes.json` and `identity.html`, when something is open | `identity.md`, `palette.md`, `type.md` |
| 3. Opening | `concepts.md` (the niche and three concepts in words, ranked by a reader), and the first screen of one, built | `concept.md`, `craft.md`, `three.md`, `critique.md` (The first look) |
| 4. Page | `words.md`, `layout.md` (the storyboard), the page in grey, `kit.css` and `kit.html` when the product has an interface, the whole page | `example.md`, `port.md`, `motion.md`, `phones-a11y.md`, `seo.md` |
| 5. Review | the checks' results, `fixes.md`, `sheet.html` | `verify.md`, `critique.md` |
| 6. Port | only from an `example.html`: the page in the project's stack | `port.md` |

1. **Research the product and record the current page:** its real screens, theme, pictures and proof, the trade's own things, the bar,
   the brief. Do not stop to ask here: what only the user can answer goes with the first stop, unless a missing fact blocks the
   research itself.
2. **Settle the identity.** What the brand has fixed stays, and needs no question. Only what is open is offered, on one rendered board,
   and asked once.
3. **Design one opening.** Invent three concepts in a few lines each, each with the one thing that goes through its whole page.
   Have them ranked by a reader who did not invent them, and build the first screen of the winner and the one scroll move that
   makes its case. A stranger looks at it before anything is built on it. Then show the user, and ask one question: go on with
   this, or change something.
4. **Build the whole page** from it: the words, the storyboard, then the page in grey from top to bottom, retold by a reader. When
   the story holds, make the pictures, one thing on every screen.
5. **Check it, have it reviewed, and fix everything found.** What was made anew is looked at once more. Show it with its score, and
   with what only the user can improve. Another round is the user's decision.
6. **Port,** when the page was built outside the project: once, after the review.

## Rules that hold on every page

Each rule has one home, which says how:

- Nothing the current page says is lost, its pictures included. Dropping anything is the user's decision (`research.md`, `verify.md`).
- Living things are photographed, never modelled. 3D is for made things (`three.md`, "Where the object comes from").
- One thing goes through the whole page, and nearly every part of it changes that thing, the prices and the close too (`concept.md`,
  "The thread").
- One thing on every screen, and room around it. Detail is there for whoever opens it (`craft.md`, section 1).
- What looks fake after one repair is replaced, not polished (`critique.md`).
- The page looks like the trade it serves, not like its category's websites, right down to the price list, with nothing an
  insider would laugh at (`trade.md`).
- The brand's own colours, logo and type are kept; what does not exist is offered as rendered options, never decided or changed
  in silence (`identity.md`, `palette.md`).
- One opening, shown early, then one finished page (`concept.md`, `example.md`).
- No style or device is banned. Each comes in when this product gives the reason and the page looks better
  with it, shot both ways (`concept.md`).
- The third dimension means something: a flat picture could not say it (`concept.md`).
- The making is where a page loses to the bar, not the idea: the hero object holds when it fills the screen, before any section is
  built (`example.md`, `three.md`).
- Every screen is held to the bar, and shows the product instead of describing it (`craft.md`).
- Every product frame is built from the product's own kit, read from its code, and matches its real screens
  (`craft.md`, `verify.md`).
- The signature interactions are this product's own. One from the history comes back only for a reason this product gives
  (`concept.md`).
- The scene never covers a word or makes one unreadable, at any size (`three.md`).
- Phones and reduced motion get the same story, with no gaps (`phones-a11y.md`).
- Every colour has a role, is measured, and is written once: `palette.css`, which the scene reads too (`palette.md`).
- Measure, then claim (`verify.md`). Tests say that a page works; only a stranger says that it is good (`critique.md`).

## Scripts and templates

| File | What it does |
| --- | --- |
| `scripts/shoot.mjs` | Shots at any width, page position or chapter progress, on contact sheets; the audit, the content inventory, computed styles, rendered colour, the legibility of every line of words, the whole page on one picture, and runs without words, motion or WebGL |
| `scripts/sheet.mjs` | Pictures from different pages on one contact sheet |
| `scripts/look.mjs` | The review in one command: the page in numbered pictures, every passage between its parts, pairs beside the screens of the best pages that do the same job, and the letters to two readers who have never seen it |
| `scripts/done.mjs` | What the run has done and what it still owes, step by step: the one that says whether the page is finished |
| `scripts/perf.mjs` | What the page costs a visitor on a throttled phone and a desktop, and what a visit leaves running in an app |
| `scripts/model.mjs` | With Blender: builds an object or a place from a script, in real matter (`scripts/matter.py`: wood, metal, stone, cloth, brick, wear) and made shapes (`scripts/shape.py`: turned, cut, bent, gears, screws, springs, cloth that falls), exports it for the live scene with its surfaces or its light in pictures, shows any part close up, and films it for the scroll (`scripts/model.py` is its half inside Blender) |
| `scripts/tokens.mjs` | The product's theme from its source |
| `scripts/outline.mjs` | A map of a long page or module by line |
| `scripts/content-diff.mjs` | What the old page, or a list of facts, says that the new page does not, or says with another number, another owner or the opposite meaning |
| `scripts/palettes.mjs`, `scripts/contrast.mjs` | Role palettes solved until every contrast pair passes; the contrast table of one |
| `scripts/audit.js` | In-page audit, for `shoot.mjs --audit` or a browser console |
| `scripts/serve.mjs` | Static server |
| `templates/` | `brief.md`, `content.md`, `brand.md`, `state.md`, `layout.md` (the storyboard), `choose.md`, `retell.md`, `reader.md` and `insider.md` (the letters that rank the concepts, try the story, and ask an outside reader and one of the trade); `type.html` (the type bench), `identity.html` (the board), `example.html` (the unstyled scaffold of a standalone page), `sheet.html` (the review sheet) |
| `templates/blocks/` | engine (progress, the one loop), stage (renderer, warm-up, several scenes on one canvas), theme (the scene reads the palette), studio (softbox light), materials, model (a GLB, sized, its parts by name, under live or baked light), shapes (a logo in 3D, boxes, tubes), wire (outlines drawn by progress), type-stage (giant words with objects between the letters), moves (a horizontal track, stacked cards), points (particles), labels, lines (text by line or word), stills, world (a set indoors), outdoors (a sun, crowds, one weather), post (the finish), path-draw (a line through stations), sequence (pre-rendered frames scrubbed by scroll), print (the page prints on a filmed thing: a label that fills in, a real screen on a filmed phone) |

`scripts/check-skill.mjs` is for work on the skill itself.
