import json, html, re, os
SRC = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(SRC)
def src(name): return os.path.join(SRC, name)
exec(open(src('summits.py')).read())

# Shopify limits a section file to 256 KB, so the built files leave out comments and indentation.
# Only whole-line // comments are removed from the JavaScript; don't put multi-line strings in sm.js.
def slim_css(t):
    return '\n'.join(l.strip() for l in re.sub(r'/\*.*?\*/', '', t, flags=re.S).split('\n') if l.strip())
def slim_js(t):
    lines = (l.strip() for l in t.split('\n'))
    return '\n'.join(l for l in lines if l and not l.startswith('//'))

css = slim_css(open(src('sm.css')).read())
css = css.replace('.sm-pin svg{width:100%;height:100%;overflow:visible;', '.sm-pin img{display:block;width:100%;height:100%;pointer-events:none;-webkit-user-drag:none;')
css = css.replace('.sm-pin:hover svg,.sm-pin:focus-visible svg,.sm-pin.is-open svg', '.sm-pin:hover img,.sm-pin:focus-visible img,.sm-pin.is-open img')
js = open(src('sm.js')).read()
assert '`' not in js, 'slim_js() would change the text inside a multi-line string'
js = slim_js(js)
# the .min.svg files are smaller copies of the original pin.svg and mountain.svg
pin = open(src('pin.min.svg')).read()
labels = json.dumps([d for d in json.load(open(src('labels.json'))) if d[0] == 'r'], ensure_ascii=False, separators=(',', ':'))
countries_bb = open(src('country_bbox.json')).read()
assert '{{' not in labels and '{%' not in labels
summits = json.dumps({k: list(v) for k, v in S.items()}, ensure_ascii=False, separators=(',', ':'))
for chunk in (css, js, pin, summits):
    assert '{{' not in chunk and '{%' not in chunk

SEARCH_ICON = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="7" cy="7" r="5"/><path d="m14 14-3.5-3.5"/></svg>'
CHIPS = [('all', 'All summits'), ('co14', 'Colorado 14ers'), ('high', 'Highpoints'), ('world', 'International'), ('parks', 'Parks &amp; trails'), ('local', 'Sold locally')]

def markup(v):
    chips = ''.join('<li><button type="button" class="summit-map__chip" data-sm-filter="%s" aria-pressed="%s">%s <span></span></button></li>' % (k, 'true' if k == 'all' else 'false', l) for k, l in CHIPS)
    return f'''<div class="summit-map" data-summit-map data-style="illustrated" data-cta="{v['cta']}" data-motion="{v['motion']}" data-local="{v['local']}" data-local-heading="{v['local_heading']}" data-local-empty="{v['local_empty']}" data-local-cta="{v['local_cta']}" data-local-cta-url="{v['local_cta_url']}" data-local-prompt="{v['local_prompt']}" data-gear="{v['gear']}" data-gear-heading="{v['gear_heading']}" data-search-url="{v['search_url']}" data-country="{v['country']}" data-fill="{v['fill']}" data-layout="{v['layout']}" data-request-heading="{v['req_h']}" data-request-text="{v['req_t']}" data-request-cta="{v['req_c']}" data-request-url="{v['req_u']}" style="--sm-h:{v['height']}px">
  <div class="summit-map__inner">
    <div class="summit-map__head">
      <div>
        <p class="summit-map__eyebrow">{v['mountain']}<span class="sm-vh">{v['eyebrow']}</span></p>
        <h2 class="summit-map__title">{v['heading']}</h2>
        {v['sub_open']}<p class="summit-map__sub">{v['sub']}</p>{v['sub_close']}
      </div>
    </div>
    <ul class="summit-map__chips" aria-label="Filter summits">{chips}</ul>
    <div class="summit-map__body">
    <aside class="summit-map__side" aria-label="Summits by region">
      <div class="summit-map__search" role="search">
        {SEARCH_ICON}
        <input type="search" data-sm-search placeholder="Search a summit, park or state" aria-label="Search summits" autocomplete="off">
      </div>
      <div class="summit-map__regions" data-sm-regions></div>
    </aside>
    <div class="summit-map__frame">
      <div class="summit-map__map" data-sm-map role="region" aria-label="Map of summit flag locations"></div>
      <p class="summit-map__hint" data-sm-hint>Tap a climber to preview the flag</p>
      <div class="summit-map__card" data-sm-card role="dialog" aria-label="Summit details" hidden></div>
    </div>
    </div>
  </div>
  <template data-sm-pin>{v['pin']}</template>
  <script type="application/json" data-sm-summits>{v['summits']}</script>
  <script type="application/json" data-sm-products>{v['products']}</script>
  <script type="application/json" data-sm-gear>{v['gear_json']}</script>
  <script type="application/json" data-sm-vendors>{v['vendors']}</script>
  <script type="application/json" data-sm-labels>{v['labels']}</script>
  <script type="application/json" data-sm-countries>{v['countries']}</script>
</div>'''

