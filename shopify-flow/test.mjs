// Run with: node shopify-flow/test.mjs
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const dir = new URL('.', import.meta.url);
const code = readFileSync(new URL('fill-summit-location.js', dir), 'utf8');
const { default: main } = await import('data:text/javascript,' + encodeURIComponent(code));
const run = (title) => main({ product: { title } });

// Shopify's limits for the Run code step
assert(code.length < 50000, `code is ${code.length} characters; Flow allows 50,000`);

// every line of the list is well formed, and no name can match two summits by default
const names = new Map();
for (const line of code.split('`')[1].trim().split('\n')) {
  const [all, lat, lng, feet, place, extra] = line.replace(/^\?/, '').split('|');
  assert(extra === undefined && place && /^-?\d+\.\d+$/.test(lat) && Math.abs(lat) <= 90
    && /^-?\d+\.\d+$/.test(lng) && Math.abs(lng) <= 180 && /^\d+$/.test(feet), line);
  if (line[0] === '?') continue;
  for (const n of all.split(';')) {
    const k = n.toLowerCase();
    assert(!names.has(k), `"${n}" is on two lines; put a ? in front of both`);
    names.set(k, line);
  }
}

const found = {
  'Mount Harvard Summit Flag': 'Mount Harvard',
  'Mt. Harvard Summit Flag | Colorado 14er': 'Mount Harvard',
  'Colorado 14er | Mt Princeton Summit Flag': 'Mount Princeton',
  'Mt.Toubkal Summit Flag &#124; North Africa\'s Highest Peak': 'Toubkal',
  'The Matterhorn Summit Flag | Switzerland - Swiss Alps': 'Matterhorn',
  'Mt. Hood Summit Flag – Oregon’s Highpoint': 'Mount Hood',
  'Mt. Rainier Summit Flag - Washington Highpoint': 'Mount Rainier',
  'Mt Washington Summit Flag': 'Mount Washington',
  'Mt Olympus Summit Flag | Greece': 'Mount Olympus',
  'Castle Peak Summit Flag, CO': 'Castle Peak',
  'El Capitan Summit Flag | Yosemite National Park': 'El Capitan',
  'Mont Blanc Summit Flag': 'Mont Blanc',
};
for (const [title, name] of Object.entries(found)) {
  const r = run(title);
  assert.equal(r.status + ' ' + r.name, 'found ' + name, title);
}
assert.equal(run('Mt Washington Summit Flag | Oregon').location, 'Cascade Range, Oregon');
assert.equal(run('Mt Washington Summit Flag').location, 'White Mountains, New Hampshire');

for (const title of [
  'Castle Peak Summit Flag',               // several peaks, no place given
  'Mount Olympus Summit Flag',
  'Mt Harvard Summit Flag | Alaska',       // the place disagrees with the list
  'Mt Harvard Summit Flag, AK',
  'Copy of Mount Elbert Summit Flag',      // a duplicate that hasn't been renamed
  'Mount Elbert Trail Race Flag',
  'Some Unlisted Peak Summit Flag',
  'Colorado State Flag',
]) assert.equal(run(title).status, 'needs location', title);

for (const title of ['Mt Elbert Sticker', 'Summit Flag T-Shirt', 'Flagstaff Hoodie']) {
  assert.equal(run(title).status, 'not a flag', title);
}
console.log(`ok: ${code.length} characters, ${names.size} names`);
