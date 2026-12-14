// Checks that every code excerpt in TUTORIAL.md matches the lines of index.html it names.
// "…" stands for text left out: inside a line it matches anything on that line; alone on a line it matches any number of lines.
// Run from the repository folder: node --test
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const lines = fs.readFileSync(path.join(root, 'index.html'), 'utf8').split('\n');
const tutorial = fs.readFileSync(path.join(root, 'TUTORIAL.md'), 'utf8');

let failures = 0, excerpts = 0;
const escape = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const pattern = /\*\*Lines (\d+)–(\d+)[^\n]*\*\*\n\n```\w*\n([\s\S]*?)\n```/g;
for (const [, from, to, code] of tutorial.matchAll(pattern)) {
  excerpts++;
  const actual = lines.slice(from - 1, to).join('\n');
  const expected = new RegExp('^' + code.split('\n').map(line =>
    line === '…' ? '(?:[^\\n]*\\n)*?[^\\n]*' : line.split('…').map(escape).join('[^\\n]*')).join('\\n') + '$');
  const ok = expected.test(actual);
  console.log((ok ? 'ok   ' : 'FAIL ') + `lines ${from}–${to}`);
  if (!ok) failures++;
}
if (excerpts < 15) { console.log(`FAIL only ${excerpts} excerpts found`); failures++; }
process.exitCode = failures ? 1 : 0;
