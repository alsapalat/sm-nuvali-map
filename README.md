# SM Nuvali navigator (prototype)

> **Personal project, not for commercial use.** This is an unofficial prototype made for personal learning and
> demonstration only. It is not affiliated with, endorsed by, or connected to SM Supermalls, SM Prime Holdings,
> or any store listed in it.

## Images and assets

The images, floor plans, store logos and other assets in this repository were gathered from public sources
online. They belong to their respective owners and are used here only for personal, non-commercial reference.
If you own any of this material and want it removed, open an issue and it will be taken down.

Known sources and credits:

| asset | source |
|---|---|
| `assets/hero-garden.webp` (Stores banner) | "Gardens by the Bay Cloud Forest" by Mokkie, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), via Wikimedia Commons (cropped) |
| `assets/floors/*` (floor plans) | based on the mall's publicly posted directory maps; the `.svg` files are traced from them |
| `assets/logos/*` (store logos) | brand logos from the stores' own sites and public sources; trademarks of their owners |
| logos marked `"source": "assumed"` in `data/logos.json` | generated stand-in wordmarks, not the real brand marks |
| ratings, reviews, opening hours | sample data, not real |

## Run locally

Static site, no build step. Serve the folder with any static server, for example:

```bash
python3 -m http.server 8000
```

then open http://localhost:8000. (Opening `index.html` straight from disk will not load the JSON, because
browsers block `fetch()` on `file://`.) For live reload: `npx live-server --port=5173`.

## Deploy (GitHub Pages)

`.github/workflows/pages.yml` publishes the site on every push to `main`. In the repository, set
**Settings > Pages > Build and deployment > Source** to **GitHub Actions** once; after that each push deploys.

## Data layer

Everything the app shows is loaded at runtime from `data/` by `js/api.js` into a small state store (`js/store.js`):

| file | contents |
|---|---|
| data/mall.json | mall name, location, scale (metres per map pixel), hero image and credit, featured stores |
| data/floors.json | floors, plan image (`img`), alignment `[a, b, tx, ty]`; `vector` and `labels` point at the vector plan and label overlay |
| data/stores.json | open stores: id, name, floor, x, y, category; a store on several floors has `floors`, and each extra floor is a record with `partOf` |
| data/coming-soon.json | coming-soon stores with opening date and blurb |
| data/graph.json | walkable paths per floor (nodes, edges) and lifts/escalators (connectors) |
| data/units.json | store outline shapes per floor (vector layer) |
| data/features.json | lift, escalator and stair symbols per floor (vector layer) |
| data/reviews.json | ratings and reviews per store, per source (sample data) |
| data/logos.json | store id -> logo file in assets/logos, or `{src, source}` |

The vector layer (store shapes, symbols, labels) is switched off for now with `VECTOR_LAYERS` in `js/app.js`.
Add `?vector=1` to the URL to preview it.

To move to a real backend, change `BASE` in `js/api.js`; the shapes stay the same.
