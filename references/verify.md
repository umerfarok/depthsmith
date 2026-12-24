# Verification

Run this on the finished page (step 5), and again on a ported one (step 6). In the project's stack, check the production build
when there is one (for example `next build && next start`): dev mode hides real performance and some
hydration bugs.

Report results as measured numbers, never estimates. If something was not checked, say so.

## Shoot

With `.depthsmith` served on port 4477 (the project's root instead, when the example uses the project's own files):

```bash
node <skill>/scripts/shoot.mjs http://127.0.0.1:4477/example.html --widths 1440,375 --at 0,0.05,0.1,0.15,0.2,0.25,0.3,0.35,0.4,0.45,0.5,0.55,0.6,0.65,0.7,0.75,0.8,0.85,0.9,0.95,1 --legible --audit --content --sheet --out .depthsmith/after
node <skill>/scripts/shoot.mjs http://127.0.0.1:4477/example.html --widths 360,430x932,375x667 --at sections --sheet --legible --audit --out .depthsmith/shots/phones
node <skill>/scripts/shoot.mjs http://127.0.0.1:4477/example.html --widths 1280x720,820x1180 --at sections --sheet --legible --out .depthsmith/shots/sizes
node <skill>/scripts/shoot.mjs http://127.0.0.1:4477/example.html --widths 1180x820,1920x1080 --at sections --sheet --legible --out .depthsmith/shots/wide
node <skill>/scripts/shoot.mjs http://127.0.0.1:4477/example.html --widths 1440,375 --reduced-motion --at sections --sheet --legible --out .depthsmith/shots/rm
node <skill>/scripts/shoot.mjs http://127.0.0.1:4477/example.html --widths 1440,375 --walk --out .depthsmith/shots/walk
node <skill>/scripts/content-diff.mjs .depthsmith/before/content-w1440.json .depthsmith/after/content-w1440.json
node <skill>/scripts/content-diff.mjs .depthsmith/before/content-w375.json .depthsmith/after/content-w375.json
```

- `--at sections` stops once at every part of the page, where a link to it lands, and three times in a long or pinned one. A heading
  behind the menu there is a fault: `scroll-padding-top` on `html`, as high as the menu. Two of these lines can run at the same time.
- A scene framed by eye at 1440 by 900 breaks at another shape: 1180 by 820 (a tablet on its side, a window beside another) is where
  the words slide off the edge, and 1920 by 1080 is where the set ends too soon.
- Words that clear the picture at 375 by 812 run into it at 360, where they take a line more, at 430, where the thing is larger, and at
  667 high, where there is less room. Text added late does the same: these three are shot again after every change of words.
- `#chapter:0.5` is halfway through the pinned section with id `chapter`. Shoot the joins too: plain fractions between two
  chapters (`--at 0.22,0.24,0.26`). That is where a camera flies through a wall and words cross the wrong ground.
- Where something enters or crosses the picture, take ten stops close together with `--legible`, at 1440 by 900 and 375 by 667.
  The menu is words too, and what comes in from above passes behind it.
- `shoot.mjs` lists console errors and warnings, exceptions and failed requests, and exits with 3 if there are any. A shader's
  faults arrive as warnings.
- If a page eases its progress toward the scroll position, raise `--settle` until two runs of the same
  stop give the same picture.

## Look

In your browser tool, or on the shots:

1. **Desktop.** Walk every section, and every chapter at its start, middle and end.
   - The scene (the hero object, its props and scenery) never covers a word or makes one unreadable (`three.md`).
   - Objects read against what they meet: letters, the ground, other objects.
   - Each signature interaction works with a mouse, a finger and the keyboard, and reverses cleanly. Without a browser tool, drive
     it with `shoot.mjs --eval '<code>'`: it runs before the shots, and prints what the code returns.
   - Leave the page still for six seconds: idle motion settles, or its pause control stops it.
   - Scroll slowly and watch the edge of a block of words against the scene: only what the canvas draws eases, and the words
     never swim.
