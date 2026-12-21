# The trade's own look

A page is right for its niche when someone from the trade recognises it before reading a word. That never comes from other
websites: they show what the category's web designers do. It comes from the trade itself, from what it prints, labels,
measures with, wears and hangs on the wall.

Collect it during research, into `.depthsmith/trade.md`. The identity takes its colours and letters from it, the concepts
their forms and movements, the dense sections their shapes.

## 1. Open five drawers

Find eight to twelve things, at least one from each drawer:

| Drawer | What is in it |
| --- | --- |
| What it hands over | Ticket, label, packaging, receipt, certificate, report, menu, chart |
| What it works with | Tools, instruments, machines, jigs: their dials, engravings, grips, wear |
| What it writes for itself | Forms, logs, drawings, schedules, codes, abbreviations, chalk marks |
| What it hangs up | Signs, price boards, notices, liveries, uniforms, stamps, seals |
| Its finest printed matter | The catalogue, manual, almanac or journal of the decade it was proudest of |

Sources, in order: the product's own documents and photographs; the trade's suppliers, whose product pages show the tools,
forms and labels up close; its standards and manuals, where the exact layout, order and limits are written; museum and
archive collections, many of which turn scripts away. Look at them with `shoot.mjs`. A standard is usually a PDF: read its
text, and its figures as pictures. What you know without having looked is marked "from memory". One line each:

```
<the thing> · <what someone of the trade reads from it at a glance> · <how it is made: its layout, letters, rules, marks, folds> · <its job on this page, or none>
```

Then write **five insider facts:** the order the work is really done in, the units and how they are written, the names of
the parts, the right tool for each step, and what nobody in the trade would ever do. The scene, the words and every
example figure are held to them. An outsider never notices the wrong valve, grip or season. The buyer sees nothing else.

## 2. Give each a job, or leave it out

| Take from it | It becomes |
| --- | --- |
| How it arranges information | The composition of the section that has the same job |
| Its letters, numerals and units | The type voice (`type.md`), and how prices and figures are set |
| Its marks: ticks, stamps, symbols, colour codes | Icons, states, bullets, labels |
| How it moves: folds, tears, slides, clicks, pours | The signature interactions, and the way one section hands over to the next |
| Its matter and its light | The palette's seeds (`palette.md`) and the world (`craft.md`) |

**One leads, and the page is that thing at work.** It is not a motif laid over a web page. Among the twelve, look for the one
that already makes the product's argument: a knitting pattern, where every row is worked on the last, for a course that
builds week by week; a bus blind that rolls to the next stop, for routing software. Where the claim and the form say the
same thing, the story, the layout and the signatures follow from it, and the headline is its caption. If the page would
still make sense with another of the twelve in its place, it has not been found yet.

One or two more follow. A page that uses all twelve is a museum shop.

Take how the thing works, and draw it new, in the page's own type and palette. Stains, sepia and torn edges are a costume:
they say "old", not "ours". A modern trade has modern things: a clinic's appointment card, a data centre's rack label, a
courier's scan sheet.

## 3. Every section in the trade's form

The first screen gets the ideas, and the dense sections go back to web patterns: that is where a page stops belonging to
its niche. Before taking a pattern from `craft.md` (section 4), ask how this trade already shows the same thing. The
examples come from unrelated trades on purpose:

| Section | Ask | For example |
| --- | --- | --- |
| Price | How does it quote? | A ferry: fares by the length of the vehicle, on a drawing of the deck |
| Steps | How does it follow a job? | A repair garage: the job card, signed off line by line |
| What it does | What is printed or engraved on the thing itself? | A climbing rope: the tag at its end, with falls held and grams per metre |
| Proof | What does the trade accept as proof? | A jeweller: the row of assay marks, each one explained |
| Comparison | How does it compare two of its own? | A paint maker: two strips on the same wall, in the same light |
| Questions | Where does its customer look things up? | A seed merchant: the back of the packet |
| The close | How is a deal sealed? | A left-luggage office: the numbered counterfoil you keep |
| The footer | Where does it sign its work? | A printer: the colophon on the last page |

One sentence in `layout.md` says which form each section takes and why this buyer reads it faster than a web pattern. Where
the trade has no form for something, or its form reads badly on a phone, the web pattern is the right answer.

## 4. What this buyer judges by

The same effect sells one product and sinks another. Find the row; where two fit, the first decides the first screen.

| The buyer is weighing | So the page | What breaks it |
| --- | --- | --- |
| A risk to body, money or family (care, law, finance, safety) | Answers first: who, where, how much, what happens next. Names, faces and credentials. Slow, small motion | Drama, darkness, jokes about the risk, an effect that delays an answer |
| Appetite and the senses (food, scent, cloth, a place to stay) | Goes close: texture, true colour, the light of the right hour, one thing at a time | Icons and renders where a photograph could be, cool greys, lists of features |
| Desire (fashion, objects, vehicles) | Shows the thing large, alone and unhurried, with the detail nobody else shows | Badges, urgency, a crowd of claims |
| An urgent job (repairs, call-outs, local services) | Puts the number, the area, the price and the hour in the first screen of a phone | A loader, a story before the number |
| A tool for daily work (software, machines, supplies) | Shows the real screen or the real machine, with true data and its limits | A metaphor that hides the product, people smiling at laptops |
| Fun (games, toys, events, sport) | Lets them play before it explains | An introduction, corporate restraint |
| Belief and belonging (charity, culture, teaching) | Shows a person, what changed, and where the money goes | Guilt, abstraction, figures with nobody in them |
| A decision others must sign (industry, public bodies, large firms) | Makes the case that can be forwarded: figures, standards, liability, who else | Mood, mystery, "contact us" with nothing behind it |

**The job of the 3D** follows from the row. It turns, opens or configures a thing the visitor cannot hold; explains what no
camera can see (an inside, a flow, a change over time); builds the place; is the toy; or stays small and lets photographs
and people lead. Name the job in the concept. A scene with none of these is decoration, however good it looks.

## 5. The trade test

On the finished example, and on the studies when you are unsure:

1. **Without the words.** `shoot.mjs <url> --widths 1440 --walk --no-words` hides every word and the header. Give the
   picture alone to someone who knows nothing of the project (`critique.md`, "An independent reviewer") and ask: what trade
   is this, what is sold, to whom, and is it cheap or dear? A wrong trade means the look is still the web's.
2. **The insider.** Ask a second fresh reader to answer as someone who has done this work for ten years: what is wrong or
   naive in how the work, the tools, the figures and the words are shown? Every point is fixed: an insider's mistake is not
   a matter of taste.
3. **The middle alone.** Put the sections between the story and the close on one picture, without the first screen
   (`sheet.mjs`). Could they be another company's page? The first screen always passes; the middle is where a page goes back
   to being a website.
