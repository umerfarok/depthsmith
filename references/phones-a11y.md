# Phones, reduced motion and accessibility

## Phones

Most visitors arrive on a phone. They get the same story, readable and fast.

**The idea survives.** Name the one thing that carries it (the scale at the edge, the line between two houses, the letters on the
sign), and give it room at 375 first: large enough to read, with its numbers. The width it takes comes off the scenery, never off it.

**The scene.** On a slow phone, three.js, a model and their shaders take six seconds or more to show, and a picture takes one. So
ask of each scene what the visitor does with it on a phone:

- **Watches it:** a film framed for the upright screen (`three.md`, "A film": `--height 1.9`), 40 frames, or stills. It fills the screen, and
  the words stand on its calm part: leave them one when you frame it. A wide picture in a box under the words reads as a hole and a strip. Where no
  scene on the page needs more, a phone loads no three.js at all, and shows the best picture of the page first.
- **Handles it:** the live scene, simplified (fewer props, a pixel ratio of 1.5, no transmission), when it holds p95 frames under
  20 ms on the phone profile of `perf.mjs`. Load it when its section comes near, behind the film's last frame or a still.

Either way it sits where the stage was, sized for it, with no empty gap: gaps where 3D used to be are the most common phone failure.

**The object never rests on the words.** Do one of these:

- **Give the object its own box,** when it is live and handled. The scaffold puts the stage in the top part and pads the words below
  it. Size the box from the object's shape: a wide, short object needs about 38svh, and a fixed 50svh
  pushes the words and the action off the first screen.
- **Fit the object above the measured words** on a full-height stage. Read each section's text top
  (`offsetTop`) on load, on resize and after `document.fonts.ready`, and end the object's region there. A
  fixed fraction that clears the words at 812px covers the headline at 667px.
- **Frame the scene for a band of a full-height canvas,** where a smaller canvas would leave a seam:
  `camera.setViewOffset(width, bandHeight, 0, -bandTop, width, height)`, with the camera's aspect set to the band's. The object
  is composed for the band, and the ground runs on above and below it.

**The rest of the phone story:**

- The stage starts under a sticky header, not behind it: set its `top` to the header's height and size it
  from there.
- Words that scroll through the object get a scrim: a background and a soft `box-shadow` spread in the
  ground colour. At rest it matches the ground and shows nothing.
- Printed words on a 3D object are about 6px at 375. Move the camera in on the part each beat is about,
  and pull back for the overview.
- An object that leaves the screen leaves it completely: move it by the visible height divided by its
  scale, and finish before the next section's words arrive under it.
- Button labels inside a vignette never wrap (`white-space: nowrap`). A row of options fits one line at
  375 or wraps into even rows, never one option alone on a line.
- A pinned phone screen has no empty bottom third: something from the chapter lives there (its steps,
  labelled, or the product shown). Hide it on short phones (`max-height: 720px`) where the words need the
  room.
- Signature interactions work by touch (tap, drag, scrub). One that needs a hover does not exist on a phone.
- Display words scale with the viewport (`clamp()`) and never cause horizontal scrolling. Whatever stands outside the screen on
  purpose (letters on their way in, a wide drawing) sits in a box with `overflow: clip`: a phone otherwise makes the whole page as
  wide as the farthest thing, and every fixed layer with it.
  A panel turned in 3D counts as well: it reaches past its own box. On `body` the rule goes to the window and stops nothing; put it on the
  element that holds the page. In a language written from the right, look at every wide picture again: it shows its other end.
- Every tap target is at least 44px tall. Pad a link to fill its cell and pull the padding back with
  negative margin, so the target grows and the layout does not.
- Test at 375 by 812 and on a short phone, 375 by 667. An upright tablet (820 by 1180) is neither a phone nor a
  desktop. Choose a pinned scene's composition by the screen's shape, not its width: words beside the picture where the screen is
  wide, words under it where it is upright, whatever its size. In CSS `(max-width: 767px), (max-aspect-ratio: 1/1)`, and the
  same rule in the scene.

## Reduced motion

With `prefers-reduced-motion: reduce`, the content and the story stay identical; only the movement goes:

- Every chapter shows its resting, readable state, and drawn lines are drawn whole.
- No idle motion, entrances, parallax or camera travel.
- Nothing is pinned. The stage holds the opening frame behind the opening's words, exactly as the first
  frame of the motion version, and scrolls away with them (`position: absolute` in place of `sticky`). A
  stage moved below the hero leaves the hero's object side empty.
- Every beat gets its own still beside its words (below them on a phone), rendered from the same scene at
  that beat's moment. One still of the final state loses the middle of the story.
- A control that drives the scene keeps its job without it. Where it chooses between states, it swaps their stills; where
  it scrubs through one movement, it goes, and the two ends of the movement stand side by side. Never a slider that
  changes nothing.

## Accessibility

- Canvases, decorative SVGs, drawn lines, giant numerals and the second copy of layered type are `aria-hidden="true"`.
- One h1, headings in order, and landmarks (`header`, `main`, `footer`, `nav`).
- Status is never shown by colour alone, and never by fading a row: a row at 35% opacity fails contrast.
  Say the state in words (a badge reading "Waiting" that becomes "Done"), and change the row's border or
  weight as well.
- Focus is visible on every interactive element. Keyboard scrolling and anchor links work. A focused element
  is never hidden under a sticky header or a pinned stage: set `scroll-padding-top` to the header's height
  (WCAG 2.4.11).
- Idle motion that would run past five seconds (an object turning at rest, drifting dust) settles once the
  page has been still for five seconds (`still`, which the engine gives every frame) and wakes when the visitor scrolls, or the
  page has a visible, labelled control that pauses it (WCAG 2.2.2). Motion the visitor drives by scrolling needs
  neither.
- Nothing flashes more than three times a second: a flicker, a strobe, a glitch (WCAG 2.3.1).
- Every drag also works with one tap or click: a slider jumps to the tapped point, and an object turned by
  dragging also turns with buttons and the arrow keys (WCAG 2.5.7).
- A control and its states reach 3:1 against what is next to them: a slider's track and thumb, a toggle on
  and off, a swatch's selected ring (WCAG 1.4.11).
- Text contrast is 4.5:1 for body and 3:1 for large display text at least; `palette.md` aims higher.
- Images have alt text that says what they show. Decorative stills have `alt=""`.