2. **Reverse and reload.** Scroll up through every chapter, then reload mid-page (`shoot.mjs '<url>?p=0.5'`, without
   `--at`, shoots where the page puts itself). The state must match.
3. **Phone, 375 by 812, then 375 by 667.** Walk every section: the phone story in place of each scene (`phones-a11y.md`), no empty
   gaps, nothing sideways, no object over the words at rest, and words still readable as they scroll past the object. The short
   phone is where a fixed-fraction layout puts the object over the headline. A control and what it changes fit on one screen.
4. **Reduced motion.** Nothing is pinned, the hero looks like the first frame of the motion version, every chapter shows its
   resting state, and every beat its own still.
5. **Without WebGL,** on a port (`shoot.mjs <url> --no-3d --sheet`): every word shows, the stills hold the
   object's places, the controls that do not need the scene work, and nothing throws. A page made of films has no WebGL to lose:
   its reduced-motion run shows the same stills.
6. **Nothing lost.** Run `content-diff.mjs` at both widths, against the old page and, on a port, against
   the example as well. With no old page, the first file is `.depthsmith/facts.txt`.
   - Exit 2: a price, count or link is missing. Carry it over.
   - Exit 3: a heading or text block has no match, or it kept its words and says something else: another number, a "not" that came
     or went, a limit that now stands under another plan. Read each of the second kind twice: on a page about health, money or
     privacy it is the worst mistake there is. Each line is put right, carried over in new words, listed in `content.md` as
     corrected, or dropped with the user's agreement. Pass those lines, as they are printed, to `--ignore <file>` until it exits 0.

## Product parity

Every product frame matches the real product. Check the kit before the first vignette uses it, and every
vignette when it changes:

```bash
node <skill>/scripts/shoot.mjs <a screen of the product> --widths 1440,375 --clip '<its panel>' --styles 'button' --styles '<its badge>' --sheet --out .depthsmith/shots/real
node <skill>/scripts/shoot.mjs http://127.0.0.1:4477/kit.html --widths 1440,375 --clip '<the same part>' --styles '.ui-x button' --styles '.ui-x .badge' --sheet --out .depthsmith/shots/kit
```

- Put the two clips side by side at the same scale. Colours, type, radius, spacing, icons and labels match;
  only the crop and the story's data differ. At 375, compare with the product's own phone layout.
- Compare the `--styles` lines value by value. A difference is a bug in the kit: fix it in `kit.css`, where every vignette takes
  it from.
- Only a part of the source (a stylesheet, one component)? Match what it states, and mark each value you had to infer in
  `kit.css`, so the user can correct it.
- A screen behind a sign-in: use the user's own signed-in browser if your browser tool runs in it, or the
  screenshots the user gave. Never sign in with credentials yourself.

## Measure

`shoot.mjs --audit` runs `scripts/audit.js` in the page (or paste it there), prints its `problems` and writes the full report beside
the shots: targets under 44px at a phone width, horizontal overflow, images without alt text or too large, canvases not hidden
from assistive tech, heading order, the metadata with its lengths, layout shift with what moved, and external links missing
`rel="noopener"`. A problem there ends the run with exit 3, as the page's own do.

**Performance.** Run it on its own, with no other shoot or build going, since they share the processor. When something else is being built
on the computer, `--when-quiet 20` waits for a quiet moment; a number taken in the noise proves nothing, good or bad:

```bash
node <skill>/scripts/perf.mjs <url> --out .depthsmith/perf
```

It loads the page as a true first visit on a throttled phone and on a desktop, scrolls it twice, clicks its controls, leaves it
alone for ten seconds, and prints what misses the budget:

