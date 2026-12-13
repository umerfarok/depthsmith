# The recommended example

Build one page, the recommended concept, and make it finished: every section, every word, every number
and link from `content.md`, in the concept's look, at the level of the bar (`craft.md`), verified on a
desktop and a phone and reviewed until it scores 9. The user judges a finished page far better than three fragments, and a fragment hides the hard
part: carrying a long, detailed page through one idea without losing anything.

The example is a standalone HTML page in `.depthsmith/`, so it is fast to change and to show. Step 4 ports
it into the project's stack; because the example is complete, the port is mechanical.

## 1. Write the words first

From `content.md`, the brief and `copy.md`:

1. List the new page's sections as the visitor's questions, in order, each with its claim and proof.
2. Give every item in `content.md` a home: a chapter of the story, a dense section (features, plans,
   questions), the close or the footer. Mark each item in `content.md` with where it went.
3. Add what the old page missed: the truths from the brief it never said, and the clearer words for the
   things it said badly.
4. Count: the new page has at least as many words as the old one, unless the user agreed to cut. Detail is
   not clutter when it answers a question; clutter is detail with no question.

The page must sell with the 3D turned off. Read the words alone before building anything.

Then plan the layout in `.depthsmith/layout.md`, one line per section: its composition pattern, its
ground, its product vignette (which real screen, which state change) and its one motion (`craft.md`,
sections 3, 5 and 6). Check the variety rules there before writing any CSS: no pattern twice in a row, a
change of ground every three sections, density that alternates.

## 2. Build it

1. Copy `templates/blocks/` to `.depthsmith/blocks/` and `templates/example.html` to
   `.depthsmith/example.html`. The scaffold is grey and unstyled on purpose: it holds the scroll engine, a
   stage, one chapter and empty content sections, never a look.
2. Replace every part marked CONCEPT:
   - the palette roles and the type voice (`palette.md`), with sized fallback fonts (`seo.md`), and the
     type devices: two-level headlines, small type with a job, one signature (`craft.md`, section 6);
   - the composition, the hero object, its world and its motion (`three.md`: set, light, finish), and the
     story's chapters (`motion.md`), each showing one step of the product working and changing what the
     object shows;
   - the product vignettes, built once as components from the product's real screens with the story's
     data (`craft.md`, section 3);
   - the dense sections in the concept's own language, each in the composition `layout.md` gave it, each
     with its vignette: plans, feature lists and questions are designed, not pasted in as a template; the
     continuity device keeps going through them quietly;
   - proof within the first two screens and before the pricing (`craft.md`, section 7);
   - the close, where the device arrives, and the footer as a designed moment with every link from
     `content.md`.
3. Keep the engine's contract: progress is a pure function of scroll, reduced motion shows each chapter at
   rest with nothing pinned, the canvas is `aria-hidden`, every word is real HTML.

A finished example is usually 1,500 to 3,000 lines. Most of the time goes into the vignettes, into fitting
the composition to a desktop and a phone, and into the dense sections, not into the object. Our own
studies in `examples/` show the mechanics, not the level: the level is the bar.

## 3. Look, measure and fix

Serve it and walk it:

```bash
node <skill>/scripts/serve.mjs .depthsmith --port 4477
node <skill>/scripts/shoot.mjs http://127.0.0.1:4477/example.html --widths 1440,375 --at 0,0.1,0.2,0.3,0.4,0.5,0.6,0.7,0.8,0.9,1 --audit --content --out .depthsmith/after
node <skill>/scripts/shoot.mjs http://127.0.0.1:4477/example.html --widths 375 --height 667 --at 0,#chapter:0.5
node <skill>/scripts/shoot.mjs http://127.0.0.1:4477/example.html --widths 1280 --height 720 --at #chapter:0.05,#chapter:0.3,#chapter:0.5,#chapter:0.7,#chapter:0.95
node <skill>/scripts/shoot.mjs http://127.0.0.1:4477/example.html --widths 1440,375 --reduced-motion --at 0,0.5,1
node <skill>/scripts/content-diff.mjs .depthsmith/before/content-w1440.json .depthsmith/after/content-w1440.json
```

`#chapter:0.5` is halfway through the pinned section with id `chapter`. In PowerShell, quote any argument
with a `#` in it (`--at '0,#chapter:0.5'`): an unquoted `#` starts a comment.

Run every check in `verify.md`. The content diff must report every price, count and link kept; each
heading or text block it lists as unmatched is either carried over or confirmed as dropped by the user.
Then do the detail pass (`craft.md`, section 8) with the bar shots beside yours, and run the critic loop
(`critique.md`) on the example until it scores 9 or more.

## 4. Present it

Copy `templates/sheet.html` to `.depthsmith/sheet.html` and fill its `EXAMPLE` entry. It shows:

- the first screen before and after, and the category sites' first screens, at 200px (the thumbnail test);
- the example beside the bar at the same scroll positions;
- the example live in a desktop frame and a phone frame, each scrollable;
- the palette with its contrast table;
- the content coverage from `content-diff.mjs`;
- the two other concepts, one line each.

Give the user the sheet URL (or screenshots), the idea in one plain line, why this concept over the other
two, the coverage numbers, and one question: build it into the project as it is, or change something
(a part, the palette, or one of the other directions). Write the decision into `.depthsmith/concepts.md`.

If the user asks for another direction, build that one to the same finish; do not patch the first into it.
