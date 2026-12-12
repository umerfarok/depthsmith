# Phones, reduced motion and accessibility

## Phones

Most visitors arrive on a phone. They must get the same story, readable and fast.

- **Below 768px, replace live scenes with stills** rendered from the same scenes (`blocks/stills.js`),
  unless a live scene measures smoothly on a real mid-range phone and the concept needs it.
- Stills sit where the stage was and are sized for it, so no empty gap is left. Gaps where 3D used to be are
  the most common phone failure.
- The continuity device keeps going in a narrow lane at the edge (about 12px), still drawn by scroll.
- Giant display words scale with the viewport (`clamp()`), and never cause horizontal scrolling.
- Every tap target is at least 44px tall. Pad a link to fill its cell and pull the padding back with
  negative margin, so the target grows and the layout does not.
- Test at 375 by 812 and 390 by 844.

## Reduced motion

When `prefers-reduced-motion: reduce` is set:

- every chapter shows its final, readable state (the engine reports `p = 1`);
- no time-based motion, parallax or camera travel;
- drawn paths are drawn whole;
- stills replace live scenes on every screen size if the scene's point is motion.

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
