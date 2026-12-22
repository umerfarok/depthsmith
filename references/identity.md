# Brand identity

A page is remembered as a brand: a colour, a voice in type, a mark. Settle those before inventing anything: they are cheap to
change now, expensive once a scene is built in them, and the user's to choose. What the brand has settled needs no question; for the
rest, this step ends with one board and one answer.

First read `.depthsmith/history.md` and `~/.depthsmith/history.md` if they exist: what earlier runs built, the second one across
every project; and `<skill>/examples/history.md`, what this skill's own samples are. A palette or typeface of your own invention
does not repeat the ground, the display face or the action's hue family of the last two entries, nor those three of any one sample
together. What the brand owns or the user chooses always stands.

## 1. What the brand already has

Read it; never ask for something the project answers. Sources, in order: brand guidelines, logo files, `product.md`, the live
site's computed styles (`research.md`, section 1), social images, packaging, signs, menus.

| Verdict | How to tell | What the user is asked |
| --- | --- | --- |
| **Fixed** | Guidelines, or one logo, palette and typeface used the same way everywhere | Nothing. No board: choose the route yourself, write it all down (section 7), and go on to the opening |
| **Partial** | A logo or a main colour, and the rest undecided, inconsistent, or a framework's defaults | Palettes that keep what exists, and type voices |
| **None** | A name and nothing else, or a starter template's look | The whole board, with a proposed mark |

A framework's default blue with its default font is not a brand. Say so kindly, and treat it as partial: one palette keeps the
colour, the others show what it could be.

**A fixed brand** is one seed (section 3) with `"schemes": []`, each of its colours in the role it already plays and named in
`"fixed"`. The script also needs a paper, a ground, an action and an object: where the brand has none, give one near it and leave
it out of `fixed`. A brand with one strong colour uses it for the action or for the object, never both, or the script fails the
pair as merged; the other takes a neutral. A logo on the board keeps its own colours with `ownColours: true`; without it, the
mark takes the object's.

## 2. References: what it should feel like

If the user named sites, shoot them, and that is the route. If not, propose **three routes** from the bar (`research.md`,
section 4), each a different answer to "what would make this buyer believe us":

- two real sites per route, shot in this run, never remembered;
- one line on why this buyer would trust a page like that;
- one line on what is taken: type scale, density, pace, depth, how the product is shown. Never a layout, an object, a
  palette or wording.

Routes differ in kind, not in degree: quiet and editorial, dense and exact, loud and physical are three routes; three
dark sites with glows are one. At least one comes from outside the category. Close by asking which sites the user
already loves: one link from them is worth more than three from you.

## 3. Palettes: four or five that already work

Give the user palettes, never a colour picker, and never one palette. `palette.md` says what a good one is made of; the head of
the script shows the seeds file.

```bash
node <skill>/scripts/palettes.mjs --brand <hex> --brand <hex> --seeds .depthsmith/seeds.json --out .depthsmith
```

- **From the brand's own colour,** the script derives up to four, one for each job the colour can do: it acts on the
  buttons, it is the 3D object, it is the night, it is the field behind the words. A second brand colour that stands apart from the
  first goes on the buttons of the other three, exactly as it is. Keep the two or three that suit the
  product (`"schemes"` in the seeds file). With no brand colour, leave `--brand` out: all of them are seeds.
- **From the product's world,** write two or three seeds yourself (more when there is no brand), starting from
  `.depthsmith/trade.md`. Take the colours from matter you can name (kiln clay before and after firing, a ferry's safety paint,
  the inside of a shell), not from a mood word. Say where each comes from: that line is on the board, and it is what makes the
  user choose.
- **One is the brand as it stands,** where there is a brand, even when you would not recommend it: a seed with every colour it
  has, each named in `fixed`.
- The set spans the choice: at least one opens on a light or coloured ground, at least one on a dark one, and no two put
  the same hue on the buttons unless the brand owns it.

