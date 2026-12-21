# Phones, reduced motion and accessibility

## Phones

Most visitors arrive on a phone. They get the same story, readable and fast.

**The scene.** A phone gets the live scene, simplified (fewer props, a pixel ratio of 1.5, no
transmission), when it holds p95 frames under 20ms on the phone profile of `perf.mjs`: the middle one of
three runs (`verify.md`, Measure). Otherwise it gets stills rendered from
the same scenes (`three.md`, stills). Either way, the scene sits where the stage was, sized for it, with no
empty gap: gaps where 3D used to be are the most common phone failure.

**The object never rests on the words.** Do one of these:

- **Give the object its own box.** The scaffold puts the stage in the top part and pads the words below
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
  and pull back for the overview. The beat's HTML words still carry the meaning.
- An object that leaves the screen leaves it completely: move it by the visible height divided by its
  scale, and finish before the next section's words arrive under it.
- Button labels inside a vignette never wrap (`white-space: nowrap`). A row of options fits one line at
  375 or wraps into even rows, never one option alone on a line.
- A pinned phone screen has no empty bottom third: something from the chapter lives there (its steps,
  labelled, or the product shown). Hide it on short phones (`max-height: 720px`) where the words need the
  room.
- Signature interactions work by touch (tap, drag, scrub) with 44px handles. One that needs a hover does
  not exist on a phone.
- Display words scale with the viewport (`clamp()`) and never cause horizontal scrolling.
- Every tap target is at least 44px tall. Pad a link to fill its cell and pull the padding back with
  negative margin, so the target grows and the layout does not.
- Test at 375 by 812, 390 by 844 and a short phone, 375 by 667. An upright tablet (820 by 1180) is neither a phone nor a
  desktop: a wide scene shows a slice of itself there. Look at the first screen on it.
- Choose a pinned scene's composition by the screen's shape, not its width: words beside the picture where the screen is
  wide, words under it where it is upright, whatever its size. In CSS `(max-width: 767px), (max-aspect-ratio: 9/10)`, and the
  same rule in the scene. By width alone, an upright tablet gets the desktop's composition with a third of it empty.

## Reduced motion

With `prefers-reduced-motion: reduce`, the content and the story stay identical; only the movement goes:

- Every chapter shows its resting, readable state (`motion.md`, reduced motion).
- No idle motion, entrances, parallax or camera travel.
- Drawn lines are drawn whole.
- If a scene's point is motion, stills replace it at every width.
- A control that drives the scene keeps its job without it. Where it chooses between states, it swaps their stills; where
  it scrubs through one movement, it goes, and the two ends of the movement stand side by side. Never a slider that
  changes nothing.
- Nothing is pinned. The stage holds the opening frame behind the opening's words, exactly as the first
  frame of the motion version, and scrolls away with them (`position: absolute` in place of `sticky`). A
  stage moved below the hero leaves the hero's object side empty.
- Every beat gets its own still beside its words (below them on a phone), rendered from the same scene at
  that beat's moment (`three.md`, stills). One still of the final state loses the middle of the story.

## Accessibility

- Canvases, decorative SVGs, drawn lines and giant numerals are `aria-hidden="true"`. A signature
  interaction is a real control with a label.
- Text layered with 3D stays real HTML. A duplicate copy for layering is `aria-hidden`.
- One h1, headings in order, and landmarks (`header`, `main`, `footer`, `nav`).
- Status is never shown by colour alone, and never by fading a row: a row at 35% opacity fails contrast.
  Say the state in words (a badge reading "Waiting" that becomes "Done"), and change the row's border or
  weight as well.
- Focus is visible on every interactive element. Keyboard scrolling and anchor links work. A focused element
  is never hidden under a sticky header or a pinned stage: set `scroll-padding-top` to the header's height
  (WCAG 2.4.11).
- Idle motion that would run past five seconds (an object turning at rest, drifting dust) settles once the
  page has been still for five seconds (the engine's `still`) and wakes when the visitor scrolls, or the page
  has a visible, labelled control that pauses it (WCAG 2.2.2). Motion the visitor drives by scrolling needs
  neither.
- Nothing flashes more than three times a second: a flicker, a strobe, a glitch (WCAG 2.3.1).
- Every drag also works with one tap or click: a slider jumps to the tapped point, and an object turned by
  dragging also turns with buttons and the arrow keys (WCAG 2.5.7).
- A control and its states reach 3:1 against what is next to them: a slider's track and thumb, a toggle on
  and off, a swatch's selected ring (WCAG 1.4.11).
- Text contrast is 4.5:1 for body and 3:1 for large display text at least; `palette.md` aims higher.
- Images have alt text that says what they show. Decorative stills have `alt=""`.
