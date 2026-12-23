# The whole page

Build the opening the user has seen into the finished page: every section, number and link from `content.md`, at the level of the bar. A
fragment hides the hard part, which is carrying a detailed page through one idea.

Where the page lives is settled (SKILL.md, Conventions). In the project's own stack, `port.md` says how the engine and the scene are
mounted and taken down. As a standalone `.depthsmith/example.html`, it is ported later, and because it is complete, that is mechanical.

## 1. Write the words first

**Start from an empty page.** The old one is content, and nothing else: its sections, their order and its components stay behind.
Going over what is there, with another hero, other colours and one more animation, gives the old page in a new coat, however often
it is done.

From `content.md`, the brief and `copy.md`, into `.depthsmith/words.md`, starting from the hero the opening already says:

1. List the new page's sections as the visitor's questions, in order, each with its claim and proof.
2. Give every item in `content.md` a home: a chapter of the story, a dense section, the close or the
   footer. Mark each item in `content.md` with where it went. A list of facts stays as it is, since `content-diff.mjs` reads it: write
   the homes of its lines under the storyboard.
3. Add what the old page missed: the brief's truths it never said, and clearer words for what it said
   badly.
4. Decide what is on show and what is a tap away. The first reading is short: one line of claim, one of proof. The rest of an old
   section goes into an accordion, a tab or the page that owns it, where every word is still in the HTML.
5. Join sections that answer the same question. About ten are enough for most pages.

Read the words alone before building anything: the page must sell with the 3D turned off.

## 2. Plan

Write `.depthsmith/layout.md` (`craft.md`, section 4): the storyboard, then the form each section takes from the trade (`trade.md`,
section 3). An insider reads it in words (`trade.md`, section 5). The system goes into the page's own stylesheet, as custom properties
(`craft.md`, section 5; `type.md`).

## 3. Build the product's kit

When the page shows software with screens, build `.depthsmith/kit.css` and `kit.html` before any vignette (`craft.md`, "The
product kit"), and check them against the real screens (`verify.md`, "Product parity") until the two match. Nothing else has a
kit: its photographs, its model, its real output or what the customer receives play that part.

## 4. Hold the first screen to the bar

Read "What holds a page back" in `critique.md` now: it is what the page will be judged by. A standalone page starts from
`templates/example.html`, copied for the opening. The scaffold's pinned stage with beats is one way to tell a story, there to show the engine's contract. Replace it with
the concept's composition, and replace every part marked CONCEPT.

Keep the example in a few files by job, each small enough to read whole. `example.html` holds the words and the
structure; the story's data lives in `data.js`, beside `kit.css`; move the style into `page.css` and the scene
into `scene.js` once each passes about 300 lines. Each ports to its own place.

**The object comes first.** The idea is what an opening shows; the making is where pages lose to the bar. Before any section, bring the
hero object to the point where it fills the screen and holds (`craft.md`, "A thing you want to touch"; `three.md`, "Matter"), and
put its close crops beside the photographs. A page of this kind cannot be better than its object.

Build the first chapter in the look of the opening, and take in what the first look and the user said. Shoot both at 1440 by 900, 1280 by
720 and 375 by 812 with `--sheet`, and lay them beside the bar. Go on when they hold.

## 5. The page in grey

Before the pictures are made, stand the whole page up below the opening, from the first screen to the footer. It takes about a
quarter of an hour, it is the page itself and not a sketch beside it, and every grey box is replaced where it stands:

- every section at its height, in its composition and on its ground, with its real words;
- a flat grey box for every picture, vignette and scene that is still to come, with a few words in it: what it will show;
- the thread as the simplest thing that can be told apart (its outline, its real label, a disc in its colour), and every move of
  it: it comes in, changes, and passes from each part into the next as the storyboard says. Whatever holds it wears `data-thread`.

```bash
node <skill>/scripts/shoot.mjs <address> --widths 1440 --walk --at joins --out .depthsmith/shots/grey
node <skill>/scripts/look.mjs <address> --retell
```

Look at the joins yourself first: each row is one passage, and one that is a cut is planned again now, while it costs a minute. The
walk calls a grey box no picture, and is right: read what it says of the thread.
Then send the letter. When the reader cannot tell the story, or says where it breaks, the plan is changed, and not the pictures.
Aim for "Story: whole"; `done.mjs --step 4` takes no story that
breaks in the first six tenths of the page.

## 6. Build the whole page

- The palette, from `palette.css` alone, and the type, with sized fallback fonts (`seo.md`).
- The world, the hero object and the story's chapters (`three.md`, `motion.md`), each chapter showing one
  step of the product working. The thread takes its real form everywhere, down to the prices, the questions and the close.
- The dense sections, each in the composition `layout.md` gave it, each showing the product with the story's data: plans,
  features and questions are designed, never pasted in as a template.
- The signature interactions, each in the home the concept gave it.
- Proof within the first two screens and before the pricing.
- The close, and the footer as a designed moment with every link from `content.md`.

Append the history line (`concept.md`) as soon as the page is built.

## 7. Check and review

`verify.md`, then the review (`critique.md`), which also says when to stop. `done.mjs` says what is still owed. A late detail is
what breaks a frame rate or a line of words, and no still shows it: `perf.mjs` and `shoot.mjs --legible` run again after the last
change.

## 8. Present it

Copy `templates/sheet.html` to `.depthsmith/sheet.html` and fill its `EXAMPLE` entry: the first screens before and after beside
the category's (`before/`, `category/`), the example beside the bar at the same scroll positions, the live frames, the palette
with its contrast table, the coverage from `content-diff.mjs`, and the two other concepts in one line each.

Give the user:

- the sheet's URL, or screenshots;
- the idea in one plain line;
- the coverage numbers, the score with who gave it, what only they can improve (the *ask* lines of `fixes.md`), and the last lines of
  `done.mjs` as it printed them, its waivers included;
- one question: is it ready to go in as it is, or what should change?

Write the decision into `state.md`.
