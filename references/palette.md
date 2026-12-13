# Palette

A palette for a 3D scroll page has roles, not just colours. Assign every colour a role, then measure.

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
| Action | `--action` | Buttons, links, the active state of a signature interaction, highlights | One colour, visible on its ground, used by nothing else: not the ink, not a label or a plate. A button in the ink colour reads as one more label |
| Action label | `--action-ink` | Text on an action-coloured button | 4.5:1 or more on `--action` |
| Object | `--object` | The 3D objects' main colour, icons, UI accents | If objects meet dark letters, light enough for 7:1 against them; far in hue from the action colour |

Leave out the roles a page does not have. A page with one ground still changes ground every few sections
(`craft.md`, section 4): add a variant such as `--paper-2` (a tint or tone of the ground), or use a
full-bleed image or the 3D world, and check its text roles against it too.

Two chromatic colours (action and object) plus neutrals is enough for almost any page. A third
chromatic colour needs a reason.

## Inventing the palette from the product

Start from the concept's material and the product's world, not from a trend:

- What is the metaphor made of? Glass, paper, thread, clay, light, metal: each has natural colours.
- Is there a fixed brand colour? Give it the role it can carry (often the action or the accent) and check
  it; if it fails a role, a neutral takes that role and the brand colour keeps the one it passes.
- What temperature fits the product's promise? Calm and trustworthy, warm and human, sharp and technical.
- What do competitors all use? Being the one page that is not the category's blue is worth a lot.

Temper the neutrals toward the palette: a near-black and an off-white tinted with its hue feel more
intentional than pure grey.

## Measuring

```bash
node <skill>/scripts/contrast.mjs --ink <hex> --paper <hex> --ground <hex> --light <hex> \
  --action <hex> --action-ink <hex> --object <hex> --muted <hex> --muted-dark <hex>
```

It prints WCAG contrast for each role pair and the hue distance between the action and object colours, and
exits 2 if a pair fails. Fix any failing pair before the example goes to the user. "object vs ink" prints
`check` instead of failing: it matters only where an object touches or crosses dark letters.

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

## Choosing between palettes

Never pick from swatches alone. The example is the first rendered option, with its contrast table on the
review sheet. When the user wants a different palette, render the
page in two or three palettes, put them side by side with the contrast numbers, recommend one
with a reason, and let the user choose.
