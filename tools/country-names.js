// Print English country names for every country code in zone.tab and GeoNames, as JSON.
// Usage: node country-names.js ZONE_TAB GEONAMES_CITIES > countries.json
// Names come from the Unicode CLDR data built into Node, with three shorter forms.
'use strict';
const fs = require('fs');
const [zoneTab, geonames] = process.argv.slice(2);
const codes = new Set();
for (const line of fs.readFileSync(zoneTab, 'utf8').split('\n')) {
  if (line && !line.startsWith('#')) codes.add(line.split('\t')[0]);
}
for (const line of fs.readFileSync(geonames, 'utf8').split('\n')) {
  if (line) codes.add(line.split('\t')[8]);
}
const display = new Intl.DisplayNames(['en'], { type: 'region' });
const names = {};
for (const code of codes) {
  try { names[code] = display.of(code); } catch { names[code] = code; }
}
Object.assign(names, { HK: 'Hong Kong', MO: 'Macao', MM: 'Myanmar' });
process.stdout.write(JSON.stringify(names, null, 1) + '\n');
