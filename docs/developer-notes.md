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

Commit the changed source and both built files together. GitHub Pages serves `index.html`, so the preview updates after a push to `main`. Keep the empty `.nojekyll` file: without it, GitHub tries to run the Liquid examples in these guides and the preview stops updating. The store does not update on its own: copy the new `summit-map.liquid` into the theme's `sections/` folder.

## Source files

| File | What it holds |
|---|---|
| `sm.js` | The map, list, search, summit card and phone drawer |
| `sm.css` | All styles |
| `build.py` | Markup, Liquid, the section settings (schema) and the preview page |
| `summits.py` | Built-in locations, keyed by product handle |
| `pin.svg`, `mountain.svg` | The original climber and mountain artwork. Not used by the build |
| `pin.min.svg`, `mountain.min.svg` | Smaller copies that the build uses |
| `labels.json` | Mountain range labels. Only rows starting with `"r"` are used |
| `country_bbox.json` | Country bounds, used to choose the starting view |
| `products.txt`, `gear.txt`, `sizes.json` | Snapshot of store listings, **used only by the preview** |

To stay under Shopify's file size limit, the build leaves comments and indentation out of the CSS and JavaScript. Read and edit the code in `src/`, not in the built files.

If the artwork changes, make new `.min.svg` copies with [SVGO](https://svgo.dev) and keep the pin's `viewBox` as it is, because `sm.js` looks for that exact value. The current copies were made with `svgo -p 2` for the pin, and `svgo -p 1` for the mountain after scaling it up 4 times.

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

## Automatic locations (Shopify Flow)

`shopify-flow/fill-summit-location.js` is pasted into a Flow **Run code** step. The store owner guide has the setup. The map doesn't depend on it: it only fills in the same five metafields that people can type by hand.

- **The list** is at the top of the file, one summit per line: `Name;other names|latitude|longitude|feet|Location`. A `?` in front means the name only counts when the title also names the place. Put a `?` in front of every line that shares a name.
- **Matching is strict on purpose.** A part of the title has to equal a listed name, and any state or country in the title has to agree with the list. Otherwise the result is `needs location`. An unlisted summit that shares its name with a listed one can still match, so new pins need a look.
- **Limits:** Flow allows 50,000 characters of code and 5 seconds, with no network calls. The file is about 39,000 characters, which leaves room for roughly 150 more summits.
- **After editing,** run `node shopify-flow/test.mjs`, then paste the whole file into the Flow step again. The store doesn't update on its own.
- **On the Grow plan or higher,** Flow's Send HTTP request step could look summits up online instead.
- **Not yet run in Shopify.** The code passes its tests in Node, but the workflow hasn't been built in a real store.
- **Where the numbers come from:** U.S. positions are from the [USGS place names database](https://www.usgs.gov/tools/geographic-names-information-system-gnis). Positions and elevations were compared with [Wikidata](https://www.wikidata.org) and with public terrain data, and summits that didn't agree were corrected or left out. Flags that were already on the map use the same numbers as `summits.py`. Sources can differ by a few feet or more on elevation.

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

- **Shopify's file size limit:** a section file can be at most [256 KB](https://shopify.dev/docs/storefronts/themes/architecture/limits). `summit-map.liquid` is about 240 KB, so there are about 16 KB to spare. The build stops with an error if it goes over. If you need more room, move the CSS and JavaScript into the theme's `assets/` folder.
- **Not yet tested in a theme:** the section passes Shopify's Theme Check and works when rendered with test products and shops, but it hasn't run in a real store. Install it on a copy of the theme first.
- **250 products:** the map reads the first 250 products in the flag collection and the first 250 in the gear collection.
- **50 shop blocks** per section, with one block per shop and flag pair.
- **Metafield flags are treated as summits.** Only built-in rows can be typed as a park, trail or landmark. "Parks & trails" still picks up a metafield flag if its location contains "NP", "National" or "Trail".
- **The preview's products are a snapshot.** New store listings don't appear in `index.html` until `products.txt` is updated. The Shopify section always uses live products.
- **No automated tests for the map.** After a change, check the preview on desktop, tablet and phone widths: open a pin, search, use a filter, open a region and select a state.
- **An empty heading:** the section settings show "Flags without a single summit" with nothing under it. It's harmless and can be removed from the schema in `build.py`.