# ---------- Shopify section ----------
LIQ_PRODUCTS = '''[
{%- paginate sm_collection.products by 250 -%}
{%- for p in sm_collection.products -%}
{"handle":{{ p.handle | json }},"title":{{ p.title | json }},"url":{{ p.url | json }},"price":{{ p.price | money | strip_html | json }},"varies":{{ p.price_varies | json }},"available":{{ p.available | json }},"sizes":{% assign sm_o = p.options_with_values.first %}{% if p.has_only_default_variant or sm_o.values.size < 2 %}null{% else %}[{% for sm_val in sm_o.values %}{% assign sm_vid = nil %}{% for v in p.variants %}{% if v.option1 == sm_val and v.available and sm_vid == nil %}{% assign sm_vid = v.id %}{% endif %}{% endfor %}{% if sm_vid == nil %}{% for v in p.variants %}{% if v.option1 == sm_val and sm_vid == nil %}{% assign sm_vid = v.id %}{% endif %}{% endfor %}{% endif %}[{{ sm_val | json }},{{ sm_vid | json }}]{% unless forloop.last %},{% endunless %}{% endfor %}]{% endif %},"image":{% if p.featured_image %}{{ p.featured_image | image_url: width: 600 | json }}{% else %}null{% endif %},"highpoint":{% if p.tags contains 'Highpoint' %}true{% else %}false{% endif %},"lat":{{ p.metafields.custom.summit_lat.value | json }},"lng":{{ p.metafields.custom.summit_lng.value | json }},"elev":{{ p.metafields.custom.summit_elevation_ft.value | json }},"summit":{{ p.metafields.custom.summit_name.value | json }},"loc":{{ p.metafields.custom.summit_location.value | json }}}{% unless forloop.last %},{% endunless %}
{%- endfor -%}
{%- endpaginate -%}
]'''

LIQ_VENDORS = """[
{%- for block in section.blocks -%}
{"product":{{ block.settings.product.handle | json }},"name":{{ block.settings.name | json }},"town":{{ block.settings.town | json }},"address":{{ block.settings.address | json }},"note":{{ block.settings.note | json }},"url":{{ block.settings.url | json }},"lat":{{ block.settings.lat | json }},"lng":{{ block.settings.lng | json }}}{% unless forloop.last %},{% endunless %}
{%- endfor -%}
]"""

