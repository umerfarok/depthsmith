# Palette

A palette for a 3D scroll page has roles, not just colours. `scripts/palettes.mjs` fills them and solves their contrast, and
the user chooses between its palettes on the identity board (`identity.md`).

The chosen palette lives once, in `palette.css`. The page's CSS and its scene both read it (`blocks/theme.js`); a hex
typed anywhere else is a mistake.

## Roles

| Role | Variable | What it is | Rule |
| --- | --- | --- | --- |
| Ground light | `--paper` | The light sections | A tint of its own, white only where the brand is; 3:1 or more against the dark ground, so section changes read |
| Ground dark | `--ground` | The dark sections | A dark colour with the palette's temperature, never pure black |
| Ink | `--ink` | Text on the light ground | 7:1 or more on `--paper` |
| Light text | `--light` | Text on the dark ground | 7:1 or more on `--ground` |
| Muted | `--muted` | Secondary text on light | 4.5:1 or more on `--paper` |
| Muted dark | `--muted-dark` | Secondary text on dark | 4.5:1 or more on `--ground` |
| Action | `--action` | Whatever can be pressed, and the state it is in: buttons, links, a control that is on | One colour, visible on its ground, used by nothing that cannot be pressed: not the ink, not a label or a plate. A button in the ink colour reads as one more label |
| Action label | `--action-ink` | Text on an action-coloured button | 4.5:1 or more on `--action` |
| Object | `--object` | The 3D objects' main colour, icons, UI accents | If objects meet dark letters, light enough for 7:1 against them; held apart from the action colour (60 degrees of hue, or 30 and a clear difference in lightness) |

Where one colour cannot serve both grounds, the script adds `--action-dark`, `--action-ink-dark` and `--object-dark` for the
dark one, and `--action-border` for a fill the paper swallows. Use them wherever the page does: a button on a dark section is
`var(--action-dark, var(--action))`, and so on.

A page with one ground still changes ground every few sections (`craft.md`, section 4): add a variant such as `--paper-2` (a tint
or tone of the ground) under the seed's `extra`, or use a full-bleed image or the 3D world, and check the text against it too.

Two chromatic colours (action and object) plus neutrals is enough for almost any page. A third needs a reason. A real material is
one: cork, brass or terracotta keeps the colour it has. Put it under `extra`, which is never moved, and give the object role to
the painted part. As the object, a warm material beside a warm button has its hue turned until it is no longer that material.

## Start from the product's theme

For a product with an interface, the page and the product are one brand: a visitor who signs up should arrive in the colours the
page promised. Map `product.md` before choosing anything:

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
clearly far from all of them. The product's colours appear in every frame that shows it: an action one step off its primary, or
in the neighbouring family, reads as a mistake beside its buttons. Check it with `contrast.mjs --product` (Measuring).

## Then the product's world

The other palettes on the board come from matter, not from a trend:

- What is the work made of, and where does it happen? Each material and each hour of light has its own colours.
- What temperature fits the product's promise? Calm and trustworthy, warm and human, sharp and technical.
- What do competitors all use? Being the one page that is not the category's blue is worth a lot.

**One warm, one cool.** The strongest palettes give the two chromatic roles opposite temperatures: a cool object lets a
warm button be found at once, and the other way round. Two warm colours need a clear step in lightness between them.

**Spend the ground.** The page's mood is its largest areas, not its accents. A palette whose paper is a real tint and
whose dark ground is a real colour (a plum, a bottle green, a navy) is a brand; off-white with near-black is a
document. Keep text at its contrast and take the colour as far as it goes. The neutrals lean toward it too.

## Measuring

```bash
node <skill>/scripts/contrast.mjs --css .depthsmith/palette.css --product <hex>
```

It prints WCAG contrast for each role pair and the hue distance between the action and object colours, and
exits 2 if a pair fails. A palette from `palettes.mjs` passes already; run this when you change one by hand, and on
measured colours: a role given as a flag (`--object <hex>`) wins over the file. "object vs ink" and "object vs paper" print
`check` instead of failing: they matter only where an object touches dark letters, or stands on the paper with no shadow or rim.

Pass the product's primary, and any other product colour that shares a screen with the page's, as `--product`
(repeatable). A chromatic action or object within deltaE 2 to 12 of one fails as a near miss: one step in the
same family measures 6 to 9, and the neighbouring family at the same step 4 to 10. Neutrals are not compared.

For objects, measure the rendered pixels, not the base colour: lighting, tone mapping and glass change it.
`shoot.mjs <url> --at 0 --sample 0.6,0.5,0.05,0.05` prints the median colour of a box over the object's body (x, y, width and
height as fractions of the screen); run `contrast.mjs` again with that value as `--object`.

## Changing the palette later

Never from swatches, and never as a silent switch. Add the new seed, run `palettes.mjs`, and show the page in
the old and the new palette side by side at the same stops, with your recommendation. The user chooses.
