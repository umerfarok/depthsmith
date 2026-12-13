# Verdant Probe: three concepts

Reading of the brief: the product turns three readings taken out of sight (10, 30 and 60 cm down) into one
sentence a farmer reads at 6:00 on any phone. Many ==> one, hidden ==> plain.

Positioning: for smallholder farmers and cooperatives who water by the calendar or by feel, Verdant Probe is
a solar soil sensor that texts one plain watering instruction every morning, unlike a fixed schedule or a
finger in the topsoil, neither of which knows what is happening at root depth.

Category clichés to stay clear of: drone shots over green fields, leaf and droplet icons, green-and-white
dashboard mockups with gauges, smartphone app screens, satellite heat maps.

## A. Soil Core

Idea: the probe's real advantage is depth (10, 30 and 60 cm), so the page is a cut slab of soil, a soil
monolith, with the probe standing in its cut face, and scrolling pushes it in and reads each depth.
Hero object: a hand-cut soil slab of four strata (dark humus, loam, ochre clay, pale sand, with stones and
roots in the face), and the white probe with its solar cap, half embedded in the cut face. Three rings on the shaft
sit at true scale at 10, 30 and 60 cm. At rest the slab turns a few degrees, slowly.
Story: Journey (down, then back up). Opening: the probe hovers above the slab. Chapter beat 1 "push it in":
the probe slides in to its collar. Beat 2 "it reads": the 10, 30 and 60 cm rings light one after another
and water spreads through the cut face around each, wider where the soil is wetter; the readings appear
beside the rings. Beat 3 "it texts": the status band on the head lights and the 6:00 message lands.
Close: the soil falls away and the probe stands beside "Order a probe".
Composition: Split, decided rather than habitual: the slab is tall and narrow, its readings must sit level
with the depths they belong to, so the object takes the left third and the words read outward from it like
a field log. On a phone the slab sits in the top half and the words below it.
Continuity: the probe itself. It hovers on the first screen, does every step of the process, and is the
one thing left standing at the final "Order a probe".
Motif techniques: primitive objects from the product's world (a box whose cut face is painted on a canvas
with wavy strata, grain, stones and roots; a lathed probe and head; torus sensor rings: `THREE.BoxGeometry`
+ `CanvasTexture` on `materials.clay`, `THREE.LatheGeometry`) and light as the subject (emissive sensor
rings, the status band on the head).
Palette: the sky at 6:00. A pale sky field #dbe6ea, warming to a sunrise peach at the close (6:00 arrives).
Ink #1f1a14, muted #4b5157. Object: graphite probe #3b4147, strata #3d2a1d / #6b4529 / #9c6a3c / #c9a36d,
water #2b86c0 on the sensor rings and spreading through the cut face. Action: field green #2f6b3f with a
cream label, the crop the water is for, 98 degrees from the probe. (A first draft used a night-soil ground
with condensed type and a water-blue button; it was moved to the sky because the other examples already
had a dark ground, condensed type and a blue button.)
Type: rounded friendly sans (Rubik), plain and warm like the text message the product sends, with tabular
figures for depths and readings.
Energy: calm and precise.
Risk: the slab could float without weight on a pale ground, and the readings could collide with the
words. The sample tests both: strata must read as four distinct bands at 375 and 1440, and the reading
labels are projected from the rings, so they must stay clear of the beat copy at both widths.

## B. Six O'Clock

