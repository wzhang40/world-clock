// Checks index.html's safety rules and city list without a browser.
// Run from the repository folder: node --test
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

let failures = 0;
const check = (name, ok, got) => { console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : '  ' + got)); if (!ok) failures++; };
const block = tag => html.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`))[1];
const fingerprint = text => 'sha256-' + crypto.createHash('sha256').update(text.replace(/\r\n?/g, '\n'), 'utf8').digest('base64');
const csp = html.match(/http-equiv="Content-Security-Policy" content="([^"]*)"/)[1];
const script = block('script');

check('the script fingerprint in line 5 matches the script', csp.includes(`script-src '${fingerprint(script)}'`), fingerprint(script));
check('the style fingerprint in line 5 matches the styles', csp.includes(`style-src '${fingerprint(block('style'))}'`), fingerprint(block('style')));
for (const rule of ["default-src 'none'", "form-action 'none'", "base-uri 'none'", "require-trusted-types-for 'script'"]) {
  check(`the policy includes ${rule}`, csp.includes(rule), csp);
}
check("the policy never allows 'unsafe-inline' or 'unsafe-eval'", !/unsafe-/.test(csp), csp);
for (const risky of ['innerHTML', 'outerHTML', 'insertAdjacentHTML', 'document.write', 'eval(', 'new Function', 'fetch(', 'XMLHttpRequest']) {
  check(`the script doesn't use ${risky}`, !script.includes(risky), risky);
}
check('the page loads nothing from other sites', !/(src|href)="(https?:)?\/\//.test(html), 'found an external src or href');

const data = html.match(/<script type="text\/plain" id="city-data">\n([\s\S]*?)<\/script>/)[1].trim().split('\n');
const malformed = data.filter(line => line.includes('<') || line.split('|').length !== 3 || line.split('|').some(part => !part.trim()));
check(`all ${data.length} city lines have a name, a country and a zone`, malformed.length === 0, malformed.slice(0, 3));
const badZones = data.filter(line => { try { new Intl.DateTimeFormat('en-US', { timeZone: line.split('|')[2] }); return false; } catch { return true; } });
check('every zone is known to the time-zone database', badZones.length === 0, badZones.slice(0, 3));
const labels = data.map(line => line.split('|').slice(0, 2).join(', '));
const repeated = labels.filter((label, i) => labels.indexOf(label) !== i);
check('no city appears twice', repeated.length === 0, repeated);
for (const label of ['Beijing, China', 'Wellington, New Zealand', 'Chicago, United States', 'London, United Kingdom']) {
  check(`${label} is in the list`, labels.includes(label), label);
}
process.exitCode = failures ? 1 : 0;
