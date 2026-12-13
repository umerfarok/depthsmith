# Verification checklist

Run on a production build when the stack has one (for example `next build && next start`), not only the dev
server: dev mode hides real performance and some hydration bugs.

## In the browser

1. **Desktop 1440 by 900 and 1280 by 720.** Walk every section. Screenshot the hero at rest, each chapter
   at its middle and end, and the close.
   - No part of the scene covers text: the hero object, and its props and scenery (rails, posts, shelves).
     Check every chapter's middle, not only its ends, at 1280 by 720 as well as 1440 by 900: a camera
     framed at one size runs into the words at the other (`three.md`, keeping the scene clear).
   - Every screen has at least four layers, and each section looks right beside the bar's shot at the same
     position (`craft.md`).
   - Objects read against what they meet (letters, the ground, other objects).
   - The continuity device is continuous and ends at the final action.
2. **Reverse and reload.** Scroll up through every chapter; reload mid-page (or open `?p=0.5`). The state
   must match.
3. **Phone 375 by 812, then 375 by 667.** Walk every section: stills in place of scenes, no empty gaps,
   nothing sideways, no object over the words at rest, and words still readable as they scroll past the
   object. The short phone is where a fixed-fraction layout puts the object over the headline.
4. **Reduced motion.** Emulate `prefers-reduced-motion: reduce`: nothing is pinned, the hero looks like the
   first frame of the motion version, every chapter shows its resting state (`reducedAt`), and every beat
   shows its own still.
5. **Console.** No errors or warnings from the page.
6. **Nothing lost.** Capture the page's content and compare it with the old page's:
   `shoot.mjs <url> --content --out .depthsmith/after`, then
   `content-diff.mjs .depthsmith/before/content-w1440.json .depthsmith/after/content-w1440.json` (and the
   375 pair). Every price, count and link is kept (exit 0). Every unmatched heading or text block is either
   carried over in new words, listed in `content.md` as corrected, or dropped with the user's agreement and
   passed to `--ignore`. Report the coverage table.

No browser tool? Use `node <skill>/scripts/shoot.mjs <url> --widths 1440,375 --at 0,0.25,0.5,0.75,1 --audit`,
then again with `--widths 375 --height 667`. Use chapter stops (`--at '#chapter:0.5'`) to see a pinned
chapter's middle. If a page eases its progress toward the scroll position, raise `--settle` until two runs
of the same stop give the same picture.
It saves a PNG per width and scroll position, prints the audit report for each width, and lists console
errors, exceptions and failed requests (exit code 3 if there are any). Run it again with `--reduced-motion`
for check 4.

## Measured

Inject or paste `scripts/audit.js` into the page; it returns a JSON report:

- interactive elements under 44px tall (on a phone width);
- horizontal overflow;
- images without alt, oversized images;
- canvases and decorative SVGs not hidden from assistive tech;
- heading order and h1 count;
- title, description, canonical, Open Graph, JSON-LD presence and lengths;
- layout shift with the elements that moved (the largest shifts first), and largest paint so far;
- external links missing `rel="noopener"`.

Frame timing: in a focused window, run the frame probe in `audit.js` (`window.depthsmithFps()`), which
scrolls the page with `requestAnimationFrame` and reports p50, p95, p99 and the worst frame. Target: p99
under 20ms on a mid-range laptop. Measure in a focused, visible window: background tabs are throttled and
report false stalls.

Contrast: `scripts/contrast.mjs` for the palette roles, plus pixel samples of rendered objects
(`palette.md`). Sample with a box in viewport fractions (`--sample 0.6,0.5,0.05,0.05`) so the same box
follows the object at every width.

## SEO

- View source: every headline and paragraph is in the HTML.
- Lighthouse, mobile: Performance 90+, Accessibility 95+, Best Practices 95+, SEO 100.
- Structured data validates; metadata lengths pass in `audit.js`.

## The project's own gates

- The stack's build command (whatever the deploy runs) passes.
- Lint and type checks pass.
- No generated or temporary files committed (`.depthsmith/` stays out of the repo unless the user wants it).

Report results as measured numbers. If something was not checked, say so.
