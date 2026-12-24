# SEO for a 3D page

The words and the speed are built into the example; the metadata and the rest come with the port.

## Words are HTML

Every headline, sentence, feature, price and answer is real HTML in the server response (server-side
rendered or static). View the page source: if a sentence is not there, search engines and assistants may
not see it. Never render meaningful text only inside WebGL or as images of text.

The words are in the HTML before any script runs: a page that is built in the browser is written into its `index.html` when it is built.
Render it from the production build, with the same settings as the browser's: a development render writes the links of this computer into
the page, and the browser then throws all of it away. Let the build stop when the HTML holds `localhost`.

## Speed

- **Largest Contentful Paint** must be text or a still image, never a canvas waiting for WebGL. Show the
  headline and a poster still immediately, and start three.js after them (`three.md`, Budget).
- **Cumulative Layout Shift** 0: reserve every canvas and still's size in CSS. When `audit.js` reports a shift, look first at the
  elements it says moved.
- Images: WebP or AVIF, sized for their slot, `loading="lazy"` below the fold, explicit width and height.
- Fonts: at most two families, `font-display: swap`, preload the display face.
- **Host the fonts with the page.** A font service is another host to find, connect to and wait for, and the first paint waits for
  its stylesheet: four seconds in one measurement. While the example still links one, load it without blocking, with the sized
  fallback below in place:
  `<link rel="preload" as="style" href="..." onload="this.onload=null;this.rel='stylesheet'">`, and a `<noscript>` copy.
- **Sized fallbacks, so the swap does not move the page.** A late web font rewraps every line. Declare a local fallback sized to
  the web font and list it second:

  ```css
  @font-face { font-family: "Display Fallback"; src: local("Arial"); size-adjust: 101.3%; }
  :root { --display: "Your Display Face", "Display Fallback", serif; }
  ```

  - Find `size-adjust` by measuring one long line in both faces at the same size, and take the ratio of
    their widths. Measure the fallback family itself, not a named local face: `font: 850 100px Arial` resolves to Arial
    Black. Correct it until the ratio reads 1.00.
  - A variable font used at several widths or weights needs one fallback face per band: declare the
    family several times with `font-stretch` and `font-weight` ranges, each with its own `size-adjust`.
  - Check it: with the font variable set to the fallback alone, only a handful of text blocks far below the fold change height.
- **Do not leave a layout to a near-threshold wrap.** A button and a link that just fit side by side on a
  phone wrap in one font and not the other, and everything below jumps. Stack them, or leave room to
  spare.

## Metadata

- `<title>` under about 60 characters: product name and what it does, in the customer's words.
- Meta description of about 70 to 155 characters naming the product category and its key capabilities.
- A canonical link once the page's address is known (until then leave it out, and ask the user for it), `lang` on `<html>`, a
  favicon set, `theme-color`.
- Open Graph and Twitter card tags with a 1200 by 630 image (`og:image`, and `twitter:card` set to
  `summary_large_image`), a still of the hero scene (`three.md`, "Stills"), so shares look like the page.

## Structured data

Add JSON-LD that matches what the page really shows, and never mark up content it does not:

- `Organization`, or the business type it is (`Restaurant`, `Dentist`, `Store`) with its address and hours; name, logo, URL,
  social profiles;
- `SoftwareApplication` or `Product` with `offers` for real prices;
- `FAQPage` when the page has a real FAQ section;
- `BreadcrumbList` on inner pages.

`audit.js` says whether it parses. Give the user the address of a structured data test for the live page.

## Content that ranks

- Use the search terms from the brief in the h1, the section headings and the first paragraph, naturally.
- One topic per page; link inner pages (features, pricing, docs) with descriptive anchor text.
- Answer real questions in the FAQ, in full sentences.
- A `sitemap.xml` and a `robots.txt` that allows the page. An `llms.txt` at the site root, summarising the product and linking key
  pages, helps AI assistants.
- Optional, when the user wants it: links that open an assistant with a question about the product
  (`https://chatgpt.com/?q=`, `https://claude.ai/new?q=`, `https://www.perplexity.ai/search?q=`), each with its official icon.
