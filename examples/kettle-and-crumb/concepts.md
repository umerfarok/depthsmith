# Kettle & Crumb: three concepts

Reading of the brief: one Lisbon bakery, ordered tonight and collected at 07:00 from a numbered shelf.
The page must get one action, "Order for tomorrow", from busy locals who know the 8:00 queue and the
sold-out sign.

Category clichés to avoid (bakery and pre-order sites): cream and kraft paper, hand-drawn wheat, flour-dust
overlays, rustic loaf photography, script logos, terracotta; for Lisbon, azulejo blue and the yellow tram;
for apps, a phone mockup with a map pin.

Positioning: for busy locals who want this bakery's bread without the 8:00 queue, Kettle & Crumb is the
pre-order app that bakes your order at dawn and leaves it on your own numbered shelf at 07:00, unlike
queueing and finding it sold out.

## A. Lit at 04:30
Idea: The product runs on a clock (order by 22:00, ovens lit at 04:30, collect at 07:00), so scrolling
is the night passing and the bread bakes as you read.
Hero object: one long Portuguese loaf on a wooden peel. Lathe-turned dough body with three scores; at rest
it proofs (scale breathes 1.00 to 1.02).
Story: Countdown or clock. 21:40, pale dough under cool light, the order window closes at 22:00 ==>
04:30, an arc of oven light sweeps across it, the crust lerps from dough to deep gold and the scores open
==> 07:00, side light of dawn, the loaf slides into a paper bag stamped with a shelf number.
Composition: Single-screen stage that changes in place. The loaf never moves; time does. Words live in a
fixed band under it, so nothing ever crosses the type.
Continuity: a giant mono clock numeral behind the loaf, running 21:40 ==> 22:00 ==> 04:30 ==> 07:00, that
ends as "07:00" beside the final "Order for tomorrow".
Motif techniques: light as the subject (an emissive oven arc and a key light that turns with the hour);
a primitive object from the product's world (`shapes.lathe` + `materials.clay` with colour lerped by
progress).
Palette: the ground is the sky: night indigo #121428 ==> oven ember #2B150D ==> dawn #E8ECEF. Object
dough #EADCC4 ==> crust #B5702F. Action a cold first-light green #7FD1B0 on night, deepened to #1F6B52 on
dawn. Light text #F1EEE8 on night, ink #15171C on dawn.
Type: editorial serif (Newsreader) for the claims, technical mono (IBM Plex Mono) for every time: the
bakery speaks in hours.
Energy: calm and slow.
Risk: a procedural loaf can read as a potato, and the dark-to-light ground flip needs the text colour to
flip with it. The sample tests the loaf silhouette at 375 and contrast at the 05:30 midpoint.

## B. Shelf 23
Idea: Your bread waits on your own numbered shelf, behind a 4-digit code, and only ordered bread is ever
baked, so the page is the shelf wall at 06:59: lit where someone ordered, dark where nothing was wasted.
Hero object: a wall of pale oak pigeonholes with enamel number plates. At rest the wall is dark and still;
a faint idle sway gives it depth.
Story: Accumulation, then zoom. Order by 22:00: shelves are claimed one by one, a dim light comes on in
each, yours (23) gets a lit plate ==> 04:30: the ovens are lit, white paper bags slide into the claimed
shelves only and their light turns to oven amber; empty shelves stay dark ==> 07:00: the camera travels
from the whole wall to shelf 23.
Composition: Zoom, macro to micro. The hero puts the headline above and the whole wall below; in the
chapter the wall rises into the top of the screen and the words sit on a counter in front of it, the way
you would stand at the shop.
Continuity: the 4-digit shelf code in the header, empty on the first screen. Each chapter step sets a
digit (4, 1, 7) and the last one (2) lands in the final section beside "Order for tomorrow".
Motif techniques: instanced field (one claimed light and one bag per shelf, positions from progress);
a primitive object from the product's world (merged boards, `shapes.roundedBox` bags).
Palette: ground #0F1517 (pre-dawn, blue-green near-black), light text #F2EEE6, muted #A7B1AE, object
pale oak #D9BC8F with white paper bags and an amber glow, action raspberry jam #EE6A83, the one colour on
the counter that is not wood, flour or lamplight (68 degrees from the oak, ground-colour label at 6.2:1). A
first-light blue was the first pick; it was dropped because blue is the reflex complement of any warm
object, and the other two examples already lean blue.
Type: condensed display (Big Shoulders Display), the voice of shelf plates and order tickets; Instrument
Sans for the reading text.
Energy: crisp and precise.
Risk: a grid wall can look like a spreadsheet. The sample tests that light inside the shelves makes it
read as a place, that the zoom never pushes the wall under the words, and that the wall still reads at 375.

## C. Not one loaf more
Idea: Bread is baked only for confirmed orders, so on this page flour becomes a loaf only when an order
lands, and the "sold out" of the 8:00 queue turns into "yours".
Hero object: a drift of flour (about 6,000 points) passing through giant letters that read SOLD OUT AT 8:00.
At rest it settles slowly like dust in a shaft of light.
Story: Comparison. 08:00, the old way: the queue, the giant SOLD OUT, flour lying loose ==> 22:00, orders
land as tickets and the flour gathers into exactly one loaf per ticket, no spare ==> 07:00, the letters are
swapped one by one until the word reads YOURS.
Composition: Type as the stage. Giant words fill the screen and the flour passes between the letters, with
whole letters in front or behind (layered HTML, canvas between).
Continuity: the loose flour itself follows the reader down the page and forms its last loaf beside the
final "Order for tomorrow": the one that is yours.
Motif techniques: particles that form shapes (`points.js` sampling lathe loaves, morph scatter ==> loaves);
typography as object (back text, canvas, clipped front text).
Palette: a saturated ochre field #E3A92B, ink #16130E, flour and loaves #FBF7EE, action cobalt ink
#1E2A78. No dark section until the close.
Type: giant tight grotesk (Archivo, 800, tracking -0.04em).
Energy: playful and punchy.
Risk: particles drift towards the "particles that form nothing" cliché, and big letters with flour across
them can stop reading. The sample tests a loaf silhouette from about 1,500 points at 375 and the word
staying readable.

## Variety guard

| Mechanism | A | B | C |
| --- | --- | --- | --- |
| Composition | single-screen stage | zoom | type as stage |
| Story | countdown or clock | accumulation | comparison |
| Motif | light as subject (+ primitive) | instanced field (+ primitive) | particles forming shapes (+ type as object) |
| Ground | gradient by chapter | dark | saturated colour field |
| Type voice | editorial serif + mono | condensed display | giant grotesk |

A and B share one mechanism (a primitive object as the secondary motif); C shares none. Thumbnail test: A
and B both open dark, but A is one centred loaf over a giant clock numeral and B is a lit grid of shelves
under a headline, and C is an ochre field of black letters. No `.depthsmith/history.md` exists. C is the
bold option; B is the clear one.

Competitor test: any pre-order bakery could borrow A's clock, which is why it carries this bakery's real
hours. B is built from the two things only this product has, the numbered shelf and the 4-digit code. C
depends on the baked-to-order truth, which most bakeries cannot claim.

## Recommendation

Build **B. Shelf 23**. The shelf and its code are the product's own mechanism, so the hero object is not a
metaphor a competitor could lift; the dark shelves make "nothing baked that wasn't ordered" visible without
a sentence; the code gives a continuity device that ends on the action; and boards, bags and lights are
cheap primitives that render reliably on phones.
