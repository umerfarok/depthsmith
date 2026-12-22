# Content: <product>

Everything the current page says, section by section, and where it goes on the new page. Fill it from
`shoot.mjs <live url> --content` and a top-to-bottom read of the page (references/research.md). The new
page carries every line here. `content-diff.mjs` checks it.

Current page: <url>, about <n> words, <n> sections, <n> links.

## Sections

### 1. <section name on the current page> ==> <its section on the new page: filled in at step 4, once there is a concept>

- **Claim:**
- **Details:** (every list item, step, feature line)
- **Numbers:** (prices, limits, counts, times)
- **Links and actions:**

### 2. ...

## Plans and prices

| Plan | Price | Limits and inclusions | Fees |
| --- | --- | --- | --- |
| | | | |

## Questions (FAQ)

- <question> ==> <where its answer lives on the new page>

## Footer and navigation links

- <text> ==> <url>

## Corrections

What was wrong or out of date on the current page, the correct value, and its source.

## Dropped with the user's agreement

Nothing is dropped without the user's yes. List each item, the reason, and the date the user agreed. Pass
the same lines to `content-diff.mjs --ignore`.