Idea: the product's whole output is one sentence at 6:00, so the page is that sentence, set huge, with a
plain keypad phone passing through its letters.
Hero object: a basic keypad phone (rounded boxes, raised keys, a small grey-green LCD showing the text as a
canvas texture), lying at an angle and threading through the giant words "No water today." Some letters sit
in front of it, some behind. At rest it gives one small buzz every few seconds.
Story: Countdown or clock. A giant time readout runs 04:00 ==> 05:00 ==> 06:00 as you scroll; overnight
the three depths are read (10, 30, 60 tick in under the clock); at 06:00 the LCD lights and the sentence
swaps to "Water field 2 for 40 minutes."; then a counter shows the same message going out "in 12
languages" without naming any we cannot prove.
Composition: Type as the stage: giant words with the phone passing through them.
Continuity: the clock readout in the corner, advancing with scroll, ending at "06:00 tomorrow" beside the
order button.
Motif techniques: typography as object (back text layer, canvas, clipped front text layer, from
`three.md`) and real product output in 3D (the SMS as a texture on the LCD plane).
Palette: saturated dawn field #f4b183 as the ground, ink #1d1410, phone bone #efe8dc so it reads beside
the dark letters, action cobalt #2a3fb0, far from both.
Type: giant tight grotesk (Schibsted Grotesk 800, negative tracking): a newspaper headline for one fact.
Energy: crisp and a little playful.
Risk: the keypad phone could read as nostalgia rather than "works on the phone you have", and the longest
sentence may overflow at 375. The sample tests that "Water field 2 for 40 minutes." fits in three lines at
375 with no sideways scroll, and that the phone silhouette reads at a 200px thumbnail.

## C. The Water You Keep

Idea: farms using the probe cut water use by about 30%, so the page measures it out: two glass measuring
cylinders filled over one season, one by the calendar and one by the probe's texts.
Hero object: two tall graduated glass cylinders on a plank. Left: "On a schedule". Right: "When the probe
says". Under them, a row of 30 day tiles, some marked "No water today".
Story: Comparison, with Accumulation. Scroll is a month: each day a pour falls into the schedule cylinder;
the probe cylinder fills only on the days the text said water. By the end the right one stands about 30%
lower, and the gap is labelled as water still in the well.
Composition: Before and after split that slides: a divider between the two halves follows scroll, and the
visitor can also drag it.
Continuity: the saved water, the gap between the two levels, which is poured at the close into the
"Order a probe" button and fills it.
Motif techniques: glass (`materials.glass`, thin walls so letters never smear behind it) and an instanced
field (day tiles and falling pours, `InstancedMesh` positions from progress).
Palette: limewash ground #f3efe6, slate ink #1c2321, glass with a pale grey-blue tint, water #4b8fb0,
action rust #b4471f, far from the water's hue.
Type: editorial serif (Newsreader), an almanac voice for a considered purchase by a cooperative.
Energy: calm and measured.
Risk: two cylinders can read as a bar chart, and "about 30%" must never be drawn as a precise number. The
sample tests that the gap reads as a quantity of water without axes, and that the day tiles say "No water
today" in words, not colour alone. It is also the weakest on the competitor test: any irrigation product
claims savings. The "No water today" days are what make it this product's.

## Variety guard

| | Composition | Story | Motif | Ground | Type voice |
| --- | --- | --- | --- | --- | --- |
| A | Split (object against its readings) | Journey | Primitive product objects, light | Pale sky field, sunrise at the close | Rounded friendly sans |
| B | Type as the stage | Countdown or clock | Typography as object, product output in 3D | Saturated colour field | Giant tight grotesk |
| C | Before and after split | Comparison + accumulation | Glass, instanced field | Light | Editorial serif |

- Shared mechanisms: A and B both use a colour-field ground (pale sky against saturated apricot); nothing else is shared between any pair (the rule allows two).
- Thumbnail test: A is a pale sky with one tall soil slab on the left; B is an apricot field of black
  letters; C is pale paper with two glass columns. Run on rendered first screens once all three samples exist;
  only A is built here.
- History: no `history.md` in this workspace, nothing to avoid repeating.
- Bold option: B.
- Competitor test: A uses this product's three depths and its 6:00 text; B uses its single plain sentence and
  "no app"; C needed pushing (see its risk).

## Recommendation: A, Soil Core

It is the only concept where one object performs the whole process in order: push in, read three depths,
decide, text. Its numbers (10, 30, 60 cm) are this product's and nobody else's, it answers both
alternatives at once (a schedule ignores the soil, a finger reaches only the top few centimetres), and the
probe itself carries the eye to "Order a probe". B's sentence survives inside it as beat 3.
