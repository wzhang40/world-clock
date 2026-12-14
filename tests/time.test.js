// Checks the time-zone arithmetic in index.html: offset() and toInstant().
// Run from the repository folder: node --test
'use strict';
const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const source = name => html.match(new RegExp('function ' + name + '\\([\\s\\S]*?\\n}\\n'))[0];
const { offset, toInstant } = new Function(source('offset') + source('toInstant') + 'return { offset, toInstant };')();

let failures = 0;
const check = (name, ok, got) => { console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : '  got ' + got)); if (!ok) failures++; };
const iso = t => new Date(t).toISOString();
const reads = (zone, t) => new Date(t + offset(zone, t)).toISOString().slice(0, 16);

check('Tokyo 09:00 is 00:00 UTC', iso(toInstant('Asia/Tokyo', '2026-12-13T09:00')) === '2026-12-13T00:00:00.000Z');
check('Kathmandu is UTC+5:45', iso(toInstant('Asia/Kathmandu', '2026-06-01T12:00')) === '2026-06-01T06:15:00.000Z');
let t = toInstant('America/Chicago', '2026-03-08T02:30');
check('Chicago: skipped 02:30 becomes 03:30', reads('America/Chicago', t) === '2026-03-08T03:30', reads('America/Chicago', t));
t = toInstant('America/Chicago', '2026-11-01T01:30');
check('Chicago: repeated 01:30 is the first one', iso(t) === '2026-11-01T06:30:00.000Z', iso(t));
t = toInstant('Australia/Sydney', '2026-10-04T02:30');
check('Sydney: skipped 02:30 becomes 03:30', reads('Australia/Sydney', t) === '2026-10-04T03:30', reads('Australia/Sydney', t));
t = toInstant('Australia/Sydney', '2026-04-05T02:30');
check('Sydney: repeated 02:30 is the first one', iso(t) === '2026-04-04T15:30:00.000Z', iso(t));
t = toInstant('Australia/Lord_Howe', '2026-10-04T02:15');
check('Lord Howe Island: 30-minute skip', reads('Australia/Lord_Howe', t) === '2026-10-04T02:45', reads('Australia/Lord_Howe', t));
t = toInstant('Pacific/Apia', '2011-12-30T12:00');
check('Samoa: the skipped day of 2011', reads('Pacific/Apia', t) === '2011-12-31T12:00', reads('Pacific/Apia', t));
check('a value with seconds', iso(toInstant('UTC', '2026-01-01T10:00:30')) === '2026-01-01T10:00:00.000Z');
check('earliest date, 1900', reads('Europe/Amsterdam', toInstant('Europe/Amsterdam', '1900-01-01T00:00')) === '1900-01-01T00:00');
check('latest date, 2199', iso(toInstant('UTC', '2199-12-31T23:59')) === '2199-12-31T23:59:00.000Z');

// Round trip: a moment -> the clock reading -> back to the same moment
// (or, for a reading that happens twice, its earlier occurrence).
const zones = ['America/New_York', 'Europe/Paris', 'Asia/Tehran', 'Australia/Adelaide', 'America/Santiago',
  'Pacific/Auckland', 'Africa/Casablanca', 'America/St_Johns', 'Asia/Gaza', 'Pacific/Chatham'];
let bad = 0, count = 0;
for (const zone of zones) {
  for (let i = 0; i < 3000; i++) {
    const t0 = Math.floor((Date.UTC(1950, 0, 1) + Math.random() * (Date.UTC(2060, 0, 1) - Date.UTC(1950, 0, 1))) / 6e4) * 6e4;
    const wall = reads(zone, t0), back = toInstant(zone, wall);
    count++;
    if (back !== t0 && !(reads(zone, back) === wall && back < t0)) bad++;
  }
}
check(`round trip of ${count} random times in ${zones.length} zones`, bad === 0, bad + ' mismatches');
process.exitCode = failures ? 1 : 0;
