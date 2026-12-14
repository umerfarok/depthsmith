# Verification

Run this on the example (step 3) and on the ported page (step 5). On a port, check the production build
when the stack has one (for example `next build && next start`): dev mode hides real performance and some
hydration bugs.

Report results as measured numbers: contrast, coverage, frame timing, target sizes, overflow and
Lighthouse scores. Never estimate them. If something was not checked, say so.

## Shoot

```bash
node <skill>/scripts/serve.mjs .depthsmith --port 4477
node <skill>/scripts/shoot.mjs http://127.0.0.1:4477/example.html --widths 1440,375 --at 0,0.1,0.2,0.3,0.4,0.5,0.6,0.7,0.8,0.9,1 --audit --content --sheet --out .depthsmith/after
node <skill>/scripts/shoot.mjs http://127.0.0.1:4477/example.html --widths 1280 --height 720 --at '#chapter:0.05,#chapter:0.3,#chapter:0.5,#chapter:0.7,#chapter:0.95' --sheet
node <skill>/scripts/shoot.mjs http://127.0.0.1:4477/example.html --widths 375 --height 667 --at '0,#chapter:0.5' --sheet
node <skill>/scripts/shoot.mjs http://127.0.0.1:4477/example.html --widths 1440,375 --reduced-motion --at 0,0.5,1 --sheet
node <skill>/scripts/content-diff.mjs .depthsmith/before/content-w1440.json .depthsmith/after/content-w1440.json
```

- `#chapter:0.5` is halfway through the pinned section with id `chapter`.
- Pick each section's stop with its heading in view. A heading cut by the top edge of a shot reads as a
  layout fault to a reviewer.
- Look at the sheets; open a full shot only to inspect a problem.
- `shoot.mjs` lists console errors, exceptions and failed requests, and exits with 3 if there are any.
- If a page eases its progress toward the scroll position, raise `--settle` until two runs of the same
  stop give the same picture.
- With a browser tool, walk the same stops there instead.

## Look

1. **Desktop, 1440 by 900 and 1280 by 720.** Walk every section, and every chapter at its start, middle and
   end.
   - The scene (the hero object, its props and scenery) never covers a word or makes one unreadable. A
     camera framed at one size runs into the words at another (`three.md`).
   - Objects read against what they meet: letters, the ground, other objects.
      - Each signature interaction works with a mouse, a finger and the keyboard, and reverses cleanly. A drag
     also works with one tap or click.
   - Leave the page still for six seconds: idle motion settles, or its pause control stops it
     (`phones-a11y.md`).
   - Words and vignettes move with the page; only what the canvas draws eases (`motion.md`, "Weight without
     lag"). Scroll slowly and watch the edge of a block of words against the scene: it never swims.
2. **Reverse and reload.** Scroll up through every chapter, then reload mid-page (or open `?p=0.5`). The
   state must match.
3. **Phone, 375 by 812, then 375 by 667.** Walk every section. Check for:
   - the phone story in place of each scene (`phones-a11y.md`);
   - no empty gaps and nothing sideways;
   - no object over the words at rest;
   - words still readable as they scroll past the object.

   The short phone is where a fixed-fraction layout puts the object over the headline.
4. **Reduced motion.** With `prefers-reduced-motion: reduce`:
   - nothing is pinned;
   - the hero looks like the first frame of the motion version;
      - every chapter shows its resting state;
   - every beat shows its own still.

   **Without WebGL** (`shoot.mjs <url> --no-3d --sheet`), on a port: every word shows, the stills hold the
   object's places, the controls that do not need the scene work, and nothing throws.
5. **Console.** The page logs no errors or warnings.
6. **Nothing lost.** Run `content-diff.mjs` at both widths, against the old page and, on a port, against
   the example as well:
   - every price, count and link is kept (exit 0);
   - every unmatched heading or text block is carried over in new words, listed in `content.md` as
     corrected, or dropped with the user's agreement and passed to `--ignore`.

   Report the coverage table.

## Product parity

Every product frame matches the real product. Check the kit before the first vignette uses it, and every
vignette when it changes:

```bash
node <skill>/scripts/shoot.mjs <a screen of the product> --widths 1440,375 --clip '<its panel>' --styles 'button' --styles '<its badge>' --sheet --out .depthsmith/shots/real
node <skill>/scripts/shoot.mjs http://127.0.0.1:4477/kit.html --widths 1440,375 --clip '<the same part>' --styles '.ui-x button' --styles '.ui-x .badge' --sheet --out .depthsmith/shots/kit
```

- Put the two clips side by side at the same scale. Colours, type, radius, spacing, icons and labels match;
  only the crop and the story's data differ.
- Compare the `--styles` lines value by value. A different font, size, weight, radius, padding, height or colour
  is a bug in the kit: fix it in `kit.css`, where every vignette takes it from.
- A screen behind a sign-in: use the user's own signed-in browser if your browser tool runs in it, or the
  screenshots the user gave (`research.md`). Never sign in with credentials yourself.
- At 375, compare each frame with the product's own phone layout.

## Measure

`scripts/audit.js` (injected by `--audit`, or pasted into the page) lists `problems` first: everything below that
fails, in one place. `shoot.mjs --audit` prints that list and writes the full report beside the shots. It
reports:

- interactive elements under 44px tall, at a phone width;
- horizontal overflow;
- images without alt text, and oversized images;
- canvases and decorative SVGs not hidden from assistive tech;
- heading order and the h1 count;
- the title, description, canonical, Open Graph and JSON-LD, with their lengths;
- layout shift, with the elements that moved (largest first), and the largest paint so far;
- external links missing `rel="noopener"`.

**Frame timing.** In a focused, visible window, run `window.depthsmithFps()` from `audit.js`. It scrolls
the page and reports p50, p95, p99 and the worst frame. The target is p99 under 20ms on a mid-range
laptop. Background tabs are throttled and report false stalls. Run it twice and report the second run:
the first pays for shader compiles and texture uploads, and its worst frame can be several times the
second's.

**Contrast.** Run `scripts/contrast.mjs` for the palette roles, and sample the rendered objects
(`palette.md`). For text over the canvas, sample the shot behind it: in each short row segment, take the
80th-percentile pixel as the ground (the darkest pixels are the glyphs' own edges), and compare the darkest
such ground with the text colour. A darker set behind muted text often needs the text in ink.

**Core Web Vitals.** On a phone profile: the largest paint under 2.5 s, layout shift under 0.1, and every
signature answering within 200 ms (INP). Chrome's Performance panel shows INP live as you use each control.
A control that stalls on its first use is waiting on a shader or a texture: warm the stage (`three.md`,
Budget).

## SEO

- View the source: every headline and paragraph is in the HTML.
- Lighthouse on mobile: Performance 90+, Accessibility 95+, Best Practices 95+, SEO 100.
- The structured data validates, and the metadata lengths pass in `audit.js`.

## The project's own gates

- The stack's build command, the one the deploy runs, passes.
- Lint and type checks pass.
- No generated or temporary files are committed. `.depthsmith/` stays out of the repo unless the user
  wants it.
