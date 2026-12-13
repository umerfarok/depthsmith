# Phones, reduced motion and accessibility

## Phones

Most visitors arrive on a phone. They must get the same story, readable and fast.

- **Below 768px, replace live scenes with stills** rendered from the same scenes (`blocks/stills.js`),
  unless a live scene measures smoothly on a real mid-range phone and the concept needs it.
- Stills sit where the stage was and are sized for it, so no empty gap is left. Gaps where 3D used to be are
  the most common phone failure.
- **Give the object its own box, or fit it above the words you measured.** The scaffold does the first: on
  a phone the stage is the top half and the words are padded below it, so they can never rest under the
  object. Size that box from the object's shape, not a fixed half: a wide, short object (a console, a
  conveyor) needs about 38svh, and a fixed 50svh pushes the words and the action off the first screen. A full-height stage needs the second: fit the object above the words, not into fixed fractions of
  the screen. The words' height
  changes with the phone's height and the font, so a fraction that clears them at 812px covers the headline
  at 667px. Read each section's text top (`offsetTop`) on load, on resize and after `document.fonts.ready`,
  and end the object's region there.
- **Words that scroll through the object get a scrim.** On their way out, words pass over a sticky stage;
  dark text over a dark object, or light over light, disappears. Give the text blocks a background and a soft
  `box-shadow` spread in the ground colour (the scaffold does this below 768px). At rest it matches the
  ground and shows nothing.
- **Printed words on a 3D object are unreadable at full frame on a phone.** Labels, scales and screens
  that are readable at 1440 are about 6px at 375. Move the camera in on the part each beat is about, so its
  printed words are large, and pull back for the overview. The beat's real HTML words still carry the
  meaning.
- **An object that leaves the screen leaves it completely.** Move it by the visible height divided by its
  scale, not by a fixed distance, and finish before the next section's words arrive under it.
- The continuity device keeps going in a narrow lane at the edge (about 12px), still drawn by scroll.
- Giant display words scale with the viewport (`clamp()`), and never cause horizontal scrolling.
- Every tap target is at least 44px tall. Pad a link to fill its cell and pull the padding back with
  negative margin, so the target grows and the layout does not.
- Test at 375 by 812, 390 by 844 and a short phone, 375 by 667.

## Reduced motion

When `prefers-reduced-motion: reduce` is set:

- every chapter shows its resting, readable state: the engine reports each chapter's `reducedAt`, which is 1
  (the final state) by default and 0 for an exit chapter such as the hero's progress out of view;
- no time-based motion, parallax or camera travel;
- drawn paths are drawn whole;
- stills replace live scenes on every screen size if the scene's point is motion;
- the stage becomes a short still between the words (the scaffold makes it 60vh, 50svh on phones): frame
  the camera for that box's aspect, read from `stage.size`, or a scene framed for a full screen is cropped;
- a chapter whose middle beats each show something of their own (words landing on lines, a fold, a stamp)
  gives each beat its own still beside its words, rendered from the scene at that beat's progress. One still
  of the final state loses the middle of the story.

The content and the story stay identical; only the movement goes.

## Accessibility

- Canvases, decorative SVGs, a drawn continuity device and giant numerals are `aria-hidden="true"`.
- Text layered with 3D stays real HTML. When the same word appears twice for layering, hide the duplicate
  from assistive tech (`aria-hidden` on the copy).
- One h1, headings in order, landmarks (`header`, `main`, `footer`, `nav`).
- Status is never conveyed by colour alone.
- Focus is visible on every interactive element; keyboard scrolling and anchor links work.
- Text contrast: 4.5:1 for body, 3:1 for large display text; this skill aims higher (`palette.md`).
- Images have alt text that says what they show; decorative stills have `alt=""`.
