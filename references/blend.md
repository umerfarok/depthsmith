# Blending the sample into the full page

The sample proved the concept. Now the whole page has to explain the product, chapter by chapter, with the
same object, motion language and palette.

## 1. Write the argument

Follow `copy.md`: positioning, message hierarchy, then the page as the visitor's questions, each section a
claim with proof, one line per section:

```
hero        <the one thing>, proof: <what the visitor sees or can try>
chapter 1   <process step 1 claim>, proof: <feature, number, screen>
chapter 2   ...
features    <the full capability list, grouped by what the customer gets>
trust       <limits, safety, data handling, who is behind it>
pricing     <plans, what is free>
faq         <the real objections>
close       <the one action, restated>
```

Delete any section with no claim. Order sections by the customer's questions, not by a template.

## 2. Map sections to the story

- Each process chapter shows one step of the product working, with the object in the matching state.
- Dense sections (features, pricing, FAQ) stay readable: the 3D steps back, the continuity device keeps
  going quietly (underlining headings, marking the recommended plan, running down a gutter).
- The device ends at the close. The final screen is a climax: the object's final state, the action, and the
  fastest way to try the product.

## 3. Content rules

- Every feature named is real and current; group them by outcome, with the newest important ones visible.
- Words before decoration: if a chapter's copy does not explain its step, the motion will not save it.
- Real links for every action (sign-up, contact, call, try). External links open in a new tab with
  `rel="noopener"`.
- One h1. Headings in order. Images have alt text; decorative canvases are `aria-hidden`.

## 4. Port into the stack

Keep the engine and blocks; change only how they are mounted.

**React or Next.js**
- 3D components are client components (`"use client"`), mounted with a dynamic import and `ssr: false` or
  inside a `useEffect`, so the server never touches WebGL.
- One renderer per scene, created in an effect, disposed in its cleanup (geometries, materials, textures,
  renderer, listeners).
- Scroll state lives outside React (a plain module with the progress values); components read it in their
  animation frame, so scrolling never re-renders React.
- Reserve each canvas's size in CSS so nothing shifts when it mounts.
- Plain three.js is enough; `@react-three/fiber` is fine if the project already uses it.

**Vue / Svelte / Astro**
- Mount in `onMounted` / `onMount` / a client-only island (`client:only` or `client:visible`).
- Same disposal and same outside-the-framework scroll state.

**Plain HTML**
- ES modules with an import map; the sample scaffold is already this shape.

## 5. Assets

- Logos and marks: SVG, extruded at runtime (`blocks/shapes.js`) rather than loading GLB files when a
  shape is simple.
- Complex models: GLB with Draco or Meshopt compression, under about 500 KB each.
- Phone and reduced-motion stills: rendered from the same scenes with `blocks/stills.js`, saved as WebP,
  sized for the slot (`phones-a11y.md`).

## 6. Keep the user in the loop

After the first full build, verify (`verify.md`), then show the user screenshots of every section before the
critic loop. Concept or palette changes go back to them as rendered side-by-side options.
