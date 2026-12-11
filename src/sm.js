(function () {
  var KIND = { summit: 'Summit', landmark: 'Landmark', trail: 'Trailhead', park: 'Park high point' };
  var ARROW = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 8h11M9 4l4 4-4 4"/></svg>';

  function loadOne(a) {
    return new Promise(function (res, rej) {
      var el = document.getElementById(a[2]);
      if (el) { if (el.dataset.ready) return res(); el.addEventListener('load', res); el.addEventListener('error', rej); return; }
      el = document.createElement(a[0]);
      el.id = a[2];
      if (a[0] === 'link') { el.rel = 'stylesheet'; el.href = a[1]; } else { el.src = a[1]; el.async = false; }
      el.addEventListener('load', function () { el.dataset.ready = '1'; res(); });
      el.addEventListener('error', rej);
      document.head.appendChild(el);
    });
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function shortTitle(t) { return String(t).split(/\s+[|–—]\s+/)[0].trim(); }
  function fmt(n) { return Math.round(n).toLocaleString('en-US'); }
  function readJSON(root, sel) { var el = root.querySelector(sel); try { return el ? JSON.parse(el.textContent) : null; } catch (e) { return null; } }
  function inUS(lat, lng) { return lat > 18 && lat < 72 && lng > -170 && lng < -66; }

  var pinUrls = {};
  function getPinUrl(root, mono) {
    var k = mono ? 'mono' : 'color';
    if (pinUrls[k]) return pinUrls[k];
    var t = root.querySelector('template[data-sm-pin]');
    var svg = t ? t.innerHTML.trim() : '';
    if (mono) svg = svg.replace(/#EF4823/gi, '#284454'); // all-navy climber for the quiet state
    // bake the white outline and soft shadow into the image itself: CSS drop-shadows on 70 pins
    // re-render every frame while zooming, a baked image costs nothing to move
    svg = svg.replace(/viewBox="30 45 148 130"/, 'viewBox="20 35 168 150"')
      .replace(/(<svg[^>]*>)/, '$1<defs><filter id="smo" x="-10%" y="-10%" width="120%" height="130%" color-interpolation-filters="sRGB">' +
        '<feMorphology in="SourceAlpha" operator="dilate" radius="3" result="d"/><feFlood flood-color="#fff"/><feComposite in2="d" operator="in" result="w"/>' +
        '<feGaussianBlur in="SourceAlpha" stdDeviation="3.5" result="b"/><feOffset in="b" dy="7" result="bo"/><feFlood flood-color="#262626" flood-opacity=".32"/><feComposite in2="bo" operator="in" result="s"/>' +
        '<feMerge><feMergeNode in="s"/><feMergeNode in="w"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#smo)">')
      .replace(/<\/svg>\s*$/, '</g></svg>');
    try { pinUrls[k] = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); }
    catch (e) { pinUrls[k] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }
    return pinUrls[k];
  }

  // turn the climber SVG into a crisp bitmap once; bitmaps scale and move for free while zooming
  var pinPng = {};
  function rasterPin(root, mono) {
    var k = mono ? 'mono' : 'color';
    if (pinPng[k]) return Promise.resolve(pinPng[k]);
    return new Promise(function (res) {
      var src = getPinUrl(root, mono), img = new Image();
      img.onload = function () {
        try {
          var sc = 4, c = document.createElement('canvas'); c.width = Math.round(63.6 * sc); c.height = Math.round(56.5 * sc);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          c.toBlob(function (b) { pinPng[k] = b ? URL.createObjectURL(b) : src; res(pinPng[k]); }, 'image/png');
        } catch (e) { pinPng[k] = src; res(src); }
      };
      img.onerror = function () { pinPng[k] = src; res(src); };
      img.src = src;
    });
  }
  var STATES = [['Colorado', 39.0, -105.55, [[36.99, -109.06], [41.0, -102.04]]], ['Utah', 39.3, -111.7, [[37.0, -114.05], [42.0, -109.04]]], ['Washington', 47.4, -120.5, [[45.54, -124.8], [49.0, -116.9]]], ['California', 37.2, -119.5, [[32.5, -124.4], [42.0, -114.1]]], ['Oregon', 43.9, -120.6, [[41.99, -124.6], [46.3, -116.5]]], ['Arizona', 34.3, -111.7, [[31.3, -114.8], [37.0, -109.04]]]];
  function stateIn(t) { for (var i = 0; i < STATES.length; i++) if (new RegExp('\\b' + STATES[i][0] + '\\b', 'i').test(t)) return STATES[i]; return null; }
  function flagTitle(p) { return shortTitle(p.title).replace(/\s*(Summit\s+)?Flag\b.*$/i, '').trim() || shortTitle(p.title); }
  function buildSummits(root) {
    var products = readJSON(root, '[data-sm-products]') || [];
    var table = readJSON(root, '[data-sm-summits]') || {};
    var vendors = (readJSON(root, '[data-sm-vendors]') || []).filter(function (v) { return v && v.name && v.product; });
    var vBy = {};
    vendors.forEach(function (v) { (vBy[v.product] = vBy[v.product] || []).push(v); });
    var groups = {}, order = [];
    products.forEach(function (p) {
      var t = table[p.handle];
      var s = null;
      if (p.lat != null && p.lng != null && !isNaN(+p.lat) && !isNaN(+p.lng)) {
        s = { name: p.summit || shortTitle(p.title).replace(/\s*Summit Flag$/i, ''), lat: +p.lat, lng: +p.lng, elev: p.elev != null ? +p.elev : null, loc: p.loc || '', kind: 'summit' };
      } else if (t) {
        s = { name: t[0], lat: t[1], lng: t[2], elev: t[3], loc: t[4], kind: t[5] };
      }
      if (!s) {
        // flags that aren't one summit (a state flag, a finisher flag, a cause flag) still get a list
        // entry, filed where they make sense: under their state if the title names one, otherwise
        // with flags for hikers anywhere in the U.S.
        var st = stateIn(p.title + ' ' + p.handle), wide = !st;
        s = wide ? { name: flagTitle(p), lat: 39.5, lng: -98.35, elev: null, loc: 'Across the U.S.', kind: 'flag', bounds: [[24.5, -125], [49.5, -66.9]] }
                 : { name: flagTitle(p), lat: st[1], lng: st[2], elev: null, loc: st[0], kind: 'flag', bounds: st[3] };
        var key0 = 'f-' + p.handle;
        groups[key0] = { key: key0, name: s.name, label: wide ? 'Flag' : st[0] + ' flag', lat: s.lat, lng: s.lng, elev: null, loc: s.loc, kind: 'flag', products: [p], vendors: vBy[p.handle] || [], noPin: true, bounds: s.bounds, wide: wide };
        order.push(groups[key0]);
        return;
      }
      var key = s.lat.toFixed(3) + ',' + s.lng.toFixed(3);
      if (!groups[key]) {
        var parts = String(s.name).split(' · ');
        groups[key] = { key: key, name: parts[0], label: parts[1] ? parts[1].replace(/^./, function (c) { return c.toUpperCase(); }) : (KIND[s.kind] || 'Summit'), lat: s.lat, lng: s.lng, elev: s.elev, loc: s.loc, kind: s.kind, products: [], vendors: [] };
        order.push(groups[key]);
      }
      if (groups[key].kind !== 'summit' && s.kind === 'summit') { groups[key].kind = 'summit'; groups[key].label = 'Summit'; }
      groups[key].products.push(p);
      (vBy[p.handle] || []).forEach(function (v) { if (groups[key].vendors.indexOf(v) < 0) groups[key].vendors.push(v); });
    });
    order.forEach(function (g) {
      var hp = g.products.some(function (p) { return p.highpoint; });
      g.tags = {
        all: true,
        co14: (g.elev >= 14000 || (g.noPin && /14er/i.test(g.products[0].title))) && /Colorado/.test(g.loc),
        high: hp,
        world: !g.noPin && !inUS(g.lat, g.lng),
        parks: g.kind === 'park' || g.kind === 'trail' || /\bNP\b|National|Trail/.test(g.loc),
        local: g.vendors.length > 0
      };
      g.search = (g.name + ' ' + g.loc + ' ' + g.vendors.map(function (v) { return v.name + ' ' + (v.town || ''); }).join(' ') + ' ' + g.products.map(function (p) { return p.title; }).join(' ')).toLowerCase();
    });
    return { groups: order, total: products.length };
  }

  // the store's quick-shop button: on hover the label slides away and the sizes appear; each size
  // opens the product with that size picked
  function shopButton(p, cta) {
    var sz = p.sizes && p.sizes.length > 1 ? p.sizes : null;
    if (!sz) return '<a class="sm-card__btn" href="' + esc(p.url) + '">' + esc(cta) + '</a>';
    var sep = p.url.indexOf('?') < 0 ? '?' : '&';
    return '<div class="sm-card__btn has-sizes"><a class="sm-card__btnmain" href="' + esc(p.url) + '"><span>' + esc(cta) + '</span></a>' +
      '<span class="sm-card__sizes">' + sz.map(function (o) { return '<a href="' + esc(p.url + (o[1] ? sep + 'variant=' + o[1] : '')) + '">' + esc(o[0]) + '</a>'; }).join('') + '</span></div>';
  }
  function priceLabel(p) { return (p.varies ? 'From ' : '') + p.price; }

  var SHOP = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 8.5V17h14V8.5M2 4h16l-1 4.5a2.5 2.5 0 0 1-4.7.6 2.5 2.5 0 0 1-4.6 0 2.5 2.5 0 0 1-4.7-.6L2 4Z"/><path d="M8 17v-4.5h4V17"/></svg>';
  var CABIN = '<svg viewBox="0 0 34 28" aria-hidden="true"><path d="M3 12 17 2l14 10v2H3z" fill="#284454"/><rect x="5" y="12" width="24" height="14" fill="#EF4823"/><path d="M5 16h24M5 20h24M5 24h24" stroke="rgba(255,255,255,.35)" stroke-width="1"/><rect x="9" y="16" width="6" height="10" fill="#fff"/><rect x="19" y="16" width="7" height="5" fill="#fff"/><path d="M14 9h6" stroke="#FDD8A1" stroke-width="2"/></svg>';
  // winding hand-drawn trail between two points
  function trail(a, b, seed) {
    var pts = [], dx = b[1] - a[1], dy = b[0] - a[0], len = Math.sqrt(dx * dx + dy * dy) || 1;
    var nx = -dy / len, ny = dx / len, bend = (seed - 0.5) * 0.7 * len, wig = 0.05 * len, N = 48;
    for (var i = 0; i <= N; i++) {
      var t = i / N, o = Math.sin(Math.PI * t) * bend + Math.sin(t * Math.PI * (3 + seed * 3)) * wig * Math.sin(Math.PI * t);
      pts.push([a[0] + dy * t + ny * o, a[1] + dx * t + nx * o]);
    }
    return pts;
  }
  function num(x) { var n = parseFloat(x); return isNaN(n) ? null : n; }
  function mapsUrl(v) {
    var la = num(v.lat), ln = num(v.lng);
    var q = la != null && ln != null ? la + ',' + ln : [v.name, v.address || v.town].filter(Boolean).join(', ');
    return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
  }
  function localHTML(g, opt) {
    var h = '<section class="sm-local" aria-label="' + esc(opt.heading) + '"><p class="sm-local__h">' + SHOP + esc(opt.heading) + '</p>';
    if (g.vendors.length) {
      h += '<ul class="sm-local__list">' + g.vendors.map(function (v) {
        var sub = [v.town, v.note].filter(Boolean).join(' \u00b7 ');
        return '<li><div><b>' + esc(v.name) + (v.sample ? '<i class="sm-local__tag">Sample</i>' : '') + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div><div class="sm-local__acts">' +
          (v.url ? '<a href="' + esc(v.url) + '" target="_blank" rel="noopener">Visit</a>' : '') +
          '<a href="' + esc(mapsUrl(v)) + '" target="_blank" rel="noopener">Directions</a></div></li>';
      }).join('') + '</ul>';
    } else {
      h += '<p class="sm-local__empty">' + esc(opt.empty) + '</p>';
      if (opt.ctaUrl) h += '<a class="sm-local__cta" href="' + esc(opt.ctaUrl) + '">' + esc(opt.ctaLabel) + ARROW + '</a>';
    }
    return h + '</section>';
  }

  // ---- where to start: the visitor's country (Shopify localization), US regions by time zone ----
  var US_TZ = [
    [/^America\/(Anchorage|Juneau|Nome|Sitka|Yakutat|Metlakatla)/, [62, -150], 4],
    [/^Pacific\/Honolulu/, [20.6, -157.3], 6],
    [/^America\/(Los_Angeles)/, [39, -119.5], 5],
    [/^America\/(Denver|Boise|Phoenix)/, [40, -108.5], 5],
    [/^America\/(Chicago|Menominee|Indiana\/(Knox|Tell_City)|North_Dakota)/, [38.5, -93], 5],
    [/^America\/(New_York|Detroit|Indiana|Kentucky)/, [39, -79.5], 5]
  ];
  function homeView(root, el) {
    var tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    var cc = (root.getAttribute('data-country') || '').toUpperCase();
    var usTz = null;
    for (var i = 0; i < US_TZ.length; i++) if (US_TZ[i][0].test(tz)) { usTz = US_TZ[i]; break; }
    if (!cc && usTz) cc = 'US';
    var phone = el.clientWidth < 600;
    if (cc === 'US') {
      if (usTz) return { center: usTz[1], zoom: usTz[2] - (phone ? 1 : 0) };
      return { bounds: [[24.5, -125], [49.5, -66.9]] };
    }
    var bb = (readJSON(root, '[data-sm-countries]') || {})[cc];
    if (bb) return { bounds: [[bb[0], bb[1]], [bb[2], bb[3]]], maxZoom: 6 };
    return null;
  }
  // ---- country + state boundaries, drawn crisp and selectable ----
  var BOUNDS_SRC = {
    topo: 'https://cdn.jsdelivr.net/npm/topojson-client@3.1.0/dist/topojson-client.min.js',
    world: 'https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-50m.json',
    us: 'https://cdn.jsdelivr.net/npm/us-atlas@3.0.1/states-10m.json'
  };
  var boundsData = null;
  function loadBounds() {
    if (boundsData) return boundsData;
    boundsData = loadOne(['script', BOUNDS_SRC.topo, 'sm-topojson']).then(function () {
      return Promise.all([fetch(BOUNDS_SRC.world).then(function (r) { return r.json(); }), fetch(BOUNDS_SRC.us).then(function (r) { return r.json(); })]);
    }).then(function (d) {
      var T = window.topojson, w = d[0], us = d[1];
      var states = T.feature(us, us.objects.states).features;
      states.forEach(function (f) { if (f.id === '02') shiftWest(f.geometry); f.key = 'us-' + f.id; f.label = f.properties.name; f.kind = 'state'; });
      var countries = T.feature(w, w.objects.countries).features.filter(function (f) { return f.id !== '840' && f.id !== '010'; });
      countries.forEach(function (f) { f.key = 'c-' + f.id; f.label = f.properties.name; f.kind = 'country'; });
      return { states: states, countries: countries };
    });
    return boundsData;
  }
  function shiftWest(g) {
    function fix(ring) { ring.forEach(function (p) { if (p[0] > 0) p[0] -= 360; }); }
    if (g.type === 'Polygon') g.coordinates.forEach(fix); else g.coordinates.forEach(function (poly) { poly.forEach(fix); });
  }
  function inRing(x, y, r) {
    var c = false;
    for (var i = 0, j = r.length - 1; i < r.length; j = i++) {
      var xi = r[i][0], yi = r[i][1], xj = r[j][0], yj = r[j][1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) c = !c;
    }
    return c;
  }
  function inGeom(lng, lat, g) {
    var polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
    for (var i = 0; i < polys.length; i++) {
      if (inRing(lng, lat, polys[i][0])) {
        var hole = false;
        for (var k = 1; k < polys[i].length; k++) if (inRing(lng, lat, polys[i][k])) { hole = true; break; }
        if (!hole) return true;
      }
    }
    return false;
  }

  // ---- each summit's other gear (sticker, shirt, hoodie), matched to its flag by product title ----
  var GENERIC = { mt: 1, mount: 1, the: 1, peak: 1, colorado: 1, national: 1, park: 1, trail: 1, summit: 1, grand: 1, canyon: 1, lake: 1, mountain: 1, rocky: 1, state: 1, south: 1, north: 1, east: 1, west: 1, great: 1, big: 1 };
  function normT(t) {
    return String(t || '').split('|')[0].toLowerCase().replace(/&/g, ' and ').replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ')
      .replace(/\b(mount|mont)\b/g, 'mt').trim();
  }
  function flagKey(t) {
    var k = normT(t).replace(/\bsummit flag\b.*$/, '').replace(/\bflag\b.*$/, '').replace(/\bwith\b.*$/, '').trim().split(' ');
    if (k[0] === 'the') k.shift();
    return k.filter(Boolean);
  }
  function keyScore(key, words) {
    var best = 0;
    for (var i = 0; i < words.length; i++) {
      var n = 0;
      while (n < key.length && words[i + n] === key[n]) n++;
      if (n > best) best = n;
    }
    if (!best) return 0;
    if (best === key.length) return best + 0.5;
    if (best >= 2) return best;
    return (!GENERIC[key[0]] && key[0].length >= 5) ? 1 : 0;
  }
  function attachGear(groups, gear) {
    var byHandle = {};
    groups.forEach(function (g) {
      g.gear = {}; g.gearCount = 0;
      g.keys = [];
      g.products.forEach(function (p) { byHandle[p.handle] = g; var k = flagKey(p.title); if (k.length) g.keys.push(k); });
      var nk = flagKey(g.name); g.nameKey = nk; if (nk.length) g.keys.push(nk);
    });
    (gear || []).forEach(function (x) {
      if (!x || !x.kind || x.available === false) return;
      var words = normT(x.title).split(' '), best = 0;
      var g = x.summit && byHandle[x.summit];
      if (g) best = 1000;
      else groups.forEach(function (c) {
        c.keys.forEach(function (k) { var sc = keyScore(k, words); if (sc > best) { best = sc; g = c; } });
      });
      if (!g) return;
      // a summit can hold several flags (e.g. a peak and its park): gear named for the summit itself wins its slot
      var rank = best + (g.nameKey.length && keyScore(g.nameKey, words) === g.nameKey.length + 0.5 ? 100 : 0);
      g.gearCount++;
      var cur = g.gear[x.kind];
      if (!cur || rank > cur.rank) g.gear[x.kind] = { rank: rank, x: x };
    });
    groups.forEach(function (g) { for (var k in g.gear) g.gear[k] = g.gear[k].x; });
  }
  var GEAR_KINDS = [['sticker', 'Sticker'], ['shirt', 'Shirt'], ['hoodie', 'Hoodie']];
  var PIN = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><path d="M10 18s6-5.6 6-10a6 6 0 1 0-12 0c0 4.4 6 10 6 10Z"/><circle cx="10" cy="8" r="2.2"/></svg>';
  function flagName(p) { return shortTitle(p.title).replace(/\s*[-–—]\s.*$/, '').replace(/\s*(Summit\s+)?Flag\b.*$/i, '').trim(); }
  function stockistHTML(g, opt) {
    if (g.vendors.length) return localHTML(g, opt);
    var title = String(opt.prompt || '').replace(/\[summit\]/gi, g.name);
    var h = '<section class="sm-stock" aria-label="' + esc(opt.heading) + '">' + SHOP + '<div>';
    if (title) h += '<p class="sm-stock__t">' + esc(title) + '</p>';
    h += '<p class="sm-stock__d">' + esc(opt.empty);
    if (opt.ctaUrl) h += ' <a href="' + esc(opt.ctaUrl) + '">' + esc(opt.ctaLabel) + '</a>';
    return h + '</p></div></section>';
  }

  function popupHTML(g, cta, local, opt) {
    opt = opt || {};
    var p0 = g.products[0];
    var tags = [];
    if (g.tags && g.tags.co14) tags.push('Colorado 14er');
    if (g.tags && g.tags.high) tags.push('Highpoint');
    if (!tags.length) tags.push(g.label);
    var h = '<article class="sm-card">';
    h += '<button type="button" class="sm-card__grab" data-sm-grab aria-label="Expand or collapse details"><span></span></button>';
    h += '<header class="sm-card__head" data-sm-drag><p class="sm-card__meta">' + esc(tags.join(' · ')) + '</p>';
    h += '<h3 class="sm-card__name">' + esc(g.name) + '</h3>';
    if (g.loc) h += '<p class="sm-card__where">' + PIN + '<span>' + esc(g.loc) + '</span></p>';
    if (g.elev) h += '<div class="sm-card__elev"><span>Elevation</span><b>' + fmt(g.elev) + '<small> ft</small><i>/</i>' + fmt(g.elev * 0.3048) + '<small> m</small></b></div>';
    h += '<p class="sm-card__peek">' + (g.products.length > 1 ? g.products.length + ' flags · ' : '') + esc(priceLabel(p0)) + '</p></header>';
    h += '<div class="sm-card__main">';
    if (g.products.length === 1) {
      if (p0.image) h += '<a class="sm-card__media" href="' + esc(p0.url) + '" tabindex="-1"><img src="' + esc(p0.image) + '" alt="' + esc(p0.title) + '" decoding="async" width="260" height="186"></a>';
      h += '<p class="sm-card__prod"><b>' + esc(shortTitle(p0.title)) + (p0.available === false ? '<span class="sm-card__sold">Sold out</span>' : '') + '</b><span class="sm-card__price">' + (p0.varies ? 'From ' : '') + esc(p0.price) + '</span></p>';
      h += shopButton(p0, cta);
    } else {
      h += '<ul class="sm-card__list">';
      g.products.forEach(function (p) {
        h += '<li><a class="sm-card__row" href="' + esc(p.url) + '">' + (p.image ? '<img src="' + esc(String(p.image).replace(/width=\d+/, 'width=240')) + '" alt="" decoding="async">' : '<i></i>') + '<span>' + esc(shortTitle(p.title)) + (p.available === false ? '<span class="sm-card__sold">Sold out</span>' : '') + '</span><em>' + esc(p.price) + '</em></a></li>';
      });
      h += '</ul>';
    }
    h += '</div>';
    var items = opt.gear === false ? [] : GEAR_KINDS.filter(function (k) { return g.gear && g.gear[k[0]]; });
    if (items.length || local.on) {
      h += '<div class="sm-card__base">';
      if (items.length) {
        var nm = g.products.length === 1 ? flagName(p0) : g.name;
        var head = String(opt.gearHeading || 'More [summit] gear').replace(/\[summit\]/gi, nm);
        h += '<section class="sm-gear" aria-label="' + esc(head) + '"><div class="sm-gear__h"><p>' + esc(head) + '</p>';
        var allUrl = opt.searchUrl ? opt.searchUrl + (opt.searchUrl.indexOf('?') < 0 ? '?' : '&') + 'type=product&q=' + encodeURIComponent(nm) : '';
        var nTiles = items.length + (allUrl && g.gearCount > 3 ? 1 : 0);
        h += '</div><div class="sm-gear__row' + (nTiles <= 2 ? ' is-few' : '') + '">';
        items.forEach(function (k) {
          var x = g.gear[k[0]];
          h += '<a class="sm-gear__item" href="' + esc(x.url) + '"><span class="sm-gear__img">' + (x.image ? '<img src="' + esc(x.image) + '" alt="' + esc(shortTitle(x.title)) + '" decoding="async" width="112" height="104">' : '') + '</span>' +
            '<b>' + k[1] + '</b><em>' + (x.varies ? 'From ' : '') + esc(x.price) + '</em></a>';
        });
        // "See all" closes the row as its last tile
        if (allUrl && g.gearCount > 3) h += '<a class="sm-gear__item sm-gear__all" href="' + esc(allUrl) + '"><span class="sm-gear__img"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></span><b>See all</b><em>' + esc(nm) + ' gear</em></a>';
        h += '</div></section>';
      }
      if (local.on) h += stockistHTML(g, local);
      h += '</div>';
    }
    return h + '</article>';
  }

  // ---- Map engine: MapLibre GL (drawn on the graphics card, like Google Maps) with a thin
  // Leaflet-style wrapper so the rest of the section reads the same. Zoom numbers below use the
  // familiar Leaflet scale (MapLibre's zoom + 1).
  function hash(x, y, s) {
    var h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s, 1442695041)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function P(x, y) {
    return {
      x: x, y: y,
      subtract: function (o) { o = toPt(o); return P(x - o.x, y - o.y); },
      add: function (o) { o = toPt(o); return P(x + o.x, y + o.y); },
      distanceTo: function (o) { o = toPt(o); var dx = x - o.x, dy = y - o.y; return Math.sqrt(dx * dx + dy * dy); }
    };
  }
  function toPt(o) { return Array.isArray(o) ? { x: o[0], y: o[1] } : o; }
  function toLL(ll) { return Array.isArray(ll) ? { lat: ll[0], lng: ll[1] } : ll; }
  function toLngLat(ll) { ll = toLL(ll); return [ll.lng, ll.lat]; }
  function toBounds(b) { // [[s,w],[n,e]] (Leaflet order) -> [[w,s],[e,n]]
    return [[b[0][1], b[0][0]], [b[1][1], b[1][0]]];
  }
  function geomBounds(g) {
    var s = 90, w = 180, n = -90, e = -180;
    (function walk(c) { if (typeof c[0] === 'number') { if (c[1] < s) s = c[1]; if (c[1] > n) n = c[1]; if (c[0] < w) w = c[0]; if (c[0] > e) e = c[0]; } else c.forEach(walk); })(g.coordinates);
    return [[s, w], [n, e]];
  }
  function mercX(lng, ws) { return (lng + 180) / 360 * ws; }
  function mercY(lat, ws) { var s = Math.sin(lat * Math.PI / 180); return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * ws; }
  function wrapMap(ml, el) {
    var handlers = [];
    function padOf(o) {
      var p = { top: 0, bottom: 0, left: 0, right: 0 };
      if (o.padding) { var a = toPt(o.padding); p.top = p.bottom = a.y; p.left = p.right = a.x; }
      if (o.paddingTopLeft) { var tl = toPt(o.paddingTopLeft); p.left = tl.x; p.top = tl.y; }
      if (o.paddingBottomRight) { var br = toPt(o.paddingBottomRight); p.right = br.x; p.bottom = br.y; }
      return p;
    }
    var api = {
      ml: ml,
      getZoom: function () { return ml.getZoom() + 1; },
      getMaxZoom: function () { return ml.getMaxZoom() + 1; },
      getSize: function () { return P(el.clientWidth, el.clientHeight); },
      getContainer: function () { return el; },
      getCenter: function () { var c = ml.getCenter(); return { lat: c.lat, lng: c.lng }; },
      latLngToContainerPoint: function (ll) { var p = ml.project(toLngLat(ll)); return P(p.x, p.y); },
      containerPointToLatLng: function (p) { p = toPt(p); var c = ml.unproject([p.x, p.y]); return { lat: c.lat, lng: c.lng }; },
      project: function (ll, z) { ll = toLL(ll); var ws = 256 * Math.pow(2, z); return P(mercX(ll.lng, ws), mercY(ll.lat, ws)); },
      unproject: function (p, z) {
        p = toPt(p); var ws = 256 * Math.pow(2, z);
        var lng = p.x / ws * 360 - 180, n = Math.PI - 2 * Math.PI * p.y / ws;
        return { lat: 180 / Math.PI * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n))), lng: lng };
      },
      setView: function (ll, z, o) { var opt = { center: toLngLat(ll), zoom: z - 1 }; if (o && o.animate) ml.easeTo(Object.assign(opt, { duration: 500 })); else ml.jumpTo(opt); },
      flyTo: function (ll, z, o) { ml.flyTo({ center: toLngLat(ll), zoom: z - 1, duration: ((o && o.duration) || 1) * 1000, curve: 1.42, essential: true }); },
      panTo: function (ll, o) { ml.easeTo({ center: toLngLat(ll), duration: o && o.animate === false ? 0 : ((o && o.duration) || 0.5) * 1000 }); },
      panBy: function (d, o) { d = toPt(d); ml.panBy([d.x, d.y], { duration: o && o.animate === false ? 0 : ((o && o.duration) || 0.3) * 1000 }); },
      fitBounds: function (b, o) {
        o = o || {};
        var opt = { padding: padOf(o), duration: o.animate === false || o.animate === undefined ? 0 : 600 };
        if (o.maxZoom) opt.maxZoom = o.maxZoom - 1;
        ml.fitBounds(toBounds(b), opt);
      },
      flyToBounds: function (b, o) {
        o = o || {};
        var opt = { padding: padOf(o), duration: ((o.duration) || 0.8) * 1000, essential: true };
        if (o.maxZoom) opt.maxZoom = o.maxZoom - 1;
        ml.fitBounds(toBounds(b), opt);
      },
      invalidateSize: function () { var c = ml.getCanvas(); if (Math.abs(c.clientWidth - el.clientWidth) > 0.5 || Math.abs(c.clientHeight - el.clientHeight) > 0.5) ml.resize(); },
      on: function (names, fn) {
        names.split(' ').forEach(function (n) {
          if (n === 'focus') return;
          if (n === 'resize') { ml.on('resize', fn); return; }
          ml.on(n, fn);
        });
        return api;
      },
      once: function (n, fn) { ml.once(n, fn); return api; },
      addControl: function (c, pos) { ml.addControl(c, pos); }
    };
    return api;
  }
  // DOM markers (the climbers, cabins and "you are here")
  function Marker(ll, opt) {
    var el = document.createElement('div');
    el.className = opt.className || '';
    el.innerHTML = opt.html || '';
    if (opt.title) { el.setAttribute('aria-label', opt.title); el.setAttribute('title', opt.title); }
    if (opt.keyboard) { el.tabIndex = 0; el.setAttribute('role', 'button'); }
    var mk = new window.maplibregl.Marker({ element: el, anchor: 'top-left', subpixelPositioning: true }).setLngLat(toLngLat(ll));
    // keep taps on a marker from also counting as a tap on the map underneath
    ['mousedown', 'mouseup', 'touchstart', 'touchend', 'pointerdown', 'pointerup', 'click', 'dblclick'].forEach(function (t) { el.addEventListener(t, function (e) { e.stopPropagation(); }); });
    var m = {
      _mk: mk, latlng: toLL(ll),
      getElement: function () { return el; },
      on: function (t, fn) {
        if (t === 'click') el.addEventListener('click', function (e) { fn(e); });
        if (t === 'keypress') el.addEventListener('keydown', function (e) { fn({ originalEvent: e }); });
        return m;
      },
      setLatLng: function (l) { m.latlng = toLL(l); mk.setLngLat(toLngLat(l)); return m; },
      addTo: function (map) { mk.addTo(map.ml); return m; },
      remove: function () { mk.remove(); return m; }
    };
    return m;
  }
  function Group(map) {
    var items = [];
    return {
      addLayer: function (m) { m.addTo(map); items.push(m); return this; },
      clearLayers: function () { items.forEach(function (m) { m.remove(); }); items = []; return this; },
      eachLayer: function (fn) { items.forEach(fn); }
    };
  }

  var ENGINE = {
    css: 'https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.1/dist/maplibre-gl.css',
    js: 'https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.1/dist/maplibre-gl.js',
    worker: 'https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.1/dist/maplibre-gl-csp-worker.js',
    contour: 'https://cdn.jsdelivr.net/npm/maplibre-contour@0.2.0/dist/index.min.js',
    vector: 'https://tiles.openfreemap.org/planet',
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    dem: 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',
    attribution: 'Elevation: <a href="https://registry.opendata.aws/terrain-tiles/">Terrain Tiles</a> (Mapzen, AWS)'
  };
  // Some pages (sandboxed previews, strict security settings) block background workers made
  // from page blobs. MapLibre needs one, so there it runs its worker from a data URL instead.
  var noBlobWorkers = false;
  function blobWorkersOK() {
    try {
      var u = URL.createObjectURL(new Blob([''], { type: 'text/javascript' }));
      var w = new Worker(u); w.terminate(); URL.revokeObjectURL(u);
      return true;
    } catch (e) { return false; }
  }
  // Some embedded previews hand fetch() off to the parent page and can't pass along the request
  // objects or abort signals map engines use. Only when that exact failure happens, retry the
  // request as a plain URL (a real store never hits this path).
  function patchFetch() {
    if (window.__smFetchPatched || !window.fetch) return;
    window.__smFetchPatched = true;
    var orig = window.fetch;
    window.fetch = function (input, init) {
      var p;
      try { p = orig.call(window, input, init); } catch (e) { p = Promise.reject(e); }
      return p.catch(function (err) {
        var msg = String(err && (err.message || err));
        if (!(err && err.name === 'DataCloneError') && !/could not be cloned/.test(msg)) throw err;
        var src = init || {}, req = typeof input === 'string' ? null : input;
        var url = req ? req.url : String(input), sig = src.signal || (req && req.signal);
        var plain = { method: src.method || (req && req.method) || 'GET' };
        var h = src.headers || (req && req.headers);
        if (h) { var o = {}; try { new Headers(h).forEach(function (v, k) { o[k] = v; }); } catch (e2) {} plain.headers = o; }
        if (sig && sig.aborted) return Promise.reject(new DOMException('Aborted', 'AbortError'));
        return orig.call(window, url, plain).then(function (r) {
          if (sig && sig.aborted) throw new DOMException('Aborted', 'AbortError');
          return r;
        });
      });
    };
  }
  function ensureEngine() {
    patchFetch();
    if (window.maplibregl && window.mlcontour) return Promise.resolve();
    return Promise.all([loadOne(['link', ENGINE.css, 'sm-ml-css']), loadOne(['script', ENGINE.js, 'sm-ml-js'])])
      .then(function () { return loadOne(['script', ENGINE.contour, 'sm-mlc-js']); })
      .then(function () {
        if (blobWorkersOK()) return;
        noBlobWorkers = true;
        return fetch(ENGINE.worker).then(function (r) { return r.text(); }).then(function (src) {
          window.maplibregl.setWorkerUrl('data:text/javascript;base64,' + btoa(unescape(encodeURIComponent(src))));
        });
      });
  }

  // ---- The illustrated map style: cream-to-gold elevation, white contours, navy shading,
  // turquoise water and coast, teal pines in real forests, earthy brown labels ----
  var NAME = ['coalesce', ['get', 'name_en'], ['get', 'name:latin'], ['get', 'name']];
  var HALO = '#FFF8EC';
  function brandStyle(demUrl, contourUrl, ranges) {
    var REG = ['Noto Sans Regular'], BOLD = ['Noto Sans Bold'], ITAL = ['Noto Sans Italic'];
    function label(id, layer, filter, minz, maxz, font, size, color, extra, paintExtra) {
      var l = { id: id, type: 'symbol', source: 'omt', 'source-layer': layer, minzoom: minz, layout: Object.assign({ 'text-field': NAME, 'text-font': font, 'text-size': size, 'text-max-width': 8, 'text-padding': 3 }, extra || {}),
        paint: Object.assign({ 'text-color': color, 'text-halo-color': HALO, 'text-halo-width': 1.4, 'text-halo-blur': 0.4 }, paintExtra || {}) };
      if (filter) l.filter = filter;
      if (maxz) l.maxzoom = maxz;
      return l;
    }
    var isCls = function (v) { return ['match', ['get', 'class'], v, true, false]; };
    return {
      version: 8,
      glyphs: ENGINE.glyphs,
      sources: {
        omt: { type: 'vector', url: ENGINE.vector },
        dem: { type: 'raster-dem', tiles: [demUrl], encoding: 'terrarium', tileSize: 256, maxzoom: 12, attribution: ENGINE.attribution },
        contours: { type: 'vector', tiles: [contourUrl], maxzoom: 15 },
        ranges: { type: 'geojson', data: ranges }
      },
      layers: [
        { id: 'bg', type: 'background', paint: { 'background-color': '#FFF7EA' } },
        { id: 'relief', type: 'color-relief', source: 'dem', paint: { 'color-relief-color': ['interpolate', ['linear'], ['elevation'], -3000, '#AADEE2', 0, '#D6F0F1', 1, '#FFF8EC', 600, '#FFF1DA', 1400, '#FEE6C0', 2200, '#FDD8A1', 3000, '#FCC463', 3700, '#FBAF29', 4800, '#FBAF29'] } },
        { id: 'shade', type: 'hillshade', source: 'dem', paint: { 'hillshade-shadow-color': 'rgba(40,68,84,0.38)', 'hillshade-highlight-color': 'rgba(255,255,255,0.18)', 'hillshade-accent-color': 'rgba(40,68,84,0.12)', 'hillshade-illumination-direction': 315, 'hillshade-exaggeration': ['interpolate', ['linear'], ['zoom'], 1, 0.75, 5, 0.55, 9, 0.4, 12, 0.3] } },
        { id: 'wood', type: 'fill', source: 'omt', 'source-layer': 'landcover', minzoom: 6, filter: isCls('wood'), paint: { 'fill-pattern': 'sm-pine', 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 6, 0.45, 9, 0.9] } },
        { id: 'ice', type: 'fill', source: 'omt', 'source-layer': 'landcover', filter: isCls('ice'), paint: { 'fill-color': '#FFFFFF', 'fill-opacity': 0.55 } },
        { id: 'park', type: 'fill', source: 'omt', 'source-layer': 'park', minzoom: 5, paint: { 'fill-color': 'rgba(27,168,178,0.07)' } },
        { id: 'park-edge', type: 'line', source: 'omt', 'source-layer': 'park', minzoom: 6, paint: { 'line-color': 'rgba(27,168,178,0.5)', 'line-width': 0.9, 'line-dasharray': [3, 2] } },
        { id: 'contour', type: 'line', source: 'contours', 'source-layer': 'contours', paint: { 'line-color': '#FFFFFF', 'line-opacity': ['match', ['get', 'level'], 1, 0.95, 0.55], 'line-width': ['match', ['get', 'level'], 1, 1.3, 0.7] } },
        { id: 'water', type: 'fill', source: 'omt', 'source-layer': 'water', paint: { 'fill-color': '#D3EEEF' } },
        { id: 'coast', type: 'line', source: 'omt', 'source-layer': 'water', paint: { 'line-color': '#1BA8B2', 'line-opacity': 0.6, 'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.6, 10, 1.3] } },
        { id: 'waterway', type: 'line', source: 'omt', 'source-layer': 'waterway', minzoom: 6, paint: { 'line-color': '#8FD0D5', 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.4, 12, 1.8] } },
        { id: 'road-minor', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 9, filter: isCls(['secondary', 'tertiary', 'minor']), paint: { 'line-color': 'rgba(125,90,56,0.25)', 'line-width': ['interpolate', ['linear'], ['zoom'], 9, 0.4, 14, 1.8] } },
        { id: 'trail', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 11, filter: isCls(['path', 'track']), paint: { 'line-color': 'rgba(125,90,56,0.45)', 'line-width': 0.9, 'line-dasharray': [2, 2] } },
        { id: 'road-major', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 4, filter: isCls(['motorway', 'trunk', 'primary']), paint: { 'line-color': 'rgba(125,90,56,0.35)', 'line-width': ['interpolate', ['linear'], ['zoom'], 4, 0.4, 10, 1.4, 14, 3] } },
        { id: 'border-state', type: 'line', source: 'omt', 'source-layer': 'boundary', minzoom: 2.5, filter: ['all', ['==', ['get', 'admin_level'], 4], ['!=', ['get', 'maritime'], 1]], paint: { 'line-color': '#5E4129', 'line-opacity': 0.5, 'line-width': ['interpolate', ['linear'], ['zoom'], 3, 0.7, 9, 1.3], 'line-dasharray': [3, 2.5] } },
        { id: 'border-country', type: 'line', source: 'omt', 'source-layer': 'boundary', filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1]], paint: { 'line-color': '#284454', 'line-opacity': 0.6, 'line-width': ['interpolate', ['linear'], ['zoom'], 1, 0.8, 9, 1.8] } },
        // labels: everything the terrain map named, in earthy browns with a cream halo
        label('lbl-road', 'transportation_name', null, 11, null, REG, 10.5, '#8A6A4A', { 'symbol-placement': 'line', 'text-letter-spacing': 0.05 }),
        label('lbl-waterway', 'waterway', null, 10, null, ITAL, 11, '#4F7F86', { 'symbol-placement': 'line' }, { 'text-halo-color': '#E3F4F4' }),
        label('lbl-water-line', 'water_name', ['==', ['geometry-type'], 'LineString'], 3, null, ITAL, ['interpolate', ['linear'], ['zoom'], 3, 11, 10, 14], '#4F7F86', { 'symbol-placement': 'line', 'text-letter-spacing': 0.1 }, { 'text-halo-color': '#E3F4F4' }),
        label('lbl-water', 'water_name', ['==', ['geometry-type'], 'Point'], 1, null, ITAL, ['match', ['get', 'class'], 'ocean', 14, 'sea', 12.5, 11.5], '#4F7F86', { 'text-letter-spacing': ['match', ['get', 'class'], 'ocean', 0.25, 0.08], 'text-max-width': 6 }, { 'text-halo-color': '#E3F4F4' }),
        label('lbl-park', 'park', ['all', ['==', ['geometry-type'], 'Point'], ['any', ['==', ['get', 'class'], 'national_park'], ['>=', ['zoom'], 9]]], 6, null, ITAL, ['interpolate', ['linear'], ['zoom'], 6, 10.5, 11, 12.5], '#2F7C80', { 'symbol-sort-key': ['get', 'rank'] }),
        { id: 'lbl-range', type: 'symbol', source: 'ranges', filter: ['<=', ['get', 'z'], ['+', ['zoom'], 1]], layout: { 'text-field': ['upcase', ['get', 'n']], 'text-font': ITAL, 'text-size': 11, 'text-letter-spacing': 0.3, 'text-max-width': 14, 'text-padding': 6 }, paint: { 'text-color': '#7D5A38', 'text-halo-color': HALO, 'text-halo-width': 1.4 } },
        label('lbl-peak', 'mountain_peak', null, 8, null, REG, 11, '#5E4129', { 'text-field': ['concat', NAME, '\n', ['to-string', ['coalesce', ['get', 'ele_ft'], '']], ' ft'], 'symbol-sort-key': ['get', 'rank'], 'text-anchor': 'top', 'text-offset': [0, 0.2], 'text-line-height': 1.15 }),
        label('lbl-village', 'place', isCls(['village', 'hamlet']), 10, null, REG, ['interpolate', ['linear'], ['zoom'], 10, 10.5, 14, 12.5], '#7A5A3C', { 'symbol-sort-key': ['get', 'rank'] }),
        label('lbl-town', 'place', isCls('town'), 7, null, REG, ['interpolate', ['linear'], ['zoom'], 7, 11, 12, 13.5], '#6E4F33', { 'symbol-sort-key': ['get', 'rank'] }),
        label('lbl-city', 'place', isCls('city'), 3, null, BOLD, ['interpolate', ['linear'], ['zoom'], 3, 11, 8, 14, 12, 16], '#5E4129', { 'symbol-sort-key': ['get', 'rank'] }),
        label('lbl-state', 'place', isCls('state'), 3, 9, BOLD, ['interpolate', ['linear'], ['zoom'], 3, 9.5, 7, 12], '#8A6A4A', { 'text-transform': 'uppercase', 'text-letter-spacing': 0.16, 'text-max-width': 7 }),
        label('lbl-country', 'place', isCls('country'), 1, 7.5, BOLD, ['interpolate', ['linear'], ['zoom'], 1, 10, 5, 14], '#5E4129', { 'text-transform': 'uppercase', 'text-letter-spacing': 0.18, 'text-max-width': 7, 'symbol-sort-key': ['get', 'rank'] })
      ]
    };
  }
  function pineImage() {
    var S = 2, c = document.createElement('canvas'); c.width = 44 * S; c.height = 44 * S;
    var g = c.getContext('2d'); g.scale(S, S); g.fillStyle = 'rgba(27,168,178,0.62)';
    [[11, 16, 9], [33, 38, 10]].forEach(function (t) {
      var x = t[0], y = t[1], h = t[2], w = h * 0.62;
      g.beginPath(); g.moveTo(x, y - h);
      g.lineTo(x + w * 0.32, y - h * 0.62); g.lineTo(x + w * 0.16, y - h * 0.62);
      g.lineTo(x + w * 0.42, y - h * 0.3); g.lineTo(x + w * 0.2, y - h * 0.3);
      g.lineTo(x + w * 0.5, y - h * 0.08); g.lineTo(x - w * 0.5, y - h * 0.08);
      g.lineTo(x - w * 0.2, y - h * 0.3); g.lineTo(x - w * 0.42, y - h * 0.3);
      g.lineTo(x - w * 0.16, y - h * 0.62); g.lineTo(x - w * 0.32, y - h * 0.62);
      g.closePath(); g.fill(); g.fillRect(x - 0.6, y - h * 0.1, 1.2, h * 0.14);
    });
    return { width: c.width, height: c.height, data: g.getImageData(0, 0, c.width, c.height).data, pixelRatio: S };
  }
  var demSrc = null;
  function getDemSource() {
    if (demSrc) return demSrc;
    var opts = { url: ENGINE.dem, encoding: 'terrarium', maxzoom: 12, worker: !noBlobWorkers, cacheSize: 120 };
    try { demSrc = new window.mlcontour.DemSource(opts); }
    catch (e) { opts.worker = false; demSrc = new window.mlcontour.DemSource(opts); } // contours on the page itself
    demSrc.setupMaplibre(window.maplibregl);
    return demSrc;
  }
  function rangesGeoJSON(labels) {
    return { type: 'FeatureCollection', features: (labels || []).filter(function (d) { return d[0] === 'r'; }).map(function (d) {
      return { type: 'Feature', properties: { n: d[1], z: d[4] }, geometry: { type: 'Point', coordinates: [d[3], d[2]] } };
    }) };
  }
  function makeMap(el, root, minZ) {
    var ml = window.maplibregl, dem = getDemSource();
    var contourUrl = dem.contourProtocolUrl({
      multiplier: 3.28084, // feet
      thresholds: { 3: [2000, 10000], 5: [1000, 5000], 8: [500, 2500], 10: [250, 1000], 12: [100, 500], 13: [50, 250] },
      elevationKey: 'ele', levelKey: 'level', contourLayer: 'contours', overzoom: 1
    });
    var m = new ml.Map({
      container: el,
      style: brandStyle(dem.sharedDemProtocolUrl, contourUrl, rangesGeoJSON(readJSON(root, '[data-sm-labels]'))),
      center: [-98, 39], zoom: 3,
      minZoom: minZ - 1, maxZoom: 14,
      renderWorldCopies: false,
      dragRotate: false, pitchWithRotate: false, touchPitch: false,
      attributionControl: { compact: true },
      fadeDuration: 200
    });
    m.touchZoomRotate.disableRotation();
    // the map credits start folded into the (i) button
    function foldAttrib() { var a = el.querySelector('.maplibregl-ctrl-attrib'); if (a) { a.classList.remove('maplibregl-compact-show'); a.removeAttribute('open'); } }
    m.once('load', foldAttrib); m.once('idle', foldAttrib);
    m.keyboard.disableRotation && m.keyboard.disableRotation();
    m.on('styleimagemissing', function (e) { if (e.id === 'sm-pine' && !m.hasImage('sm-pine')) { var im = pineImage(); m.addImage('sm-pine', { width: im.width, height: im.height, data: im.data }, { pixelRatio: im.pixelRatio }); } });
    return wrapMap(m, el);
  }

  function init(root) {
    if (root.__smInit) return;
    root.__smInit = true;
    var data = buildSummits(root);
    var cta = root.getAttribute('data-cta') || 'Shop this flag';
    var local = {
      on: root.getAttribute('data-local') !== 'false',
      heading: root.getAttribute('data-local-heading') || 'Find it locally',
      empty: root.getAttribute('data-local-empty') || 'No local shops near this summit yet.',
      ctaLabel: root.getAttribute('data-local-cta') || 'Sell our flags in your shop',
      ctaUrl: root.getAttribute('data-local-cta-url') || '',
      prompt: root.getAttribute('data-local-prompt') || ''
    };
    var cardOpt = {
      gear: root.getAttribute('data-gear') !== 'false',
      gearHeading: root.getAttribute('data-gear-heading') || 'More [summit] gear',
      searchUrl: root.getAttribute('data-search-url') || ''
    };
    attachGear(data.groups, readJSON(root, '[data-sm-gear]'));
    var countEl = root.querySelector('[data-sm-count]');
    if (countEl) countEl.textContent = data.groups.filter(function (g) { return !g.noPin; }).length;

    // chips
    root.querySelectorAll('[data-sm-filter]').forEach(function (b) {
      var f = b.getAttribute('data-sm-filter');
      var n = data.groups.filter(function (g) { return g.tags[f]; }).length;
      var c = b.querySelector('span'); if (c) c.textContent = n;
      if (!n) b.parentNode.hidden = true;
    });

    Promise.all([ensureEngine(), rasterPin(root), rasterPin(root, true)]).then(function () {
      var el = root.querySelector('[data-sm-map]');
      var isPage = root.getAttribute('data-layout') === 'page';
      var minZ = el.clientWidth > 900 ? 3 : 2;
      var map = makeMap(el, root, minZ);
      map.addControl(new window.maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');
      el.classList.add('is-illo');

      var hint = root.querySelector('[data-sm-hint]');
      function wake() { if (hint) hint.classList.add('is-hidden'); }
      map.on('click focus', wake);
      // Google Maps feel: the map owns the wheel and drags. If the map is only partly on screen,
      // the first scroll or touch glides the page so the whole map is in view, then it's all map.
      var bodyEl = root.querySelector('.summit-map__body') || el, innerEl = root.querySelector('.summit-map__inner') || root;
      // size the map so the headline and the whole map fit in one screen
      // full-page layout: measure the store's sticky header so the map sits right below it
      function stickyTop() {
        // the store header (or announcement bar) that stays pinned to the top while scrolling
        var top = 0;
        try {
          var cands = document.querySelectorAll('header, sticky-header, [id*="header" i], [class*="header" i], [class*="announcement" i]');
          for (var i = 0; i < cands.length; i++) {
            for (var n = cands[i]; n && n !== document.body; n = n.parentElement) {
              if (root.contains(n) || n.contains(root)) break;
              var cs = getComputedStyle(n);
              if (cs.position === 'fixed' || cs.position === 'sticky') {
                var r = n.getBoundingClientRect(), t = parseFloat(cs.top) || 0;
                if (r.width > window.innerWidth * 0.5 && r.height > 0 && r.height < window.innerHeight * 0.4 && cs.visibility !== 'hidden')
                  top = Math.max(top, t + r.height);
                break;
              }
            }
          }
        } catch (e) {}
        return Math.round(top);
      }
      var topRaf = 0;
      function setTop() { topRaf = 0; root.style.setProperty('--sm-top', stickyTop() + 'px'); }
      if (isPage) {
        setTop();
        window.addEventListener('scroll', function () { if (!topRaf) topRaf = requestAnimationFrame(setTop); }, { passive: true });
        window.addEventListener('resize', function () { if (!topRaf) topRaf = requestAnimationFrame(setTop); });
      }
      function fitHeight() {
        if (isPage || root.getAttribute('data-fill') !== 'true') return;
        var head = bodyEl.getBoundingClientRect().top - innerEl.getBoundingClientRect().top;
        var h = Math.round(Math.max(420, Math.min(1000, window.innerHeight - head - 28)));
        root.style.setProperty('--sm-fit', h + 'px');
      }
      fitHeight();
      window.addEventListener('resize', fitHeight);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitHeight);
      function snapTarget() { return isPage ? frame : innerEl; }
      // the map takes the wheel as soon as most of it is on screen; only a mostly hidden map
      // glides the page into view first
      function offScreen() {
        var r = frame.getBoundingClientRect();
        if (isPage) { var t = parseFloat(getComputedStyle(root).getPropertyValue('--sm-top')) || 0; return r.top > t + 2 || r.bottom < window.innerHeight - 2; } // full page: line it up first
        var vis = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
        return vis < r.height * 0.8;
      }
      var snapping = false;
      function snapIntoView() {
        if (snapping) return;
        var r = snapTarget().getBoundingClientRect();
        var gap = Math.max(0, (window.innerHeight - r.height) / 2);
        snapping = true;
        var off = isPage ? (parseFloat(getComputedStyle(root).getPropertyValue('--sm-top')) || 0) : Math.min(gap, 12);
        window.scrollBy({ top: r.top - off, behavior: reduceMotion ? 'auto' : 'smooth' });
        setTimeout(function () { snapping = false; }, 600);
      }
      el.addEventListener('wheel', function (e) {
        if (!offScreen()) return;
        e.preventDefault(); e.stopPropagation();
        snapIntoView();
      }, { capture: true, passive: false });
      el.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse' && offScreen()) snapIntoView(); }, true);

      var url = pinPng.color || getPinUrl(root), urlMono = pinPng.mono || getPinUrl(root, true);
      function icon(n, hasLocal) {
        return {
          className: 'sm-pin',
          html: '<span class="sm-pin__stem"></span><span class="sm-pin__dot"></span><span class="sm-pin__body"><img class="sm-pin__c" src="' + url + '" alt="" width="56" height="49" draggable="false"><img class="sm-pin__mono" src="' + urlMono + '" alt="" width="56" height="49" draggable="false">' + (n > 1 ? '<b class="sm-pin__n">' + n + '</b>' : '') + (hasLocal ? '<i class="sm-pin__shop" title="Sold locally">' + SHOP + '</i>' : '') + '</span>',
        };
      }
      var pinLayer = Group(map);
      var vendorLayer = Group(map);
      data.groups.forEach(function (g) {
        var m = Marker([g.lat, g.lng], Object.assign(icon(g.products.length, local.on && g.vendors.length > 0), { title: g.name, keyboard: true }));
        m.on('click', function () { pinTapAt = Date.now(); select(g, false); });
        m.on('keypress', function (e) { if (e.originalEvent && e.originalEvent.key === 'Enter') select(g, false); });
        g.marker = m;
      });

      // ---- no clusters: overlapping pins fan out, with a leader line back to their true spot ----
      var shown = [];
      // climbers grow steadily as you zoom in (no size steps): 42% of full size at world view, full size by zoom 7
      function pinScale(z) { if (z == null) z = map.getZoom(); var t = Math.max(0, Math.min(1, (z - 2.5) / 4.5)); t = t * t * (3 - 2 * t); return 0.42 + 0.58 * t; }
      // where each climber will sit (fanned apart) at a given zoom; the same answer every time,
      // so the camera can aim at a climber's final spot before it moves
      function spread(z, seed, seedK) {
        var k = pinScale(z);
        var R = 19 * k, D = 2 * R, CX = -2 * k, CY = -22 * k, sk = seedK ? k / seedK : 1;
        // start from the arrangement one step closer in, so each climber keeps its side of a
        // cluster as you zoom (no reshuffling), and only spreads as far as it needs to
        var it = shown.filter(function (g) { return !g.noPin; }).map(function (g, i) {
          var p = map.project([g.lat, g.lng], z), o = seed && seed[g.key];
          return { g: g, px: p.x + CX, py: p.y + CY, x: o ? o.x * sk : 0, y: o ? o.y * sk : 0, i: i };
        });
        for (var pass = 0; pass < 260; pass++) {
          var moved = false;
          for (var a = 0; a < it.length; a++) for (var b = a + 1; b < it.length; b++) {
            var A = it[a], B = it[b];
            var dx = (B.px + B.x) - (A.px + A.x), dy = (B.py + B.y) - (A.py + A.y), d2 = dx * dx + dy * dy;
            if (d2 >= D * D) continue;
            var d = Math.sqrt(d2);
            if (d < 0.01) { var ang = hash(a, b, 12) * 6.2832; dx = Math.cos(ang); dy = Math.sin(ang); d = 1; }
            var push = (D - d) / 2 + 0.3, ux = dx / d, uy = dy / d;
            A.x -= ux * push; A.y -= uy * push; B.x += ux * push; B.y += uy * push; moved = true;
          }
          if (!moved) break;
        }
        return it;
      }
      // fanned-out spots are worked out at quarter-zoom steps and blended in between, so while you
      // zoom every climber glides smoothly to its spot instead of jumping when zooming stops
      var spreadCache = {};
      var SPREAD_TOP = 11; // climbers are far enough apart from here in that none need moving
      function spreadAt(zq) {
        var key = zq.toFixed(2);
        if (spreadCache[key]) return spreadCache[key];
        var seed = null, seedK = null;
        if (zq < SPREAD_TOP) { seed = spreadAt(zq + 0.25); seedK = pinScale(zq + 0.25); }
        var m = {}; spread(zq, seed, seedK).forEach(function (o) { m[o.g.key] = { x: o.x, y: o.y }; });
        return (spreadCache[key] = m);
      }
      function offsetAt(g, z) {
        z = Math.min(z, SPREAD_TOP); var z0 = Math.floor(z * 4) / 4, t = (z - z0) * 4;
        var a = spreadAt(z0)[g.key], b = t > 0.001 ? spreadAt(z0 + 0.25)[g.key] : a;
        if (!a || !b) return { x: 0, y: 0 };
        return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      }
      function layout() {
        var z = map.getZoom(), k = pinScale(z); el.style.setProperty('--pin-k', k);
        shown.forEach(function (g) {
          if (g.noPin) return;
          var o = offsetAt(g, z);
          g._dx = o.x; g._dy = o.y;
          var e = g.marker.getElement();
          if (!e) return;
          var len = Math.sqrt(o.x * o.x + o.y * o.y);
          e.style.setProperty('--dx', o.x + 'px'); e.style.setProperty('--dy', o.y + 'px');
          e.style.setProperty('--len', len + 'px'); e.style.setProperty('--ang', Math.atan2(o.y, o.x) + 'rad');
          e.classList.toggle('is-moved', len > 6 * k);
        });
      }
      var layoutRaf = 0;
      function layoutSoon() { if (!layoutRaf) layoutRaf = requestAnimationFrame(function () { layoutRaf = 0; layout(); }); }
      map.on('zoom zoomend resize', layoutSoon);
      map.on('zoomstart', function () { el.classList.add('is-zooming'); });
      map.on('zoomend', function () { el.classList.remove('is-zooming'); });

      // ---- selection: listing shows in a docked card; the map never snaps around it ----
      var card = root.querySelector('[data-sm-card]'), cur = null;
      var motion = { never: 1, offscreen: 1 }[root.getAttribute('data-motion')] ? root.getAttribute('data-motion') : 'center';
      var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var frame = el.parentNode;
      var pinTapAt = 0;
      function isSheet() { return root.clientWidth < 700; }
      function isPanel() { var w = root.clientWidth; return w >= 700 && w < 900; } // tablet: list + card share one side panel
      // ---- phone: one Apple Maps-style sheet. It holds search + the list ("browse"),
      // and swaps to the summit card ("detail") when a climber is picked. Detents: peek / half / full.
      var sheet = { det: 'peek', ty: 0, view: 'browse', browseDet: 'peek' };
      var detail = document.createElement('div'); detail.className = 'sm-detail';
      if (card) card.appendChild(detail);
      var browse = document.createElement('div'); browse.className = 'sm-browse';
      var browseTop = document.createElement('div'); browseTop.className = 'sm-browse__top'; browseTop.setAttribute('data-sm-drag', '');
      browseTop.innerHTML = '<button type="button" class="sm-card__grab" data-sm-grab aria-label="Show more or less of the list"><span></span></button>';
      browse.appendChild(browseTop);
      var side = root.querySelector('.summit-map__side'), chipsEl = root.querySelector('.summit-map__chips');
      var searchEl = side && side.querySelector('.summit-map__search'), regionsEl = side && side.querySelector('[data-sm-regions]');
      var chipsHome = chipsEl && chipsEl.parentNode, chipsNext = chipsEl && chipsEl.nextSibling;
      var isMobile = false;
      // the same list block (search, filters, list) everywhere: beside the map on desktop,
      // in the side panel on tablets, in the bottom sheet on phones
      var headEl = root.querySelector('.summit-map__head');
      if (isPage && headEl) { headEl.classList.add('sm-head--in'); browseTop.appendChild(headEl); } // the heading rides with the list
      if (searchEl) browseTop.appendChild(searchEl);
      if (chipsEl) browseTop.appendChild(chipsEl);
      browse.appendChild(browseTop);
      if (regionsEl) browse.appendChild(regionsEl);
      var placed = null;
      function placeBrowse(m) {
        root.classList.toggle('sm-m', isSheet());
        root.classList.toggle('sm-t', isPanel());
        if (!card || !side || m === placed) return;
        placed = m;
        if (areaBar && regionsEl) browse.insertBefore(areaBar, regionsEl);
        if (m) card.insertBefore(browse, detail); else side.appendChild(browse);
      }
      placeBrowse(isSheet() || isPanel());
      function sheetSizes() {
        var H = el.clientHeight, max = H - 8, full = max, peek, half;
        if (sheet.view === 'browse') {
          peek = Math.min(H * 0.45, browseTop.offsetHeight + 4);
          half = Math.round(H * 0.5);
        } else {
          var head = detail.querySelector('.sm-card__head'), main = detail.querySelector('.sm-card__main');
          peek = Math.min(H * 0.4, (head ? head.offsetTop + head.offsetHeight : 100) + 4);
          half = main ? main.offsetTop + main.offsetHeight + 6 : Math.round(H * 0.52);
          half = Math.min(Math.round(H * 0.78), Math.max(peek + 40, half));
          var art = detail.querySelector('.sm-card');
          if (art) full = Math.min(full, Math.max(art.offsetHeight, half)); // grow only as tall as the card's content
        }
        // the sheet keeps one fixed height and only slides, so nothing resizes mid-motion
        return { max: max, full: full, half: Math.min(full, Math.max(peek + 40, half)), peek: peek };
      }
      function setTy(ty, anim) {
        sheet.ty = ty;
        card.style.transition = anim && !reduceMotion ? 'transform .42s cubic-bezier(.32,.72,0,1)' : 'none';
        card.style.transform = 'translateY(' + Math.round(ty) + 'px)';
      }
      function setDetent(name, anim) {
        var s = sheetSizes(); sheet.det = name;
        if (sheet.view === 'browse') sheet.browseDet = name;
        card.style.height = s.max + 'px';
        setTy(s.max - s[name], anim);
        card.classList.toggle('is-full', name === 'full');
        card.classList.toggle('is-peek', name === 'peek');
        if (name !== 'full' && card.scrollTop) { if (anim && !reduceMotion && card.scrollTo) card.scrollTo({ top: 0, behavior: 'smooth' }); else card.scrollTop = 0; }
      }
      function setView(v, anim) {
        var from = sheet.view;
        sheet.view = v;
        card.setAttribute('data-view', v);
        // phone + tablet: the list slides out to the left as the summit card slides in (and back)
        // (phones cross-fade instead, so the sheet only ever moves up and down)
        if (anim && from !== v && !reduceMotion && (isSheet() || isPanel())) {
          card.classList.remove('sm-push', 'sm-pop', 'sm-fade'); void card.offsetWidth;
          card.classList.add(isSheet() ? 'sm-fade' : v === 'detail' ? 'sm-push' : 'sm-pop');
          clearTimeout(setView.t); setView.t = setTimeout(function () { card.classList.remove('sm-push', 'sm-pop', 'sm-fade'); }, 420);
        }
      }
      // tablet: the side panel slides in and out of view
      var panelToggle = null;
      if (card) {
        panelToggle = document.createElement('button');
        panelToggle.type = 'button'; panelToggle.className = 'sm-panel-toggle'; panelToggle.hidden = true;
        panelToggle.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>';
        frame.appendChild(panelToggle);
        panelToggle.addEventListener('click', function () { setPanel(frame.classList.contains('is-collapsed')); });
      }
      function setPanel(open) {
        frame.classList.toggle('is-collapsed', !open);
        if (panelToggle) { var dk = !isSheet() && !isPanel(); panelToggle.setAttribute('aria-expanded', open); panelToggle.setAttribute('aria-label', dk ? (open ? 'Hide the summit card' : 'Show the summit card') : open ? 'Hide the summit list' : 'Show the summit list'); }
      }
      setPanel(true);
      var lastMode = null;
      function applyMode() {
        var sh = isSheet(), pn = isPanel(), md = sh ? 'p' : pn ? 't' : 'd';
        if (md !== lastMode) { lastMode = md; setTimeout(function () { drawList(); }, 0); }
        placeBrowse(sh || pn);
        frame.classList.toggle('sm-sheet', sh);
        if (panelToggle) panelToggle.hidden = !(pn || (!sh && cur));
        if (!card) return;
        if (pn) {
          setView(cur ? 'detail' : 'browse'); card.hidden = false;
          card.style.transform = ''; card.style.height = ''; card.style.transition = ''; card.classList.remove('is-full', 'is-peek', 'is-in');
        } else if (sh) {
          if (!cur) { setView('browse'); card.hidden = false; }
          setDetent(cur ? sheet.det : sheet.browseDet, false);
        } else {
          setView('detail');
          card.hidden = !cur;
          card.style.transform = ''; card.style.height = ''; card.style.transition = ''; card.classList.remove('is-full', 'is-peek');
        }
      }
      map.on('resize', applyMode);
      applyMode();
      if (card) card.addEventListener('keydown', function (e) {
        if (!isSheet() || !e.target.closest('[data-sm-grab]') || (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); var o = ['peek', 'half', 'full'], i = o.indexOf(sheet.det) + (e.key === 'ArrowUp' ? 1 : -1); setDetent(o[Math.max(0, Math.min(2, i))], true); return; }
        e.preventDefault(); setDetent(sheet.det === 'full' ? 'half' : 'full', true);
      });
      function freeRect() { // part of the map not covered by the drawer or sheet
        var W = el.clientWidth, H = el.clientHeight;
        if (!card || card.hidden) return { l: 0, t: 0, r: W, b: H };
        if (isPanel()) return { l: frame.classList.contains('is-collapsed') ? 0 : card.offsetLeft + card.offsetWidth, t: 0, r: W, b: H };
        if (isSheet() && sheet.view === 'detail') { var sz = sheetSizes(); return { l: 0, t: 0, r: W, b: Math.max(H * 0.3, H - sz.half) }; }
        if (isSheet()) { var s = sheetSizes(); return { l: 0, t: 0, r: W, b: Math.max(H * 0.3, H - (s.max - sheet.ty)) }; }
        return { l: frame.classList.contains('is-collapsed') ? 0 : card.offsetLeft + card.offsetWidth, t: 0, r: W, b: H };
      }
      if (card) {
        var drag = null;
        card.addEventListener('pointerdown', function (e) {
          if (!isSheet() || (e.pointerType === 'mouse' && e.button !== 0)) return;
          var handle = !!e.target.closest('[data-sm-drag],[data-sm-grab]') && !e.target.closest('a,input,button:not([data-sm-grab]),[data-sm-filter]');
          // below full height the whole sheet drags; at full only the handle does, so the list can scroll
          if (!handle && (sheet.det === 'full' || e.target.closest('input'))) return;
          drag = { y0: e.clientY, ty0: sheet.ty, last: e.clientY, t: performance.now(), v: 0, moved: false, id: e.pointerId, handle: handle, cap: false };
        });
        card.addEventListener('pointermove', function (e) {
          if (!drag || e.pointerId !== drag.id) return;
          var s = sheetSizes(), dy = e.clientY - drag.y0, now = performance.now();
          if (!drag.moved) {
            if (Math.abs(dy) < 6) return;
            drag.moved = true;
            try { card.setPointerCapture(e.pointerId); drag.cap = true; } catch (err) {}
            card.style.transition = 'none';
          }
          drag.v = (e.clientY - drag.last) / Math.max(1, now - drag.t); drag.last = e.clientY; drag.t = now;
          var ty = drag.ty0 + dy, minTy = s.max - s.full;
          if (ty < minTy) ty = minTy + (ty - minTy) / 3; // gentle resistance past the top
          setTy(Math.min(s.max, ty), false);
        });
        var swallowClick = false;
        card.addEventListener('click', function (e) { if (swallowClick) { swallowClick = false; e.preventDefault(); e.stopPropagation(); } }, true);
        function endDrag(e) {
          if (!drag || (e && e.pointerId !== drag.id)) return;
          var d = drag; drag = null;
          if (!d.moved) {
            if (d.handle && e && e.type === 'pointerup' && e.target.closest('[data-sm-grab],.sm-card__head,.sm-browse__top') && !e.target.closest('a,input,button:not([data-sm-grab]),[data-sm-filter]'))
              setDetent(sheet.det === 'peek' ? 'half' : sheet.det === 'half' ? 'full' : 'half', true);
            return;
          }
          swallowClick = true; setTimeout(function () { swallowClick = false; }, 350);
          var s = sheetSizes(), vis = s.max - sheet.ty;
          if (sheet.view === 'detail' && (vis < s.peek - 50 || (d.v > 0.9 && sheet.det === 'peek'))) { closeSheet(); return; }
          var order = ['peek', 'half', 'full'], target;
          if (Math.abs(d.v) > 0.45) {
            var i = order.indexOf(sheet.det), cand = order.filter(function (n) { return d.v < 0 ? s[n] > vis : s[n] < vis; });
            target = cand.length ? (d.v < 0 ? cand[0] : cand[cand.length - 1]) : (d.v < 0 ? 'full' : 'peek');
          } else {
            target = order.reduce(function (a, b) { return Math.abs(s[b] - vis) < Math.abs(s[a] - vis) ? b : a; });
          }
          setDetent(target, true);
        }
        card.addEventListener('pointerup', endDrag);
        card.addEventListener('pointercancel', endDrag);
      }
      function closeSheet() { deselect(); }
      // Calm selection: clicking a pin never moves the map. A list pick keeps your zoom and
      // only glides over when the summit is fully off-screen (or hidden behind the card).
      function ensureVisible(g, fromList) {
        if (motion === 'never') return;
        if (g.noPin) {
          var fr = freeRect(), W0 = el.clientWidth, H0 = el.clientHeight;
          var pad = { paddingTopLeft: [fr.l + 30, fr.t + 30], paddingBottomRight: [W0 - fr.r + 30, H0 - fr.b + 30], maxZoom: 7 };
          if (reduceMotion) map.fitBounds(g.bounds, pad); else map.flyToBounds(g.bounds, Object.assign({ duration: 0.9 }, pad));
          return;
        }
        if (motion === 'center') {
          // glide the climber to the middle of the open map area (beside the drawer, above the sheet),
          // aiming at where it will be drawn at the new zoom so the camera moves once and stops
          map.invalidateSize({ pan: false }); // the theme can resize the map after it loads; measure fresh
          var fc = freeRect(), Wc = el.clientWidth, Hc = el.clientHeight;
          var z = Math.max(map.getZoom(), Math.min(5, map.getMaxZoom())), kz = pinScale(z), o = offsetAt(g, z);
          var pt = map.project([g.lat, g.lng], z)
            .add([(o ? o.x : 0) - 2 * kz, (o ? o.y : 0) - 22 * kz])
            .subtract([((fc.l + fc.r) / 2) - Wc / 2, ((fc.t + fc.b) / 2) - Hc / 2]);
          var target = map.unproject(pt, z);
          var far = map.latLngToContainerPoint([g.lat, g.lng]).distanceTo([Wc / 2, Hc / 2]) > Math.max(Wc, Hc) * 1.2 || z !== map.getZoom();
          if (reduceMotion) map.setView(target, z, { animate: false });
          else if (far) map.flyTo(target, z, { duration: 1.1, easeLinearity: 0.2 });
          else map.panTo(target, { animate: true, duration: 0.6, easeLinearity: 0.25 });
          return;
        }
        if (!fromList) {
          if (!isSheet()) return;
          var fr = freeRect(), pp = map.latLngToContainerPoint([g.lat, g.lng]);
          if (pp.y > fr.b - 40) map.panBy([0, pp.y - (fr.b - 40) + 30], { animate: !reduceMotion, duration: 0.45 });
          return;
        }
        var f = freeRect(), M = 24;
        var p = map.latLngToContainerPoint([g.lat, g.lng]);
        if (p.x > f.l + M && p.x < f.r - M && p.y > f.t + M && p.y < f.b - M) return;
        var cx = (f.l + f.r) / 2, cy = (f.t + f.b) / 2, W = el.clientWidth, H = el.clientHeight;
        var c = map.containerPointToLatLng([p.x - (cx - W / 2), p.y - (cy - H / 2)]);
        map.panTo(c, { animate: !reduceMotion, duration: 0.6, easeLinearity: 0.25 });
      }
      function setRoutes(fc) {
        var ml = map.ml;
        function apply() {
          if (ml.getSource('sm-routes')) ml.getSource('sm-routes').setData(fc);
          else {
            ml.addSource('sm-routes', { type: 'geojson', data: fc });
            ml.addLayer({ id: 'sm-routes-halo', type: 'line', source: 'sm-routes', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#FFFFFF', 'line-width': 6, 'line-opacity': 0.85 } });
            ml.addLayer({ id: 'sm-routes', type: 'line', source: 'sm-routes', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#EF4823', 'line-width': 3 } });
          }
        }
        if (ml.isStyleLoaded()) apply(); else ml.once('load', apply);
      }
      function drawVendors(g) {
        vendorLayer.clearLayers();
        var routes = [];
        if (local.on) g.vendors.forEach(function (v) {
          var la = num(v.lat), ln = num(v.lng); if (la == null || ln == null) return;
          routes.push({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: trail([la, ln], [g.lat, g.lng], hash(Math.round(la * 1000), Math.round(ln * 1000), 11)).map(function (p) { return [p[1], p[0]]; }) } });
          var vm = Marker([la, ln], { className: 'sm-vpin', html: CABIN, title: v.name + (v.town ? ' \u00b7 ' + v.town : '') });
          vm.on('click', function () { window.open(v.url || mapsUrl(v), '_blank', 'noopener'); });
          vendorLayer.addLayer(vm);
        });
        setRoutes({ type: 'FeatureCollection', features: routes });
      }
      function select(g, fromList) {
        if (cur && cur !== g) { var pe = cur.marker.getElement(); if (pe) pe.classList.remove('is-open'); }
        cur = g;
        var e = g.marker.getElement(); if (e) e.classList.add('is-open');
        if (hint) hint.classList.add('is-hidden');
        frame.classList.add('has-sel'); // gray out the other climbers
        if (card) {
          var wasOpen = !card.hidden && sheet.view === 'detail';
          detail.innerHTML = '<button type="button" class="summit-map__close" data-sm-close aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button>' + popupHTML(g, cta, local, cardOpt);
          card.hidden = false;
          card.scrollTop = 0;
          frame.classList.toggle('sm-sheet', isSheet());
          if (isPanel()) { setView('detail', true); setPanel(true); }
          else if (isSheet()) {
            if (input) input.blur();
            setView('detail', false);
            // phone: the card's contents rise into place from below, the same direction the sheet moves
            if (!reduceMotion) { card.classList.remove('sm-rise'); void card.offsetWidth; card.classList.add('sm-rise'); clearTimeout(select.r); select.r = setTimeout(function () { card.classList.remove('sm-rise'); }, 700); }
            setDetent(wasOpen && sheet.det === 'full' ? 'full' : 'half', true);
          } else {
            var tucked = frame.classList.contains('is-collapsed');
            setView('detail'); setPanel(true); if (panelToggle) panelToggle.hidden = false;
            card.classList.remove('is-in', 'is-swap'); void card.offsetWidth; card.classList.add(wasOpen && !tucked ? 'is-swap' : 'is-in');
          }
        }
        setActive(g);
        drawVendors(g);
        clearTimeout(select.t);
        if (isSheet() && !reduceMotion) { var gg = g, fl = fromList; select.t = setTimeout(function () { if (cur === gg) ensureVisible(gg, fl); }, 160); }
        else ensureVisible(g, fromList);
      }
      function deselect() {
        if (cur) { var e = cur.marker.getElement(); if (e) e.classList.remove('is-open'); }
        cur = null; vendorLayer.clearLayers(); setRoutes({ type: 'FeatureCollection', features: [] }); setActive(null);
        frame.classList.remove('has-sel');
        if (card) {
          detail.innerHTML = '';
          if (isPanel()) setView('browse', true);
          else if (isSheet()) { setView('browse', true); setDetent(sheet.browseDet, true); }
          else { card.hidden = true; card.style.transform = ''; card.style.transition = ''; card.classList.remove('is-full'); setPanel(true); if (panelToggle) panelToggle.hidden = true; }
        }
      }
      if (card) card.addEventListener('click', function (e) { if (e.target.closest('[data-sm-close]')) { if (isSheet()) closeSheet(); else if (isPanel()) deselect(); else setPanel(false); } else if (e.target.closest('[data-sm-grab]') && !isSheet()) e.preventDefault(); });
      root.addEventListener('keydown', function (e) { if (e.key === 'Escape' && cur && e.target !== input) deselect(); });
      map.on('zoomend', function () { if (cur) { var e = cur.marker.getElement(); if (e) e.classList.add('is-open'); } });

      var active = 'all';
      function render(fit) {
        pinLayer.clearLayers();
        shown = data.groups.filter(function (g) { return g.tags[active]; });
        spreadCache = {};
        shown.forEach(function (g) { if (!g.noPin) pinLayer.addLayer(g.marker); });
        if (fit && active === 'all') goHome(false);
        else if (fit && shown.length) {
          var la = shown.map(function (g) { return g.lat; }), lo = shown.map(function (g) { return g.lng; });
          map.fitBounds([[Math.min.apply(0, la), Math.min.apply(0, lo)], [Math.max.apply(0, la), Math.max.apply(0, lo)]], { padding: [48, 48], maxZoom: 9, animate: false });
        }
        applyDim();
        layout();
        drawList();
      }

      // ---- side list grouped by region ----
      var REGIONS = [
        ['Colorado', /Colorado/], ['Pacific Northwest & Alaska', /Washington|Oregon|Alaska/],
        ['California & the Southwest', /California|Arizona|Utah|New Mexico|Texas|Nevada/],
        ['Northern Rockies', /Montana|Wyoming|Idaho/],
        ['Eastern U.S.', /New Hampshire|Vermont|Maine|New York|North Carolina|Virginia|Tennessee|Georgia|Appalachian/],
        ['Across the U.S.', /^Across the U\.S\.$/],
        ['Latin America', /Ecuador|Argentina|Peru|Chile|Mexico|Bolivia/],
        ['Europe', /France|Switzerland|Italy|Austria|Spain|Germany/],
        ['Africa', /Tanzania|Morocco|Kenya|South Africa/],
        ['Asia', /Nepal|Tibet|Japan|India|China|Pakistan/]
      ];
      data.groups.forEach(function (g) {
        g.region = null;
        for (var i = 0; i < REGIONS.length; i++) if (REGIONS[i][1].test(g.loc)) { g.region = REGIONS[i][0]; break; }
        if (!g.region) g.region = inUS(g.lat, g.lng) ? 'More of the U.S.' : 'Around the world';
      });
      var ORDER = REGIONS.map(function (r) { return r[0]; }).concat(['More of the U.S.', 'Around the world']);
      var listEl = root.querySelector('[data-sm-regions]'), input = root.querySelector('[data-sm-search]');
      var closed = {}, byKey = {};
      data.groups.forEach(function (g) { byKey[g.key] = g; });
      // ---- list: desktop sorts one flat list (Nearest / Highest / A-Z);
      // phone + tablet open on "Near you" + a row per region, then drill into a region ----
      var sortBy = 'high', openRegion = null, userLoc = null, locMsg = '';
      function miles(a, b) {
        var R = 3958.8, toR = Math.PI / 180, dLa = (b[0] - a[0]) * toR, dLo = (b[1] - a[1]) * toR;
        var h = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(a[0] * toR) * Math.cos(b[0] * toR) * Math.sin(dLo / 2) * Math.sin(dLo / 2);
        return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
      }
      function distLabel(g) { return userLoc && !g.noPin ? fmt(miles(userLoc, [g.lat, g.lng])) + ' mi' : ''; }
      var nearOff = false; try { nearOff = localStorage.getItem('sm-near-off') === '1'; } catch (err) {}
      function askLocation(done) {
        if (!navigator.geolocation) { locMsg = 'Location isn’t available in this browser.'; drawList(); return; }
        navigator.geolocation.getCurrentPosition(function (pos) {
          userLoc = [pos.coords.latitude, pos.coords.longitude]; locMsg = '';
          showYouAreHere(userLoc);
          if (done) done(userLoc);
          drawList();
        }, function () { locMsg = 'Turn on location for this site to sort by distance.'; drawList(); if (done) done(null); }, { maximumAge: 600000, timeout: 10000 });
      }
      var youAreHere = null;
      function showYouAreHere(ll) {
        if (!youAreHere) youAreHere = Marker(ll, { className: 'sm-you', html: '<span></span>', title: 'You are here' }).addTo(map);
        else youAreHere.setLatLng(ll);
      }
      function itemHTML(g, right) {
        var p0 = g.products[0], img = p0.image ? String(p0.image).replace(/width=\d+/, 'width=240') : '';
        var tag = (g.elev ? fmt(g.elev) + ' ft' : g.label) + (g.loc ? ' · ' + g.loc.split(',')[0] : '');
        return '<li class="sm-li"><button type="button" class="sm-item" data-key="' + esc(g.key) + '">' +
          (img ? '<img class="sm-item__img" src="' + esc(img) + '" alt="" loading="lazy" width="100" height="72">' : '<span class="sm-item__img"></span>') +
          '<span class="sm-item__body"><span class="sm-item__name">' + esc(g.name) + (g.vendors.length && local.on ? '<i title="Sold locally">' + SHOP + '</i>' : '') + '</span>' +
          '<span class="sm-item__tag">' + esc(tag) + '</span>' +
          (g.products.length > 1 ? '<span class="sm-item__more">' + g.products.length + ' flags</span>' : '') + '</span>' +
          (right ? '<span class="sm-item__dist">' + esc(right) + '</span>' : '') + '</button></li>';
      }
      // a search with no match: the summit may simply not have a flag yet, so invite a request
      function requestHTML(q) {
        var d = root.dataset, url = d.requestUrl || '/pages/contact';
        var txt = (d.requestText || '').replace(/\[search\]/g, q ? '\u201c' + q + '\u201d' : 'it');
        return '<div class="sm-request"><p class="sm-request__h">' + esc(d.requestHeading || 'Summit not here yet?') + '</p>' +
          (txt ? '<p class="sm-request__p">' + esc(txt) + '</p>' : '') +
          '<a class="sm-request__cta" href="' + esc(url) + '">' + esc(d.requestCta || 'Request a summit flag') + '</a></div>';
      }
      function countLabel(n, f) {
        var a = n ? n + ' summit' + (n === 1 ? '' : 's') : '', b = f ? f + (n ? ' more' : '') + ' flag' + (f === 1 ? '' : 's') : '';
        return a && b ? a + ' + ' + b : a || b;
      }
      function byElev(a, b) { return (b.elev || 0) - (a.elev || 0); }
      function regionList(vis, q) {
        return ORDER.map(function (r) {
          var gs = vis.filter(function (g) { return g.region === r; }).sort(byElev);
          if (!gs.length) return '';
          return '<details class="summit-map__region"' + (q || !closed[r] ? ' open' : '') + ' data-region="' + esc(r) + '"><summary><span>' + esc(r) + '</span><em>' + gs.length + '</em></summary><ul>' +
            gs.map(function (g) { return itemHTML(g); }).join('') + '</ul></details>';
        }).join('');
      }
      var LOC_ICON = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10" cy="10" r="4"/><path d="M10 1.5v3M10 15.5v3M1.5 10h3M15.5 10h3"/></svg>';
      function drawList() {
        if (!listEl || !shown) return;
        var q = input ? input.value.trim().toLowerCase() : '';
        var vis = shown.filter(function (g) { return (!q || g.search.indexOf(q) > -1) && (!area || g.area === area.key); });
        var html = '', compact = true; // same organization on every screen size: Near you + regions, then a region's summits
        listEl.classList.toggle('is-flat', !compact);
        if (!compact) {
          // desktop: one flat list with a sort switch
          if (sortBy === 'near' && !userLoc) sortBy = 'high';
          var sorted = vis.slice().sort(sortBy === 'near' ? function (a, b) { return miles(userLoc, [a.lat, a.lng]) - miles(userLoc, [b.lat, b.lng]); } :
            sortBy === 'az' ? function (a, b) { return a.name.localeCompare(b.name); } : byElev);
          html = '<div class="sm-sort" role="group" aria-label="Sort summits">' + [['near', 'Nearest'], ['high', 'Highest'], ['az', 'A–Z']].map(function (o) {
            return '<button type="button" data-sm-sort="' + o[0] + '" aria-pressed="' + (sortBy === o[0]) + '">' + o[1] + '</button>';
          }).join('') + '</div>';
          if (locMsg) html += '<p class="sm-sort__note">' + esc(locMsg) + '</p>';
          else if (sortBy === 'near') html += '<p class="sm-sort__note">' + PIN + 'Distances from your location</p>';
          html += sorted.length ? '<ul class="sm-flat">' + sorted.map(function (g) { return itemHTML(g, sortBy === 'near' ? distLabel(g) : ''); }).join('') + '</ul>' : '';
        } else if (area && !q) {
          html = vis.length ? '<ul class="sm-flat">' + vis.slice().sort(byElev).map(function (g) { return itemHTML(g, distLabel(g)); }).join('') + '</ul>' : '';
        } else if (q || area) {
          html = regionList(vis, q);
        } else if (openRegion) {
          var gs = vis.filter(function (g) { return g.region === openRegion; }).sort(byElev);
          html = '<div class="sm-drill"><button type="button" class="sm-back" data-sm-back aria-label="Back to all regions">' + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg><span class="sm-vh">All regions</span></button>' +
            '<h3>' + esc(openRegion) + '</h3><p>' + (function (n, f) { return n ? n + ' summit' + (n === 1 ? '' : 's') : f + ' flag' + (f === 1 ? '' : 's'); })(gs.filter(function (g) { return !g.noPin; }).length, gs.filter(function (g) { return g.noPin; }).length) + '</p></div>' +
            '<ul class="sm-flat">' + gs.map(function (g) { return itemHTML(g, distLabel(g)); }).join('') + '</ul>';
        } else {
          // overview: near you + a row per region
          if (nearOff) {
            // dismissed: the Locate button on the map still finds summits near you
          } else if (userLoc) {
            var near = vis.filter(function (g) { return !g.noPin; }).sort(function (a, b) { return miles(userLoc, [a.lat, a.lng]) - miles(userLoc, [b.lat, b.lng]); }).slice(0, 6);
            html += '<section class="sm-near"><p class="sm-near__h">Near you<button type="button" class="sm-near__off" data-sm-near-off aria-label="Hide summits near you"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button></p><div class="sm-near__row">' + near.map(function (g) {
              var p0 = g.products[0], img = p0.image ? String(p0.image).replace(/width=\d+/, 'width=240') : '';
              return '<button type="button" class="sm-near__item" data-key="' + esc(g.key) + '">' + (img ? '<img src="' + esc(img) + '" alt="" loading="lazy" width="104" height="74">' : '<span></span>') + '<b>' + esc(g.name) + '</b><em>' + distLabel(g) + ' away</em></button>';
            }).join('') + '</div></section>';
          } else {
            html += '<div class="sm-near__wrap"><button type="button" class="sm-near__ask" data-sm-near>' + LOC_ICON + '<span><b>See summits near you</b><em>' + esc(locMsg || 'Uses your location once. Nothing is saved.') + '</em></span></button>' +
              '<button type="button" class="sm-near__off" data-sm-near-off aria-label="Dismiss"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button></div>';
          }
          html += '<p class="sm-browse__h">Browse by region</p><ul class="sm-regionrows">' + ORDER.map(function (r) {
            var gs = vis.filter(function (g) { return g.region === r; }).sort(byElev);
            if (!gs.length) return '';
            var pk = gs.filter(function (g) { return !g.noPin; }), fl = gs.length - pk.length;
            var co14 = pk.filter(function (g) { return g.tags.co14; }).length, hp = pk.filter(function (g) { return g.tags.high; }).length;
            var sub = countLabel(pk.length, fl) + (co14 ? ' · ' + co14 + ' are 14ers' : hp ? ' · ' + hp + ' highpoint' + (hp === 1 ? '' : 's') : '');
            var thumbs = gs.slice(0, 3).map(function (g) { var im = g.products[0].image; return im ? '<img src="' + esc(String(im).replace(/width=\d+/, 'width=120')) + '" alt="" loading="lazy" width="34" height="24">' : ''; }).join('');
            return '<li><button type="button" class="sm-regionrow" data-sm-region="' + esc(r) + '"><span class="sm-regionrow__t"><b>' + esc(r) + '</b><em>' + sub + '</em></span><span class="sm-regionrow__img">' + thumbs + '</span>' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button></li>';
          }).join('') + '</ul>';
        }
        var none = area && !q ? '<p class="summit-map__none">No summits in ' + esc(area.label) + ' yet.</p>' : requestHTML(input ? input.value.trim() : '');
        listEl.innerHTML = html || none;
        if (!vis.length && !compact && html) listEl.insertAdjacentHTML('beforeend', none);
        drawArea(vis.length);
        if (cur) setActive(cur);
      }
      function setActive(g) {
        if (!listEl) return;
        listEl.querySelectorAll('button.is-active').forEach(function (b) { b.classList.remove('is-active'); });
        if (!g) return;
        var b = listEl.querySelector('button[data-key="' + g.key + '"]');
        if (b) { b.classList.add('is-active'); var r = b.getBoundingClientRect(), lr = listEl.getBoundingClientRect(); if (r.top < lr.top + 40 || r.bottom > lr.bottom) listEl.scrollTo({ top: listEl.scrollTop + r.top - lr.top - 60, behavior: reduceMotion ? 'auto' : 'smooth' }); }
      }
      if (listEl) {
        listEl.addEventListener('click', function (e) {
          var b = e.target.closest('button[data-key]'); if (b) { focusGroup(byKey[b.getAttribute('data-key')], true); return; }
          var so = e.target.closest('[data-sm-sort]');
          if (so) {
            var v = so.getAttribute('data-sm-sort');
            if (v === 'near' && !userLoc) { so.classList.add('is-busy'); askLocation(function (ll) { if (ll) { sortBy = 'near'; drawList(); } }); return; }
            sortBy = v; locMsg = ''; drawList(); return;
          }
          var rg = e.target.closest('[data-sm-region]');
          if (rg) { openRegion = rg.getAttribute('data-sm-region'); drawList(); slideList('in'); scrollListTop(); return; }
          if (e.target.closest('[data-sm-back]')) { openRegion = null; drawList(); slideList('out'); scrollListTop(); return; }
          if (e.target.closest('[data-sm-near-off]')) { nearOff = true; try { localStorage.setItem('sm-near-off', '1'); } catch (err) {} drawList(); return; }
          if (e.target.closest('[data-sm-near]')) { askLocation(); }
        });
        function scrollListTop() { if (isSheet() || isPanel()) card.scrollTop = 0; else listEl.scrollTop = 0; }
        function slideList(dir) {
          if (reduceMotion) return;
          listEl.classList.remove('sm-in', 'sm-out'); void listEl.offsetWidth; listEl.classList.add(dir === 'in' ? 'sm-in' : 'sm-out');
        }
        listEl.addEventListener('toggle', function (e) {
          var d = e.target; if (d.tagName === 'DETAILS' && !(input && input.value.trim())) closed[d.getAttribute('data-region')] = !d.open;
        }, true);
        listEl.addEventListener('mouseover', function (e) {
          var b = e.target.closest('button[data-key]'); listEl.querySelectorAll('[data-key]').forEach(function () {});
          shown.forEach(function (g) { var el2 = g.marker.getElement(); if (el2) el2.classList.toggle('is-hot', !!b && b.getAttribute('data-key') === g.key); });
        });
        listEl.addEventListener('mouseleave', function () { shown.forEach(function (g) { var el2 = g.marker.getElement(); if (el2) el2.classList.remove('is-hot'); }); });
      }
      if (input) {
        input.addEventListener('focus', function () { if (isSheet() && sheet.view === 'browse' && sheet.det !== 'full') setDetent('full', true); });
        input.addEventListener('input', drawList);
        input.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') { var b = listEl && listEl.querySelector('button[data-key]'); if (b) focusGroup(byKey[b.getAttribute('data-key')]); e.preventDefault(); }
          else if (e.key === 'Escape') { input.value = ''; drawList(); }
        });
      }

      // ---- selectable states / countries ----
      var area = null, areaBar = null;
      if (listEl) {
        areaBar = document.createElement('div');
        areaBar.className = 'sm-area'; areaBar.hidden = true; areaBar.setAttribute('aria-live', 'polite');
        listEl.parentNode.insertBefore(areaBar, listEl); // stays with the list wherever it lives
        areaBar.addEventListener('click', function (e) { if (e.target.closest('[data-sm-area-clear]')) setArea(null); });
      }
      function drawArea(n) {
        if (!areaBar) return;
        areaBar.hidden = !area;
        if (area) areaBar.innerHTML = '<span class="sm-area__t">' + PIN + '<b>' + esc(area.label) + '</b><em>' + n + ' summit' + (n === 1 ? '' : 's') + '</em></span>' +
          '<button type="button" data-sm-area-clear aria-label="Clear ' + esc(area.label) + ' and show all summits"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button>';
      }
      var areaFeat = {}, hoverKey = null;
      function areaState(key, st) { if (key && map.ml.getSource('sm-areas')) map.ml.setFeatureState({ source: 'sm-areas', id: key }, st); }
      function applyDim() {
        data.groups.forEach(function (g) { var e = g.marker.getElement(); if (e) e.classList.toggle('is-dim', !!area && g.area !== area.key); });
      }
      function setArea(f, fly) {
        if (area) areaState(area.key, { sel: false });
        area = f ? { key: f.key, label: f.label, feature: f } : null;
        if (area) areaState(area.key, { sel: true });
        applyDim();
        if (area) {
          // picking a state always shows that state's summits in the list, at every screen size
          openRegion = null;
          if (input && input.value) input.value = '';
          if (cur) deselect();
          if (isSheet()) { setView('browse', true); setDetent('half', true); }
          else if (isPanel()) { setView('browse', true); setPanel(true); }
          if (card) card.scrollTop = 0;
          if (listEl && !isSheet() && !isPanel()) listEl.scrollTop = 0;
        }
        if (area && fly !== false) {
          var b = geomBounds(f.geometry);
          var leftPad = isPanel() && !frame.classList.contains('is-collapsed') ? 370 : 40;
          var botPad = isSheet() ? sheetSizes().half + 20 : 40;
          var opts = { paddingTopLeft: [leftPad, isSheet() ? 70 : 40], paddingBottomRight: [40, botPad], maxZoom: 7 };
          if (reduceMotion) map.fitBounds(b, opts); else map.flyToBounds(b, Object.assign({ duration: 0.6 }, opts));
        }
        drawList();
      }
      function cardIsOpen() { return card && !card.hidden && !isSheet() && !frame.classList.contains('is-collapsed'); }
      loadBounds().then(function (B) {
        data.groups.forEach(function (g) {
          var list = inUS(g.lat, g.lng) || g.lat > 50 && g.lng < -129 ? B.states : B.countries, hit = null;
          for (var i = 0; i < list.length && !hit; i++) if (inGeom(g.lng, g.lat, list[i].geometry)) hit = list[i];
          if (!hit && list === B.states) for (var j = 0; j < B.countries.length && !hit; j++) if (inGeom(g.lng, g.lat, B.countries[j].geometry)) hit = B.countries[j];
          g.area = hit && !g.wide ? hit.key : null;
          if (hit && hit.kind === 'state') g.search += ' ' + hit.label.toLowerCase();
        });
        // only states and countries that hold a summit can be picked
        var used = {}; data.groups.forEach(function (g) { if (g.area) used[g.area] = 1; });
        var feats = B.states.concat(B.countries).filter(function (f) { return used[f.key]; });
        feats.forEach(function (f) { areaFeat[f.key] = f; });
        var fc = { type: 'FeatureCollection', features: feats.map(function (f) { return { type: 'Feature', properties: { key: f.key }, geometry: f.geometry }; }) };
        var ml = map.ml;
        function addAreas() {
          ml.addSource('sm-areas', { type: 'geojson', data: fc, promoteId: 'key' });
          ml.addLayer({ id: 'sm-area-fill', type: 'fill', source: 'sm-areas', paint: { 'fill-color': '#EF4823', 'fill-opacity': ['case', ['boolean', ['feature-state', 'sel'], false], 0.08, ['boolean', ['feature-state', 'hover'], false], 0.05, 0] } }, 'lbl-road');
          ml.addLayer({ id: 'sm-area-line', type: 'line', source: 'sm-areas', paint: { 'line-color': '#EF4823', 'line-width': ['case', ['boolean', ['feature-state', 'sel'], false], 2.2, 1.4], 'line-opacity': ['case', ['boolean', ['feature-state', 'sel'], false], 0.95, ['boolean', ['feature-state', 'hover'], false], 0.55, 0] } }, 'lbl-road');
          ml.on('mousemove', 'sm-area-fill', function (e) {
            var k = e.features && e.features[0] && e.features[0].properties.key;
            if (k === hoverKey) return;
            if (hoverKey) areaState(hoverKey, { hover: false });
            hoverKey = k; if (k) areaState(k, { hover: true });
            ml.getCanvas().style.cursor = 'pointer';
          });
          ml.on('mouseleave', 'sm-area-fill', function () { if (hoverKey) areaState(hoverKey, { hover: false }); hoverKey = null; ml.getCanvas().style.cursor = ''; });
          ml.on('click', 'sm-area-fill', function (e) {
            // a tap on a climber can also reach the state underneath it on touch screens; that tap
            // belongs to the climber, so the state must not take over (it used to swap the card for
            // the state's list right after the card slid up)
            var ot = e.originalEvent && e.originalEvent.target;
            if ((ot && ot.closest && ot.closest('.sm-pin, .maplibregl-marker')) || Date.now() - pinTapAt < 600) return;
            var k = e.features && e.features[0] && e.features[0].properties.key, f = k && areaFeat[k];
            if (!f) return;
            wake(); setArea(area && area.key === f.key ? null : f);
          });
          if (area) areaState(area.key, { sel: true });
        }
        if (ml.isStyleLoaded()) addAreas(); else ml.once('load', addAreas);
        drawList();
      }).catch(function () {});

      // ---- start close to home: the visitor's country, or their part of the U.S. ----
      var home = homeView(root, el);
      function goHome(anim) {
        if (home && home.bounds) map.fitBounds(home.bounds, { padding: [24, 24], maxZoom: home.maxZoom || 6, animate: anim });
        else if (home) map.setView(home.center, home.zoom, { animate: anim });
        else map.setView(el.clientWidth > 900 ? [36, -62] : [39, -100], el.clientWidth > 900 ? 3 : 2, { animate: anim });
      }

      // ---- near me ----
      if (navigator.geolocation) {
        var Locate = {
          onAdd: function () {
            var wrap = document.createElement('div'); wrap.className = 'maplibregl-ctrl maplibregl-ctrl-group';
            var b = document.createElement('button');
            b.className = 'sm-locate'; b.type = 'button'; b.title = 'Show summits near me'; b.setAttribute('aria-label', 'Show summits near me');
            b.innerHTML = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10" cy="10" r="4"/><path d="M10 1.5v3M10 15.5v3M1.5 10h3M15.5 10h3"/></svg>';
            b.addEventListener('click', function () {
              b.classList.add('is-busy');
              askLocation(function (ll) {
                b.classList.remove('is-busy');
                if (!ll) return;
                if (reduceMotion) map.setView(ll, 6); else map.flyTo(ll, 6, { duration: 0.9 });
              });
            });
            wrap.appendChild(b);
            return wrap;
          },
          onRemove: function () {}
        };
        map.addControl(Locate, 'bottom-right');
      }

      render(true);

      root.querySelectorAll('[data-sm-filter]').forEach(function (b) {
        b.addEventListener('click', function () {
          active = b.getAttribute('data-sm-filter');
          root.querySelectorAll('[data-sm-filter]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
          if (cur && !cur.tags[active]) deselect(); render(true);
        });
      });

      function focusGroup(g, fromList) {
        if (!g) return;
        if (!g.tags[active]) { active = 'all'; root.querySelectorAll('[data-sm-filter]').forEach(function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-sm-filter') === 'all'); }); render(false); }
        select(g, true);
        // (phones and tablets keep the list on top of the map, so the page never needs to scroll here:
        // an old scroll-to-map step made list taps jolt the page and then settle back)
      }

      root.__smMap = map;
      // keep Leaflet's idea of the map size in step with the page (theme fonts, sidebars and
      // layout changes can resize the map without a window resize), so centering stays true
      if (window.ResizeObserver) new ResizeObserver(function () { map.invalidateSize({ pan: false }); }).observe(el);
      setTimeout(function () { map.invalidateSize(); }, 200);
    }).catch(function (err) {
      if (window.console) console.error('Summit map:', err && err.stack);
      var el = root.querySelector('[data-sm-map]');
      if (el) el.innerHTML = '<p style="padding:24px;text-align:center">The map could not load. Please refresh the page.</p>';
    });
  }

  function boot(scope) { (scope || document).querySelectorAll('[data-summit-map]').forEach(init); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { boot(); }); else boot();
  document.addEventListener('shopify:section:load', function (e) { boot(e.target); });
  document.addEventListener('shopify:section:unload', function (e) {
    e.target.querySelectorAll('[data-summit-map]').forEach(function (r) { if (r.__smMap) r.__smMap.remove(); });
  });
})();
