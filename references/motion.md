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

## Weight without lag

Native scrolling arrives in steps on many inputs: a wheel notch, an arrow key, a page down. A scene that reads
the raw progress steps with it. Give the scene weight instead: `engine.chapter(el, { smooth: 0.12 })` returns
progress that eases toward the scroll with a time constant in seconds. It snaps on a jump (a link, a reload,
`?p=`) and on resize, and is exact under reduced motion, so at rest the page is still a pure function of the
scroll position.

- Smooth what the canvas draws: the camera, the object, its lights. Words pinned beside the scene (a beat, a label
  on the object) may read the same smoothed progress, so the two stay in step: they hold still on screen.
- Never smooth the position of HTML that scrolls with the page. Words, vignettes and anything in the flow move
  with the native scroll, or they swim against it. Inside a smoothed chapter, such HTML reads `progress.raw()`.
- Take the constant from the concept's energy: 0 for crisp, about 0.1 for calm, up to about 0.2 for heavy and
  cinematic. Longer reads as lag.
- `damp(current, target, seconds, dt)` from the engine does the same for one value, such as a camera that
  follows a moving object.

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

Use CSS sticky, not JavaScript pinning. What a pin does to layers and to words over a fixed canvas is in `three.md` ("Where the
canvas lives"). Keep pins to about 2 to 3 viewport heights: a long pin with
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

## Scroll moves

A move says something about its section. Pick one per section from what its words and the product do there, in
the concept's energy (`craft.md`, section 5). None is a default, and one entrance on every section is a template.

| Move | Says | Build |
| --- | --- | --- |
| Scrub a state | The product working: a count runs, a status changes, a route fills | Progress ==> the state, through the story's data (`craft.md`) |
| Lines arrive | A statement, read at the reader's pace | `blocks/lines.js`: each line rises out of its mask on its share of the progress |
| Read along | A long claim, taken in as it passes | `lines.js` by word: each word goes from the muted colour to the ink as the progress passes it |
| Wipe | Before and after, or a screen uncovered | `clip-path: inset()` by progress over the after state |
| Into the product | From the world to the real screen | The camera moves to a screen in the scene, and the kit's HTML takes the frame (`three.md`, "Product screens in the world") |
| Pin and change | One thing in several states | A pinned chapter, or a product tour (above) |
| Stack | A sequence of plans, steps or messages | `moves.js` `createStack()`: sticky cards with stepped tops; the one beneath recedes as the next covers it |
| Sideways | A route, a line, a timeline | `moves.js` `createTrack()`: a horizontal track that holds at each station (above) |
| Through the words | A short claim, made physical | `type-stage.js`: a giant word with this chapter's object between its letters; the next word follows (`three.md`, "Type and objects together") |
| Drawn, then built | A plan becoming the thing | `wire.js` draws the outline by progress, then the solid object fades or grows into it |
| Depth in a frame | A layered screen | Its panels move at slightly different rates, a few pixels apart |
| Ground shift | The mood or the hour changes | Two fixed grounds crossfading by opacity across a section boundary, in the space between the sections' words |
| A drawn line | The product's own line: a chart, a route, a trace | `blocks/path-draw.js` through layout anchors, inside one section (`concept.md`, signature interactions) |
| A line down the page | The story is a route, and the reader travels it | `path-draw.js` `follow()`, from station to station, when the concept earns it (below) |
| A turn of the real thing | A physical product, photoreal, from every side | `blocks/sequence.js`: frames rendered offline by `scripts/model.mjs`, drawn by progress (`three.md`, "A physical product") |

- Split only display text: a heading, a short statement. Body copy stays plain.
- The read-along's muted colour passes 4.5:1 on its ground (`palette.md`), so no word is unreadable halfway.
- A move ends while its words are still in the middle of the screen: nothing is still arriving as it leaves.
- Under reduced motion every move shows its end state exactly: no leftover offset, no half-drawn line.
- A move that runs the length of the page is a device: it comes in on `concept.md`'s terms, and is built as
  below.

## A line down the page

When the concept earns one (`concept.md`, signature interactions), build it so it reads as part of the page:

- **Through the stations.** Its points are layout anchors (`anchor()`): the object, then the thing each chapter
  shows (a reading on the probe, a step's screen), passed on the side away from the words. `path-draw.js` rebuilds
  them on resize and once the fonts load.
- **The tip on the reading line.** Draw by position, not by length. A chapter on the line's host,
  `engine.chapter(host, { start: 0.6, end: 0.6 })`, is the share of the host above 60% of the viewport, and
  `line.follow(p)` draws down to it. The tip stays beside what is being read however far the line swings;
  drawn by length, it runs ahead on the swings and lags on the straights.
- **Stations arrive.** `line.stations` holds each point's share of the length. When `line.progress` passes one,
  that station changes state (a dot fills, a label turns to ink, the chapter's object lands), so the line is
  the story's clock, not a decoration. Write the change only when it flips.
- **Out of the words.** At least 40px from any text, behind the words and the product frames and above the
  grounds. It routes around a heading or a frame, never across one.
- **One stroke.** One width, round caps, and one colour role at 3:1 against every ground it crosses
  (`palette.md`). A glow only on a short line: a blur the length of the page costs frames.
- **On a phone,** run it straight down a gutter beside the words (`buildPoints` sees the host's width), with the
  stations as dots in the gutter, or end it with the story's chapters.
- **It ends where the story ends:** at the last station, not at the footer.
- **Under reduced motion** it is drawn whole, every station in its end state: the engine reports its chapter at 1.

## Scroll-driven CSS

A move that belongs to one element and its own visibility (a wipe, a reveal, a layer's drift) can run on CSS
scroll-driven animations, off the main thread, with no script:

```css
@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) {
    .plate { animation: uncover linear both; animation-timeline: view(); animation-range: entry 10% cover 45%; }
  }
}
@keyframes uncover { from { clip-path: inset(0 0 100% 0); } to { clip-path: inset(0); } }
```

The element's own style is the end state, so a browser without support, and reduced motion, show it complete.
Set `animation-timeline` after the `animation` shorthand, which resets it. When a move must stay in step with the
scene or with another element, drive it from the engine instead, so both read the same progress.

## Scrolling

- Native scrolling is the default. Weight belongs on the scene (Weight without lag). A library that smooths
  the page's own scroll (for example Lenis) is for a concept whose whole page must glide; never use both. With
  one, the engine reads the same `scrollY` it reports, and the keyboard, anchor links and `scroll-margin` still
  work. Never hijack scrolling into fixed slides.
- The engine honours `?p=0.42`: it scrolls to 42% of the page after load, to share or reload a state.

## Reduced motion

The engine reports every chapter at its `reducedAt` value: 1 (the final state) by default, 0 for an exit
chapter such as the hero's progress out of view. What the page shows is in `phones-a11y.md`.

## Budget

- One `requestAnimationFrame` loop for the whole page, owned by the engine. It stops by itself after eight seconds without
  input and starts again at the next. Code that changes the scene from elsewhere (a model that loads late, a timer, a new
  palette) calls `engine.wake()`.
- Read layout once per frame in one pass, or cache section offsets and refresh them on resize. Never
  interleave reads and writes.
- In the loop, write only `transform`, `opacity`, `stroke-dashoffset` and WebGL uniforms, plus `clip-path` or
  `color` on a few elements (a wipe, a read-along). Write only what changed: `lines.js` skips unchanged items.
