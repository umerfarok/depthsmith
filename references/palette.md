# Palette

A palette for a 3D scroll page has roles, not just colours. `scripts/palettes.mjs` fills the roles and solves their
contrast; the user chooses between its palettes on the identity board (`identity.md`). This file says what each role
is for, what a good set starts from, and how to measure what the page really shows.

The chosen palette lives once, in `palette.css`. The page's CSS and its scene both read it (`blocks/theme.js`); a hex
typed anywhere else is a mistake.

## Roles

The variable is the CSS custom property in the example and the flag `scripts/contrast.mjs` takes.

| Role | Variable | What it is | Rule |
| --- | --- | --- | --- |
| Ground light | `--paper` | The light sections | Off-white or a soft tint; enough contrast with the dark ground that section changes read |
| Ground dark | `--ground` | The dark sections | Near-black with the palette's temperature, never pure black |
| Ink | `--ink` | Text on the light ground | 7:1 or more on `--paper` |
| Light text | `--light` | Text on the dark ground | 7:1 or more on `--ground` |
| Muted | `--muted` | Secondary text on light | 4.5:1 or more on `--paper` |
| Muted dark | `--muted-dark` | Secondary text on dark | 4.5:1 or more on `--ground` |
| Action | `--action` | Whatever can be pressed, and the state it is in: buttons, links, a control that is on | One colour, visible on its ground, used by nothing that cannot be pressed: not the ink, not a label or a plate. A button in the ink colour reads as one more label |
| Action label | `--action-ink` | Text on an action-coloured button | 4.5:1 or more on `--action` |
| Object | `--object` | The 3D objects' main colour, icons, UI accents | If objects meet dark letters, light enough for 7:1 against them; held apart from the action colour (60 degrees of hue, or 30 and a clear difference in lightness) |

Leave out the roles a page does not have. A page with one ground still changes ground every few sections
(`craft.md`, section 4): add a variant such as `--paper-2` (a tint or tone of the ground), or use a
full-bleed image or the 3D world, and check its text roles against it too.

Two chromatic colours (action and object) plus neutrals is enough for almost any page. A third
chromatic colour needs a reason. A real material is one: beech, brass or terracotta keeps the colour it has. Put it under
`extra` in the seeds, which is never moved, and give the object role to the painted part; as the object, wood beside an orange
button would be turned until it is olive.

## Start from the product's theme

The page and the product are one brand: a visitor who signs up should arrive in the colours the page promised.
Read `.depthsmith/product.md` (`research.md`) before choosing anything, and map it:

| In the product | On the page |
| --- | --- |
| The colour of its primary buttons and links, usually its most used chromatic colour | The first candidate for the action, exactly as the product has it |
| Its neutral family (slate, zinc, stone, a warm grey) and its text greys | The temperature of the ink, the muted text and the grounds |
| Its surfaces: the app's background, its cards and panels | Candidates for a ground or a ground variant |
| Its status colours (success, warning, error) | Nothing outside the product's frames: on the page they read as states |
| The themes a customer can choose (store themes, templates, light and dark) | Palettes for the sections that show those themes |

When a product colour fails a role on the page's ground, keep it where it passes (a mark, the object, a band) and
let a neutral take the role. Give the product's lead colour to `palettes.mjs` as `--brand`: it keeps that colour to the
digit where it acts.

**The same, or clearly different.** Every chromatic colour on the page is exactly one the product uses, or
clearly far from all of them. The product's colours appear in every frame that shows it, beside the page's own:
an action one step off the product's primary, or in the neighbouring family, reads as a mistake beside its
buttons. Check it with `contrast.mjs --product` (Measuring).

## Then the product's world

The theme gives the brand; the product's world gives the other palettes on the board. Seed them from matter, not
from a trend:

- What is the work made of, and where does it happen? Glass, paper, thread, clay, light, metal: each has natural
  colours.
- What temperature fits the product's promise? Calm and trustworthy, warm and human, sharp and technical.
- What do competitors all use? Being the one page that is not the category's blue is worth a lot.

**One warm, one cool.** The strongest palettes give the two chromatic roles opposite temperatures: a cool object lets a
warm button be found at once, and the other way round. Two warm colours need a clear step in lightness between them.

**Spend the ground.** The page's mood is its largest areas, not its accents. A palette whose paper is a real tint and
whose dark ground is a real colour (a plum, a bottle green, a navy) is a brand; off-white with near-black is a
document. Keep text at its contrast and take the colour as far as it goes.

Temper the neutrals toward the palette: a near-black and an off-white tinted with its hue feel more
intentional than pure grey.

## Measuring

```bash
node <skill>/scripts/contrast.mjs --ink <hex> --paper <hex> --ground <hex> --light <hex> \
  --action <hex> --action-ink <hex> --object <hex> --muted <hex> --muted-dark <hex> --product <hex>
```

It prints WCAG contrast for each role pair and the hue distance between the action and object colours, and
exits 2 if a pair fails. A palette from `palettes.mjs` passes already; run this when you change one by hand, and on
measured colours. Fix any failing pair before the example goes to the user. "object vs ink" prints
`check` instead of failing: it matters only where an object touches or crosses dark letters.

Pass the product's primary, and any other product colour that shares a screen with the page's, as `--product`
(repeatable). A chromatic action or object within deltaE 2 to 12 of one fails as a near miss: one step in the
same family measures 6 to 9, and the neighbouring family at the same step 4 to 10. Neutrals are not compared.

For objects, measure the rendered pixels, not the base colour: lighting, tone mapping and glass change it.
`node <skill>/scripts/shoot.mjs <url> --at 0 --sample x,y,w,h` prints the median colour of a box over the
object body; run `contrast.mjs` again with that value as `--object`. Give the box in viewport fractions
(`--sample 0.6,0.5,0.05,0.05`) to follow the object across widths; a box outside the viewport is an error.

Two cases the plain table gets wrong:

- **A page whose ground changes mid-scroll** (day to night, paper to blueprint) usually restyles the action
  and the object on the dark ground. Pass those as `--action-dark`, `--action-ink-dark` and `--object-dark`,
  and the dark-ground rows check what the page really shows there.
- **A button with an outline** reads by its edge even when its fill is close to the ground. Pass the
  outline as `--action-border`; the button passes if the outline meets the need.

In PowerShell, quote every value with a `#` (`--ink "#14231b"`) or leave the `#` out (`--ink 14231b`): an
unquoted `#` starts a comment and the rest of the command is lost.

## Changing the palette later

Never from swatches, and never as a silent switch. Add the new seed, run `palettes.mjs`, and show the finished page in
the old and the new palette side by side at the same stops (each is one `palette.css`), with your recommendation. The
user chooses.
