# Verification

Run this on the example (step 4) and on the ported page (step 6). On a port, check the production build
when the stack has one (for example `next build && next start`): dev mode hides real performance and some
hydration bugs.

Report results as measured numbers: contrast, coverage, frame timing, target sizes, overflow and
Lighthouse scores. Never estimate them. If something was not checked, say so.

## Shoot

```bash
node <skill>/scripts/serve.mjs .depthsmith --port 4477   # the project's root instead, when the example uses the project's own files
node <skill>/scripts/shoot.mjs http://127.0.0.1:4477/example.html --widths 1440,375 --at 0,0.1,0.2,0.3,0.4,0.5,0.6,0.7,0.8,0.9,1 --audit --content --sheet --out .depthsmith/after
node <skill>/scripts/shoot.mjs http://127.0.0.1:4477/example.html --widths 1280 --height 720 --at '#chapter:0.05,#chapter:0.3,#chapter:0.5,#chapter:0.7,#chapter:0.95' --sheet --legible
node <skill>/scripts/shoot.mjs http://127.0.0.1:4477/example.html --widths 375 --height 667 --at '0,#chapter:0.5' --sheet --legible
node <skill>/scripts/shoot.mjs http://127.0.0.1:4477/example.html --widths 820 --height 1180 --at 0,0.2,0.4,0.6,0.8,1 --sheet --legible
node <skill>/scripts/shoot.mjs http://127.0.0.1:4477/example.html --widths 1440,375 --reduced-motion --at 0,0.5,1 --sheet
node <skill>/scripts/content-diff.mjs .depthsmith/before/content-w1440.json .depthsmith/after/content-w1440.json
```

- `#chapter:0.5` is halfway through the pinned section with id `chapter`.
- Shoot the joins too, not only the chapters: plain fractions between two of them (`--at 0.22,0.24,0.26`). That is where a
  camera flies through a wall and words cross the wrong ground.
- Pick each section's stop with its heading in view. A heading cut by the top edge of a shot reads as a
  layout fault to a reviewer.
- Look at the sheets; open a full shot only to inspect a problem. A sheet is `sheet.jpg`, with `-rm` for reduced motion and
  `-no3d` without WebGL. `sheet.mjs` puts pictures from different pages on one.
