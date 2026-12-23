# Motion and the scroll engine

Story motion is a pure function of scroll position: at the same position the page looks the same, whether you got there by
scrolling down, scrolling up, reloading or following a link. This one rule removes most scroll-animation bugs.
`templates/blocks/engine.js` implements it.

## Progress

- **Page progress** is `scrollY / (documentHeight - viewportHeight)`, from 0 to 1 (`engine.page()`).
- **Chapter progress** `p` is local to a section. `engine.chapter(el, { start, end })` registers one and returns a getter: 0 when
  the section's top reaches the start line of the screen (0 is its top edge, 1 its bottom), 1 when its bottom reaches the end line.
- Map progress to values with `range(p, a, b)` (0 before `a`, 1 after `b`) and an easing. Never accumulate
  state frame by frame (`x += 0.01`); always compute from progress.

```js
import { createEngine, range, ease } from './blocks/engine.js';
const engine = createEngine();
const story = engine.chapter(document.querySelector('#story'));
engine.onFrame(() => {
  const t = ease.inOutCubic(range(story(), 0.1, 0.6));
  object.rotation.y = t * Math.PI;        // same p ==> same rotation, always
});
```

Two kinds of motion run on time instead:

- **Idle motion at rest:** a float or a slow turn, small and added on top of the scroll pose. It settles as `phones-a11y.md` says.
- **Entrances:** a count, a reveal or a stagger may run once, on time, when its section enters. Its final
  state is what the HTML holds, so a reload, a skip or a screenshot shows it complete. Run it with CSS
  transitions or the Web Animations API, outside the frame loop.

Under reduced motion both stop, and the engine reports every chapter at its `reducedAt` value: 1 (the final state) by default, 0
for an exit chapter such as the hero's progress out of view. What the page shows then is in `phones-a11y.md`.

## Weight without lag

Native scrolling arrives in steps on many inputs: a wheel notch, an arrow key, a page down. A scene that reads
the raw progress steps with it. Give the scene weight instead: `engine.chapter(el, { smooth: 0.12 })` returns
progress that eases toward the scroll with a time constant in seconds. It snaps on a jump (a link, a reload)
and is exact under reduced motion, so at rest the page is still a pure function of the scroll position.

- Smooth what the canvas draws: the camera, the object, its lights. Words pinned beside the scene (a beat, a label
  on the object) may read the same smoothed progress, so the two stay in step: they hold still on screen.
- Never smooth the position of HTML that scrolls with the page: it swims against the native scroll. Inside a smoothed chapter,
  such HTML reads `progress.raw()`.
- Take the constant from the concept's energy: 0 for crisp, about 0.1 for calm, up to about 0.2 for heavy and
  cinematic. Longer reads as lag.
- `damp(current, target, seconds, dt)` from the engine does the same for one value, such as a camera that
  follows a moving object.

## Pace and choreography

- Things arrive in the order of the story: the cause before the effect.
- Moves overlap by about a quarter of their length, so the chapter flows instead of stepping.
- Each state settles and holds while the words that explain it are on screen.
- Keyframes come from `layout.md`: the start, middle and end of every chapter. The system's two or three easings carry them all.
- The visitor's hand is the clock. A big change over a short scroll is a blow, the same change over two screens is a slow turn:
  give each chapter the length its meaning has, and the peak (`concept.md`) the longest hold.

## Pinning

A pinned chapter is a tall section with a `position: sticky` stage inside:

```html
<section class="chapter" style="height: 300vh">
  <div class="stage" style="position: sticky; top: 0; height: 100vh">...</div>
</section>
```

