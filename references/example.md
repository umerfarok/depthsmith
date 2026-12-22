# The recommended example

Build one page, the direction the user chose, and finish it: every section, word, number and link from `content.md`, at the level
of the bar. A fragment hides the hard part, which is carrying a long, detailed page through one idea, and the user cannot judge a
page they cannot read to the end.

The example is a standalone HTML page in `.depthsmith/`. Because it is complete, the port (`port.md`) is mechanical.

## 1. Write the words first

From `content.md`, the brief and `copy.md`, starting from the hero the chosen study already says:

1. List the new page's sections as the visitor's questions, in order, each with its claim and proof.
2. Give every item in `content.md` a home: a chapter of the story, a dense section, the close or the
   footer. Mark each item with where it went.
3. Add what the old page missed: the brief's truths it never said, and clearer words for what it said
   badly.
4. Count the words. The new page has at least as many as the old one, unless the user agreed to cut.
   Detail is not clutter when it answers a question.

Read the words alone before building anything: the page must sell with the 3D turned off.

## 2. Plan

Write `.depthsmith/layout.md` (`craft.md`, section 4), with the form each section takes from the trade (`trade.md`, section
3), and the system (`craft.md`, section 5; `type.md`).

## 3. Build the product's kit

When the page shows software with screens, build `.depthsmith/kit.css` and `kit.html` before any vignette (`craft.md`, "The
product kit"), and check them against the real screens (`verify.md`, "Product parity") until the two match. Nothing else has a
kit: its photographs, its model, its real output or what the customer receives play that part.

## 4. Hold the first screen to the bar

Copy the chosen study to `.depthsmith/example.html`. Read the table of caps in `critique.md` now: it is what the page will be
judged by. The scaffold's pinned stage with beats is one way to tell a story, there to show the engine's contract. Replace it with
the concept's composition, and replace every part marked CONCEPT.

Keep the example in a few files by job, each small enough to read whole. `example.html` holds the words and the
structure; the story's data lives in `data.js`, beside `kit.css`; move the style into `page.css` and the scene
into `scene.js` once each passes about 300 lines. Each ports to its own place.

**The object comes first.** The idea is what a study shows; the making is where pages lose to the bar. Before any section, bring the
hero object to the point where it fills the screen and holds (`craft.md`, "A thing you want to touch"; `three.md`, "Matter"), and
put its close crops beside the photographs. A page of this kind cannot be better than its object.

Bring the study's first screen up to the bar, and build the first chapter in the same look. Shoot them at 1440 by 900, 1280 by 720
and 375 by 812 with `--sheet`, and give them to a fresh reviewer for the blind test (`critique.md`). If the bar wins every pair,
raise the first screen before going on. This is a checkpoint, never something to show as the deliverable.

## 5. Build the whole page

- The palette, from `palette.css` alone, and the type, with sized fallback fonts (`seo.md`).
- The world, the hero object and the story's chapters (`three.md`, `motion.md`), each chapter showing one
  step of the product working.
- The dense sections, each in the composition `layout.md` gave it, each showing the product with the story's data: plans,
  features and questions are designed, never pasted in as a template.
- The signature interactions, each in the home the concept gave it.
- Proof within the first two screens and before the pricing.
- The close, and the footer as a designed moment with every link from `content.md`.

Append the history line (`concept.md`) as soon as the page is built.

## 6. Check and review

1. Run every check in `verify.md`.
2. Do the detail pass and the removal pass (`craft.md`, section 7), then run `perf.mjs` and `shoot.mjs --legible` again: a late
   detail is what breaks a frame rate or a line of words, and no still shows it.
3. Put the middle of the page to the trade test alone (`trade.md`, section 5).
4. Run the critic loop (`critique.md`) until the page scores 9 and no screen is under 8. Plan for it: the loop is half of the work,
   and the half that shows.

## 7. Present it

Copy `templates/sheet.html` to `.depthsmith/sheet.html` and fill its `EXAMPLE` entry: the first screens before and after beside
the category's (`before/`, `category/`), the example beside the bar at the same scroll positions, the live frames, the palette
with its contrast table, the coverage from `content-diff.mjs`, and the two other directions with a link to each study.

Give the user:

- the sheet's URL, or screenshots;
- the idea in one plain line, and why this concept and not the other two;
- the coverage numbers, and the last score with who gave it;
- one question: build it into the project as it is, or change something (a part, or one of the other
  directions). When the brief does not know where the page will live, ask that too.

Write the decision into `state.md`.
