# Strata: three concepts

Product: log search and incident tracing for SRE and platform teams. One action: Start a free trial.
History: no `.depthsmith/history.md` exists for this workspace, so nothing is excluded.
Category clichés to avoid: neon on black dashboards, network-node graphs, glowing data streams, tilted
dashboard screenshots, hexagon "platform" grids.

Positioning: for SRE and platform teams who lose the trail when logs are dropped after 7 days or split
across three tools, Strata is the observability platform that keeps 13 months of logs, traces and metrics in
one store and follows a request to its root cause, unlike a separate logs, traces and metrics stack.

## A. Core sample

Idea: Strata stores telemetry the way rock stores time: today settles on top, older months press into thin
dense layers (hot, warm, cold), and a search is a core drilled straight through them.
Hero object: a stone core sample standing upright, about thirteen bands of matte sandstone. The top band
(today, hot) is thick and warm ochre; the bands thin and cool to grey slate as they go down (cold, 10x
compressed). Dark recessed seams between bands. At rest it sways a few degrees; the top face is visible so it
reads as a cylinder.
Story: one object transforming, mapped to the real process.
- 01 Ingest: three kinds of grain (log slips, trace rods, metric beads) fall and fuse into the top band, which
  thickens. One store, not three.
- 02 Compress: the tiers part and a ghost of the uncompressed stack (rings reaching off the bottom of the
  screen) collapses onto the thin cold bands. 13 months for about a tenth of the storage.
- 03 Search: a lapis ring drills down through the first 30 days; a readout counts to "under 2 s".
- 04 Follow: the core splits open like a core in a core box; a lapis vein draws down through it, past the
  services the request touched, to a marked root cause.
Composition: centred object with words around it, set like a borehole log: the narrative column on the left,
the specimen in the middle, depth labels with leader lines on the right. On a phone the core lies down at the
top, the way cores are stored in a core box, and the words sit below it.
Continuity: a depth gauge in the left margin. Page depth is time depth: its marker reads "today" at the top,
"7 d", "30 d", "4 mo" on the way down, and arrives at "13 mo" beside the final Start a free trial.
Motif techniques: primitive objects from the product's world (half-cylinder extrusions with
`THREE.ExtrudeGeometry`, `materials.clay` with a grain texture), an instanced field for the grains
(`InstancedMesh`), a drawn tube for the vein (`shapes.tube` with a draw range).
Palette: from stone and survey tools. Ground light chalk #efeae0, ground dark basalt #1b1916 (the ending is
bedrock), ink #1b1916, muted #5d5850, object sandstone #d2c1a0 grading to slate, action lapis #3651f5 (the
mineral ultramarine is ground from), far in hue from the stone.
Type: technical mono accents (IBM Plex Mono for depths, labels and step numbers) over a sturdy newspaper
grotesk (Schibsted Grotesk). It reads like a survey log, which is what an SRE reads all day.
Energy: crisp and precise, slow at rest.
Risk: the core could read as a striped can or a cake. The sample tests whether the top face, the seams and the
stone grain read as a geological core at 375px, and whether "a request is a vein" lands without a diagram.

## B. One thread

Idea: "follow the request" is a needle and thread: one request is a single red thread stitched down through a
loose stack of pages, one page per service, and pulling it taut shows where it snagged.
Hero object: six thick cream sheets (rounded boxes) printed with real log lines, spans and metric ticks on
the same page (one store), stitched through by one vermilion thread that hangs in a loose loop below the
stack. At rest the loop sways.
Story: journey. 01 Ingest: lines print onto the top sheet. 02 Compress: sheets older than a week fold into
thin signatures and bind into a 13-signature volume. 03 Search: a bookmark ribbon drops to the right page in
under 2 seconds. 04 Follow: the sheets fan out, the thread pulls taut, and a knot on the ledger-db sheet marks
the root cause.
Composition: stacked cards that fan, centred, with the words running down a wide outer margin like a book.
Continuity: the thread leaves the stack and runs down the page margin as a stitched line (`path-draw.js`,
dashed), ending knotted through the final button.
Motif techniques: stacked planes with textures of real log lines (`shapes.roundedBox`, canvas textures), a
thread in 3D (`shapes.tube` along a curve).
Palette: a saturated colour field. Ground deep pine #0f3a30, light text and paper #f3eee2, muted #a9bdb4,
action vermilion #ff5a36 (the thread and the buttons), object paper #f3eee2 with ink print.
Type: editorial serif (Newsreader, with italics for the service names). It treats incident review as reading.
Energy: calm and tactile.
Risk: it carries only one truth (follow the request); retention and speed must be carried by the copy. The
sample tests whether the thread reads as a request's path, not as sewing, at 375px.

## C. Day eight (the bold one)

Idea: most teams delete logs after 7 days to save money, so the incident that began on day 9 has no evidence.
Strata's 13 months is a road that keeps going where the old way falls off a cliff.
Hero object: an instanced road of 395 thin concrete tiles, one per day, receding into depth; each tile's
height is that day's log volume. On the old side every tile past day 7 tips over an edge and falls into the
dark; on Strata's side the same tiles press into thin plates and stay.
Story: comparison, the old way and Strata running side by side, with a clock: the headline is "Your incident
started on day 9. Your logs stopped on day 7." 01 the cliff at day 7; 02 compression keeps the tiles at a tenth
of the cost; 03 a headlight sweeps 30 days of road in under 2 seconds; 04 one tile lifts, opens and shows the
request's path to its root cause.
Composition: a before and after split that slides: a vertical divider that scroll drags across the road,
cliff on the left, road on the right. On a phone the split turns horizontal.
Continuity: the divider itself, sliding across the page from the hero and ending as the left edge of the
final button.
Motif techniques: instanced field (`InstancedMesh`, positions from progress), camera rail along the road.
Palette: dark ground. Ground charcoal #1a1714, light text #ece7dd, object concrete #d9d4ca, action road-marking
yellow #f2c230, muted #9a9386. Not neon: warm charcoal, paint yellow.
Type: condensed display (Big Shoulders Display) for numbers and claims, like road signage, with a plain sans
for body.
Energy: cinematic and heavy.
Risk: it leads with a fear and a competitor behaviour, and could read as a generic timeline. The sample tests
whether the divider and the falling tiles make the 7-day loss obvious in the first screen.

## Variety check

| | Composition | Story | Motif | Ground | Type voice |
| --- | --- | --- | --- | --- | --- |
| A | centred, borehole log | one object transforming | primitive objects, instanced grains | light, bedrock ending | technical mono accents |
| B | stacked cards that fan | journey | stacked planes, thread | saturated colour field | editorial serif |
| C | before and after slide | comparison | instanced field, camera rail | dark | condensed display |

No two share any mechanism. Bold option: C. Competitor test: A uses the product's name, its hot, warm and
cold tiers, its 13 months and its "follow the request" click; Datadog or Grafana could not use it unchanged.
B is closest to a category idea (any tracing tool follows requests), held off by the one-store pages.

## Recommendation

Build A. It is the only concept whose single object carries four of the product's truths at once (one store,
tiered compression and 13 months, 30 days in under 2 seconds, follow a request to its root cause), it grows
out of the product's own name, and it avoids every category cliché by being stone and paper rather than
light. B tells one truth beautifully; C tells one truth loudly.
