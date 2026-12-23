# Product research

The concept comes from what is true about this product, and you cannot invent from facts you do not have.

## 1. Read what exists, in this order

1. **The project**, when the page lives in or next to the product:
   - README and docs;
   - routes and pages: what can a user actually do? List the screens;
   - pricing tables, plan limits, feature flags, entitlements: these are the honest feature list;
   - existing marketing copy, meta descriptions, emails, onboarding text: the product's own voice;
   - brand assets: guidelines, logo files (SVG preferred), fonts in use, and the brand colours the team names;
   - **the product's theme,** when it has an interface: `node <skill>/scripts/tokens.mjs <source> --out .depthsmith/product.md`
     lists the colours its screens really use, its variables for every theme, its type, shape and motion, its icon set and UI
     primitives, and the files that define the themes a customer can choose. Read those files next: the palette and the
     product kit start here (`palette.md`, `craft.md`). Without the source (a hosted shop, a site builder), read the live
     pages instead: `shoot.mjs <url> --styles 'h1' --styles 'a[class*=btn], button' --styles 'body'`;
   - numbers that are real: limits, latencies, counts, prices, languages, integrations;
   - **proof:** customer logos the user may show, quotes with names, real counts, press, ratings, case studies. Note which
     may be published.
2. **What will show the product** (`craft.md`, section 2). For each feature, or each thing it sells:
   - **software:** the screen it lives on, with its field names, statuses, columns, labels, currencies and limits, read from the
     components, the app or its screenshots;
   - **software without a screen** (a command, an API, a library): run it, and keep a real call and its real output;
   - **a physical product:** its photographs, models, materials, measurements and packaging;
   - **a service or a place:** what the customer receives or sees, and its photographs. Open every photograph: write down what
     is on it, its light, its angle, its size in pixels, and whether it can fill a screen.
   **Every picture there is.** Gather the photographs of the live page, the product's own screens, its shop and its posts on one sheet
   (`sheet.mjs`), and look at them before you think of making anything. A good photograph of the real thing is worth more than any
   scene, and leaving out one the old page shows is a cut like any other.
3. **The live site**, if there is one. Read its text, not only its look. Note what it explains badly.
4. **What the user said** in this conversation, including what they rejected before.

Never invent features, numbers, customers, people or quotes. A truth with no source is not a truth.

**When the product exists only as a description,** the user's own words are the source. Mark those truths "from the user" in
the brief, and ask only for a fact the page cannot do without. The story will still need figures to show the product working (a
word count, a rate, a reading): use them as clearly labelled examples ("an example month"), and never present an example as a
customer, a result or a statistic.

**When there is no old page,** nothing holds the new one to the facts, so make the list yourself: `.depthsmith/facts.txt`,
one fact on a line, every figure (in numerals), limit, promise and proper noun from the README, the documents and the user's
words. `content-diff.mjs` holds the new page to it (`verify.md`).

**What only the user can give.** Collect it here and ask for it once, at the first stop, not when a review finds it missing:

- photographs of what is sold, and for a physical product several angles under neutral light, its CAD or GLB model, and any
  renders the team has.
  When the trade is alive (animals, people, plants, food) and there are none, do not only ask. Find three to five that would do in a
  free library (Unsplash, Pexels, Wikimedia Commons), look at them there, and send their addresses with the opening, each with its
  licence and the section it is for: one "yes" then settles it. No one in them is shown as staff or a customer;
- official logo files the project lacks;
- a way to see the real screens the page will show: a running app or preview you may open, a Storybook, or
  screenshots of each screen at desktop and phone width;
- permission to download CC0 textures, HDRIs and models (Poly Haven, ambientCG) for the world. Look first at what this machine
  can make itself: `node <skill>/scripts/model.mjs --which` finds Blender, which models and photographs an object with no
  download (`three.md`, "Where the object comes from"). Write the answer in `state.md`.

A download needs the user's yes. Without one, make it in Blender or in code.

## 2. Inventory the current page

Everything the current page says is the floor for the new one: visitors, search engines and assistants rely on it, and the team
wrote it for reasons you may not know. A redesign may regroup, rephrase, shorten a sentence or add new truths. It never silently
drops one.

1. Capture the rendered page, so content built by JavaScript and collapsed answers are included, and see how each section
   presents its content:

   ```bash
   node <skill>/scripts/shoot.mjs <live url> --widths 1440,375 --content --at 0,0.1,0.2,0.3,0.4,0.5,0.6,0.7,0.8,0.9,1 --sheet --out .depthsmith/before
   ```

   This writes `content-w1440.json` and `content-w375.json` (headings, text blocks, links, prices, counts) beside the shots.
