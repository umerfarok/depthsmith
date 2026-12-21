# Product research

The concept comes from what is true about this product. You cannot invent from facts you do not have, so
this step is the foundation. When a page already exists, it is also where you record everything that page
says, because a redesign that loses information is a worse page however good it looks.

## 1. Read what exists, in this order

1. **The codebase**, when the page lives in or next to the product:
   - README, docs folder, any `docs/` or `content/` site;
   - routes and pages: what can a user actually do? List the screens;
   - pricing tables, plan limits, feature flags, entitlements: these are the honest feature list;
   - existing marketing copy, meta descriptions, emails, onboarding text: the product's own voice;
   - brand assets: logo files (SVG preferred), fonts in use, and the brand colours the team names;
   - **the product's theme:** `node <skill>/scripts/tokens.mjs <source> --out .depthsmith/product.md` lists
     the colours its screens really use, ranked by count; its theme variables for every theme (light, dark,
     named); its type, radii, shadows and motion; its icon set and UI primitives; and the files that define
     the themes a customer can choose. Read those files next. The palette and the product kit start here
     (`palette.md`, `craft.md`);
   - numbers that are real: limits, latencies, counts, prices, languages, integrations;
   - **the product itself, as the source for showing it** (`craft.md`, section 2): for software, the
     screen each feature lives on, with its field names, statuses, columns, labels, currencies and limits,
     read from the components, the app or its screenshots, with the styling those screens wear (the theme
     report above, and each screen's own components); for a physical product, its photographs,
     models, materials and packaging; for a service, what the customer receives;
   - **proof:** customer logos the user may show, quotes with names, real counts (sellers, orders,
     uptime), press, ratings, case studies. Note which ones may be published.
2. **The live site**, if there is one. Read its text, not only its look. Note what it explains badly.
3. **What the user said** in this conversation, including what they rejected before.

Never invent features, numbers, customers or quotes. A truth with no source is not a truth.

**When the product exists only as a description** (no code, no site, no docs), the user's own words are the
source. Mark those truths "from the user" in the brief, and ask only for a fact the page cannot do without.
The story will still need figures to show the product working (a word count, a rate, a client, a reading):
use them as clearly labelled examples ("an example month", "Agency, Berlin"), and never present an example as
a customer, a result or a statistic.

**When there is no old page,** nothing holds the new one to the facts, so make the list yourself: `.depthsmith/facts.txt`,
one fact on a line, every figure, limit, promise and proper noun from the README, the documents and the user's words.
`content-diff.mjs facts.txt <the new page's inventory>` reports what the page left out (`verify.md`).

**Assets that need the user.** Ask for these together, with the identity board (`identity.md`), not when a critic
round finds them missing:

- product photographs (`craft.md`, "Product imagery");
- for a physical product, its CAD or GLB model, photographs from several angles under neutral light, and any
  renders the team already has (`three.md`, "A physical product");
- official logo files the project lacks;
- a way to see the real screens the page will show: a running app or preview you may open, a Storybook, or
  screenshots of each screen at desktop and phone width, for the parity check (`verify.md`);
- permission to download CC0 textures, HDRIs and models (Poly Haven, ambientCG) for the world. Look first at what this machine
  can make itself: `node <skill>/scripts/model.mjs --which` finds Blender, which models and photographs an object with no
  download (`three.md`, "Where the object comes from"). Write the answer in `state.md`.

A download needs the user's yes. A request made late leaves the world at primitives for the rounds in
between.

**When you cannot browse,** do the category scan from what you know, say so in the brief, and list the
sites the user should glance at before trusting it. The bar is never set from memory (section 4).

## 2. Inventory the current page

If the product already has a landing page, everything it says is the floor for the new one. Visitors,
search engines and assistants rely on its claims, numbers, plans, questions and links; the team wrote them
for reasons you may not know. A redesign may regroup, rephrase, shorten a sentence or add new truths. It
never silently drops one.

1. Capture the rendered page, so content built by JavaScript and collapsed answers are included:

   ```bash
   node <skill>/scripts/shoot.mjs <live url> --widths 1440,375 --content --out .depthsmith/before
   ```

   This writes `content-w1440.json` and `content-w375.json` (headings, text blocks, links, prices, counts)
   and a screenshot of the first screen. Shoot it top to bottom too (`--at 0,0.1,0.2,...,1`) so you can see
   how each section presents its content.
2. Fill `templates/content.md` as `.depthsmith/content.md`: every section of the current page in order,
   with what it claims, its numbers, its lists, its plans and their limits, its questions, its links and
   its calls to action. Note how long and how detailed the page is: a long, detailed page stays long and
   detailed.
3. Read the routes it links to (features, pricing, docs, comparisons). They tell you which details the team
   considers important enough for their own page, and the new page keeps every one of those links.

If something on the current page is wrong or out of date (a count that no longer matches the product, a
retired feature), do not drop it quietly: correct it from the source and note the correction in
`content.md`. Anything you think should go is the user's decision; ask once, with the list.

## 3. Scan the category

Open three to five sites of competitors or of the category (search for "<category> software", the
product's alternatives, or the sites the user named). For each, write one line on the visual device and
one on the story. Then list the clichés they share (`concept.md`, anti-defaults, has the usual ones, such
as an "AI orb" or three icon cards under the hero). These are what the concepts must avoid or deliberately subvert. Write them in the brief.

**Then leave the websites and open the trade.** Follow `trade.md`: eight to twelve of its own things (what it hands over,
works with, writes, hangs up, printed best) and five insider facts, in `.depthsmith/trade.md`. Competitors' sites tell you
what to avoid; the trade's own things tell you what this page should look like.

## 4. Set the bar

The category scan says what to avoid; the bar says how finished the page must be. Shoot best-in-class pages, in
this order:

1. the sites the user named (`craft.md`, section 8);
2. two award-level scroll or 3D sites, such as Awwwards sites of the day in a related field;
3. one site from outside the category that this buyer already loves;
4. one or two best-in-class product sites in or near the category, whose dense sections show their
   product well.

```bash
node <skill>/scripts/shoot.mjs <url> --widths 1440,375 --at 0,0.12,0.25,0.4,0.55,0.7,0.85 --settle 2500 --sheet --out .depthsmith/bar/<name>
```

Run one command per site, three at a time; a site that takes more than a minute gets one command per width. Other
people's sites need three switches:

- `--clean` hides cookie banners, pop-ups and dialogs, so the design is judged and not the banner. Nothing is clicked.
- `--wheel 12000` turns the mouse wheel, for the many award sites that scroll by their own script. Without it they show
  their first screen at every stop.
- A sheet that shows a loader, or a `stuck` problem, is not a shot of the site: run it once more with `--wait 25000`. Some
  award sites never leave their loader without a screen in front of them: take the next one after two tries.

A site that answers with a robot check is left alone: take the next one, or ask the user for a screenshot. Never try to
pass the check.

Not sure where to start? These opened at the first try in December 2026, and differ in kind. They are a start for the search,
not the set: at least half the bar comes from this product's own field.

| Character | Sites |
| --- | --- |
| One object, lit like a photograph | press.stripe.com, teenage.engineering, eargo.com |
| A machine on a field of colour | terminal-industries.com, candela.com, rivian.com |
| Type, person and picture at full size (`--wheel 12000`) | landonorris.com |
| Cloth, paper and quiet | toa.st, kinfolk.com, hermanmiller.com |
| Real screens, sharp and close | linear.app, flighty.com, family.co |
| Plain words and the action first | octopus.energy, monzo.com |

Widen the set until it holds at least six
sites of three different characters: the identity board's reference routes come from it (`identity.md`).

Look at every sheet. Write `.depthsmith/bar.md`: for each site and screen, its layers and their jobs
(`craft.md`, section 1), then the five devices this page most needs to reach that level. Take the level
and the devices, never the look: no palette, layout, object or wording comes across.

The bar is shots you looked at, never sites you remember. If you cannot shoot, say so and ask the user for
screenshots of the pages they admire.

## 5. Write the brief

Fill `templates/brief.md` as `.depthsmith/brief.md`. The concept step leans on three parts:

- **The one thing:** what only this product does, in one sentence. If you cannot write it, research more.
- **The process:** the 3 to 6 steps from first contact to outcome. It becomes the scroll story.
- **Verbs, nouns and numbers:** a real limit or figure is a stronger image than an adjective, and the
  verbs become the signature interactions.

The search terms (five to ten phrases a customer would type) feed the headings and metadata (`seo.md`).

Then start `.depthsmith/state.md` from `templates/state.md`, with every decision and rule the user has given so
far (SKILL.md, "Spend time and tokens on the page, not the process").

## 6. Check before moving on

- Can you explain the product to a stranger in two sentences without jargon?
- Do you have at least eight truths with proof?
- Do you know the one action the page must get?
- Do you know which brand assets are fixed (logo, colours, fonts) and which are open?
- Is `.depthsmith/product.md` written, and have you read the theme files it lists?
- If a page exists, is every one of its sections in `content.md`?
- Do you have the real product for every feature the page will show, and the proof you may use?
- Have you asked for the photographs, logo files and downloads the page will need?
- Is `bar.md` written from shots you looked at?
- Does `trade.md` hold things you looked at from every drawer, and five insider facts?

If any answer is no, research more or ask the user one precise question.
