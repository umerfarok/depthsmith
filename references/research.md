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
   - brand assets: logo files (SVG preferred), colour tokens, fonts in use, icons;
   - numbers that are real: limits, latencies, counts, prices, languages, integrations.
2. **The live site**, if there is one. Read its text, not only its look. Note what it explains badly.
3. **What the user said** in this conversation, including what they rejected before.

Never invent features, numbers, customers or quotes. A truth with no source is not a truth.

**When the product exists only as a description** (no code, no site, no docs), the user's own words are the
source. Mark those truths "from the user" in the brief, and ask only for a fact the page cannot do without.
The story will still need figures to show the product working (a word count, a rate, a client, a reading):
use them as clearly labelled examples ("an example month", "Agency, Berlin"), and never present an example as
a customer, a result or a statistic.

**When you cannot browse,** do the category scan from what you know, say so in the brief, and list the
sites the user should glance at before trusting it.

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
one on the story. Then list the clichés they share, for example:

- abstract gradient blob or "AI orb" in the hero;
- a dashboard screenshot tilted in perspective;
- three icon cards under the hero;
- logos of integrations floating in glass tiles;
- particles or neural-network lines meaning "intelligence";
- a dark page with one neon accent;
- isometric city or office scene.

These are what the concepts must avoid or deliberately subvert. Write them in the brief.

If the user named reference sites they admire, study them for *craft* (pacing, how motion carries the
story, type scale, restraint), not for a look to copy. Write down what makes them work in one line each.

## 4. Write the brief

Fill `templates/brief.md` as `.depthsmith/brief.md`. The parts the concept step needs most:

- **Verbs:** what the product does, as actions (answers, routes, books, reconciles, ships, scans).
- **Nouns:** what it touches or produces (calls, invoices, parcels, molecules, playlists).
- **Process:** the steps a customer goes through, from first contact to outcome, in 3 to 6 steps. This
  becomes the scroll story.
- **The one thing:** what only this product does, in one sentence. If you cannot write it, research more.
- **Numbers and constraints:** a real limit or figure is a stronger image than an adjective.
- **Proof:** for each truth, where it is shown (a page, a doc, a price, a feature flag).
- **Search terms:** the five to ten phrases a customer would type to find this product (the category name,
  the job to be done, "<alternative> alternative"). They feed the headings and metadata (`seo.md`).

## 5. Check before moving on

- Can you explain the product to a stranger in two sentences without jargon?
- Do you have at least eight truths with proof?
- Do you know the one action the page must get?
- Do you know which brand assets are fixed (logo, colours, fonts) and which are open?
- If a page exists, is every one of its sections in `content.md`?

If any answer is no, research more or ask the user one precise question.
