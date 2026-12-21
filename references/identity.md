# Brand identity

A page is remembered as a brand: a colour, a voice in type, a mark. Settle those before inventing anything, because
they are cheap to change now and expensive once a scene is built in them, and because they are the user's to choose.
This step ends with one board and one answer.

Three questions decide it: what the brand already has, what the page should feel like, and what the user prefers. The
first is read from the project, the second is proposed from real sites, the third is asked once.

## 1. What the brand already has

Read it; never ask for something the project answers. Sources, in order: brand guidelines, logo files, the theme
report (`product.md`, from `scripts/tokens.mjs`), the live site's computed styles
(`shoot.mjs <url> --styles 'h1' --styles 'a[class*=btn], button' --styles 'body'`), social images, packaging.

| Verdict | How to tell | What the user is asked |
| --- | --- | --- |
| **Fixed** | Guidelines, or one logo, palette and typeface used the same way everywhere | Nothing about colour or type. Map the brand onto the roles (`palette.md`) as one seed with its colours in `"fixed"` and `"schemes": []`; the board shows a list of one as settled. Ask for the route only |
| **Partial** | A logo or a main colour, and the rest undecided, inconsistent, or a framework's defaults | Palettes that keep what exists, and type voices |
| **None** | A name and nothing else, or a starter template's look | The whole board, with a proposed mark |

A framework's default blue with its default font is not a brand, whoever shipped it. Say so kindly, and treat it as
partial: one palette keeps the colour, the others show what it could be.

## 2. References: what it should feel like

The user's own references decide the visual language (`craft.md`, section 8). If they named some, shoot them, and that
is the route. If not, propose **three routes** from the bar (`research.md`, section 4), each a different answer to
"what would make this buyer believe us":

- two real sites per route, shot this week, never remembered;
- one line on why this buyer would trust a page like that;
- one line on what is taken: type scale, density, pace, depth, how the product is shown. Never a layout, an object, a
  palette or wording.

Routes differ in kind, not in degree: quiet and editorial, dense and exact, loud and physical are three routes; three
dark sites with glows are one. At least one route comes from outside the category. Close by asking which sites the user
already loves: one link from them is worth more than three from you.

## 3. Palettes: four or five that already work

Give the user palettes, never a colour picker, and never one palette.

```bash
node <skill>/scripts/palettes.mjs --brand <hex> --brand <hex> --seeds .depthsmith/seeds.json --out .depthsmith
```

- **From the brand's own colour,** the script derives up to four, one for each job the colour can do: it acts on the
  buttons, it is the 3D object, it is the night, it is the field behind the words. Keep the two or three that suit the
  product (`"schemes"` in the seeds file).
- **From the product's world,** write two or three seeds yourself, starting from `.depthsmith/trade.md`. Take the colours from matter you can name (kiln clay
  before and after firing, a ferry's safety paint, the inside of a shell), not from a mood word. Say where each comes
  from: that line is on the board, and it is what makes the user choose.
- **Always one that is the brand as it stands,** colour for colour, even when you would not recommend it.
- The set spans the choice: at least one opens on a light or coloured ground, at least one on a dark one, and no two put
  the same hue on the buttons unless the brand owns it.

**What the trade brings besides the roles** goes into the seed's `extra`: a colour that is a code (a red stamp for overdue), a
second or third paper, the one true colour of a thing in the scene. Each has one job, in `brand.md`. The script keeps it to
the digit, writes it into `palette.css` with the rest, and prints what can stand on it and where it can stand. No colour is
typed anywhere else.

**The idea may bring the best palette of all,** in the next step. Then it goes into the seeds, the script runs again, and the
user sees it beside the one they chose.

The script moves lightness until every pair passes, reports each move, and fails when two palettes look alike. Look at
the board before you recommend: contrast that passes is not yet beauty. If a derived palette looks dull beside the
others, replace it with a better seed.

