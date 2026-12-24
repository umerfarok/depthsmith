# depthsmith

**An agent skill that settles your brand identity and builds an original 3D landing page with scroll animation in it.**
It works with Claude Code, Codex and any agent that reads the open Agent Skills format (`SKILL.md`), and builds with
three.js and, where it is installed, Blender.

Most 3D landing pages an agent builds look the same: a glossy blob in a gradient, some particles, a headline
beside it. Most redesigns also lose things: the old page's plans, numbers, questions and links disappear
behind a beautiful hero. depthsmith starts from your product instead. It researches what your product really
does and who buys it, records everything your current page says, and settles the brand with you: it keeps the
colours, logo and type you have, and offers finished palettes, reference sites and type voices for what you do not.
Then it invents a concept from your trade, builds its first screen, and shows you that before anything else. From there it grows into a
complete page in your own stack: fast, search-friendly, with every claim, number and link you had.

It uses each tool for what it does well: photographs for animals, people and food, 3D for made things. It has no house style. A
rota app for cafés, a knife sharpener, two audiologists with a van and a maker of weighbridge software get four pages that could not be
swapped, because each is made of its own trade's things.

## Four products, four pages

All four businesses are fictional. An agent got each project and this skill, and the faults it met were then fixed in the skill.

**Splitshift**, staff rotas for cafés and restaurants. It came as a React app with a logo, two colours and a plain landing page. What an owner
fears on Sunday night is the gap in the week, so the week is the peg rail by the back door: an apron for every shift, 28 of them, and
Saturday's peg is bare. Scrolling walks along the rail until somebody takes the shift. Then take an apron down and watch the wage bill
fall, or move Joe's Sunday start and see the light on the wall move with the hour. Built in Blender, filmed for the scroll, with no photograph and
no 3D library on the page.
([concepts](examples/splitshift/concepts.md), [trade notes](examples/splitshift/trade.md), [page](examples/splitshift/sample.html),
[source](examples/splitshift/source), [Blender script](examples/splitshift/model/rail.py), [the whole page as a video](https://cdn.jsdelivr.net/gh/umerfarok/depthsmith@main/docs/splitshift.mp4))

[![Splitshift sample: scrolling along a peg rail of aprons, one for each shift of a café's week, to the one bare peg on Saturday](docs/splitshift.webp)](https://cdn.jsdelivr.net/gh/umerfarok/depthsmith@main/docs/splitshift.mp4)

The next three each began as a one-page README: no logo, no photographs, no page (Tare also had two product screens). Every object in them is
drawn in code.

**Hark**, hearing tests at your kitchen table. A hearing chart is ruled in squares, and so is a checked tablecloth. The page
rises from a chair to look straight down, and the breakfast things turn out to lie on the chart where their sounds lie: the
kettle low and loud, the sparrow high and soft. The test draws its line, and what lies beyond it goes quiet. Press the egg
timer to hear it, then hear it as she would. Type a sentence and see which of its letters are lost.
([concepts](examples/hark/concepts.md), [trade notes](examples/hark/trade.md), [page](examples/hark/sample.html))

![Hark sample: a checked tablecloth that is a hearing chart, with a kettle, letter biscuits and headphones on it](docs/hark.jpg)

**Tare**, weighbridge software for quarries. The page is a weigh ticket, and the sum on it is done with lorries: the full one,
less the empty one, leaves the stone. Then eleven lorries queue at two bridges against one clock, a driver tips off the
overload while the axle weights follow, and a day's tickets make a bar code.
([concepts](examples/tare/concepts.md), [trade notes](examples/tare/trade.md), [page](examples/tare/sample.html))

![Tare sample: a yellow weigh ticket with lorries seen from above as the rows of a subtraction](docs/tare.jpg)

**Burr**, overnight knife sharpening. The promise nobody else makes is that every knife must cut a sheet of newspaper with no
push, so the page is that newspaper: scrolling draws the knife through it, and the night shows behind the cut. The visitor
runs the test, lays knives on the price, and cuts out the booking slip.
([concepts](examples/burr/concepts.md), [page](examples/burr/sample.html))

![Burr sample: a pink newspaper page cut open by a knife, a doorstep at night, a sharpening bench and the paper test](docs/burr.jpg)

With Blender on the machine, the thing you sell is built to its real measurements in real matter, then stands live on the page or is
filmed for the scroll. Each of these is one script of under sixty lines: [a bottle of walnut oil](examples/glass/bottle.py),
[a coffee pot](examples/model/pot.py) that opens, and [a room](examples/light/loft.py) that goes from noon to night.

![A square glass bottle of walnut oil with a cork and a printed label, an aluminium stovetop coffee pot, and a room with sunlight across its wall](docs/matter.jpg)

What the three pages drawn in code cost, on a first visit with nothing cached: the words show first and never wait for the scene. The scene follows
once its 28 to 44 shaders are compiled: in the last measurements of two of them that took 1.6 to 3.3 seconds on a desktop, where
the skill's own budget is three. It takes longer on a computer whose graphics chip is busy, and on a slow phone. After that they
scroll at 60 frames a second, unless the computer is busy with something else. Their heaviest frames draw 96,000 to 113,000 triangles.

To run a sample locally: `node scripts/serve.mjs . --port 4477`, then open
`http://127.0.0.1:4477/examples/splitshift/sample.html` (or `hark`, `tare`, `burr`).

## How it works

1. **Research.** It reads your code, docs and live site, including the colours, type and components your
   product's own screens use, and writes a brief: the one thing your product does, 8 to 12 truths with proof, your process
   steps, your numbers, and your positioning against the alternatives. If you have a page, it records everything on it. That
   is the floor for the new one. It notes your category's clichés, then opens the trade itself: its tools, papers, charts, signs
   and words. Then it sets the bar:
   it screenshots the best pages in and around your field (your references first) and writes down what makes each screen of
   theirs finished.
2. **One brand board, one answer.** It checks what your brand already has. What is fixed stays. For the rest it puts one
   page in front of you: three routes made of real reference sites, four or five palettes (your own colour in different
   jobs, and two or three taken from your product's world), two or three type voices, and a drawn mark if you have none. Every palette is shown on your real
   headline with your logo in 3D, and already passes its contrast checks. In the same message it asks the few facts
   only you know. You answer with one line, such as "route A, palette 4, type 1", or just "go".
3. **One opening, shown early.** It reads your niche first: who buys, what they doubt, what convinces them, their market and their
   phones. It writes three concepts, each led by one of the trade's own things at work, each with one thing that goes through the
   whole page. A reader who did not invent them ranks them, and the first screen of the winner is built, with its one big scroll
   move. A concept whose main picture cannot be made to look real is out. A reader who knows nothing about you then says what looks
   fake or cheap, and that is repaired or replaced. You see it within about the first hour, and say go, or what to change.
4. **The whole page.** First a storyboard: what comes into each part of the page, what happens to it, and what it goes on as. Then
   the page in grey, from top to bottom, and somebody who has never seen it retells the story from the pictures. Only when it holds
   are the pictures made. The page grows from that opening, in your own stack (React, Next.js, Vue, Svelte, Astro or plain HTML),
   on a branch of its own. One thing on every screen, with room around it, and the detail a tap away. Your real product is shown
   working, built from a kit of its own components and checked against its real screens.
5. **Checked, reviewed, fixed.** It checks the page in a real browser: nothing lost, frame rate, phones at 375px, reduced motion,
   contrast, 44px touch targets, WCAG 2.2 AA, load and scroll cost on a throttled phone, the page without WebGL, and SEO. Then two
   readers who have never seen it look at the pictures alone: one beside the best sites, one with your trade's eyes. They tell its
   story, and say where it breaks. All they find goes on one list, and each line is cut, replaced, repaired, or asked of you. You
   get the page with its score, and another round only if you want one. Whether it is finished is not the agent's word: a
   script lists what a run has done and what it still owes, and you can run it yourself in your project's folder:
   `node "$HOME/.claude/skills/depthsmith/scripts/done.mjs"`.

## Install

### Claude Code

Personal (all projects):

```powershell
git clone https://github.com/umerfarok/depthsmith "$HOME\.claude\skills\depthsmith"
```

```bash
git clone https://github.com/umerfarok/depthsmith ~/.claude/skills/depthsmith
```

Or for one project only, clone it into `.claude/skills/depthsmith` in that project.

### Codex

Personal:

```powershell
git clone https://github.com/umerfarok/depthsmith "$HOME\.agents\skills\depthsmith"
```

```bash
git clone https://github.com/umerfarok/depthsmith ~/.agents/skills/depthsmith
```

Or for one repository only, clone it into `.agents/skills/depthsmith` in that repository.

### Other agents

If your agent reads the Agent Skills format, clone the repo into its skills folder. If it does not, clone it
anywhere and tell the agent: "Follow `<path>/depthsmith/SKILL.md`". `AGENTS.md` points there too.

## Use it

Ask in plain words, from inside your product's project:

- "Use depthsmith on this project." That is enough: it works out the rest and asks once.
- "Make a 3D landing page for this product."
- "Redesign our homepage with scroll animation and depth."
- "Build a three.js hero and a scroll story for our pricing launch."

It stops twice, at the opening and at the finished page, and once before them when your brand has no settled look. Say "go straight
through" and it takes its own recommendation at each.

**What helps most:** your own photographs of what you sell, and of the people, animals or places in it. Nothing it makes comes close.

## What is inside

| Path | What it holds |
| --- | --- |
| `SKILL.md` | The run, what to read at each step, and the rules that hold on every page |
| `references/` | Guides: research, brand identity, concepts, craft (the bar a page is held to), copy and marketing, the page, building it in your stack, motion, three.js, palette, phones and accessibility, SEO, verification, critique |
| `templates/example.html` | An unstyled example scaffold: a scroll engine, a three.js stage, one chapter and empty content sections, with no look |
| `templates/content.md` | The inventory of your current page, and where each item goes on the new one |
| `templates/state.md` | The run's memory: the step, the last review, the open fixes and your decisions, so a new session starts where the last one stopped |
| `templates/reader.md` | The letter to an outside reader: what to look at, what to answer, and nothing about what you hoped for |
| `templates/insider.md` | The letter to somebody who has done your trade for ten years: what is wrong in the work, the tools, the figures and the words |
| `templates/identity.html` | The brand board: reference routes, palettes with your logo in 3D, type voices, a mark where you have none, and the one-line answer |
| `templates/brand.md` | The identity you chose, and what each part of it is for |
| `templates/type.html` | The type bench: your real headline in every face on the shortlist, on your ground, before one is chosen |
| `templates/sheet.html` | The review sheet: the finished page live at desktop and phone width, before and after, beside the best, what was kept, the colours, and the other two ideas |
| `templates/blocks/` | Small ES modules: scroll engine, stage (several scenes on one canvas, ready before the first frame), the page's palette for the scene, studio light, materials that look handled (wood grain, brushed steel, poured enamel, no picture files), real models by name and size, your SVG logo as a bevelled solid, outlines drawn by scroll, giant words with objects between their letters, a horizontal track and stacked cards, drawn paths, particle morphs, labels pinned to 3D points, stills for phones, sets indoors and out, the finish (grain, vignette, bloom), text that arrives by line or word, pre-rendered frame sequences for a photoreal product, and words the page prints live on a filmed thing: a label that fills in, your real screen on a filmed phone |
| `scripts/serve.mjs` | A zero-dependency static server for the example |
| `scripts/shoot.mjs` | Headless screenshots at any width, page position or chapter progress, on contact sheets, plus the whole page on one picture, the contrast of every line of words against what is really behind it, the audit report, the content inventory, element clips and computed styles for checking product screens against the real ones, and runs without words, motion or WebGL. It also shoots other people's sites |
| `scripts/sheet.mjs` | Pictures from different pages on one contact sheet, to compare them in one look |
| `scripts/look.mjs` | The review in one command: the page in numbered pictures, every passage between its parts, pairs beside the screens of the best pages that do the same job, and the letters to two readers who have never seen it |
| `scripts/done.mjs` | What a run has done and what it still owes. Run it in your project to see whether the agent followed the steps |
| `scripts/perf.mjs` | A true first visit on a throttled phone and a desktop: load, scroll frames, draw calls, how fast controls answer, redraws at rest, memory leaks and what a visit leaves running in an app, each against a budget |
| `scripts/model.mjs` | With Blender on the machine: builds an object or a whole place from a script in real matter (wood, metal, stone, cloth, brick, glass and what is in it, print, wear), exports it for the live page, bakes the light of a place into one picture, hollows, bends and gears its parts to measure, lets cloth fall into its own folds, shows any part close up, and films the thing with a lens, frame by frame, for the scroll to play |
| `scripts/tokens.mjs` | Your product's theme read from its source: colours by use, theme variables, type, radii, shadows, motion, icons and UI primitives |
| `scripts/outline.mjs` | A map of a long page or module by line, so the agent reads only the part it changes |
| `scripts/content.js` | An in-page inventory of everything a page says: headings, text, links, prices and counts |
| `scripts/content-diff.mjs` | What the old page said that the new page does not; fails on any lost price, count or link, and lists sentences that kept their words and changed their meaning: another number, a lost "not", a limit under another plan. Takes a plain list of facts when there is no old page |
| `scripts/audit.js` | An in-page report, problems first: small targets, overflow, images, headings, SEO meta and social cards, JSON-LD, CLS, LCP |
| `scripts/palettes.mjs` | Turns your brand colour, and colours from your product's world, into complete palettes that pass every contrast rule |
| `scripts/contrast.mjs` | WCAG contrast for each palette role, how far apart the action and object colours are, and whether the page's colours are your product's own or clearly different |
| `scripts/check-skill.mjs` | For work on the skill itself: checks its frontmatter, the files it names and its syntax |
| `examples/` | Test benches for the blocks (`blocks.html`, `world.html`, `moves.html`, `layers.html`, `outdoors.html`, `surfaces.html`, `model.html`, `matter.html`, `light.html`), the Blender scripts and the models, pictures and films made from them (`glass/`, `model/`, `matter/`, `light/`), and four whole pages with their concepts, for fictional businesses (`splitshift/` with its React source and Blender script, `hark/`, `tare/`, `burr/`) |

## Requirements

- Node 18 or newer for the scripts. `shoot.mjs`, `sheet.mjs` and `perf.mjs` need Node 22 or newer and Chrome, Edge or
  Chromium.
- Blender 4.2 or newer is optional. Where it is installed, the main object can be a real model and a real photograph; without it,
  objects are drawn in code.
- Nothing to install. The example loads three.js from a CDN through an import map; the ported page uses
  your project's own package manager.

## Principles

- **The design comes from the product and its buyer.** Nothing in the skill has a default palette, layout,
  object or device, and nothing is banned: a style or device comes in when your product gives it a reason and
  the page looks better with it, shot both ways. A history of earlier pages keeps one project's devices out
  of the next unless your product calls for them.
- **Your brand is yours.** What you have is kept to the digit; what you do not have is offered as rendered options, and
  you choose before anything expensive is built.
- **You see it before it is built.** The first screen comes first, real and moving, and nothing is built on a picture you do not like.
- **Nothing fake.** Living things are photographs; 3D is for made things. What looks wrong after one repair is replaced, not polished.
- **One thing on every screen.** The rest is a tap away.
- **The page passes without its words.** Hide the text and the picture alone must still say what trade this is.
- **Nothing is lost.** Everything your current page says is on the new one; dropping anything is your call.
- **The product looks like the product.** Its screens on the page are built from its own colours, type and
  components, read from its code and checked against the real screens.
- **The page must sell with the 3D turned off.** The words come first, and every word is in the HTML.
- **Motion is a pure function of scroll.** Scrolling back shows the same states, reloading mid-page restores
  them, and reduced motion shows each chapter at rest.
- **Phones get a designed experience**, not an empty hole where the canvas was.
- **Measure, then claim.** Contrast, frame times, target sizes and Core Web Vitals are measured, not guessed.

## License

MIT. See [LICENSE](LICENSE).
