# The page in the project's own stack

Where the project runs on this machine, the page is built here from the opening on, and nothing is ported: read sections 2 and 3, and use
the project's build for every check. Work on a branch or in a copy, and leave uncommitted work alone.

A page built as `.depthsmith/example.html` is moved in once, after the review's fixes. It moves without changing what it says or how it
looks; anything you would like to change goes back to the user first. All four sections are for that.

## 1. Keep everything

- Every section, sentence, number, plan, question and link in the example comes across, in the HTML the server or the build
  sends (`seo.md`). Collapsed answers stay in the DOM.
- Every link points to a real route of the project; the routes the old page linked to are still linked.
- If the project has other pages that repeat the same facts (a pricing page, `llms.txt`, structured data),
  update them in the same change when the example corrected a fact, so the site never states two values.

## 2. Mount it, and take it down

Keep the engine and blocks; change only how they are mounted. An app changes pages without loading them, so whatever the page
starts, it also stops. Put the example's script in one function that builds the scene and returns what takes it down. Every
framework calls the two halves the same way:

```js
// page.js: the words and the controls, with no three.js in it
export function mount(root) {
  const engine = createEngine(), { signal } = engine, story = engine.chapter(root.querySelector('.chapter'));
  let scene = null;
  root.querySelector('.run').addEventListener('click', run, { signal });     // gone with the engine
  engine.onFrame(() => scene?.draw(story()));
  if (canRender3D()) import('./scene.js')                                     // without it, the stills stay
    .then(({ createScene }) => (signal.aborted ? null : createScene(root.querySelector('.stage'), { signal })))
    .then((made) => { scene = made; engine.wake(); });
  return engine.dispose;
}

// scene.js: everything that needs three.js
export async function createScene(container, { signal }) {
  const stage = createStage(container);
  signal.addEventListener('abort', stage.dispose);                            // while it still loads, too; the finish goes with it
  // the objects, with await breathe() between them, as in the example
  if (!(await stage.warm())) return null;                                     // the visitor has left meanwhile
  return { draw(progress) { pose(progress); stage.render(); } };
}
```

- **Mounting.** The visitor may leave at any moment, the one in which `scene.js` is still on its way included. So everything hangs
  on the engine's `signal`: every listener on `window`, `document` or a control takes it, and every other block with a `dispose()`
  is called when it aborts.
- Install the three.js the example ran on, exactly (`npm install --save-exact three@0.170.0`), unless the project has its own
  (`three.md`, The version).
- The app's own style sheet reaches into the page: a rule for `header`, `footer` or `section h2` written for the old one still
  applies. Give what the page starts from one root class, move the old page's rules out of the global sheet, keep there what the
  other pages use, and look at those pages again.
- Product vignettes become components with their data in one module. Where the landing page can import the product's own UI
  components (a monorepo, a shared package), build the vignettes from them with the story's data; otherwise `kit.css` ports as
  it is. Either way a vignette never calls the product's API.

**React or Next.js**
- One client component (`"use client"`) with `useEffect(() => mount(ref.current), [])`. The server never touches WebGL, and the
  words stay in server components around it. In development, strict mode mounts everything twice: a page that breaks there has a
  cleanup that is not whole.
- The scene's files start with the HTML and not when the page mounts: call `preload('/thing.glb', { as: 'fetch', crossOrigin:
  'anonymous', fetchPriority: 'low' })` from `react-dom` while the component renders, and `import('./scene.js')` where its module
  loads, outside the effect: on a phone that is half a second. The server loads that module too, so nothing in `scene.js` touches
  `window` before `mount()`.
- Text that a block takes apart (`splitText`, `type-stage.js`) never changes from React afterwards: give it a `key`, so a new
  text is a new element.
- Scroll state lives outside React (a plain module with the progress values); components read it in their
  animation frame, so scrolling never re-renders React. `@react-three/fiber` is fine if the project already uses it.
- **A single-page app** (Vite, no server) sends an empty `<div id="root">`: the words exist only once its script has run, and many
  crawlers never run it. Let the build write them in, with nothing to install:
  1. Put the routes in `App.jsx`. A file `words.jsx` exports `words = (path) => renderToString(<StaticRouter location={path}><App
     /></StaticRouter>)`, from `react-dom/server`.
  2. The build runs `vite build`, then `vite build --ssr src/words.jsx --outDir .words`, then a short script that puts `words('/')`
     inside the root of `dist/index.html`, and fails when it does not find the empty root.
  3. `main.jsx` calls `hydrateRoot` when the root has children, `createRoot` when it has none. The host answers other routes with
     the same file, so the script adds `<script>if (location.pathname !== '/') document.getElementById('root').textContent =
     ''</script>` right after the root.
  4. Nothing reads `window` or `matchMedia` while it renders: that belongs in the effect.

**Vue / Svelte / Astro**
- Call `mount()` in `onMounted` / `onMount` / a client-only island (`client:only` or `client:visible`), and what it returned in
  `onUnmounted` / the return of `onMount` / before `astro:before-swap`. The words stay outside a client-only island, or they are
  not in the HTML. Same outside-the-framework scroll state.

**Plain HTML, or no site yet**
- ES modules with an import map; the example is already this shape. Copy only what the page loads (the page, its styles and
  scripts, the blocks it imports, `palette.css`, stills, models, fonts) to where the site is served from. With no site yet, that is
  a new `site/` folder with `index.html` in it, ready to upload to any host.

**The identity**
- `palette.css` becomes the page's theme in the project's own form (CSS variables, a Tailwind theme), once. The scene
  keeps reading it through `blocks/theme.js`.
- The favicon, the touch icon and the social image come from the mark in the chosen palette (`seo.md`).
- The rest of the product keeps its own theme. Restyling it is another job, offered and never done along the way.

## 3. Assets

- A simple logo stays SVG, extruded at runtime. Models: check that the host compresses `.glb` on the way out; many
  leave it as it is, and compressed it is a third of the size.
- Pre-rendered sequences: a desktop set and a phone set, with frame 0 as the poster in the HTML.
- Phone, reduced-motion and no-WebGL stills: saved as WebP from the same scenes (`three.md`, "Stills"), sized for the slot.
- Fonts self-hosted or from the project's existing font package, with sized fallbacks (`seo.md`).

## 4. Check the port

Run `verify.md` on the ported page in the project's dev server and its production build, with `perf.mjs --away` in an app, then
the parity check (`critique.md`, The review). Show the user every section at desktop and phone before calling it done.
