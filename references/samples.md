# Minimal samples

A sample answers one question: is this concept worth building? It must run, look intentional, and show
the hero object and one scroll chapter with the real words. Nothing else.

## Budget

- One sample: about 300 to 450 lines and a few shoot-and-fix rounds. Most of the time goes into fitting the
  composition to a desktop and a phone, not into the object.
- If a sample needs more than about five rounds, the concept is too complicated for its value; simplify it
  rather than polishing it.

## How to build one

1. Copy `templates/blocks/` to `.depthsmith/blocks/` once.
2. Copy `templates/sample.html` to `.depthsmith/samples/a.html` (and `b.html`, `c.html`).
3. In the sample, edit only the marked parts:
   - `:root` palette variables (the roles from `palette.md`) and the type voice;
   - the composition (the scaffold has none on purpose);
   - the hero copy: the real headline, one sentence, the primary action;
   - `buildObject()`: the hero object, using `blocks/shapes.js`, `blocks/materials.js` or
     `blocks/points.js` (replace the grey wireframe cube);
   - the chapter: its beats' copy and `pose({ out, p })`, the function that sets the object's state from the
     hero's exit progress `out` and the chapter's progress `p`, each 0 to 1;
   - optionally the continuity device with `blocks/path-draw.js`.
4. Keep the scaffold's engine: progress is a pure function of scroll, reduced motion renders each chapter's
   resting state (`reducedAt`) with nothing pinned, the canvas is `aria-hidden`.
5. Samples keep the live scene on phones, in the scaffold's half-height stage with the words below it. Stills
   for phones come in the blend (`phones-a11y.md`); a sample only has to show that the concept survives a
   narrow screen.

## Look before showing

Serve and open:

```bash
node <skill>/scripts/serve.mjs .depthsmith --port 4477
```

Then in the browser at `http://127.0.0.1:4477/samples/a.html`:

- desktop width (1440) and 375px: the object reads, the headline is never under it, nothing overflows;
- scroll through the chapter forwards and backwards: it reverses cleanly;
- reload mid-chapter: it shows the right state;
- the console has no errors.

Without a browser tool, `shoot.mjs` does the same walk and keeps each page's shots in its own folder:

```bash
node <skill>/scripts/shoot.mjs http://127.0.0.1:4477/samples/a.html --widths 1440,375 --at 0,#chapter:0.5,#chapter:1 --audit
node <skill>/scripts/shoot.mjs http://127.0.0.1:4477/samples/a.html --widths 375 --height 667 --at 0,#chapter:0.5
node <skill>/scripts/shoot.mjs http://127.0.0.1:4477/samples/a.html --widths 1440,375 --reduced-motion
```

`#chapter:0.5` is halfway through the pinned section with id `chapter`. In PowerShell, quote any argument
with a `#` in it (`--at '0,#chapter:0.5'`): an unquoted `#` starts a comment.

Then run the thumbnail test from `concept.md`. The comparison sheet below opens with a strip of the three
first screens at 200px wide: they must look like three different pages. If two look alike, replace one
concept before showing anything.

## The comparison sheet

Copy `templates/sheet.html` to `.depthsmith/sheet.html` and edit its `SAMPLES` list: id, name, one-line
idea, path. It shows the samples side by side in frames, each scrollable on its own, with its palette
swatches. Run the contrast script for each palette:

```bash
node <skill>/scripts/contrast.mjs --ink <hex> --paper <hex> --ground <hex> --light <hex> --action <hex> --action-ink <hex> --object <hex>
```

and paste its table into the sheet or your message.

## Presenting

Give the user:

- the sheet URL (or screenshots if they cannot open it);
- one line per concept: the idea, in plain words;
- your recommendation and why, in one or two sentences;
- one question: which concept, or which mix.

Accept mixes: "A's object with C's palette" is a normal answer. Write the decision into
`.depthsmith/concepts.md` before blending.
