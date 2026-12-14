# depthsmith

**An agent skill that invents and builds an original 3D scroll-animated landing page for your product.**
It works with Claude Code, Codex and any agent that reads the open Agent Skills format (`SKILL.md`).

Most 3D landing pages an agent builds look the same: a glossy blob in a gradient, some particles, a headline
beside it. Most redesigns also lose things: the old page's plans, numbers, questions and links disappear
behind a beautiful hero. depthsmith starts from your product instead. It researches what your product really
does and who buys it, records everything your current page says, invents three concepts that differ in kind
and shows you the first screen of each, then builds the one you choose as a complete, polished example page
that keeps every claim, number and link, and ports it into your own stack as a fast, search-friendly page.

It has no house style. A bakery, a log-search tool and a soil sensor get three different pages, because the
design comes from each product's own truths.

## Three products, three looks

Each of these studies was made by an agent following the skill for a fictional product, from the same
unstyled scaffold: the first screen and one chapter, to show how far apart the looks are. The finish a
full page is held to comes from the bar each run sets. They share no ground, type voice or button colour: warm paper, pre-dawn night and a
morning sky; a grotesk, condensed shelf-plate capitals and a rounded sans; cobalt, raspberry and field green.
The concepts behind them are in `examples/`.

**Strata**, log search for SRE teams: telemetry kept like rock layers. Hot data is a thick top band, cold data
is pressed thin, and "follow the request" splits the core to a vein that runs down to the root cause.
([concepts](examples/strata/concepts.md), [sample](examples/strata/sample.html))

![Strata sample: a core of rock layers on a paper ground, at desktop and phone widths](docs/strata.jpg)

**Kettle & Crumb**, a bakery pre-order app: a wall of oak pigeonholes at 06:59. Shelves light up only where
someone ordered, the camera travels to yours, and your 4-digit shelf code fills in one digit per chapter.
([concepts](examples/kettle-and-crumb/concepts.md), [sample](examples/kettle-and-crumb/sample.html))

![Kettle & Crumb sample: a wall of lit bakery shelves, at desktop and phone widths](docs/kettle-and-crumb.jpg)

**Verdant Probe**, a soil sensor that texts farmers: a cut slab of soil with the probe pushed in. Its three
depth rings light with water as you scroll, then the 6:00 text arrives.
([concepts](examples/verdant-probe/concepts.md), [sample](examples/verdant-probe/sample.html))

![Verdant Probe sample: a soil cross-section with the probe, at desktop and phone widths](docs/verdant-probe.jpg)

To run a sample locally: `node scripts/serve.mjs . --port 4477`, then open
`http://127.0.0.1:4477/examples/strata/sample.html`.

## How it works

1. **Research.** It reads your code, docs and live site, including the colours, type and components your
   product's own screens use, then scans your category for clichés to avoid. It
   writes a brief: the one thing your product does, 8 to 12 truths with proof, your process steps, your
   numbers, and your positioning against the alternatives. If you have a page, it records everything on it,
   section by section: claims, details, plans, numbers, questions and links. That is the floor for the new
   page. Then it sets the bar: it screenshots the best pages in and around your field (your references
   first) and writes down what makes each screen of theirs finished.
2. **Three directions you can see.** It reads your niche first: who buys, what they doubt, what convinces
   them, what they already find beautiful, their market and their phones. Each concept then bets on a
   different reason that buyer would choose you, and runs a chain: product truth ==> metaphor ==> 3D object
   ==> scroll story ==> composition. A variety guard keeps the three different in kind (layout, story
   structure, 3D technique, ground and type voice), and at least one invents a form no catalogue lists. Each
   gets two or three signature interactions invented from your product's own verbs. A competitor test throws
   out ideas any rival could use, and a history of earlier pages keeps one project's devices out of the next
   unless your product gives them a reason. It builds the first screen of all three for real, shows them side
   by side, live at desktop and phone width, beside the bar, recommends one, and asks which to build.
3. **One complete example.** It grows the chosen direction into a finished page: every section, the hero in
   a lit world, the chapters, plans, questions and footer, with every word your current page had, and your
   real product shown working in every section, built from a kit of its own components and checked side by
   side against its real screens, rather than described in cards. Its first screen is held to the bar in a
   blind test before the rest is built. It verifies the page on a desktop and two phones, checks that nothing
   was lost, and has an independent reviewer score it beside the bar until it reaches 9. You see it on a
   review sheet, live at desktop and phone width, beside your current page, with the other two directions a
   click away.
