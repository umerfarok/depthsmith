# The critic loop

You cannot judge your own page well: you know what you meant. An independent reviewer sees what is there.
The builder reads Setup and Loop; the reviewer reads this whole file.

## Setup

Give the reviewer only:

- this file, and one paragraph on the product and the audience, from the brief;
- the buyer, the chosen concept's bet and its idea, one line each;
- the identity from `brand.md`: the reference route and what is taken from it, the palette's roles, the type and the mark;
- the decisions the user made, from `state.md`, and the rests and the peak from `layout.md`;
- the whole page on one picture (`shoot.mjs --walk`);
- the full shots of every section at 1440, every chapter at 1280 by 720, and every section at 375, with their contact sheets. It
  opens the full shots one by one: a sheet hides exactly what separates a 7 from a 9;
- the bar's sheets from `.depthsmith/bar/` at the same positions, labelled with their sites;
- the content diff summary, what the page was taken for without its words, and the old page's first screen if there was one.

Ask for the report in its shape below, in at most about 900 words: it comes back into your context. Do not give it your reasoning
or your own assessment.

## The blind test, first

Before scoring, the reviewer gets three pairs of screens without labels: the first screen, one chapter and one dense section,
each beside the bar's screen at the same position, never a loader. Crop the navigation off both, and change the order every round:

```bash
node <skill>/scripts/sheet.mjs <ours> <theirs> --crop-top 90 --names A,B --out .depthsmith/shots/pair-1.jpg
```

Send the pairs alone, and nothing about the product. The brief and the pack follow in a second message to the same reviewer, once
it has answered: one that has read the brief recognises ours by its product. For the same reason the walk without its words goes to
another fresh reader, alone, with the questions of the trade test (`trade.md`, section 5): it would give away the pairs, and the
pairs would give away the trade.

For each pair, the reviewer says which one a jury of designers would pick, and why in one line. Then
reveal which is which.

## Rubric

Score each criterion from 0 to 10, then give an overall score.

| Criterion | What a 10 looks like |
| --- | --- |
| Explains the product | After one scroll, a stranger can say what it does, for whom, and why it is different |
| Complete | Everything the old page said is here: plans and limits, numbers, questions, links (check the content diff) |
| Idea | The concept could only belong to this product, the third dimension says what a flat picture could not, and the page persuades this buyer for the reason its concept bets on. There is one moment you would describe to somebody else |
| Niche | Without its words, the page still says which trade it is and at what price. Its sections take the trade's own forms, it does what this buyer judges by, and someone of the trade finds nothing wrong in it |
| Craft against the bar | It holds its own beside the bar at the same positions. Every screen has four or more working layers, each named with its job, but for the rests. Nothing reads as a template |
| Product shown | Every claim is shown, not told: its screens, the physical thing, or what the customer receives, with one story's data, changing as you scroll. Every product frame is a real screen in the product's own parts and styling, with no marketing copy inside. Every named connector carries its official mark |
| World | The 3D lives in a place with depth, designed light, atmosphere, surface detail and a finish |
| Motion and signatures | Scroll motion is smooth and reversible, in a vocabulary chosen for this concept, and you know something more after each move. The signatures are this product's own verbs, work by touch and keyboard, and are worth trying twice |
| Composition and type | A clear focal point per screen, confident scale, a different composition in each section, a type system with jobs, nothing cramped or colliding |
| Colour and brand | Roles are clear, objects read under their light, the action colour stands out, nothing is muddy or grey. The grounds carry the brand's colour. With the name covered, the page is still recognisably this brand's, and in the quality of its reference route |
| Phones | The same story on a phone, no gaps, readable, 44px targets |
| Polish | No glitches, overlaps, half letters (the scene's own signs and labels too), stray artefacts or jank |
| Findability | Real text, a fast first paint, complete metadata |

Report:

- the blind test results;
- the overall score twice, under the caps and without them, with one sentence on why, and the caps that apply;
- every screen, in order, with a score of its own and the one thing that keeps it from a 10: what is on it, and what a great studio
  would have done there instead, in words a builder can act on;
- the changes to the whole page that would raise the score most, in order, with the score to expect after each;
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
| The 3D does none of the jobs in `trade.md`, section 4: a flat picture in its place would say as much | 7 |
| Two sections in a row share a composition: the same kind of thing, on the same side, at the same scale | 7 |
| Any screen has fewer than four working layers, but for the rests `layout.md` names | 7 |
| Every section enters the same way, or the type is one family's defaults | 7 |
| The bar wins every pair of the blind test | 7 |
| A product frame holds marketing copy, a screen or action the product does not have, or styling it does not have | 7 |
| Filling the screen, the hero object gives itself away: one skin on everything, metal with nothing to mirror, no shadow where it stands, copies that are the same copy | 7 |
| The same object stands whole and at a similar size on more than a third of the screens | 7 |
| Two places show the same thing with different values: a dial and its label, a card and its list, a drawing and its number | 7 |
| What carries the idea on a desktop is missing or too small to read at 375 | 7 |
| Something `layout.md` planned for the peak or the close is not on the page | 8 |
| There is no proof before the pricing, or the footer is only a list of links | 8 |

## Loop

This is the only loop; other files point here.

**On the example (step 4),** each round:

1. Walk the caps table yourself against the new sheets, and fix whatever a cap names. A round that only finds a
   cap you could have seen costs a full review.
2. Send a fresh review with new shots, to a new reviewer: one that saw the old version is anchored. It gets a list of what earlier
   reviewers asked for and what was done, without their scores, or it asks for the opposite. Beside it, two readers with one
   question each, answered in a list:
   - **the insider,** in the first round (`trade.md`, section 5): the shots and the buyer in one line;
   - **the fault finder,** in every round: the full shots, `layout.md` and the story's data, and nothing about quality. What floats,
     is cut off, starts or ends in the air, has a seam, repeats, lies over words, is out of line with its neighbour, says another
     number than the thing beside it, or was planned and is not there? Every point is a bug, and is fixed.
3. Write the round into `state.md`: the overall score, the score of every screen, and the caps.
4. Work through the screens from the lowest score up, until none is under 8, then the changes to the whole page. A cap or a fault
   comes before both. Verify again (`verify.md`).
   A screen that stays under 8 for a second round needs another picture, not more polish: another shot, another moment, another
   thing on it.

Stop at 9 overall with no screen under 8. When a round has not raised the score, no more detail will: the cause is the object or its
light (make it again, `three.md`, "Matter"), the camera (change the shots, `craft.md`, section 4), or the idea. After five rounds,
stop and tell the user the score, the weakest screens and what would raise them. Below 9, the page is not called done.

**On the port (step 6)** there is no new loop, only the parity check: put the port's sheets beside the
example's at the same stops. Any difference that is not a constraint of the stack is a bug; fix it. Send a
fresh review only if the port changed something the user approved.

**When no second reviewer can be started,** review it yourself, and say in the report that the score is your own:

1. Open only the sheets, never the code.
2. Walk the caps table before you score, and write down for each cap the shot that clears it. A cap with no shot applies.
3. Run the blind test as pairs, and write what the other page does better in each before you compare them.
4. Take two points off your overall score. A builder's own 9 has been a jury's 7: the idea is what you see, and the making is what
   they see.

## Rules the reviewer may not override

- Decisions the user made: the identity, the concept, and anything they asked for or rejected.
- Accessibility and SEO requirements.
- Real content. A reviewer may ask for clearer words, never for invented proof.
