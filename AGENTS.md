# depthsmith

This repository is an agent skill. To build a 3D scroll-animated landing page for a product, follow
[`SKILL.md`](SKILL.md) step by step. It links to the guides in `references/` and the building blocks in
`templates/`.

When working on the skill itself:

- Keep it agent-neutral: no step may depend on one agent's tools.
- Keep it design-neutral: no default palette, layout, object or device in templates or blocks.
- Keep each rule in one reference; `SKILL.md` points to it. Do not restate a rule in a second file, nor a script's options,
  which its head explains.
- Read a changed guide as an agent that has read nothing after it: no step may need what a later one produces.
- Take examples in the guides from unrelated products, never from a real run: an agent copies them.
- Scripts stay zero-dependency Node. `model.py`, `matter.py` and `shape.py` are the ones that run inside Blender, for those who have it: nothing in the run may need it.
- Run `node scripts/check-skill.mjs` before every commit. It fails on frontmatter an agent cannot read, a file that is
  named but missing, a syntax error, and a guard that lets through what it should stop (`content-diff.mjs`, `done.mjs`). A new rule in one
  of those two comes with the run it stops.
- After changing a block, shoot its bench (`examples/blocks.html`, `world.html`, `moves.html`, `layers.html`, `outdoors.html`, `surfaces.html`, `model.html`, `matter.html`, `light.html`) and the samples, and look.
- A sample that changes changes its line in `examples/history.md`, which keeps new pages from repeating it.
- After changing `engine.js` or `stage.js`, mount and unmount the page in an app too (`perf.mjs --away`): a bench never leaves.
- Test a change on more than one fictional product (see `examples/`) before claiming it works.
- Keep the "nothing lost" guarantee: a change to the run must still inventory the current page and check the
  new one against it with `scripts/content-diff.mjs`.
