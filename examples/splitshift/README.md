# Splitshift, a sample

A landing page for a fictional company: staff rotas for cafés and restaurants. Nothing on it is real, the names, numbers, prices and the
quote included.

- `sample.html` is the finished page, and `app.html` the product's own demo screens ("Log in"). From the skill's folder:
  `node scripts/serve.mjs . --port 4477`, then `http://127.0.0.1:4477/examples/splitshift/sample.html`.
- `concepts.md` has the three ideas and why this one won, `trade.md` what the trade's own things are.
- `source/` is the React project: `npm install`, then `npm run build` writes the page into this folder.
- `model/rail.py` builds the aprons and the passage in Blender, and films them. From this folder:
  `node ../../scripts/model.mjs model/rail.py --palette model/palette.css --out model/try --film 60 --at 0,0.5,1`. The cloth falls once, which
  takes some minutes, and is kept beside the script (`fall-*.npy`).
