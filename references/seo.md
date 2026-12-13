# SEO for a 3D page

A beautiful page nobody finds has failed. A 3D page is especially at risk: text drawn in canvas is
invisible to search engines, WebGL can delay the largest paint, and heavy scripts hurt Core Web Vitals.
Build these in from the start.

## Words are HTML

- Every headline, sentence, feature, price and answer is real HTML in the server response (server-side
  rendered or static). View the page source: if a sentence is not there, search engines and assistants may
  not see it.
- Never render meaningful text inside WebGL or as images of text.
- Layered type (`three.md`) keeps one real copy; the duplicate is `aria-hidden`.

## Speed is a ranking signal

- **Largest Contentful Paint** must be text or a still image, never a canvas waiting for WebGL. Show the
  headline and a poster still immediately; start three.js after the first paint with a dynamic import.
- **Cumulative Layout Shift** 0: reserve every canvas and still's size in CSS.
- **Interaction to Next Paint:** keep the main thread free; one animation loop; no layout thrashing.
- Fonts: at most two families, `font-display: swap`, preload the display face.
- **Sized fallbacks, so the swap does not move the page.** A web font that arrives late swaps in at a
  different width and every line rewraps: one phone measured a layout shift of 0.146 from that alone.
  Declare a local fallback sized to the web font and list it second:

  ```css
  @font-face { font-family: "Display Fallback"; src: local("Arial"); size-adjust: 101.3%; }
  @font-face { font-family: "Serif Fallback"; src: local("Times New Roman"); size-adjust: 83%; }
  :root { --display: "Instrument Serif", "Serif Fallback", serif; }
  ```

  Find `size-adjust` by measuring: render one long line in the web font and in the fallback at the same
  size, and set the ratio of their widths. Check layout shift with `audit.js` at 375 after the change.
- **A variable font used at several widths needs one fallback face per band.** A display face set at 75%
  for labels and 118% for headlines is 30% wider in one place than the other, and no single
  `size-adjust` holds both. Declare the fallback family several times with `font-stretch` and
  `font-weight` ranges; the browser picks the face by those descriptors, the way it picks the web font's:

  ```css
  @font-face { font-family: "Display Fallback"; src: local("Arial"); font-stretch: 91% 104%; font-weight: 100 549; size-adjust: 99%; }
  @font-face { font-family: "Display Fallback"; src: local("Arial Bold"); font-stretch: 117% 125%; font-weight: 100 900; size-adjust: 124.5%; }
  ```

  Measure each band against the face it will actually use. `font: 850 100px Arial` can resolve to
  Arial Black, which is far wider than the `local("Arial Bold")` the face names; measure the fallback
  family itself (ratio of the fallback's width to the web font's, at the band's real weight and
  width) and correct until it reads 1.00. Then check the whole page: set `--font` to the fallback alone
  and count the text blocks whose height changes. A handful far below the fold is fine.
- **Do not leave a layout to a near-threshold wrap.** A button and a link side by side that just fit on
  a phone wrap in one font and not the other, and everything under them jumps. Stack them, or give the
  row room to spare. `audit.js` names the elements that moved; when it reports a shift, those are the
  first place to look.
- Images: WebP or AVIF, sized for their slot, `loading="lazy"` below the fold, explicit width and height.
- Targets (mobile Lighthouse): Performance 90+, Accessibility 95+, Best Practices 95+, SEO 100.

## Metadata

- `<title>` under about 60 characters: product name and what it does, in the customer's words.
- Meta description under about 155 characters naming the product category and its key capabilities.
- Canonical URL, `lang` on `<html>`, a favicon set, `theme-color`.
- Open Graph and Twitter card tags with a 1200 by 630 image. Render it from the hero scene with
  `blocks/stills.js` so shares look like the page.

## Structured data

Add JSON-LD that matches what the page really shows:

- `Organization` (name, logo, URL, social profiles);
- `SoftwareApplication` or `Product` with `offers` for real prices;
- `FAQPage` when the page has a real FAQ section;
- `BreadcrumbList` on inner pages.

Validate with a structured data test. Never mark up content the page does not show.

## Content that ranks

- Use the search terms from the brief in the h1, the section headings and the first paragraph, naturally.
- One topic per page; link inner pages (features, pricing, docs) with descriptive anchor text.
- Answer real questions in the FAQ, in full sentences.
- A `sitemap.xml` and `robots.txt` that allows the page.

## Assistants and answer engines

- An `llms.txt` at the site root summarising the product and linking key pages helps AI assistants.
- Optional, when the user wants it: "Ask ChatGPT / Claude / Perplexity about <product>" links with a
  prefilled question (`https://chatgpt.com/?q=`, `https://claude.ai/new?q=`,
  `https://www.perplexity.ai/search?q=`), using each service's official icon.

## Check

Run the SEO part of `verify.md`: view source for the text, Lighthouse on mobile, the structured data test,
and the metadata check in `scripts/audit.js`.