- `shoot.mjs` lists console errors and warnings, exceptions and failed requests, and exits with 3 if there are any. A shader's
  faults arrive as warnings.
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
     also works with one tap or click. Without a browser tool, drive it with `shoot.mjs --eval '<code>'`: it runs before the
     shots, and prints what the code returns.
   - Leave the page still for six seconds: idle motion settles, or its pause control stops it
     (`phones-a11y.md`).
   - Words and vignettes move with the page; only what the canvas draws eases (`motion.md`, "Weight without
     lag"). Scroll slowly and watch the edge of a block of words against the scene: it never swims.
2. **Reverse and reload.** Scroll up through every chapter, then reload mid-page (`shoot.mjs '<url>?p=0.5'`, without
   `--at`, shoots where the page puts itself). The state must match.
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
   - every price, count and link is kept (an exit code of 2 says one is not);
   - every unmatched heading or text block is carried over in new words, listed in `content.md` as
     corrected, or dropped with the user's agreement and passed to `--ignore`.

   Report the coverage table. With no old page, the first file is the facts list (`research.md`, section 1):
   `content-diff.mjs .depthsmith/facts.txt .depthsmith/after/content-w1440.json`.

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
- Only a part of the source (a stylesheet, one component)? Match what it states, and mark each value you had to infer in
  `kit.css`, so the user can correct it.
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
- the title, description, Open Graph and JSON-LD, with their lengths, and the canonical link once the page has an address;
- layout shift, with the elements that moved (largest first), and the largest paint so far;
- external links missing `rel="noopener"`.

**Performance.** Run it on its own, with no other shoot or build going, since they share the processor:

```bash
node <skill>/scripts/perf.mjs <url> --out .depthsmith/perf
```

It loads the page as a first visit, with nothing cached and no shader compiled before, on a throttled phone and on a desktop, scrolls it twice, clicks its controls, leaves it alone for ten
seconds, and prints what misses the budget:

| Measure | Phone | Desktop | When it fails |
| --- | --- | --- | --- |
| Largest paint | 2.5 s | 2.0 s | The words or the poster wait for a font or a script: neither may (`seo.md`) |
| Main thread blocked while loading | 300 ms | 150 ms | Build the scene in steps, with a frame between them (`three.md`, Budget). On three.js 0.181 or newer the light alone takes much of it (`three.md`, The version) |
| Scene on the page | 6 s | 3 s | Preload the modules and the display face, build the first chapter first (`three.md`, Budget) |
| Bytes to load | 1.5 MB | 3 MB | Size images for their slot, compress models and textures, load late sections late |
| One frame in 20, one in 100 | 20 ms, 34 ms | 18 ms, 20 ms | Fewer draw calls, a smaller canvas, no layout reads in the loop (`motion.md`, Budget) |
| Worst frame of the first scroll | 150 ms | 80 ms | Something is compiled or uploaded on arrival: `stage.warm()`. Where the scene is warm, it is the browser painting a full-screen gradient, blur or fade for the first time: use fewer |
| Draw calls, triangles in a frame | 100, 100k | 100, 100k | Merge, instance, lower the segments; shadow passes count |
| Shaders compiled twice | 0 | 0 | A material was thrown away and made again: keep it, change its texture (`three.md`, Budget) |
| Slowest answer of a control | 200 ms | 200 ms | A shader or a texture made on first use |
| Draw calls a second at rest | 0 | 0 | The loop never stops, or something keeps waking it (`engine.js`, `rest`). What a visitor set going may run until it ends by itself, and it does end |
| Textures and buffers on a third scroll | none more | none more | Something is made again on every pass and never disposed |
| Frames and scenes left on another page, after three visits | none more | none more | The page was taken off the screen and not taken down (`port.md`, "Mounting") |

Counts (draw calls, triangles, shaders, bytes, leaks) are the same on every run; times are not. Take the middle of three runs
before you believe a time or a cure for it, and more when the script says the computer was busy with other work. The phone profile slows the processor, not the graphics chip: a scene over the draw
or triangle budget is slow on a real phone even when the frame times here look fine. Where the browser has no GPU the script
says so, and its frame times mean nothing.

The last row needs a link to follow: on a port into an app that changes pages without loading them, add
`--away 'a[href="/pricing"]'`, with any link of the page that stays in the app.

**Pace.** `shoot.mjs <url> --walk` goes down the whole page in small steps, at both widths. It reports a stretch with nothing on
the screen, or one where scrolling changes nothing, and writes the page's rhythm on one picture (`craft.md`, section 7).

**Contrast.** Run `scripts/contrast.mjs --css .depthsmith/palette.css` for the palette roles, and sample the rendered objects
(`palette.md`). For words over the canvas or a photograph, `shoot.mjs --legible` measures every line at every stop against
what is really behind it, and names the ones under 4.5 (3 when large), the words that something hides at every stop, and the
ones that lie across each other. Give it the joins as well as the chapters. The cure,
in this order (a product frame keeps the product's own colours, and is listed apart: tell the user): move the object or the words, put the text in ink, darken or lighten that part of the scene. A plate behind
the words is the last one.

## SEO

- View the source: every headline and paragraph is in the HTML.
- Lighthouse on mobile: Performance 90+, Accessibility 95+, Best Practices 95+, SEO 100.
- The structured data validates, and the metadata lengths pass in `audit.js`.

## The project's own gates

- The stack's build command, the one the deploy runs, passes.
- Lint and type checks pass.
- No generated or temporary files are committed. `.depthsmith/` stays out of the repo unless the user
  wants it.