| Measure | Phone | Desktop | When it fails |
| --- | --- | --- | --- |
| Largest paint | 2.5 s | 2.0 s | The words or the poster wait for a font or a script: neither may (`seo.md`) |
| Main thread blocked while loading | 300 ms | 150 ms | Build the scene in steps (`three.md`, Budget). On three.js 0.181 or newer the light alone takes much of it |
| Scene on the page | 6 s | 3 s | Preload the modules and the display face, build the first chapter first (`three.md`, Budget). On a phone, film what is only watched (`phones-a11y.md`) |
| Bytes to load | 1.5 MB | 3 MB | Size images for their slot, compress models and textures, load late sections late |
| One frame in 20, one in 100 | 20 ms, 34 ms | 18 ms, 20 ms | Fewer draw calls, a smaller canvas, no layout reads in the loop (`motion.md`, Budget) |
| Worst frame of the first scroll | 150 ms | 80 ms | Something is compiled or uploaded on arrival: `stage.warm()`. Where the scene is warm, the browser paints a full-screen gradient, blur or fade for the first time: use fewer |
| Draw calls, triangles in a frame | 100, 100k | 100, 100k | Merge, instance, lower the segments; shadow passes count |
| Shaders compiled twice | 0 | 0 | A material was thrown away and made again: keep it, change its texture |
| Slowest answer of a control | 200 ms | 200 ms | A shader or a texture made on first use |
| Draw calls a second at rest | 0 | 0 | The loop never stops, or something keeps waking it. What a visitor set going may run until it ends by itself |
| Textures and buffers on a third scroll | none more | none more | Something is made again on every pass and never disposed |
| Frames and scenes left on another page, after three visits | none more | none more | The page was taken off the screen and not taken down (`port.md`, "Mounting") |

- Both profiles together take about two minutes. Where a command may not run that long: `--profiles phone`, then `--profiles
  desktop`.
- Counts are the same on every run; times are not. Take the middle of three runs before you believe a time or a cure for it, and
  more when the script says the computer was busy.
- The phone profile slows the processor, not the graphics chip: a scene over the draw or triangle budget is slow on a real phone
  even when the frame times here look fine. Where the browser has no GPU the script says so, and its frame times mean nothing.
- The last row needs a link to follow: on a port into an app that changes pages without loading them, add
  `--away 'a[href="/pricing"]'`, with any link of the page that stays in the app.

**Pace.** `shoot.mjs --walk` reports a stretch with nothing on the screen, one where scrolling changes nothing, and one of words
and lines without a picture. It writes the page's rhythm on one picture, and a line for each part: how much of it is picture, on
which side, and the most words on one screen. Read those lines beside `layout.md`: that is the plan as it was built. It says too on
how much of the way the thread is (`data-thread`), and where it is gone for more than two and a half screens. The cure for a
stretch of words is in `craft.md`, section 4.

**Contrast.** Run `contrast.mjs --css .depthsmith/palette.css` for the palette roles, and sample the rendered objects
(`palette.md`). `shoot.mjs --legible` measures every line of words at every stop against what is really behind it, and names those
under 4.5 (3 when large), those that something hides or the screen's edge cuts at every stop, and those that lie across each other. The cure, in this order:
move the object or the words, put the text in ink, darken or lighten that part of the scene, and last, a plate behind the words. A
product frame keeps the product's own colours, and is listed apart: tell the user.

**SEO.** View the source: every headline and paragraph is in the HTML, and the structured data says only what the page shows.
On a port, Lighthouse on mobile reads Performance 90+, Accessibility 95+, Best Practices 95+, SEO 100. It is in Chrome's own
developer tools; installing it needs the user's yes. Where you cannot run it, say so: `audit.js` and `perf.mjs` cover most of it.

## What is still owed

```bash
node <skill>/scripts/done.mjs
```

It reads the run's files, the readers' answers and the receipts of the checks above, and lists what is missing. A check that ran
before the page's last change counts as not run, and so does one of another address, of the first screen alone, or of the other
screen size. What cannot be done here, or does not apply, goes into `.depthsmith/waived.md`
with its reason, and from there into the report to the user. The page is finished when it prints FINISHED, and not before.

## The project's own gates

On a port, the stack's build command (the one the deploy runs), lint and type checks pass, and no generated or temporary files
are committed.