4. **Port.** It moves the example into your stack (React, Next.js, Vue, Svelte, Astro or plain HTML)
   without changing what it says or how it looks.
5. **Verify and critique.** It checks the page in a real browser: nothing lost, frame rate, phones at 375px,
   reduced motion, contrast, 44px touch targets, WCAG 2.2 AA, Core Web Vitals, the page without WebGL and SEO,
   then checks that the port matches the example.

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

- "Make a 3D landing page for this product."
- "Redesign our homepage with scroll animation and depth."
- "Build a three.js hero and a scroll story for our pricing launch."

The agent runs research, builds the recommended example and shows it to you, then ports it into your
project once you approve it, and verifies it there.

## What is inside

| Path | What it holds |
| --- | --- |
| `SKILL.md` | The run, what to read at each step, and the rules that hold on every page |
| `references/` | Guides: research, concepts, craft (the bar a page is held to), copy and marketing, the example, porting, motion, three.js, palette, phones and accessibility, SEO, verification, critique |
| `templates/example.html` | An unstyled example scaffold: a scroll engine, a three.js stage, one chapter and empty content sections, with no look |
| `templates/content.md` | The inventory of your current page, and where each item goes on the new one |
| `templates/state.md` | The run's memory: the step, the last review, the open fixes and your decisions, so a new session starts where the last one stopped |
| `templates/directions.html` | The three directions side by side: each first screen live at desktop and phone width, with its bet, palette and type, beside the bar |
| `templates/sheet.html` | The review sheet: the example at desktop and phone width, before and after, palette, coverage |
| `templates/blocks/` | Small ES modules: scroll engine, stage (with shader warm-up and adaptive resolution), materials, shapes (SVG extrusion and more), drawn paths (through stations, with the tip on the reading line), particle morphs, labels pinned to 3D points, stills for phones, the world an object lives in (backdrop, light rig, haze, dust, surface noise), the finish (grain, vignette, bloom), smoothed scroll progress for the scene, text that arrives line by line or word by word, and pre-rendered frame sequences for a photoreal product |
| `scripts/serve.mjs` | A zero-dependency static server for the example |
| `scripts/shoot.mjs` | Headless screenshots at any width, page position or chapter progress, plus a contact sheet of every shot, the audit report, the content inventory, rendered-colour sampling, element clips and computed styles for checking product screens against the real ones, and a run without WebGL |
| `scripts/tokens.mjs` | Your product's theme read from its source: the colours its screens use, ranked, theme variables for every theme, type, radii, shadows, motion, icons and UI primitives |
| `scripts/outline.mjs` | A map of a long page or module by line, so the agent reads only the part it changes |
| `scripts/content.js` | An in-page inventory of everything a page says: headings, text, links, prices and counts |
| `scripts/content-diff.mjs` | What the old page said that the new page does not; fails on any lost price, count or link |
| `scripts/audit.js` | An in-page report, problems first: small targets, overflow, images, headings, SEO meta and social cards, JSON-LD, CLS, LCP |
| `scripts/contrast.mjs` | WCAG contrast for each palette role, how far apart the action and object colours are, and whether the page's colours are your product's own or clearly different |
| `examples/` | Test benches for the blocks (`blocks.html`, `world.html`), and first-screen studies with their concepts for fictional products. They show the mechanics; the level of finish comes from the bar each run sets (`references/craft.md`) |

## Requirements

- Node 18 or newer for the scripts. `shoot.mjs` needs Node 22 or newer and Chrome, Edge or Chromium.
- Nothing to install. The example loads three.js from a CDN through an import map; the ported page uses
  your project's own package manager.

## Principles

- **The design comes from the product and its buyer.** Nothing in the skill has a default palette, layout,
  object or device, and nothing is banned: a style or device comes in when your product gives it a reason and
  the page looks better with it, shot both ways. A history of earlier pages keeps one project's devices out
  of the next unless your product calls for them.
- **You choose from pixels, not descriptions.** Three directions are built far enough to see, then one is
  finished.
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
