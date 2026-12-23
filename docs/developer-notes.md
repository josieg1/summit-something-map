# Developer notes

The map is one Shopify theme section, written in plain JavaScript and CSS. There is no framework, no package install and no API key.

## Build

You need Python 3 and nothing else.

```sh
python3 src/build.py
```

This rewrites two files. Don't edit them by hand:

- `summit-map.liquid`, the Shopify section
- `index.html`, the stand-alone preview

Commit the changed source and both built files together. GitHub Pages serves `index.html`, so the preview updates after a push to `main`. The store does not update on its own: copy the new `summit-map.liquid` into the theme's `sections/` folder.

## Source files

| File | What it holds |
|---|---|
| `sm.js` | The map, list, search, summit card and phone drawer |
| `sm.css` | All styles |
| `build.py` | Markup, Liquid, the section settings (schema) and the preview page |
| `summits.py` | Built-in locations, keyed by product handle |
| `pin.svg`, `mountain.svg` | The climber pin and the mark above the heading |
| `labels.json` | Mountain range labels. Only rows starting with `"r"` are used |
| `country_bbox.json` | Country bounds, used to choose the starting view |
| `products.txt`, `gear.txt`, `sizes.json` | Snapshot of store listings, **used only by the preview** |

The build stops if the CSS, JavaScript, pin or summit data contains `{{` or `{%`, because Liquid would try to run it.

## How data reaches the map

Liquid writes the collection's products, gear and shop blocks into JSON `<script>` tags, and `sm.js` reads them when the page loads. In `buildSummits()`, each product gets its location in this order:

1. **Metafields**, if `custom.summit_lat` and `custom.summit_lng` are both set. They replace the built-in row completely; the two are not merged.
2. **The built-in row** in `summits.py` with the same handle.
3. **Neither:** the flag gets a list entry with no pin. It goes under its state if the title or handle names one in `STATES` (Colorado, Utah, Washington, California, Oregon, Arizona), otherwise under "Across the U.S."

Other rules worth knowing:

- Products whose coordinates match to three decimals share one pin and card.
- A name such as `Glacier NP · park high point` is split at ` · `. The second part becomes the card's label.
- Regions come from matching the location text against `REGIONS` in `sm.js`. Add new states and countries there.
- `attachGear()` matches gear to flags by title. The `custom.summit_flag` metafield overrides it.
- Some copied handles don't describe their product. For example, `mt-hood-summit-flag-oregon-s-highpoint-copy` is Humphreys Peak. Trust `summits.py`, not the handle.

Fonts and several colors come from the Pipeline theme's CSS variables, such as `--FONT-STACK-HEADING` and `--COLOR-BG`. On another theme, the fallbacks in `sm.css` apply, so check the look after switching.

## Outside services

The visitor's browser loads these directly. None needs an account or key.

| Service | Used for | If it fails |
|---|---|---|
| `cdn.jsdelivr.net` | MapLibre GL 5.24.1 and maplibre-contour 0.2.0 | Neither the map nor the list loads, and visitors see "The map could not load" |
| `cdn.jsdelivr.net` | topojson-client 3.1.0, us-atlas 3.0.1, world-atlas 2.0.2 | Selecting a state or country stops working |
| `tiles.openfreemap.org` | Roads, water, borders, place names and label fonts | Those layers are missing |
| `s3.amazonaws.com/elevation-tiles-prod` | Elevation colors, shading and contour lines | The terrain is missing |
| `www.google.com/maps` | "Directions" links only | The links don't work |

- Library versions are pinned in `ENGINE` and `BOUNDS_SRC` in `sm.js`, so they won't change on their own.
- [OpenFreeMap](https://openfreemap.org/tos/) is free and comes with no uptime guarantee; its terms say it may stop without notice. To replace it, change `vector` and `glyphs` in `ENGINE`. The new source must use the OpenMapTiles schema.
- Keep the map credits behind the (i) button. The map data requires attribution.
- If the store sets a content security policy, allow these hosts, and `blob:` for workers and images.
- "Near me" uses the browser's location prompt. The location stays in the page and isn't saved or sent by this code.

## Known limits

- **The section file is over Shopify's size limit.** `summit-map.liquid` is about 351 KB, or about 344 KB without its schema. Shopify documents a [256 KB limit](https://shopify.dev/docs/storefronts/themes/architecture/limits) for section files. Some developers [report](https://community.shopify.dev/t/discrepancy-between-cli-admin-and-asset-api-file-size-limits/38189) that the code editor and CLI accept larger files while the Asset API refuses them, so don't rely on it. Installing this file in a theme has not been tested. Two ways to fix it:
  - *Keep one file:* reduce the decimal precision of `mountain.svg` and `pin.svg` to one place with SVGO. That brings the section to roughly 229 KB. Compare the artwork before and after.
  - *Split it:* move the CSS and JavaScript into the theme's `assets/` folder. That leaves about 182 KB in the section, but installing then takes three files.
- **250 products:** the map reads the first 250 products in the flag collection and the first 250 in the gear collection.
- **50 shop blocks** per section, with one block per shop and flag pair.
- **Metafield flags are treated as summits.** Only built-in rows can be typed as a park, trail or landmark. "Parks & trails" still picks up a metafield flag if its location contains "NP", "National" or "Trail".
- **The preview's products are a snapshot.** New store listings don't appear in `index.html` until `products.txt` is updated. The Shopify section always uses live products.
- **No automated tests.** After a change, check the preview on desktop, tablet and phone widths: open a pin, search, use a filter, open a region and select a state.
- **An empty heading:** the section settings show "Flags without a single summit" with nothing under it. It's harmless and can be removed from the schema in `build.py`.
