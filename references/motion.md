# The scroll engine

Story motion is a pure function of scroll position. Given the same scroll position, the page looks the
same, whether you got there by scrolling down, scrolling up, reloading or following a link. This one rule
removes most scroll-animation bugs. `templates/blocks/engine.js` implements it.

## Progress

- **Page progress** `P` is `scrollY / (documentHeight - viewportHeight)`, from 0 to 1.
- **Chapter progress** `p` is local to a section: 0 when its top reaches a start line, 1 when its bottom
  reaches an end line. `engine.chapter(el, { start, end })` registers one and returns a getter.
- Map progress to values with `range(p, a, b)` (0 before `a`, 1 after `b`) and an easing. Never accumulate
  state frame by frame (`x += 0.01`); always compute from progress.

```js
import { createEngine, range, ease } from '../blocks/engine.js';
const engine = createEngine();
const story = engine.chapter(document.querySelector('#story'));
engine.onFrame(() => {
  const t = ease.inOutCubic(range(story(), 0.1, 0.6));
  object.rotation.y = t * Math.PI;        // same p ==> same rotation, always
});
```

## Two kinds of motion that run on time

- **Idle motion at rest:** a float or a slow turn, small and added on top of the scroll pose. The scroll
  pose decides where things are.
- **Entrances:** a count, a reveal or a stagger may run once, on time, when its section enters. Its final
  state is what the HTML holds, so a reload, a skip or a screenshot shows it complete. Run it with CSS
  transitions or the Web Animations API, outside the frame loop.

Both stop under reduced motion.

## Easing, pace and choreography

The concept's system names two or three easings, each with a duration or a share of a chapter
(`craft.md`, section 5), and everything uses them. Within a chapter:

- things arrive in the order of the story: the cause before the effect;
- moves overlap by about a quarter of their length, so the chapter flows instead of stepping;
- each state settles and holds while the words that explain it are on screen;
- keyframes come from `layout.md`: the start, middle and end of every chapter.

## Pinning

A pinned chapter is a tall section with a `position: sticky` stage inside:

```html
<section class="chapter" style="height: 300vh">
  <div class="stage" style="position: sticky; top: 0; height: 100vh">...</div>
</section>
```

Use CSS sticky, not JavaScript pinning. Keep pins to about 2 to 3 viewport heights: a long pin with
nothing changing feels broken.

When one stage serves several sections (the hero and a chapter, as in the scaffold), put it first in a
wrapper with them. Keep its height in the flow, and pull the first section up over it with a negative
`margin-top`. The stage then stays pinned exactly as long as the wrapper lasts. A negative `margin-bottom`
on the stage looks the same at first, but keeps the stage pinned a full viewport past the wrapper, over the
next section.

## Horizontal tracks

A horizontal track is a pinned chapter whose words slide sideways:

```html
<section class="chapter track" id="route">        <!-- height: about 100vh per station -->
  <div class="pin">                                <!-- sticky, 100vh, overflow: hidden -->
    <ol class="rail">                              <!-- display: flex; width: calc(N * 100vw) -->
      <li class="station">...</li>                 <!-- flex: 0 0 100vw, or a fixed share -->
    </ol>
  </div>
</section>
```

- Move the rail with `transform: translateX(-p * (railWidth - viewportWidth))`. Measure the widths on
  every resize, never once.
- Map progress through a stepped curve (hold, move, hold), so every station is fully readable for a share
  of the scroll, and the 3D object stops at its station at the same moments.
- A list of stations is an `<ol>`: the order is the content.
- A panel that carries the station's words (a docket, a card) is as tall as the station on show. Give the
  rail `align-items: flex-start`, measure each station, and clip the panel's paper to the current one:
  `clip-path: inset(var(--cut) 0 var(--fit) 0)` on a `::after`, with `filter: drop-shadow()` on the panel
  so the shadow follows the clip. Whatever sits under the panel moves up by the same `--fit`.
- Re-measure on a `ResizeObserver` over every station, not only the pin: the web font arriving reflows the
  words without resizing the screen.
- Move the panel with the camera. Where a station frames the object on the left, the panel steps right by
  the room left over, so it does not sit in the same corner at every station.
- Under reduced motion, and on phones too narrow for a station, the rail becomes a vertical list in normal
  flow (`transform: none; flex-direction: column; width: auto`).

## Product tours

Where one product window shows several screens (a log tool's search, its trace view and its alert rules),
the window holds still and its screens change as their words pass:

```html
<div class="tour">                                  <!-- grid: the words, then the window -->
  <div class="stops">
    <article class="stop" data-screen="search">...</article>   <!-- min-height: about 75vh -->
  </div>
  <div class="window" aria-hidden="true">           <!-- position: sticky, centred in the viewport -->
    <nav>...</nav>                                  <!-- the product's own navigation -->
    <div class="screens">                           <!-- one grid cell; every screen stacked in it -->
      <div class="screen" data-screen="search">...</div>
    </div>
  </div>
</div>
```

- The current screen belongs to the last stop whose top has passed a line. Beside the window, the line is
  half the viewport. Under a window that sticks above the words, it is a third of the way down the room
  left below the window. Read the stops' positions on scroll, in one `requestAnimationFrame`.
- Everything that names the screen changes together: the navigation's current item and its open group,
  the address bar's path, and the screen.
- The stops carry the claims and the links, in the page's type. Readers and search engines read them; the
  window is `aria-hidden`.
- On a phone the window sticks under the header, with the navigation hidden the way the product hides it
  on a phone, and the words scroll below it. Check at 375 by 667 that each stop's words fit the room left.
- Under reduced motion, the screens swap without a transition.

## Hand-offs

The next words arrive while the last ones leave. Scroll through every boundary and check that no screen
shows only the object, or nothing, for more than about half a viewport of scrolling. Close a gap by
overlapping the sections, or by making the first beat readable from `p = 0`.

A chapter's own heading reads once, at the first beat, then fades and moves up by its own height so the
beats and the scene get its room. Measure the height in a `ResizeObserver`; under reduced motion, it
stays.

Anything that travels with the scroll ends *on* its destination (the card, the button, the slot it
delivers to), over it in z-order, not beside it.

`templates/blocks/path-draw.js` draws an SVG line through layout anchors by progress. Use it inside one
section, where the product's own output is a line (`concept.md`, signature interactions).

## Scrolling

- Native scrolling is the default. A smoothing library (for example Lenis) is optional. If you add one,
  the engine reads the same `scrollY` it reports, and the keyboard, anchor links and `scroll-margin` still
  work. Never hijack scrolling into fixed slides.
- The engine honours `?p=0.42`: it scrolls to 42% of the page after load, to share or reload a state.

## Reduced motion

The engine reports every chapter at its `reducedAt` value: 1 (the final state) by default, 0 for an exit
chapter such as the hero's progress out of view. What the page shows is in `phones-a11y.md`.

## Budget

- One `requestAnimationFrame` loop for the whole page, owned by the engine.
- Read layout once per frame in one pass, or cache section offsets and refresh them on resize. Never
  interleave reads and writes.
- In the loop, write only `transform`, `opacity`, `stroke-dashoffset` and WebGL uniforms.