LIQ_GEAR = """{%- if section.settings.show_gear -%}[
{%- liquid
  assign sm_gear_col = section.settings.gear_collection
  if sm_gear_col == blank
    assign sm_gear_col = collections.all
  endif
-%}
{%- paginate sm_gear_col.products by 250 -%}
{%- assign sm_first = true -%}
{%- for p in sm_gear_col.products -%}
{%- assign sm_t = p.title | append: ' ' | append: p.type | append: ' ' | append: p.handle | downcase -%}
{%- assign sm_kind = '' -%}
{%- if sm_t contains 'sticker' -%}{%- assign sm_kind = 'sticker' -%}{%- elsif sm_t contains 'hoodie' -%}{%- assign sm_kind = 'hoodie' -%}{%- elsif sm_t contains 'shirt' or sm_t contains ' tee' -%}{%- assign sm_kind = 'shirt' -%}{%- endif -%}
{%- if sm_kind != '' and p.available -%}
{%- unless sm_first -%},{%- endunless -%}{%- assign sm_first = false -%}
{"handle":{{ p.handle | json }},"title":{{ p.title | json }},"url":{{ p.url | json }},"kind":{{ sm_kind | json }},"price":{{ p.price | money | strip_html | json }},"varies":{{ p.price_varies | json }},"image":{% if p.featured_image %}{{ p.featured_image | image_url: width: 300 | json }}{% else %}null{% endif %},"summit":{{ p.metafields.custom.summit_flag.value | json }}}
{%- endif -%}
{%- endfor -%}
{%- endpaginate -%}
]{%- else -%}[]{%- endif -%}"""
liquid_markup = markup({
    'cta': '{{ section.settings.cta | escape }}',
    'height': '{{ section.settings.map_height }}',
    'fill': '{{ section.settings.fill_screen }}',
    'layout': '{{ section.settings.layout }}',
    'eyebrow': '{{ section.settings.eyebrow | escape }}', 'mountain': open(src('mountain.min.svg')).read(),
    'heading': '{{ section.settings.heading | escape }}',
    'sub': '''{{ section.settings.subheading | escape | replace: '[count]', '<span data-sm-count></span>' }}''',
    'sub_open': '{% if section.settings.subheading != blank %}', 'sub_close': '{% endif %}',
    'pin': '{% raw %}' + pin + '{% endraw %}',
    'summits': '{% raw %}' + summits + '{% endraw %}',
    'products': LIQ_PRODUCTS,
    'vendors': LIQ_VENDORS,
    'motion': '{{ section.settings.select_motion }}',
    'labels': '{% raw %}' + labels.replace('</', '<\\/') + '{% endraw %}',
    'local': '{{ section.settings.show_local }}',
    'local_heading': '{{ section.settings.local_heading | escape }}',
    'local_empty': '{{ section.settings.local_empty | escape }}',
    'local_cta': '{{ section.settings.local_cta | escape }}',
    'local_cta_url': '{{ section.settings.local_cta_url }}',
    'local_prompt': '{{ section.settings.local_prompt | escape }}',
    'req_h': '{{ section.settings.request_heading | escape }}',
    'req_t': '{{ section.settings.request_text | escape }}',
    'req_c': '{{ section.settings.request_cta | escape }}',
    'req_u': '{{ section.settings.request_url }}',
    'gear': '{{ section.settings.show_gear }}',
    'gear_heading': '{{ section.settings.gear_heading | escape }}',
    'search_url': '{{ routes.search_url }}',
    'gear_json': LIQ_GEAR,
    'country': '{{ localization.country.iso_code }}',
    'countries': '{% raw %}' + countries_bb + '{% endraw %}',
})

