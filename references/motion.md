# The scroll engine

Every motion on the page is a pure function of scroll position. Given the same scroll position, the page
looks the same, whether you got there by scrolling down, scrolling up, reloading, or following a link.
This one rule removes most scroll-animation bugs.

`templates/blocks/engine.js` implements it. This file explains the model so you can extend it.

## Progress

- **Page progress** `P` is `scrollY / (documentHeight - viewportHeight)`, from 0 to 1.
- **Chapter progress** `p` is local to a section: 0 when the section's top reaches a start line, 1 when its
  bottom reaches an end line. `engine.chapter(el, { start, end })` registers one and returns a getter.
- Map progress to values with `range(p, a, b)` (0 before `a`, 1 after `b`, linear between) and an easing.
  Never accumulate state frame by frame (`x += 0.01`); always compute from progress.

```js
import { createEngine, range, ease } from '../blocks/engine.js';
const engine = createEngine();
const hero = engine.chapter(document.querySelector('#story'));
engine.onFrame(() => {
  const p = hero();                       // 0..1 through the chapter
  const t = ease.inOutCubic(range(p, 0.1, 0.6));
  object.rotation.y = t * Math.PI;        // same p ==> same rotation, always
});
```

## Time-based motion is allowed only at rest

An idle float or a slow turn may run on time, but it must be small and additive on top of the scroll pose,
and it stops under reduced motion. The scroll pose decides where things are.

## Pinning

A pinned chapter is a tall section with a `position: sticky` stage inside:

```html
<section class="chapter" style="height: 300vh">
  <div class="stage" style="position: sticky; top: 0; height: 100vh">...</div>
</section>
```

Use CSS sticky, not JavaScript pinning. The chapter's progress runs while the stage stays put. Keep pins
short: about 2 to 3 viewport heights. A long pin with nothing changing feels broken.

When one stage serves several sections (the hero and a chapter, as in the scaffold), put it first in a
wrapper with them, keep its height in the flow and pull the first section up over it with a negative
`margin-top`. Then the stage stays pinned exactly as long as the wrapper lasts. A negative `margin-bottom` on
the stage looks the same at first, but it lets the stage stay pinned a full viewport past the wrapper, over
whatever section comes next.

Under reduced motion nothing is pinned: the stage holds the opening frame behind the hero's words and
scrolls away with them, and every beat shows its own still (`phones-a11y.md`).

## Horizontal tracks

A horizontal track (stations along a line, a timeline, a production line) is a pinned chapter whose words
slide sideways instead of crossfading in one place. The HTML side needs its own layout:

```html
<section class="chapter track" id="route">        <!-- height: about 100vh per station -->
  <div class="pin">                                <!-- sticky, 100vh, overflow: hidden -->
    <ol class="rail">                              <!-- display: flex; width: calc(N * 100vw) -->
      <li class="station">...</li>                 <!-- flex: 0 0 100vw, or a fixed share -->
    </ol>
  </div>
</section>
```

- Move the rail with `transform: translateX(-p * (railWidth - viewportWidth))`, from the chapter's progress,
  so it reverses and reloads like everything else. Measure the widths on resize, never once.
- Let each station rest: map progress through a stepped curve (hold, move, hold) so every station is fully
  readable for a share of the scroll, and the 3D object stops at its station at the same moments.
- A list of stations is an `<ol>`: the order is the content.
- Reduced motion and narrow phones that cannot fit a station: `transform: none`, the rail becomes a vertical
  list (`flex-direction: column; width: auto`), and every station shows in normal flow.

## Hand-offs

The next words should arrive while the last ones leave. Scroll through each boundary (hero to first chapter,
chapter to chapter, last chapter to the next section) and check that no screen shows only the object, or
nothing, for more than about half a viewport of scrolling. Close a gap by overlapping the sections (a
negative `margin-top` on the chapter, with the stage above it in z-order) or by letting the first beat be
readable from `p = 0`.

A chapter's own heading (the claim the whole chapter makes) reads once, at the first beat, then fades and
moves up by its own height so the beats and the scene get its room. Measure the height in a
`ResizeObserver`; under reduced motion it stays.

The continuity device ends *on* its destination (the slip, the button, the card it delivers to), drawn
over it in z-order, not beside it.

## Drawn paths (a line that draws itself)

`templates/blocks/path-draw.js`:

- Build the path's `d` from the positions of DOM anchors (headings, cards, marks) after layout, and rebuild it
  on resize. The line then follows the real layout at every width.
- Draw it with `stroke-dasharray: L; stroke-dashoffset: L * (1 - p)`, where `L` is `getTotalLength()`.
- For a line through the whole page, use one SVG positioned over the page body, `pointer-events: none`,
  `aria-hidden="true"`.
- Keep a lane: the line stays at least 40px from text on desktop, and runs in a narrow gutter on phones.
- It ends somewhere meaningful (the final action).

## Smooth scrolling

Native scrolling is the default. A smoothing library (for example Lenis) is optional; if you add it, the
engine must read the same `scrollY` it reports, and keyboard, anchor links and `scroll-margin` must still
work. Never hijack scrolling into fixed "slides".

## Jumping to a progress (for screenshots and tests)

The engine honours `?p=0.42` in the URL: it scrolls to 42% of the page after load, which is handy for
sharing a state or reloading into one. `scripts/shoot.mjs` scrolls through the DevTools protocol instead, so it
works on any page. Named anchors (`#pricing`) work as usual.

## Reduced motion

When `prefers-reduced-motion: reduce` is set, the engine reports every chapter at its `reducedAt` value and
stops time-based motion, so the page shows each chapter's readable state. `reducedAt` is 1 (the final state)
by default. An exit chapter, such as the hero's progress out of view, passes `reducedAt: 0` so the hero shows
its resting pose instead of its scrolled-away one. See `phones-a11y.md`.

## Budget

- One `requestAnimationFrame` loop for the whole page, owned by the engine.
- Read layout (`getBoundingClientRect`) once per frame in one pass, or cache section offsets and refresh
  them on resize. Never interleave reads and writes.
- Write only `transform`, `opacity`, `stroke-dashoffset` and WebGL uniforms in the loop.
