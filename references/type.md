# Type

Most of a page is letters. With the colours and the scene removed, its type alone should still say whose page it is.

## Choose the voice

1. **Start from the trade's letters** (`trade.md`): engraved, stencilled, painted, stamped, typed, woven, lit. Look for a
   living typeface that does the same job, not one that imitates the damage.
2. **Set the real words.** A face is chosen for this headline, this price and this button, not for its name or its
   specimen. Copy `templates/type.html` to `.depthsmith/type.html`, give it the words and six to ten candidates that differ in
   kind (a wide and a narrow, a serif and a sans, a light and a black), and look at them side by side. Judge the letters these
   words contain
   (the g, the R, the K), the figures of the price, how the longest word fits a phone, and how the lines stack.
3. **Check what it must do:** every language of the market, the weights and widths the page needs, figures that line up in a
   column, a licence for the web, and at most about 150 KB for the page's whole type.
4. **Pair by job.** One face is loud, one is quiet. They differ in structure and agree in something: the proportions, the
   decade, the way a curve ends. One family with a real range of widths or optical sizes can do both. A third face needs a
   job of its own.
5. **Doubt your first pick.** Agents set every product in the same few faces: Inter, Space Grotesk, DM Sans, Poppins, Playfair
   Display, Instrument Serif, Fraunces, Bebas Neue, a mono for labels. Each is good, and each needs a reason from this product.

## Set it like a designer

- **Few sizes, far apart.** Five or six in all, with one clear jump: display at four to ten times the body. Sizes close to
  each other read as mistakes.
- **Break headlines by sense,** not where the box ends: a line is a phrase. `text-wrap: balance` for the headings you leave to
  the browser, `pretty` for paragraphs.
- **Space by size.** Large and heavy: line height 0.85 to 1.05, tracking -1% to -4%. Text: 1.45 to 1.6, tracking 0. Small
  capitals and labels: tracking +4% to +8%. Look at the pairs in the headline (AV, To, "r n") and kern the ones that gape.
- **Line up what is seen.** A large letter's left edge stands inside its box: pull the display line out (about -0.04em) until
  its stem stands on the margin of the text under it. Quotation marks hang outside.
- **Measure.** 45 to 75 characters a line for reading, 20 to 35 beside an object.
- **Figures.** Tabular where they stack or count, the trade's own way of writing them elsewhere: the unit, the separator, the
  place of the currency sign, the fraction.
- **The real characters:** curly quotes, a true multiplication sign, minus and degree, and a no-break space between a number and
  its unit.
- **Labels over headings** are a habit too. One appears where it says something the heading does not.
- **One gesture** only this page makes with letters, taken from the concept: how a line enters, what a word is cut by, stands
  on or is made of. Used two or three times, not everywhere.

Fallback faces are sized to the real ones, so nothing moves when they arrive (`seo.md`).

## Check it

- `shoot.mjs --walk` at 1440: at that size only the type's shape is left. Is it one voice, with loud and quiet?
- Read every headline at 375: no word breaks, no single word left on a last line.
- Take the scene away (`--no-3d`): the page still looks designed.
