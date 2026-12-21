# The recommended example

Build one page, the direction the user chose (`concept.md`, Directions), and finish it:

- every section, word, number and link from `content.md`;
- in the concept's look, at the level of the bar;
- verified on a desktop and a phone;
- reviewed until it scores 9.

A fragment hides the hard part, which is carrying a long, detailed page through one idea without losing
anything. The user cannot judge a page they cannot read to the end.

The example is a standalone HTML page in `.depthsmith/`, quick to change and to show. Because it is
complete, the port (`port.md`) is mechanical.

## 1. Write the words first

From `content.md`, the brief and `copy.md`, starting from the hero the chosen study already says:

1. List the new page's sections as the visitor's questions, in order, each with its claim and proof.
2. Give every item in `content.md` a home: a chapter of the story, a dense section, the close or the
   footer. Mark each item in `content.md` with where it went.
3. Add what the old page missed: the brief's truths it never said, and clearer words for what it said
   badly.
4. Count the words. The new page has at least as many as the old one, unless the user agreed to cut.
   Detail is not clutter when it answers a question.

The page must sell with the 3D turned off. Read the words alone before building anything.

## 2. Plan

Write `.depthsmith/layout.md` (`craft.md`, section 4), with the form each section takes from the trade (`trade.md`, section
3), and the system (`craft.md`, section 5; `type.md`).

## 3. Build the product's kit

When the page shows software, build its kit before any vignette: `.depthsmith/kit.css` and `kit.html`, from the
theme report and each component's source (`craft.md`, "The product kit"). Check it against the real screens
(`verify.md`, "Product parity") until the two match. Every vignette, and every product part the scene shows, is
then built from it. A physical product or a service has no kit: its photographs, its model, or what the customer
receives play that part (`craft.md`, section 2).

## 4. Hold the first screen to the bar

Copy the chosen study to `.depthsmith/example.html`; the blocks are already in `.depthsmith/blocks/`. Read the table of
caps in `critique.md` now: it is what the page will be judged by. A study grown from the scaffold is grey under its first
screen on purpose: an engine, a stage, one chapter and empty sections. Its
pinned stage with beats is one way to tell a story, there to show the engine's contract. Replace it with the
concept's composition: a horizontal track, a camera journey, stacked cards, a stage that changes in place, or
no pin at all.

Keep the example in a few files by job, each small enough to read whole. `example.html` holds the words and the
structure; the story's data lives in `data.js`, beside `kit.css`; move the style into `page.css` and the scene
into `scene.js` once each passes about 300 lines. Head each group of rules and each part of a script with a
one-line comment, so `scripts/outline.mjs` names it. Small files are cheap to read and change, and each ports to
its own place (`port.md`).

Bring the study's first screen up to the bar, and build the first chapter in the same look: the palette, type,
world and hero object. Shoot them at 1440 by 900, 1280 by 720 and 375 by 812 with `--sheet`, and give them to
a fresh reviewer for the blind test (`critique.md`). If the bar wins every pair, raise the first screen before
going on. This is a checkpoint inside the one example, never something to show as the deliverable.

## 5. Build the whole page

The page has all of these; in a study grown from the scaffold, they are the parts marked CONCEPT:

- the palette, from `palette.css` alone (`palette.md`), and the type, with sized fallback fonts (`seo.md`);
- the world, the hero object and the story's chapters (`three.md`, `motion.md`), each chapter showing one
  step of the product working and changing what the object shows;
- the product shown in every dense section, built from the kit with the story's data (`craft.md`, section 2);
- the dense sections, each in the composition `layout.md` gave it: plans, features and questions are
  designed, never pasted in as a template;
- the signature interactions, each in the home the concept gave it (`concept.md`);
- proof within the first two screens and before the pricing (`craft.md`, section 6);
- the close, and the footer as a designed moment with every link from `content.md`.

Keep the engine's contract: progress is a pure function of scroll, reduced motion shows each chapter at
rest with nothing pinned, the canvas is `aria-hidden`, and every word is real HTML.

Append the history line (`concept.md`) as soon as the page is built, and update `state.md`.

## 6. Check and review

1. Run every check in `verify.md`.
2. Do the detail pass and the removal pass (`craft.md`, section 7), then run `perf.mjs` and `shoot.mjs --legible` again: a late
   detail is what breaks a frame rate or a line of words, and no still shows it.
3. Put the middle of the page to the trade test alone (`trade.md`, section 5): the first screen carries a weak middle past
   everyone but the visitor.
4. Run the critic loop (`critique.md`) until the page scores 9 or more.

## 7. Present it

Copy `templates/sheet.html` to `.depthsmith/sheet.html` and fill its `EXAMPLE` entry. It shows:

- the first screen before and after, and the category sites' first screens, at 200px (the thumbnail
  test);
- the example beside the bar at the same scroll positions;
- the example live in a desktop frame and a phone frame, each scrollable;
- the identity the user chose, and the palette with its contrast table;
- the content coverage from `content-diff.mjs`;
- the two other directions, one line each, with a link to each one's study.

Give the user:

- the sheet's URL, or screenshots;
- the idea in one plain line;
- why this concept and not the other two;
- the coverage numbers;
- one question: build it into the project as it is, or change something (a part, or one of the other
  directions).

Write the decision into `state.md`, and nowhere else.
