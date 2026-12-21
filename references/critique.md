# The critic loop

You cannot judge your own page well: you know what you meant. An independent reviewer sees what is there.
The builder reads Setup and Loop; the reviewer reads this whole file.

## Setup

Give the reviewer only:

- one paragraph on the product and the audience, from the brief;
- the niche's buyer and the chosen concept's bet, from `concepts.md`, one line each;
- the chosen concept's idea in one sentence;
- the identity the user chose, from `brand.md`: the reference route and what is taken from it, the palette's roles, the
  type and the mark;
- the whole page on one picture (`shoot.mjs --walk`);
- contact sheets (`shoot.mjs --sheet`), with the full shots on disk to open where a sheet is too small:
  - every section at 1440;
  - every chapter at 1280 by 720;
  - the hero, one chapter, one dense section and the close at 375;
- the bar's sheets from `.depthsmith/bar/` at the same positions, labelled with their sites;
- the content diff summary against the old page or the facts list, and the old page's first screen if there was one;
- this file;
- the decisions the user made, from `state.md`.

Ask for the report in its shape below, in at most about 600 words: it comes back into your context.

Do not give it your reasoning or your own assessment.

## The blind test, first

Before scoring, the reviewer gets pairs of screens without labels, in shuffled order. Each pair has a
screen of ours and the bar's screen at the same position, never a loader (`sheet.mjs <ours> <theirs> --crop-top 90 --names A,B`). Make three pairs: the first screen, one chapter
and one dense section. Crop the navigation off both screens, and change the order every round.

Put the pairs first in the reviewer's prompt, above the brief, and have it answer them before it reads
on. A reviewer that has read the brief recognises ours by its product, and the test is no longer blind.

Before the pairs, one more picture: the walk without its words (`--walk --no-words`), with the questions of the trade test
(`trade.md`, section 5): what trade, what is sold, to whom, cheap or dear.

For each pair, the reviewer says which one a jury of designers would pick, and why in one line. Then
reveal which is which.

## Rubric

Score each criterion from 0 to 10, then give an overall score.

| Criterion | What a 10 looks like |
| --- | --- |
| Explains the product | After one scroll, a stranger can say what it does, for whom, and why it is different |
| Complete | Everything the old page said is here: plans and limits, numbers, questions, links (check the content diff) |
| Idea | The concept could only belong to this product, the 3D means something, and the page persuades this buyer for the reason its concept bets on |
| Niche | Without its words, the page still says which trade it is and at what price. Its sections take the trade's own forms, it does what this buyer judges by, and someone of the trade finds nothing wrong in it |
| Craft against the bar | It holds its own beside the bar at the same positions. Every screen has four or more working layers, each named with its job. Nothing reads as a template |
| Product shown | Every claim is shown, not told: its screens, the physical thing, or what the customer receives, with the story's data, changing as you scroll. Every frame is built from the product's own parts and matches its real screens side by side. The 3D object shows the product's state in each chapter. Every named connector carries its official mark, never a lookalike. Every vignette wears the product's own styling, or one of its real themes, named, not the page's palette. Each is a real screen at its real route, with no marketing copy and no page signature inside its frame |
| World | The 3D lives in a place with depth, designed light, atmosphere, surface detail and a finish |
| Motion and signatures | Scroll motion is smooth, purposeful and reversible, in a vocabulary chosen for this concept. The signatures are this product's own verbs, work by touch and keyboard, and are worth trying twice |
| Composition and type | A clear focal point per screen, confident scale, a different composition in each section, a type system with jobs, nothing cramped or colliding |
| Colour and brand | Roles are clear, objects read under their light, the action colour stands out, nothing is muddy or grey. The grounds carry the brand's colour. With the name covered, the page is still recognisably this brand's, and in the quality of its reference route |
| Phones | The same story on a phone, no gaps, readable, 44px targets |
| Polish | No glitches, overlaps, half letters (the scene's own signs and labels too), stray artefacts or jank |
| Findability | Real text, a fast first paint, complete metadata |

Report:

- the blind test results, and the trade it saw without the words;
- the overall score, with one sentence on why;
- each screen's layers and their jobs;
- at most three fixes, ranked and concrete;
- a verdict: ship or not.

**Caps.** The overall score cannot pass the lowest cap that applies, whatever the other rows say:

| If | The overall is at most |
| --- | --- |
| Anything from the old page, or from the facts list where there was none, is lost without the user's agreement | 5 |
| Any section is only a heading, text and bordered cards | 6 |
| The product is never shown | 6 |
| The scene covers a word or makes one unreadable, at any tested size | 6 |
| A device from the history, or one that runs the length of the page, that this product gives no reason for (`concept.md`) | 6 |
| The insider finds a mistake in how the work, a tool or a figure is shown | 6 |
| Without its words, the page's trade cannot be told | 7 |
| The 3D is one object on the flat page ground. A coloured ground is not flat when things lie on it, at several depths, under one light | 7 |
| Two sections in a row share a composition: the same kind of thing, on the same side, at the same scale | 7 |
| Any screen has fewer than four working layers, but for the rests `layout.md` names | 7 |
| Every section enters the same way, or the type is one family's defaults | 7 |
| The bar wins every pair of the blind test | 7 |
| A product frame holds marketing copy, a screen or action the product does not have, or styling it does not have | 7 |

## Loop

This is the only loop; other files point here.

**On the example (step 4):**

1. Fix the top three problems, in order.
2. Verify again (`verify.md`).
3. Walk the caps table yourself against the new sheets, and fix whatever a cap names. A round that only finds a
   cap you could have seen costs a full review.
4. In the first round, start the insider beside the reviewer (`trade.md`, section 5): the sheets, the buyer in one line, and
   the one question, answered in under 150 words.
5. Send a fresh review with new sheets. A reviewer that saw the old version is anchored, so prefer a new one.
6. Write the round into `state.md`: the score, the caps that applied and the three fixes.
7. Stop at 9 or higher. After three rounds, stop and tell the user the score, what changed and what is
   left. Below 9, the page is not called done.

**On the port (step 6):** there is no new loop. Run the parity check: put the port's sheets beside the
example's at the same stops. Any difference that is not a constraint of the stack is a bug; fix it. Send a
fresh review only if the port changed something the user approved.

**When no second reviewer can be started,** review it yourself, and say in the report that the score is your own:

1. Do something else first, then open only the sheets, never the code.
2. Walk the caps table before you score, and write down for each cap the shot that clears it. A cap with no shot applies.
3. Run the blind test as pairs, and write what the other page does better in each before you compare them.
4. Take one point off your overall score. A builder's own 8 is a reviewer's 7.

## Rules the reviewer may not override

- Decisions the user made: the identity (route, palette, type, mark), the concept, and anything they asked for or
  rejected.
- Accessibility and SEO requirements.
- Real content. A reviewer may ask for clearer words, never for invented proof.
