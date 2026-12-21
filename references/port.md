# Porting the example into the project

The approved example is the page. Porting moves it into the project's own stack without changing what it
says or how it looks: same sections, same words, same object, same motion. Anything you would like to
change goes back to the user first.

## 1. Keep everything

- Every section, sentence, number, plan, question and link in the example comes across. Run the content
  diff between the example and the ported page as well as against the old page: the port loses nothing.
- Every link from `content.md` points to a real route of the project; the routes the old page linked to are
  still linked.
- If the project has other pages that repeat the same facts (a pricing page, `llms.txt`, structured data),
  update them in the same change when the example corrected a fact, so the site never states two values.

## 2. Content rules

- Every feature named is real and current; group them by outcome, with the newest important ones visible.
- Real links for every action (sign-up, contact, call, try). External links open in a new tab with
  `rel="noopener"`.
- One h1. Headings in order. Images have alt text; decorative canvases are `aria-hidden`.
- Every word is in the HTML the server or the build sends (`seo.md`). Collapsed answers stay in the DOM.

## 3. Port into the stack

Keep the engine and blocks; change only how they are mounted.

Product vignettes (`craft.md`, section 2) become components with their data in one module (the story's
customer, item, amounts and dates), so every vignette and every 3D label keeps showing the same story.
Where the landing page can import the product's own UI components (a monorepo, a shared package), build the
vignettes from them with the story's data: they are the kit, exact by construction. Otherwise `kit.css` ports as
it is. Either way, reuse the look, not the data fetching: a vignette never calls the product's API.

**React or Next.js**
- 3D components are client components (`"use client"`), mounted with a dynamic import and `ssr: false` or
  inside a `useEffect`, so the server never touches WebGL.
- One renderer per scene, created in an effect, disposed in its cleanup (geometries, materials, textures,
  renderer, listeners).
- Scroll state lives outside React (a plain module with the progress values); components read it in their
  animation frame, so scrolling never re-renders React.
- Reserve each canvas's size in CSS so nothing shifts when it mounts.
- Plain three.js is enough; `@react-three/fiber` is fine if the project already uses it.
- A single-page app that pre-renders route shells at build (Vite plus a prerender step) must include the
  page's text in that shell, not only an empty root.

**Vue / Svelte / Astro**
- Mount in `onMounted` / `onMount` / a client-only island (`client:only` or `client:visible`).
- Same disposal and same outside-the-framework scroll state.

**Plain HTML**
- ES modules with an import map; the example is already this shape.

**The identity**
- `palette.css` becomes the page's theme in the project's own form (CSS variables, a Tailwind theme), once. The scene
  keeps reading it through `blocks/theme.js`, without `accept: true`: a visitor's page has one palette.
- The favicon, the touch icon and the social image come from the mark in the chosen palette (`seo.md`).
- The rest of the product keeps its own theme. Restyling the app, the docs or the emails is another job, offered and
  never done along the way.

## 4. Assets

- Logos and marks: SVG, extruded at runtime (`blocks/shapes.js`) rather than loading GLB files when a
  shape is simple.
- Complex models: GLB with Draco or Meshopt compression, under about 500 KB each, textures as KTX2
  (`three.md`).
- Pre-rendered sequences: the frames as WebP or AVIF files, a desktop set and a phone set, with frame 0 as the
  poster in the HTML (`blocks/sequence.js`).
- The page without WebGL: check `canRender3D()` before creating the stage. Without it, the poster stills stay,
  every word shows and every control that does not need the scene works (`verify.md`, `--no-3d`).
- Phone and reduced-motion stills: rendered from the same scenes with `blocks/stills.js`, saved as WebP,
  sized for the slot (`phones-a11y.md`).
- Fonts self-hosted or from the project's existing font package, with sized fallbacks (`seo.md`).

## 5. Check the port

Run `verify.md` on the ported page in the project's dev server and its production build, then the parity
check (`critique.md`, loop). Show the user every section at desktop and phone before calling it done.