**What the trade brings besides the roles** goes into the seed's `extra`: a colour that is a code (a red stamp for overdue), a
second or third paper, the one true colour of a thing in the scene. Each has one job, in `brand.md`. The script never moves it,
writes it into `palette.css`, and prints what can stand on it and where it can stand.

The script moves lightness until every pair passes, reports each move, and exits 2 when a pair fails or two palettes look alike.
Look at the board before you recommend: contrast that passes is not yet beauty. A derived palette that looks dull beside the
others is replaced with a better seed.

A loud colour (a clear yellow, a lime, a hot pink) rarely reads on both grounds. The script keeps it as it is, gives it an
edge on the paper or a second shade on the dark, and says so. To choose the two yourself, put `action` and `action-dark`
in the seed: a deep green on the paper and a lime at night are one brand with two buttons.

## 4. Type voices

Two or three pairs, each on the real headline: a display face with a point of view and a text face that reads small.
Choose them as `type.md` says: from the trade's own letters, on the type bench, out of six to ten.
Name each for how it speaks, and give the reason from the product. The faces are free to use (Google Fonts, Fontshare)
unless the brand owns one, and cover the languages of the market. A house typeface stays, and is the row's only entry.

## 5. The mark, in three dimensions

The logo is the one object only this brand owns. Decide how it is made before deciding whether it is the hero:

- **Get it as filled outlines.** `extrudeSvg()` needs shapes, not strokes or text: outline strokes and convert type
  first. A logo that exists only as a bitmap is asked for, or traced and shown to the user as a tracing.
- **Two finishes, in a studio's light.** `extrudeSvg()` groups its flat faces and its rim: `new Mesh(geometry, [face, rim])`. A
  quiet face with a glossy coloured rim keeps the mark recognisable and gives it an edge on any ground (`three.md`, "The mark" and
  "Studio light").
- **Give it a verb.** A turning logo is a screensaver. Say what the mark *does* that the product does: it opens, sorts,
  holds, pours, joins. If there is no such verb, the mark signs the page (the header, the close) and the hero is
  something from the product's world (`concept.md`).

**When there is no logo,** set the name in the chosen display face as a wordmark, and draw one or two simple symbols
from the product's nouns as SVG, each one idea in few shapes, readable at 16px. They are the board's `marks`.
Say in your message that a proposed mark has not been checked against registered trade marks.

## 6. The board, and the one question

Only where something is open. With a fixed brand, questions 1 and 3 below go with the opening instead.

Copy `templates/identity.html` to `.depthsmith/identity.html` and `templates/blocks/` to `.depthsmith/blocks/`, and fill in
`IDENTITY`: what you understood, the real headline, sentence and action (`copy.md`), the marks, the routes, `palettes.json`,
the types. It renders the mark in 3D in every palette, sets every palette in the chosen type, and writes the reply for the user.
What is settled is a list of one.

Shoot it at 1440 and at 375 and look: would you be proud of every option on it? An option you hope nobody picks comes
off.

Then ask once, in one message:

1. **What I understood:** the product, the buyer and the one action, in three lines, so a wrong reading is caught now.
2. **The board:** its link and shots, the palette table the script prints, and your recommendation with its reason.
3. **Only you know:** at most four facts the project cannot answer (may we show these customers, is this price current),
   each with the default you will use. Then the files and downloads the page needs, and anything on the old page you would drop
   (`research.md`, sections 1 and 2). The defaults: nothing is downloaded, nothing is dropped, no customer is named.
4. **The reply:** "Answer with, for example, `route A, palette 4, type 1, mark 2`, or `go` for the recommended ones."

A reply that mixes options, or a colour of the user's own, is a new seed: run the script again and show that one palette.

## 7. Write it down

- `node <skill>/scripts/palettes.mjs --pick <n> --out .depthsmith` writes `palette.css`. The page links it, and the scene reads it through `blocks/theme.js`.
- Fill `templates/brand.md` as `.depthsmith/brand.md`, with the user's reply word for word.
- Update `state.md`. From here the identity is fixed; `palette.md` says how it may still change.
