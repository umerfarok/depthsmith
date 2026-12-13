# depthsmith

**An agent skill that invents and builds an original 3D scroll-animated landing page for your product.**
It works with Claude Code, Codex and any agent that reads the open Agent Skills format (`SKILL.md`).

Most 3D landing pages an agent builds look the same: a glossy blob in a gradient, some particles, a headline
beside it. depthsmith starts from your product instead. It researches what your product really does, invents
three concepts that differ in kind, builds a small runnable sample of each so you can choose, and then blends
the one you pick into a complete, fast, search-friendly page in your own stack.

It has no house style. A bakery, a log-search tool and a soil sensor get three different pages, because the
design comes from each product's own truths.

## Three products, three pages

Each of these samples was made by an agent following the skill for a fictional product, from the same
unstyled scaffold. They share no ground, type voice or button colour: warm paper, pre-dawn night and a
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

1. **Research.** It reads your code, docs and live site, then scans your category for clichés to avoid. It
   writes a brief: the one thing your product does, 8 to 12 truths with proof, your process steps, your
   numbers, and your positioning against the alternatives.
2. **Invent three concepts.** Each concept runs a chain: product truth ==> metaphor ==> 3D object ==> scroll
   story ==> composition. A variety guard keeps the three different in kind: layout, story structure, 3D
   technique, ground and type voice. A competitor test throws out ideas any rival could use.
3. **Minimal samples.** It builds one small HTML file per concept: the hero object, one scroll chapter, the
   real headline and the palette. You compare them side by side on a desktop and a phone frame, with a
   200px thumbnail strip that shows at a glance whether they are really different, and pick one.
4. **Blend.** It writes the words first: the positioning, the message hierarchy, and a section for every
   question a visitor asks. Then it builds the full page in your stack (React, Next.js, Vue, Svelte, Astro or
   plain HTML), with one device that carries the eye from the first screen to the last action.
5. **Verify and critique.** It checks the page in a real browser: frame rate, phones at 375px, reduced
   motion, contrast, 44px touch targets, Core Web Vitals and SEO. An independent reviewer then scores it,
   and it loops until the page explains the product and runs smoothly.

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

The agent runs research, shows you three samples, waits for your pick, then builds and verifies the page.

## What is inside

| Path | What it holds |
| --- | --- |
| `SKILL.md` | The run, step by step, and the lessons every concept follows |
| `references/` | Guides: research, concepts, copy and marketing, samples, blend, motion, three.js, palette, phones and accessibility, SEO, verification, critique |
| `templates/sample.html` | An unstyled sample scaffold: a scroll engine, a three.js stage and one chapter, with no look |
| `templates/sheet.html` | A comparison sheet for three samples, at desktop and phone widths |
| `templates/blocks/` | Small ES modules: scroll engine, stage, materials, shapes (SVG extrusion and more), drawn paths, particle morphs, labels pinned to 3D points, stills for phones |
| `scripts/serve.mjs` | A zero-dependency static server for samples |
| `scripts/shoot.mjs` | Headless screenshots at any width, page position or chapter progress, plus the audit report and rendered-colour sampling |
| `scripts/audit.js` | An in-page report: small targets, overflow, images, headings, SEO meta, JSON-LD, CLS, LCP |
| `scripts/contrast.mjs` | WCAG contrast for each palette role, and how far apart the action and object colours are |
| `examples/` | A building-blocks demo and example concepts and samples for fictional products |

## Requirements

- Node 18 or newer for the scripts. `shoot.mjs` needs Node 22 or newer and Chrome, Edge or Chromium.
- Nothing to install. Samples load three.js from a CDN through an import map; the full page uses your
  project's own package manager.

## Principles

- **The design comes from the product.** Nothing in the skill has a default palette, layout, object or line.
- **The page must sell with the 3D turned off.** The words come first, and every word is in the HTML.
- **Motion is a pure function of scroll.** Scrolling back shows the same states, reloading mid-page restores
  them, and reduced motion shows each chapter at rest.
- **Phones get a designed experience**, not an empty hole where the canvas was.
- **Measure, then claim.** Contrast, frame times, target sizes and Core Web Vitals are measured, not guessed.

## License

MIT. See [LICENSE](LICENSE).