schema = {
    "name": "Summit map",
    "tag": "section",
    "class": "section-summit-map",
    "settings": [
        {"type": "header", "content": "Text"},
        {"type": "text", "id": "eyebrow", "label": "Eyebrow (read by screen readers; the mountain mark shows instead)", "default": "Summit Flags"},
        {"type": "text", "id": "heading", "label": "Heading", "default": "Find your summit"},
        {"type": "text", "id": "subheading", "label": "Subheading", "info": "[count] becomes the number of summits on the map.", "default": "Tap a climber to preview the flag, then go plant yours."},
        {"type": "text", "id": "cta", "label": "Button label", "default": "Shop this flag"},
        {"type": "header", "content": "Map"},
        {"type": "collection", "id": "collection", "label": "Collection", "info": "Leave blank to use the Summit Flags collection."},
        {"type": "select", "id": "select_motion", "label": "When a summit is picked", "options": [{"value": "center", "label": "Glide it to the center of the map"}, {"value": "offscreen", "label": "Glide to it only if it's off-screen"}, {"value": "never", "label": "Never move the map"}], "default": "center"},
        {"type": "select", "id": "layout", "label": "Layout", "options": [{"value": "page", "label": "Full page: the map fills the screen and stays put while the list scrolls"}, {"value": "section", "label": "Section: the map sits inside the page with a heading above it"}], "default": "page", "info": "Full page works best on its own page template, for example a Find your summit page linked from the menu."},
        {"type": "checkbox", "id": "fill_screen", "label": "Map fills the screen", "default": True, "info": "Recommended. The map takes the full window height, like Google Maps, so scrolling over it moves the map instead of the page."},
        {"type": "range", "id": "map_height", "label": "Map height when not filling the screen", "min": 400, "max": 800, "step": 20, "unit": "px", "default": 600},
        {"type": "header", "content": "Flags without a single summit"},
        {"type": "header", "content": "More gear on summit cards"},
        {"type": "checkbox", "id": "show_gear", "label": "Show each summit's sticker, shirt and hoodie", "default": True},
        {"type": "text", "id": "gear_heading", "label": "Heading", "info": "[summit] becomes the summit name.", "default": "More [summit] gear"},
        {"type": "collection", "id": "gear_collection", "label": "Gear collection", "info": "Where to look for stickers, shirts and hoodies. Leave blank to use all products (up to 250). Gear is matched to a flag by product title; to pin one by hand, set a product text metafield custom.summit_flag to the flag's handle."},
        {"type": "header", "content": "Find it locally"},
        {"type": "checkbox", "id": "show_local", "label": "Show local vendors on summit cards", "default": True},
        {"type": "text", "id": "local_heading", "label": "Heading", "default": "Find it locally"},
        {"type": "text", "id": "local_prompt", "label": "Stockist prompt (summits with no vendors yet)", "info": "[summit] becomes the summit name.", "default": "Run a shop near [summit]?"},
        {"type": "text", "id": "local_empty", "label": "Text under the prompt", "default": "No local shops carry it yet."},
        {"type": "text", "id": "local_cta", "label": "Stockist link label", "default": "Become a stockist"},
        {"type": "url", "id": "local_cta_url", "label": "Stockist link", "info": "Wholesale form, contact page or mailto link. Leave blank to hide the link."},
        {"type": "paragraph", "content": "Add each shop with an Add block > Local vendor block and pick the flag it sells. A shop that carries several flags gets one block per flag."},
        {"type": "header", "content": "Request a summit"},
        {"type": "paragraph", "content": "Shown when a search finds no summit."},
        {"type": "text", "id": "request_heading", "label": "Heading", "default": "Summit not here yet?"},
        {"type": "text", "id": "request_text", "label": "Text", "info": "[search] becomes what the shopper typed.", "default": "We haven't made a flag for [search] yet. Tell us where you climbed and we'll look into it."},
        {"type": "text", "id": "request_cta", "label": "Button label", "default": "Request a summit flag"},
        {"type": "url", "id": "request_url", "label": "Button link", "info": "Leave blank to use /pages/contact."},
        {"type": "header", "content": "Pinning new products"},
        {"type": "paragraph", "content": "Pins come from a built-in summit list. To pin a new product, add product metafields custom.summit_lat and custom.summit_lng (decimal), plus optional custom.summit_elevation_ft (integer), custom.summit_name and custom.summit_location (text). Metafields override the built-in list."}
    ],
    "blocks": [{
        "type": "vendor", "name": "Local vendor", "limit": 50,
        "settings": [
            {"type": "product", "id": "product", "label": "Flag they sell"},
            {"type": "text", "id": "name", "label": "Shop name"},
            {"type": "text", "id": "town", "label": "Town", "placeholder": "Leadville, CO"},
            {"type": "text", "id": "address", "label": "Street address", "info": "Used for directions when no coordinates are set."},
            {"type": "text", "id": "note", "label": "Short note", "placeholder": "At the trailhead"},
            {"type": "url", "id": "url", "label": "Shop website"},
            {"type": "text", "id": "lat", "label": "Latitude", "info": "Optional. Adds a shop pin near the summit."},
            {"type": "text", "id": "lng", "label": "Longitude"}
        ]
    }],
    "presets": [{"name": "Summit map"}]
}