A loud colour (a clear yellow, a lime, a hot pink) rarely reads on both grounds. The script keeps it as it is, gives it an
edge on the paper and a second shade on the dark, and says so. To choose the two yourself, put `action` and `action-dark`
in the seed with `"fixed": ["action"]`: a deep green on the paper and a lime at night are one brand with two buttons. The palette
that is the brand as it stands is a seed too: every colour the brand has, each named in `fixed`.

## 4. Type voices

Two or three pairs, each on the real headline: a display face with a point of view and a text face that reads small.
Choose them as `type.md` says: from the trade's own letters, on the type bench (`templates/type.html`), out of six to ten.
Name each for how it speaks, and give the reason from the product. The faces are free to use (Google Fonts, Fontshare)
unless the brand owns one, cover the languages of the market, and are not the ones in your last two projects
(`concept.md`, "First, read the history"). A house typeface stays, and this row goes.

## 5. The mark, in three dimensions

The logo is the one object only this brand owns. Decide how it is made before deciding whether it is the hero:

- **Get it as filled outlines.** `extrudeSvg()` needs shapes, not strokes or text: outline strokes and convert type
  first. A logo that exists only as a bitmap is asked for, or traced and shown to the user as a tracing.
- **Two finishes.** `extrudeSvg()` groups its flat faces and its rim: `new Mesh(geometry, [face, rim])`. A quiet face
  with a glossy coloured rim keeps the mark recognisable and gives it an edge on any ground. A mark in several colours
  keeps them with `extrudeParts()`, and with `ownColours: true` on the board.
- **Light it.** `studioEnvironment()` in the palette's temperature (`three.md`, "Studio light"). The same mark in the
  plain room looks like grey plastic.
- **Give it a verb.** A turning logo is a screensaver. Say what the mark *does* that the product does: it opens, sorts,
  holds, pours, joins. If there is no such verb, the mark signs the page (the header, the close) and the hero is
  something from the product's world (`concept.md`).

**When there is no logo,** set the name in the chosen display face as a wordmark, and draw one or two simple symbols
from the product's nouns as SVG, each one idea in few shapes, readable at 16px. They are the board's `marks`: each is shown
in 3D, beside the name in the chosen type, and at the size of a browser tab, and picking one redraws the palettes with it.
Say in your message that a proposed mark has not been checked against registered trade marks.

## 6. The board, and the one question

Copy `templates/identity.html` to `.depthsmith/identity.html`, with `templates/blocks/` beside it, and fill in
`IDENTITY`: what you understood, the real headline, sentence and action (`copy.md`), the marks, the routes, `palettes.json`,
the types. It renders the mark in 3D in every palette, sets every palette in the chosen type, and writes the reply for the user.

Shoot it at 1440 and at 375 and look: would you be proud of every option on it? An option you hope nobody picks comes
off.

Then ask once, in one message:

1. **What I understood:** the product, the buyer and the one action, in three lines, here and at the top of the board, so a
   wrong reading is caught now.
2. **The board:** its link and shots, the palette table the script prints, and your recommendation with its reason.
3. **Only you know:** at most four facts the project cannot answer (may we show these customers, is this price current,
   do photographs exist), each with the default you will use. Add the assets and downloads the page needs
   (`research.md`, "Assets that need the user").
4. **The reply:** "Answer with, for example, `route A, palette 4, type 1, mark 2`, or `go` for the recommended ones."

"Go", "you decide", or a request to go straight through means the recommended option in every row, here and at every
later question. When nobody can answer (an unattended run), do the same and say so. A reply that mixes options, or a
colour of the user's own, is a new seed: run the script again and show that one palette.

## 7. Write it down

- `node <skill>/scripts/palettes.mjs --pick <n> --out .depthsmith` writes `palette.css`. Every study, the example and
  the ported page link it, and the scene reads it through `blocks/theme.js`: a colour is written once.
- Fill `templates/brand.md` as `.depthsmith/brand.md`, with the user's reply word for word.
- Update `state.md`. From here the identity is fixed: a later change goes back to the user as rendered options.
