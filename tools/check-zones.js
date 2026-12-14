// Compare each chosen town's time zone with the time-zone boundary maps (geo-tz).
// Usage: npm install geo-tz && node --max-old-space-size=3000 check-zones.js picks.json fixes.json
// Two zones count as the same if their clocks agree in the middle of every month from 1970 to 2030.
// Prints every disagreement and exits with an error if any isn't listed in fixes.json.
'use strict';
const geo = require('geo-tz');
const picks = require(require('path').resolve(process.argv[2]));
const fixes = require(require('path').resolve(process.argv[3]));
const accepted = new Set(fixes.accepted_zone_differences.map(f => f.id));

const store = new Map();
geo.setCache({ store });                     // keep memory low: forget map pieces after each lookup
const mapZones = (lat, lon) => { const z = geo.find(lat, lon); store.clear(); return z.filter(x => !x.startsWith('Etc/')); };

const formats = new Map();
const reading = (zone, t) => {
  if (!formats.has(zone)) formats.set(zone, new Intl.DateTimeFormat('en-US', { timeZone: zone, timeZoneName: 'longOffset', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric' }));
  return formats.get(zone).format(t);
};
function sameClock(a, b) {
  for (let y = 1970; y <= 2030; y++) {
    for (let m = 0; m < 12; m++) {
      const t = Date.UTC(y, m, 15, 12);
      if (reading(a, t) !== reading(b, t)) return false;
    }
  }
  return true;
}

let problems = 0;
for (const t of picks) {
  const found = mapZones(t.lat, t.lon);
  if (!found.length || found.includes(t.zone) || found.some(z => sameClock(z, t.zone))) continue;
  const ok = accepted.has(t.id);
  if (!ok) problems++;
  console.log(`${ok ? 'accepted' : 'PROBLEM '}  ${t.name} (${t.country}): list has ${t.zone}, maps show ${found.join(', ')}`);
}
console.log(`${picks.length} towns checked, ${problems} unexplained differences`);
process.exit(problems ? 1 : 0);