liquid = f'''{{%- comment -%}}
  Summit map: an interactive topographic world map of Summit Something flags.
  Each listing is pinned at its real summit; tapping a pin previews the flag and links to the product page.
  Elevations and coordinates verified against SummitPost, 14ers.com, Peakbagger-sourced references and NPS.
{{%- endcomment -%}}
{{%- liquid
  assign sm_collection = section.settings.collection
  if sm_collection == blank
    assign sm_collection = collections['summit-flags']
  endif
-%}}
<style>{{% raw %}}{css}{{% endraw %}}</style>
{liquid_markup}
<script>{{% raw %}}{js}{{% endraw %}}</script>
{{% schema %}}
{json.dumps(schema, indent=2)}
{{% endschema %}}
'''
LIMIT = 256 * 1024
size = len(liquid.encode())
assert size < LIMIT, 'summit-map.liquid is %d bytes; Shopify allows %d in a section file' % (size, LIMIT)
open(os.path.join(ROOT, 'summit-map.liquid'), 'w').write(liquid)

# ---------- static preview ----------
CDN = 'https://cdn.shopify.com/s/files/1/0862/9279/1618/files/'
prods = []
SIZES = json.load(open(src('sizes.json')))
for line in open(src('products.txt')).read().strip().split('\n'):
    h, t, pr, img, hp = line.split('|')
    t = html.unescape(t)
    prods.append({"handle": h, "title": t, "url": "https://summitsomething.com/products/" + h, "price": "$" + pr,
                  "varies": h != 'america-250th-birthday-flag', "available": True,
                  "image": CDN + img + "&width=600", "highpoint": hp == '1', "sizes": (SIZES.get(h) or [None, None])[1]})
gear = []
for line in open(src('gear.txt')).read().strip().split('\n'):
    h, rest = line.split('|', 1)
    t, pr, var, img = rest.rsplit('|', 3)
    lt = (t + ' ' + h).lower()
    kind = 'sticker' if 'sticker' in lt else 'hoodie' if 'hoodie' in lt else 'shirt' if ('shirt' in lt or ' tee' in lt) else None
    if kind:
        gear.append({"handle": h, "title": t, "url": "https://summitsomething.com/products/" + h, "kind": kind, "price": "$" + pr,
                     "varies": var == '1', "image": CDN + img + "&width=300"})
