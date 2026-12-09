# Summit Something summit map

An interactive map of every summit flag on summitsomething.com, built as a Shopify theme section.

Live preview: https://effortless-mermaid-7c3093.netlify.app

## Files

- `summit-map.liquid`: the Shopify section. Install it in a theme as `sections/summit-map.liquid`, then add the **Summit map** section to a page in the theme editor.
- `index.html`: a stand-alone preview of the section with live listings. Netlify serves this file.
- `src/`: the source the two files above are built from.
  - `sm.js`: the map, list, summit card and mobile drawer
  - `sm.css`: all styles
  - `build.py`: puts everything together into `summit-map.liquid` and `index.html`
  - `summits.py`: summit coordinates, elevations and locations
  - `products.txt`, `gear.txt`: listing data used by the preview only (the Shopify section reads live products)
  - `labels.json`: mountain range labels
  - `country_bbox.json`: country outlines used to choose the starting view
  - `pin.svg`: the climber icon

## Making a change

1. Edit the files in `src/`.
2. Run `python3 src/build.py` from the repository root. It rewrites `summit-map.liquid` and `index.html`.
3. Commit and push. If Netlify is linked to this repository, the preview updates on its own.
4. To update the store, paste the new `summit-map.liquid` into the theme's `sections/summit-map.liquid`.