Use CSS sticky, not JavaScript pinning. What a pin does to layers and to words over a fixed canvas is in `three.md` ("Where the
canvas lives"). Give a pin about one to one and a half screens of scrolling for each thing
that changes in it: a long pin with nothing changing feels broken.

When one stage serves several sections (the hero and a chapter, as in the scaffold), put it first in a
wrapper with them. Keep its height in the flow, and pull the first section up over it with a negative
`margin-top`. A negative `margin-bottom` on the stage looks the same at first, but keeps it pinned a full viewport past the
wrapper, over the next section.

## Hand-offs

The next words arrive while the last ones leave. Scroll through every boundary and check that no screen
shows only the object, or nothing, for more than about half a viewport of scrolling. Close a gap by
overlapping the sections, or by making the first beat readable from `p = 0`.

A chapter's own heading reads once, at the first beat, then fades and moves up by its own height so the
beats and the scene get its room. Measure the height in a `ResizeObserver`; under reduced motion, it
stays.

**What goes through.** The thread (`concept.md`) crosses every boundary, and the plan says as what. Ways to make it cross:

| The next part starts with | Build |
| --- | --- |
| The same thing, moved | One element or one canvas over both parts; its place is read from an anchor in each |
| The same thing, seen anew | The camera goes on into it or out of it, and the next part begins at that distance |
| Its shape | A window, a card, a cut-out whose outline is the thing's own, at the same place and size as it was left |
| Its state | The number, the label or the stamp it was given, on the first thing the next part shows |
| Its light or its ground | The colour it stood on grows into the next ground (Ground shift, below) |

Whatever holds it wears `data-thread`: `shoot.mjs --walk` says how much of the way down it is on the screen, and where it is gone.
A scene that holds it for a part of its chapter only sets and removes the attribute itself. `shoot.mjs --at joins` shows every
passage as a row of five pictures: a row in which one thing ends and an unrelated one begins is a cut. A page may have one, where
the story turns.

Anything that travels with the scroll ends *on* its destination (the card, the button, the slot it
delivers to), over it in z-order, not beside it.

## Scroll moves

A move says something about its section. Pick one per section by what the visitor knows after it that they did not know before:
"it arrived nicely" is no answer, and then the section holds still. None is a default, and one entrance on every section is a
template.

| Move | Says | Build |
| --- | --- | --- |
| Scrub a state | The product working: a count runs, a status changes, a route fills | Progress ==> the state, through the story's data |
| Lines arrive | A statement, read at the reader's pace | `blocks/lines.js`: each line rises out of its mask on its share of the progress |
| Read along | A long claim, taken in as it passes | `lines.js` by word: each word goes from the muted colour to the ink as the progress passes it |
| Wipe | Before and after, or a screen uncovered | `clip-path: inset()` by progress over the after state |
| Into the product | From the world to the real screen | The camera moves to a screen in the scene, and the kit's HTML takes the frame (`three.md`, "Product screens in the world") |
| Pin and change | One thing in several states | A pinned chapter, or a product tour (below) |
| Stack | A sequence of plans, steps or messages | `moves.js` `createStack()`: sticky cards with stepped tops; the one beneath recedes as the next covers it |
| Sideways | A route, a line, a timeline | `moves.js` `createTrack()` (below) |
| Through the words | A short claim, made physical | `type-stage.js`: a giant word with this chapter's object between its letters; the next word follows |
| Drawn, then built | A plan becoming the thing | `wire.js` draws the outline by progress, then the solid object fades or grows into it |
| Depth in a frame | A layered screen | Its panels move at slightly different rates, a few pixels apart |
| Ground shift | The mood or the hour changes | Two fixed grounds crossfading by opacity across a section boundary, in the space between the sections' words |
| A drawn line | The product's own line: a chart, a route, a trace | `blocks/path-draw.js` through layout anchors, inside one section |
| A line down the page | The story is a route, and the reader travels it | `path-draw.js` `follow()`, from station to station (below) |
| A film of it | The real thing, near enough to touch: a detail, an opening, a turn | `model.mjs --film`, then `blocks/sequence.js` by progress (`three.md`, "A film") |

- Split only display text: a heading, a short statement. Body copy stays plain.
- The read-along's muted colour passes 4.5:1 on its ground, so no word is unreadable halfway.
- A move ends while its words are still in the middle of the screen: nothing is still arriving as it leaves.
- Under reduced motion every move shows its end state exactly: no leftover offset, no half-drawn line.

**In CSS alone.** A move that belongs to one element and its own visibility (a wipe, a reveal, a layer's drift) can run off the
main thread, with no script: `animation-timeline: view()`, set after the `animation` shorthand, which resets it, and inside
`@supports` and `prefers-reduced-motion: no-preference`. The element's own style is the end state, so every other browser shows it
complete. A move that must stay in step with the scene or with another element reads the engine's progress.

## Horizontal tracks

A pinned chapter whose words slide sideways. `createTrack(rail, { hold })` measures the stations, holds at each so it can be
read, and returns where it is, so the scene moves with the words. The section is about 100vh high per station, its pin sticky with
`overflow: hidden`, and the rail an `<ol>` in a flex row, each station `flex: 0 0 100vw` or a fixed share.

- A panel that carries the words is as tall as the station on show: measure each station and clip the panel's paper to it
  (`clip-path` on a `::after`), or a short station hangs in an empty card.
- Where a station frames the object on the left, the words step right by the room left over, so they do not sit in the same
  corner at every station.
- Under reduced motion, and on phones too narrow for a station, the rail becomes a vertical list in normal
  flow (`transform: none; flex-direction: column; width: auto`).

## Product tours

Where one product window shows several screens (a route planner's map, its driver list and its delivery proof),
the window holds still and its screens change as their words pass. Two columns: the stops, each an `<article>` about 75vh tall, and
the window, `position: sticky` and centred, with the product's navigation and every screen stacked in one grid cell.

- The current screen belongs to the last stop whose top has passed a line. Beside the window, the line is
  half the viewport. Under a window that sticks above the words, it is a third of the way down the room
  left below the window.
- Everything that names the screen changes together: the navigation's current item and its open group,
  the address bar's path, and the screen. Under reduced motion they swap without a transition.
- The stops carry the claims and the links, in the page's type. Readers and search engines read them; the
  window is `aria-hidden`.
- On a phone the window sticks under the header, with the navigation hidden the way the product hides it
  on a phone, and the words scroll below it. Check at 375 by 667 that each stop's words fit the room left.

## A line down the page

When the concept earns one (`concept.md`, signature interactions), build it so it reads as part of the page:

- **Through the stations.** Its points are layout anchors (`anchor()`): the object, then the thing each chapter
  shows, passed on the side away from the words. `path-draw.js` rebuilds them on resize and once the fonts load.
- **The tip on the reading line.** Draw by position, not by length. A chapter on the line's host,
  `engine.chapter(host, { start: 0.6, end: 0.6 })`, is the share of the host above 60% of the viewport, and
  `line.follow(p)` draws down to it. Drawn by length, the tip runs ahead on the swings and lags on the straights.
- **Stations arrive.** `line.stations` holds each point's share of the length. When `line.progress` passes one,
  that station changes state (a dot fills, a label turns to ink, the chapter's object lands), so the line is
  the story's clock, not a decoration. Write the change only when it flips.
- **Out of the words.** At least 40px from any text, behind the words and the product frames and above the
  grounds. It routes around a heading or a frame, never across one.
- **One stroke.** One width, round caps, and one colour role at 3:1 against every ground it crosses. A glow only on a short line:
  a blur the length of the page costs frames.
- **On a phone,** run it straight down a gutter beside the words, with the stations as dots in it, or end it with the story's
  chapters.
- **It ends where the story ends:** at the last station, not at the footer.

## Scrolling

Native scrolling is the default, with the weight on the scene. A library that smooths the page's own scroll (for example Lenis) is
for a concept whose whole page must glide; never use both, and check that the keyboard and anchor links still work. Never hijack
scrolling into fixed slides.

## Budget

- One `requestAnimationFrame` loop for the whole page, owned by the engine. It stops by itself after eight seconds without
  input and starts again at the next. Code that changes the scene from elsewhere (a model that loads late, a timer, a new
  palette) calls `engine.wake()`.
- Read layout once per frame in one pass, or cache section offsets and refresh them on resize. Never
  interleave reads and writes.
- In the loop, write only `transform`, `opacity`, `stroke-dashoffset` and WebGL uniforms, plus `clip-path` or
  `color` on a few elements (a wipe, a read-along). Write only what changed.