2. Fill `templates/content.md` as `.depthsmith/content.md`: every section of the current page in order,
   with what it claims, its numbers, its lists, its plans and their limits, its questions, its links and
   its calls to action. A long, detailed page stays long and detailed.
3. Read the routes it links to (features, pricing, docs, comparisons). They tell you which details the team
   considers important enough for their own page, and the new page keeps every one of those links.

What the code holds and the page does not show (an edition behind a flag, copy no page mounts) is not what the page says. Do not plan
with it: list it for the owner, above all where it contradicts the page.

If something on the current page is wrong or out of date (a count that no longer matches the product, a
retired feature), correct it from the source and note the correction in `content.md`. Anything you think should go is the
user's decision: ask at the first stop, with the list.

## 3. Scan the category, then open the trade

Shoot the first screens of three to five competitors or sites of the category (search for "<category> software", the
product's alternatives, or the sites the user named): `shoot.mjs <url> --widths 1440 --clean --out .depthsmith/category/<name>`.
For each, write one line on the visual device and one on the story. The clichés they share go in the brief: the concepts must
avoid them, or subvert them on purpose. When you cannot browse, do this from what you know, say so in the brief, and list the
sites the user should glance at before trusting it.

**Then leave the websites and open the trade.** Follow `trade.md`: eight to twelve of its own things and five insider facts, in
`.depthsmith/trade.md`. Competitors' sites say what to avoid; the trade's things say what this page should look like.

## 4. Set the bar

The bar says how finished the page must be. It holds at least six best-in-class pages of three different characters, half of them
or more from this product's own field:

1. the sites the user named;
2. two award-level scroll or 3D sites, such as Awwwards sites of the day in a related field;
3. one site from outside the category that this buyer already loves;
4. one or two best-in-class product sites in or near the category, whose dense sections show their
   product well.

```bash
node <skill>/scripts/shoot.mjs <url> --widths 1440,375 --at 0,0.12,0.25,0.4,0.55,0.7,0.85 --settle 2500 --clean --sheet --out .depthsmith/bar/<name>
```

One command a site, three at a time; a site that takes more than a minute gets one command per width. On other people's sites:

- `--clean` hides cookie banners, pop-ups and dialogs. Nothing is clicked.
- `--wheel 12000` turns the mouse wheel, for the many award sites that scroll by their own script and show their first screen at
  every stop without it.
- A sheet that shows a loader, or a `stuck` problem, is not a shot of the site: run it once more with `--wait 25000`, and take
  the next site after two tries.
- A site that answers with a robot check, or closes the connection, is left alone: take the next one. Never try to pass the check.

Only when the search finds nothing, start from these, which opened at the first try in December 2026 (used every time, they make
every page alike): one object lit like a photograph (press.stripe.com, teenage.engineering); a machine on a field of colour
(candela.com, rivian.com); type and people at full size (landonorris.com, with `--wheel`); cloth, paper and quiet (toa.st,
kinfolk.com); real screens, sharp and close (linear.app); plain words and the action first (octopus.energy).

Look at every sheet. Write `.depthsmith/bar.md`: for each site and screen, its layers (ground, structure, words, product, small
detail, motion) and the job each does; then the five devices this page most needs to reach that level. Take the level and the
devices, never the look: no palette, layout, object or wording comes across.

The bar is shots you looked at, never sites you remember. If you cannot shoot, ask the user for screenshots of the pages they
admire. With none, there is no bar: say so, and claim no level.

## 5. Write the brief

Fill `templates/brief.md` as `.depthsmith/brief.md`. The concept step leans on three parts:

- **The one thing:** what only this product does, in one sentence. If you cannot write it, research more.
- **The process:** the 3 to 6 steps from first contact to outcome. It becomes the scroll story.
- **Verbs, nouns and numbers:** a real limit or figure is a stronger image than an adjective, and the
  verbs become the signature interactions.

Then start `.depthsmith/state.md` from `templates/state.md`, with every decision and rule the user has given so far.

## 6. Check before moving on

- Can you explain the product to a stranger in two sentences without jargon?
- Do you have at least eight truths with proof, and the one action the page must get?
- Do you know which brand assets are fixed (logo, colours, fonts) and which are open?
- If it has an interface, is `.depthsmith/product.md` written, and have you read the theme files it lists?
- If a page exists, is every one of its sections in `content.md`? If not, is `facts.txt` written?
- Do you have the real product for every feature the page will show, and the proof you may use?
- Is `bar.md` written from shots you looked at?
- Does `.depthsmith/trade.md` hold things you looked at from every drawer, and five insider facts?
- Is the list of what only the user can give ready for the first stop?

If any answer is no, research more.