SAMPLE_VENDORS = [
    {"product": "mt-elbert-summit-flag", "name": "Sample Trail Outfitters", "town": "Leadville, CO", "lat": 39.2508, "lng": -106.2925, "sample": True},
    {"product": "mt-elbert-summit-flag", "name": "Sample Mountain Supply", "town": "Twin Lakes, CO", "lat": 39.0822, "lng": -106.3800, "sample": True},
]
preview_markup = markup({
    'style': 'illustrated', 'cta': 'Shop this flag', 'height': '620', 'fill': 'true', 'layout': 'page',
    'eyebrow': 'Summit Flags', 'mountain': open(src('mountain.min.svg')).read(), 'heading': 'Find your summit',
    'sub': 'Tap a climber to preview the flag, then go plant yours.', 'sub_open': '', 'sub_close': '',
    'pin': pin, 'summits': summits,
    'vendors': json.dumps(SAMPLE_VENDORS),
    'motion': 'center',
    'labels': labels.replace('</', '<\\/'),
    'local': 'true', 'local_heading': 'Find it locally',
    'local_empty': "No local shops carry it yet.",
    'local_cta': 'Become a stockist', 'local_cta_url': 'https://summitsomething.com/pages/contact',
    'local_prompt': 'Run a shop near [summit]?',
    'req_h': 'Summit not here yet?', 'req_t': "We haven't made a flag for [search] yet. Tell us where you climbed and we'll look into it.",
    'req_c': 'Request a summit flag', 'req_u': 'https://summitsomething.com/pages/contact', 'gear': 'true', 'gear_heading': 'More [summit] gear',
    'country': '', 'countries': countries_bb,
    'search_url': 'https://summitsomething.com/search', 'gear_json': json.dumps(gear, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/'),
    'products': json.dumps(prods, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/'),
})
preview = f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Summit Map Preview</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600&family=Oswald:wght@500;600&display=swap" rel="stylesheet">
<style>
:root{{--FONT-STACK-HEADING:'Oswald',sans-serif;--FONT-STACK-BODY:'Figtree',sans-serif}}
:root{{/* the live Pipeline theme's font settings, so the preview matches the store */--FONT-STACK-HEADING:Oswald,sans-serif;--FONT-STACK-BODY:Figtree,sans-serif;--FONT-STACK-ACCENT:Figtree,sans-serif;--FONT-WEIGHT-ACCENT-BOLD:600;--COLOR-PRIMARY-HOVER:#c72600;--COLOR-BG:#ffffff;--COLOR-BG-ACCENT:#f7f7f7;--COLOR-A10:rgba(29,37,35,0.1);--COLOR-A20:rgba(29,37,35,0.2);--FONT-WEIGHT-HEADING:600;--FONT-WEIGHT-HEADING-BOLD:700;--FONT-WEIGHT-BODY:400;--FONT-WEIGHT-BODY-BOLD:500;--FONT-HEADING-LETTER-SPACING:normal;--FONT-HEADING-TRANSFORM:none;--FONT-KICKER-LETTER-SPACING:0.09em;--FONT-KICKER-TRANSFORM:uppercase;--FONT-BUTTON-LETTER-SPACING:0.09em;--FONT-BUTTON-TRANSFORM:uppercase;--FONT-BODY-LETTER-SPACING:normal}}
html,body{{margin:0;background:#fff;font-family:'Figtree',sans-serif;color:#262626}}
.pv-bar{{background:#EF4823;color:#FFFCF9;text-align:center;font:500 13.5px/1 Figtree,sans-serif;padding:11px 16px}}
.pv-head{{position:sticky;top:0;z-index:2000;display:flex;align-items:center;justify-content:space-between;gap:20px;height:64px;padding:0 24px;background:#fff;border-bottom:1px solid #f8f0e7}}
.pv-logo{{font:600 20px Oswald,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#284454;text-decoration:none;white-space:nowrap}}
.pv-head nav{{display:flex;gap:22px;overflow-x:auto;scrollbar-width:none}}
.pv-head nav a{{font:600 14px Figtree,sans-serif;color:#262626;text-decoration:none;white-space:nowrap}}
.pv-head nav a[aria-current]{{color:#EF4823}}
@media (max-width:699px){{.pv-head{{height:56px;padding:0 14px}}.pv-logo{{font-size:16px}}.pv-head nav{{gap:14px}}.pv-head nav a{{font-size:13px}}}}
.pv-foot{{background:#284454;color:rgba(255,255,255,.85);text-align:center;padding:40px 16px;font-size:13px}}
.pv-foot p{{max-width:560px;margin:10px auto 0;line-height:1.5}}
.pv-foot b{{font:600 16px Oswald,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#FDD8A1}}
{css}
</style></head><body>
<div class="pv-bar">Buy 2 flags, get 50% off your 3rd &middot; Free shipping on orders $60+</div>
<header class="pv-head"><a class="pv-logo" href="https://summitsomething.com/">Summit Something</a><nav><a href="https://summitsomething.com/collections/summit-flags">Summit Flags</a><a href="https://summitsomething.com/collections/all">Shop All</a><a href="#" aria-current="page">Find Your Summit</a><a href="https://summitsomething.com/pages/contact">Contact</a></nav></header>
{preview_markup}
<footer class="pv-foot"><b>Summit Something</b><p>Preview of the summit map page with live listings from summitsomething.com. The store's real header and footer replace these. Mt. Elbert shows two made-up sample shops so you can see the local-shop panel filled in.</p></footer>
<script>{js}</script>
</body></html>'''
open(os.path.join(ROOT, 'index.html'), 'w').write(preview)
print(len(liquid), len(preview))
