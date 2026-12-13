# depthsmith

This repository is an agent skill. To build a 3D scroll-animated landing page for a product, follow
[`SKILL.md`](SKILL.md) step by step. It links to the guides in `references/` and the building blocks in
`templates/`.

When working on the skill itself:

- Keep it agent-neutral: no step may depend on one agent's tools.
- Keep it design-neutral: no default palette, layout, object or device in templates or blocks.
- Scripts stay zero-dependency Node.
- Test a change on more than one fictional product (see `examples/`) before claiming it works.
- Keep the "nothing lost" guarantee: a change to the run must still inventory the current page and check the
  new one against it with `scripts/content-diff.mjs`.
