# The critic loop

You cannot judge your own page well: you know what you meant. An independent reviewer sees what is there.

## Setup

Give the reviewer (a subagent, another session, or a fresh context) only:

- one paragraph on the product and the audience, from the brief;
- the chosen concept's idea in one sentence;
- screenshots: every section at desktop 1440, plus hero, one chapter and the close at 375;
- the content diff summary against the old page, and the old page's first screen;
- the rubric below;
- the rules: be honest, do not inflate, no suggestions that contradict decisions the user made (list them).

Do not give it your reasoning or your own assessment.

## Rubric (score each 0 to 10, then an overall score)

| Criterion | What a 10 looks like |
| --- | --- |
| Explains the product | A stranger can say what it does, for whom, and why it is different after one scroll |
| Complete | Everything the old page said is here: plans and limits, numbers, questions, links; nothing a visitor relied on is gone (give the reviewer the content diff) |
| Idea | The concept could only belong to this product; the 3D means something |
| Motion craft | Scroll motion is smooth, purposeful, reversible; the continuity device carries the eye and arrives |
| Composition and type | Clear focal point per screen, confident scale, nothing cramped or colliding |
| Colour | Roles are clear, objects read, action colour stands out, nothing muddy |
| Phones | The same story on a phone, no gaps, readable, 44px targets |
| Polish | No glitches, overlaps, half letters, stray artefacts, jank |
| Findability | Real text, fast first paint, complete metadata |

Ask for: the overall score, one sentence on why, at most three material fixes ranked and concrete, and a
ship verdict.

## Loop

1. Fix the top three, in order.
2. Verify again (`verify.md`).
3. Send a fresh review with new screenshots. A reviewer that saw the old version is anchored; prefer a new
   one.
4. Stop at 9 or higher, or after three rounds; then tell the user the score, what changed, and what is left.

## Taste rules the reviewer may not override

- Decisions the user made (concept, palette, things they asked for or rejected).
- Accessibility and SEO requirements.
- Real content: a reviewer may ask for clearer words, never for invented proof.
