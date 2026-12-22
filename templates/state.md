# State: <product>

The run's memory. A new session reads this first and starts from it, instead of reading the run again. Keep it
under about 60 lines, and update it at the end of every step.

## Where the run is

- **Step:** <1 research, 2 identity, 3 opening, 4 page, 5 review or 6 port>, <the part of it in progress>
- **First look:** <what a stranger called fake, and what was done>
- **Review:** <score, and who gave it>; list in `fixes.md`
- **Open fixes, in order:**
  1.
  2.
  3.
- **Next:** <the one thing to do now>
- **Clock:** started <time>; <step>, done <time>; ...

## The user's decisions and rules

One line each, newest last. The reviewer gets this list (`critique.md`); nothing on it is reopened without the
user.

- **Identity:** route <x>, palette <n>, type <n>, mark <fixed or proposed>; details in `brand.md`
- **Opening:** <the concept, and its bet>; <the user's answer to it>
-

## Waiting on the user

- <a question, a file they will send, a download they must approve>

## Where things are

- **Brand:** `.depthsmith/brand.md`, `palette.css`; every option in `palettes.json`
- **Page:** `.depthsmith/example.html` and its files (`node <skill>/scripts/outline.mjs <file>` maps each)
- **Product:** source at <path>; theme in `.depthsmith/product.md`; kit in `.depthsmith/kit.css` and `kit.html`
- **3D program:** <Blender's path from `model.mjs --which`, a connector, or none>; models in `.depthsmith/model/`
- **Serve:** `node <skill>/scripts/serve.mjs .depthsmith --port <port>`
- **Last measured:** content diff <n>% at 1440 and <n>% at 375, audit problems <n>, CLS <n>, frame p99 <n> ms
