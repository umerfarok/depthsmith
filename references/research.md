# Product research

The concept comes from what is true about this product. You cannot invent from facts you do not have, so
this step is the foundation. Budget: 10 to 20 minutes for a typical product.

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

## 2. Scan the category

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

## 3. Write the brief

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

## 4. Check before moving on

- Can you explain the product to a stranger in two sentences without jargon?
- Do you have at least eight truths with proof?
- Do you know the one action the page must get?
- Do you know which brand assets are fixed (logo, colours, fonts) and which are open?

If any answer is no, research more or ask the user one precise question.
