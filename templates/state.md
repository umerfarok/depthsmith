# State: <product>

The run's memory. A new session reads this first and starts from it, instead of reading the run again. Keep it
under about 60 lines and current: update it at the end of every step and every review round (SKILL.md, "Spend
tokens on the page").

## Where the run is

- **Step:** <1 research, 2 directions, 3 example, 4 port or 5 verify>, <the part of it in progress>
- **Last review:** round <n>, <score>, <the caps that held it down>
- **Open fixes, in order:**
  1.
  2.
  3.
- **Next:** <the one thing to do now>

## The user's decisions and rules

One line each, newest last. The reviewer gets this list (`critique.md`); nothing on it is reopened without the
user.

- **Direction:** <the concept chosen, and its bet>; the others' studies are `study-<x>.html`
-

## Waiting on the user

- <a question, a file they will send, a download they must approve>

## Where things are

- **Page:** `.depthsmith/example.html` and its files (`node <skill>/scripts/outline.mjs <file>` maps each)
- **Product:** source at <path>; theme in `.depthsmith/product.md`; kit in `.depthsmith/kit.css` and `kit.html`
- **Serve:** `node <skill>/scripts/serve.mjs .depthsmith --port <port>`
- **Last measured:** content diff <n>% at 1440 and <n>% at 375, audit problems <n>, CLS <n>, frame p99 <n> ms
