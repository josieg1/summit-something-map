# Summit Something summit map

An interactive map of every summit flag on summitsomething.com, built as a Shopify theme section.

Live preview: https://josieg1.github.io/summit-something-map/

- **Running the store?** Read the [store owner guide](docs/store-owner-guide.md): installing the map, adding flags, adding local shops, and setting the "Become a stockist" link.
- **Changing the code?** Read the [developer notes](docs/developer-notes.md): how to build it, how it works, the outside services it uses, and known limits.

> **Before installing:** `summit-map.liquid` is about 351 KB, over Shopify's documented 256 KB limit for a section file. See [Known limits](docs/developer-notes.md#known-limits).

## Files

- `summit-map.liquid`: the Shopify section. Built from `src/`, so don't edit it by hand.
- `index.html`: the stand-alone preview, served by GitHub Pages. Also built from `src/`. It includes two made-up sample shops on Mount Elbert that are not in the Shopify section.
- `src/`: the source for both files
- `docs/`: the two guides
