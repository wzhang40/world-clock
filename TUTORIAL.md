# World Clock: a minimal, safe single-file tutorial

How the World Clock works, with every line of [`index.html`](index.html) explained. The app runs at https://wzhang40.github.io/world-clock/.

## What the app does and what was left out

The World Clock is one HTML file with seven lines of styling, no pictures and no other files. It shows your cities in a table and opens on the current date and time in Beijing, Wellington and Chicago. You add and remove cities from a built-in list of 1,330, and setting a date and time in one city moves every other city with it.

Each row shows the city, then its time and zone above its date, then a × to remove it. For example, Tokyo reads `6:22 PM GMT+9` over `Sun, Dec 13`. The dates show when a city is already on the next day, and the zone abbreviation or GMT offset shows how far it is from UTC.

The table compares it with the first design, a 10-file app that also worked offline, which this version replaced. That version is kept in [`first-version/`](first-version/README.md) and still runs at https://wzhang40.github.io/world-clock/first-version/.

| Part | First version | Minimal version |
| --- | --- | --- |
| Files | 10 (page, service worker, manifest, 3 icons, scripts, notes) | 1 (`index.html`): about 150 lines of code and a 1,330-line city list |
| Styling | Custom light and dark themes | 7 lines: system font, a table with row lines, finger-sized buttons. Dark mode follows the device |
| Cities | 230 hand-picked cities with ranked search | 1,330 generated: every urban area of 1 million or more, plus every country's 4 largest towns, its capital and a town for each of its time zones. A time-zone name such as `Europe/Paris` also works |
| Display | Big digits, seconds, day bar, "Next day" badge | A table, to the minute. The year appears in the status line when you set a time |
| Editing the list | Add, remove, reorder, undo | Add and remove |
| Setting a time | Inline editor with step buttons and notes | One city menu, one date-and-time field, Set and Now buttons |
| Offline | Service worker keeps a copy | None. An open tab keeps working, and a downloaded copy of the file works offline |
| 12- or 24-hour | Toggle | Follows the device's language settings |

Dropping iOS Lockdown Mode support doesn't make the app simpler, because it never added code. Lockdown Mode turns off JIT compilation, WebAssembly, WebGL and web fonts. Neither version uses any of them, and the styling uses only the system font, so the minimal version still runs in Lockdown Mode.

Dropping offline support is what removes most of the code. Without the service worker there's no manifest, no icons and no caching to explain. The page makes no network requests after it loads, so an open tab keeps working without a connection. What's lost is reopening the website with no connection.

## Where the city list comes from

The city list is generated, not typed. It covers 502 of the world's 505 urban areas of 1 million or more people, and the other three were checked by hand. The list stores only each city's time-zone name. The browser supplies the rules (offsets, daylight saving), so the list goes stale only when a zone is split or a city is renamed.

Three public sources feed it:

- **GeoNames** gives each town's country, population and time zone. The snapshot used is GeoNames' `cities1000` file from March 2020, licensed CC BY 4.0, which is why the page carries a credit line.
- **Natural Earth** gives the population of each urban area, which counts a whole metro rather than one municipality. It's public domain. It decides which cities count as 1 million or more and supplies their English names, such as Cologne and Geneva.
- **The IANA time-zone database** (version 2026f) lists which zones each country has, in its `zone.tab` file, and which zone names are old aliases.

The generator applies five rules:

1. Take every populated place in GeoNames, except neighbourhoods and abandoned or historical places.
2. Treat a town as part of a larger one if it's within 20 km of a city of 1 million or more, or within 5 km of a smaller town. This drops Brooklyn and Kowloon as separate entries. Capitals are always kept.
3. For each country, take its 4 largest towns, its capital, and the largest town in each of its time zones. Where GeoNames has no town in a zone, as at the Antarctic research stations, use the zone's own name.
4. Add every Natural Earth urban area of 1 million or more, matched to its GeoNames town by name to take that town's time zone. This adds 264 cities, such as San Francisco, Frankfurt, Giza and Kawasaki.
5. Write each town as `City|Country|Zone`, largest first. A name shared by two cities then finds the bigger one, so `Tripoli` finds Libya's capital rather than Lebanon's city.

Checking every chosen town found these problems, handled by hand:

| Problem | Towns | Fix |
| --- | --- | --- |
| Zone changed after the 2020 snapshot | Ciudad Juárez (moved to America/Ciudad\_Juarez in 2022) | Corrected. Without this it would show the wrong time by an hour |
| Zone disagrees with time-zone boundary maps | Zhongshan, Maoming, Zhanjiang (GeoNames files several western Guangdong towns under Ürümqi time), Comodoro Rivadavia, Itamaracá, Hanoi, Haiphong | Corrected to the zone the maps show |
| Zone disagrees, kept on purpose | Nicosia | Kept as Asia/Nicosia, the zone named after it. The maps put its point in the north, and the two zones differed only in 2016–2017 |
| Population error | Budta and Malingao (Philippines), Camayenne (Guinea); Amaravati (India), a planned capital with a projected population | The first three removed; Amaravati replaced by Vijayawada, the city beside it |
| Same city listed twice | Chattogram (already listed as Chittagong); a second Vila Velha that Natural Earth places 2,700 km away | Skipped |
| Two cities with one name | Suzhou in Jiangsu and Suzhou in Anhui | The second labelled “Suzhou (Anhui)” |
| Old, misspelled or non-English names | Nur-Sultan, Allahabad, Port Elizabeth, Aurangabad; Shenyeng, Ft. Worth, Xian; Köln, Genève, Sevilla, Fès, Panamá, New York City | Astana, Prayagraj, Gqeberha, Chhatrapati Sambhajinagar; Shenyang, Fort Worth, Xi'an; Cologne, Geneva, Seville, Fez, Panama City, New York |

The result: 1,330 cities in 248 countries and territories. All 418 IANA zones are covered, 27 of them by the zone's own name. 37 small territories, such as Vatican City, Monaco and Gibraltar, have fewer than 4 entries because GeoNames lists fewer towns there. The list is 46 KB, which the page loads in an instant.

The scripts that build and check the list, and every correction with its reason, are in [`tools/`](tools/README.md).

## How it stays safe

The page loads nothing from other sites, sends nothing anywhere, and never turns text into HTML. A browser rule called a Content Security Policy (CSP) enforces this, so a later mistake in an edit is still blocked. No code can promise zero risk, but this design leaves the common web attacks nothing to work with.

| Risk | What stops it | Lines |
| --- | --- | --- |
| Someone else's script running on the page (cross-site scripting) | The CSP lets only one script run: the one whose SHA-256 fingerprint matches. Any other or edited script is refused | 5 |
| Injected or altered styles | The same rule for styles: only the one `<style>` block with the matching fingerprint applies | 5 |
| Text being treated as HTML | All text goes in through `textContent`, `append()` and `new Option()`, which always treat it as plain text. The code never uses `innerHTML` | 110–134, 142–147, 172, 187 |
| Loading files from elsewhere (trackers, fonts, a hacked library) | `default-src 'none'` blocks every request for scripts, styles, images, fonts, frames and data | 5 |
| Form data ending up in a web address | Both forms cancel their normal submit. `form-action 'none'` blocks it as well, even if the script stopped working | 5, 152, 168 |
| A wrong or hostile line in the city list | The list is marked as plain data, so it never runs. Its text is shown only as text, and each zone is checked by the browser before use | 60–66, 194 |
| Bad saved data | Other projects on the same `github.io` address share this page's storage. On load, only names found in the city list or real time zones are kept, at most 100 | 79–85 |
| Bad typed input | Names are matched against the city list or the browser's time zones; anything else is rejected | 68–73, 155–159 |
| A future edit that adds `innerHTML` | Trusted Types make such calls fail in Chrome and Edge | 5 |

Two limits remain. Anyone who can push to the repository can change the page, so protect that GitHub account with two-factor sign-in. GitHub Pages can't send security headers, so the page can't stop other sites from framing it. It has no sign-in or payments, so framing gains an attacker nothing.

## How the file is organized

`index.html` is 1,527 lines in four parts: the styles in lines 9–17, the page in lines 19–40, the script in lines 42–192 and the city list in lines 194–1525. The script keeps four pieces of state:

- `cities`: the built-in city list, read once at start.
- `places`: the cities on your clock.
- `fixed`: empty while the clocks run live, or the moment you set.
- `rows`: each place's zone paired with the time and date text it updates.

| When this happens | What runs | Lines |
| --- | --- | --- |
| The page finishes loading | Read the city list, fill the suggestions, read the saved list or use the defaults (Beijing, Wellington, Chicago), draw, start a 1-second timer | 182–191 |
| Every second | `show()` rewrites each city's time and date | 139–149 |
| You press Add | `findPlace()` checks the name, then `save()` and `build()` | 151–165 |
| You press × | The place is filtered out, then `save()` and `build()` | 125–129 |
| You press Set | `toInstant()` finds the moment, the status line names it, then `show()` | 167–174 |
| You press Now | `fixed` is cleared, then `show()` | 176–180 |

## Line by line: the page, its styles and the city list

The HTML sets the safety rules and a few styles, then lays out a table, a status line, two forms and a credit line. The city list sits at the end. Blank lines (26, 32, 39, 41, 193) only separate parts.

**Lines 1–8: settings**

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-…'; style-src 'sha256-…'; form-action 'none'; base-uri 'none'; require-trusted-types-for 'script'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>World Clock</title>
```

- **1** Tells the browser this is a modern HTML page.
- **2** Starts the page and says it's in English, for screen readers.
- **3** Starts the settings part, which isn't shown on screen.
- **4** Reads the file as UTF-8 text. It comes first so every later character, including accented city names, is read correctly.
- **5** The safety rules (Content Security Policy). GitHub Pages can't send security headers, so they go in a `<meta>` tag. Each rule, in order:
  - `default-src 'none'` blocks every load by default: scripts, styles, images, fonts, frames, connections.
  - `script-src 'sha256-…'` lets exactly one script run, the one whose SHA-256 fingerprint matches. Change a single character of the script and it stops running until you update the fingerprint (see “Publish and edit safely”).
  - `style-src 'sha256-…'` does the same for the one `<style>` block.
  - `form-action 'none'` stops forms from sending data anywhere.
  - `base-uri 'none'` stops an injected `<base>` tag from redirecting the page's links.
  - `require-trusted-types-for 'script'` makes risky HTML-writing calls such as `innerHTML` fail in Chrome and Edge. The code doesn't use them; this guards future edits.
- **6** Makes phones show the page at its real size instead of a zoomed-out desktop width.
- **7** Lets the browser use dark colors when the device is in dark mode, so the styles need no colors of their own.
- **8** The name shown on the browser tab and in bookmarks.

**Lines 9–18: styles**

```html
<style>
body { font-family: system-ui, sans-serif; }
table { border-collapse: collapse; }
th, td { padding: 0.4em 0.3em; text-align: left; vertical-align: top; }
tbody tr { border-top: 1px solid GrayText; }
td:first-child { overflow-wrap: anywhere; }
td:nth-child(2) { white-space: nowrap; font-variant-numeric: tabular-nums; }
button { font: inherit; min-width: 2.75em; min-height: 2.75em; }
</style>
</head>
```

- **9** Starts the styles. Its contents are what the style fingerprint in line 5 covers.
- **10** Uses the device's own font. Nothing is downloaded, which also suits Lockdown Mode.
- **11** Lets the row lines run unbroken across the table.
- **12** Gives cells a little space, left-aligns them, and lines up the top of every cell in a row.
- **13** Draws a thin line above each city's row. `GrayText` is a system color that suits light and dark mode.
- **14** Lets a long city name break anywhere rather than push the table wider than a phone screen.
- **15** Keeps each time and date on one line, and gives digits equal widths so times line up down the column.
- **16** Gives buttons the page's font and a size of about 44 pixels, easy to tap with a finger.
- **17–18** End the styles and the settings part.

**Lines 19–25: what you see**

```html
<body>
<h1>World Clock</h1>
<table>
  <thead><tr><th>City</th><th>Time and date</th><td></td></tr></thead>
  <tbody id="list"></tbody>
</table>
<p id="msg" role="status">Showing the current time.</p>
```

- **19** Starts the visible page.
- **20** The page heading.
- **21** Starts the table.
- **22** The header row. Screen readers use these headers to say which column a cell is in. The empty last cell sits above the × buttons.
- **23** The table body, empty until the script fills it with one row per city. `id="list"` is the name the script uses to find it.
- **24** Ends the table.
- **25** The status line. `role="status"` makes screen readers announce it when it changes.

**Lines 27–31: adding a city**

```html
<form id="addForm">
  <label>Add a city <input name="city" list="cities" maxlength="80" required></label>
  <button>Add</button>
</form>
<datalist id="cities"></datalist>
```

- **27** A form. Forms give you Enter-to-submit and built-in input checks without extra code.
- **28** The text box, wrapped in its label so tapping the words focuses the box and screen readers read them. `name="city"` is how the script finds it. `list="cities"` attaches the suggestions, which narrow as you type. `maxlength="80"` caps the length, and `required` blocks an empty submit.
- **29** A button inside a form submits that form.
- **30** Ends the form.
- **31** The suggestion list, filled by line 187 with all 1,330 cities.

**Lines 33–40: setting a time, and the credit**

```html
<form id="setForm">
  <label>Set the time in <select name="zone" required></select></label>
  <label>to <input name="when" type="datetime-local" min="1900-01-01T00:00" max="2199-12-31T23:59" required></label>
  <button>Set</button>
  <button type="button" id="now">Now</button>
</form>

<p>City list adapted from GeoNames (geonames.org), CC BY 4.0.</p>
```

- **33** The second form.
- **34** A menu of the cities on your clock, filled by the script. `required` blocks Set when the list is empty.
- **35** A date-and-time picker with no time zone attached, which is exactly a reading on a city's clock. `min` and `max` keep years between 1900 and 2199. The browser won't submit an incomplete or out-of-range value, so the script always receives a full date and time.
- **36** Set submits the form.
- **37** `type="button"` stops Now from submitting the form. The script gives it its own action.
- **38** Ends the form.
- **40** The credit the GeoNames licence requires. It's plain text, not a link, so the page still loads nothing from elsewhere. Natural Earth is public domain and needs no credit.

**Lines 194–1527: the city list, and the end of the page**

```html
<script type="text/plain" id="city-data">
Tokyo|Japan|Asia/Tokyo
Shanghai|China|Asia/Shanghai
…
Adak|United States|America/Adak
</script>
</body>
</html>
```

- **194** Opens a data block. `type="text/plain"` tells the browser this is text, not code, so it never runs and the fingerprint in line 5 doesn't cover it. You can edit the list without updating the fingerprint.
- **195–1524** One city per line: name, country and IANA time zone, separated by `|`, largest first. Never put a `<` in a line, because `</script>` would end the block early.
- **1525** Ends the data block.
- **1526–1527** End the visible page and the document.

## Line by line: the script (lines 42–192)

The script is plain JavaScript with no libraries. All time-zone knowledge comes from the browser's built-in `Intl` feature, which every modern browser has and Lockdown Mode leaves on. Blank lines only separate parts.

**Lines 42–54: setup**

```javascript
<script>
'use strict';

const KEY = 'world-clock-places';
const list = document.getElementById('list');
const msg = document.getElementById('msg');
const addForm = document.getElementById('addForm');
const setForm = document.getElementById('setForm');

let cities = [];
let places = [];
let fixed = null;
let rows = [];
```

- **42** Starts the script. Everything from here to line 192 is what the script fingerprint in line 5 covers.
- **43** Strict mode turns some silent mistakes, such as a misspelled variable, into visible errors.
- **45** The name your list is saved under. A specific name avoids clashing with your other projects, which share storage on the same `github.io` address.
- **46–49** Find the table body, the status line and the two forms once, by their `id`.
- **51** `cities` will hold the built-in list, read when the page finishes loading.
- **52** `places` will hold the cities on your clock.
- **53** `fixed` is empty (`null`) while the clocks run live.
- **54** `rows` is filled by `build()`.

**Lines 56–73: matching a name**

```javascript
function plain(text) {
  return String(text).normalize('NFD').replace(/[\u0300-\u036f'\u2019\u02bb.]/g, '').trim().toLowerCase();
}

function canonical(zone) {
  try {
    return new Intl.DateTimeFormat('en-US', { timeZone: zone }).resolvedOptions().timeZone;
  } catch {
    return null;
  }
}

function findPlace(text) {
  const want = plain(text);
  const city = cities.find(c => c.key === want) || cities.find(c => c.key.startsWith(want + ','));
  const zone = canonical(city ? city.zone : want.replace(/ /g, '_'));
  return zone && { label: city ? city.label : zone.replace(/_/g, ' '), zone };
}
```

- **56–58** `plain()` makes text easy to compare. `String()` accepts any value safely. `normalize('NFD')` splits each accented letter into a letter plus an accent mark. The bracketed list then removes the accent marks (`\u0300-\u036f`), apostrophes (`'`, `\u2019`, `\u02bb`) and dots. Finally it trims spaces and lowercases. So `xian` finds `Xi'an`, `sao paulo` finds `São Paulo`, and `st johns` finds `St. John's`.
- **60–66** `canonical()` asks the browser for a clock in a zone. The browser raises an error for anything that isn't a real zone, so this is the check every zone passes. It returns the browser's standard spelling of the name, or `null`.
- **68** `findPlace()` turns typed or saved text into a place (a label and a zone), or `null`.
- **69** Simplifies the text.
- **70** Looks for an exact label (`osaka, japan`), then a city name followed by its country (`osaka` matches `osaka, japan`). The list is largest first, so a shared name finds the bigger city.
- **71** Takes the city's zone, or treats the text as a zone name (`Europe/Paris`), and checks it.
- **72** Returns `null` if the check failed. Otherwise the label is the city's, or the zone name with spaces.

**Lines 75–89: remembering your list**

```javascript
function unique(found) {
  return found.filter((p, i) => p && found.findIndex(q => q && q.label === p.label) === i);
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(saved)) return unique(saved.slice(0, 100).map(findPlace));
  } catch {}
  return null;
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(places.map(p => p.label))); } catch {}
}
```

- **75–77** `unique()` drops empty results and keeps only the first of any repeated label.
- **79–80** `try` catches the two things that can go wrong: storage switched off (some private modes) and damaged saved text.
- **81** Reads the saved text and converts it from JSON. With nothing saved, this gives `null`.
- **82** Accepts only a list. It keeps at most 100 entries and runs each through `findPlace()`, so only known cities and real zones survive. HTML, numbers and junk are dropped.
- **83** Ignores errors.
- **84** `null` tells line 188 to use the defaults.
- **87–89** Saves only the labels, such as `Osaka, Japan`. Their zones are looked up and checked again on the next load.

**Lines 91–99: a zone's offset from UTC**

```javascript
function offset(zone, t) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: 'numeric', second: 'numeric'
  }).formatToParts(t);
  const p = {};
  for (const { type, value } of parts) p[type] = Number(value);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(t / 1000) * 1000;
}
```

- **91** Returns how far the zone's clock is ahead of UTC at moment `t`, in milliseconds. Tokyo gives 32,400,000 (9 hours).
- **92–95** Reads the zone's clock at `t` as labelled numbers. `en-US` gives plain digits, and `hourCycle: 'h23'` makes midnight 0 rather than 12 or 24.
- **96–97** Collects the numbers by label: year, month, day and so on. Separators such as `/` become unused entries.
- **98** `Date.UTC` turns that clock reading into milliseconds as if it were UTC. Subtracting the real moment (rounded down to whole seconds, as the reading has none) leaves the offset. Months count from 0 in JavaScript, hence `p.month - 1`.

**Lines 101–108: from a city's clock reading to a moment**

```javascript
function toInstant(zone, wall) {
  const asUTC = Date.parse(wall.slice(0, 16) + ':00Z');
  const a = asUTC - offset(zone, asUTC - 864e5);
  const b = asUTC - offset(zone, asUTC + 864e5);
  const shows = t => offset(zone, t) === asUTC - t;
  if (shows(a) && shows(b)) return Math.min(a, b);
  return shows(b) ? b : a;
}
```

- **101** Turns a reading like `2026-12-25T09:00` in a zone into the moment it happens. “How setting a time works” explains why this is correct.
- **102** Keeps the first 16 characters (date, hours, minutes) and adds `:00Z`, which means “in UTC”. `asUTC` is the moment a UTC clock shows that reading.
- **103** First guess: use the zone's offset from one day earlier (`864e5` ms is 24 hours).
- **104** Second guess: use the offset from one day later.
- **105** `shows(t)` is true when the zone's clock really reads `wall` at moment `t`.
- **106** Both guesses right: the reading happens twice, so take the earlier. On ordinary days `a` and `b` are equal and this returns it.
- **107** Only `b` right: use `b`. Otherwise use `a`, which is either right or the moment just after a skipped hour.

**Lines 110–137: drawing the table**

```javascript
function cell(...content) {
  const td = document.createElement('td');
  td.append(...content);
  return td;
}

function build() {
  list.textContent = '';
  setForm.elements.zone.textContent = '';
  rows = places.map(place => {
    const time = document.createElement('span');
    const date = document.createElement('span');
    const remove = document.createElement('button');
    remove.textContent = '\u00d7';
    remove.setAttribute('aria-label', 'Remove ' + place.label);
    remove.addEventListener('click', () => {
      places = places.filter(p => p !== place);
      save();
      build();
    });
    const row = document.createElement('tr');
    row.append(cell(place.label), cell(time, document.createElement('br'), date), cell(remove));
    list.append(row);
    setForm.elements.zone.append(new Option(place.label, place.zone));
    return { zone: place.zone, time, date };
  });
  show();
}
```

- **110–114** `cell()` makes a table cell holding whatever it's given. `append()` always treats text as text, never as HTML, so no name can inject markup.
- **116** `build()` redraws the table and the Set menu. It runs only when the list changes, not every second, so buttons don't vanish under your finger.
- **117–118** Empties the table body and the menu.
- **119** Builds one row per place. `map` collects what each returns into `rows`.
- **120–121** Two empty pieces of text that `show()` fills with the time and the date.
- **122–123** The remove button, showing `×` (written as its code, `\u00d7`, so the script stays plain ASCII).
- **124** What screen readers say instead of “×”: for example “Remove Osaka, Japan”.
- **125–129** Pressing it makes a new list without this place, saves it and redraws.
- **130–131** A row with three cells: the city, then the time above the date (a line break between them), then the button.
- **132** Puts the row in the table.
- **133** Adds the place to the Set menu: the label is shown and the zone is the value. `new Option()` is also plain text.
- **134** Hands the zone and its two pieces of text to `rows`.
- **135** Ends the loop.
- **136** Fills in the times at once instead of waiting up to a second.
- **137** Ends the function.

**Lines 139–149: showing the times**

```javascript
function show() {
  const t = fixed ?? Date.now();
  for (const { zone, time, date } of rows) {
    time.textContent = new Intl.DateTimeFormat(undefined, {
      timeZone: zone, hour: 'numeric', minute: '2-digit', timeZoneName: 'short'
    }).format(t);
    date.textContent = new Intl.DateTimeFormat(undefined, {
      timeZone: zone, weekday: 'short', month: 'short', day: 'numeric'
    }).format(t);
  }
}
```

- **140** The moment to show: the one you set, or now if `fixed` is empty.
- **141** For every row.
- **142–144** The time in the row's zone, in the device's language (`undefined` means “the device's default”), with the zone's abbreviation or GMT offset: `6:22 PM GMT+9`.
- **145–147** The date in that zone, without the year to keep rows short: `Sun, Dec 13`.
- **148–149** End the loop and the function.

**Lines 151–165: Add**

```javascript
addForm.addEventListener('submit', event => {
  event.preventDefault();
  const input = addForm.elements.city;
  const place = findPlace(input.value);
  if (!place) {
    input.setCustomValidity('Unknown city. Pick one from the list, or type a time zone such as Europe/Paris.');
    input.reportValidity();
    return;
  }
  if (!places.some(p => p.label === place.label)) places.push(place);
  save();
  build();
  addForm.reset();
});
addForm.elements.city.addEventListener('input', event => event.target.setCustomValidity(''));
```

- **151** Runs when you press Add or Enter.
- **152** Cancels the normal form submit, so the page doesn't reload.
- **153–154** Takes the typed text and looks it up.
- **155–158** Not found: attaches a message to the box, shows it the way the browser shows its own form errors, and stops.
- **159** Ends that branch.
- **160** Adds the place unless a place with the same label is already there.
- **161–162** Saves and redraws.
- **163** Clears the box.
- **164** Ends the handler.
- **165** Typing again clears the message. Until then the browser keeps blocking the form.

**Lines 167–180: Set and Now**

```javascript
setForm.addEventListener('submit', event => {
  event.preventDefault();
  const { zone, when } = setForm.elements;
  fixed = toInstant(zone.value, when.value);
  const shown = new Intl.DateTimeFormat(undefined, { timeZone: zone.value, dateStyle: 'full', timeStyle: 'short' }).format(fixed);
  msg.textContent = 'Showing ' + shown + ' in ' + zone.selectedOptions[0].text + '. Press Now for the current time.';
  show();
});

document.getElementById('now').addEventListener('click', () => {
  fixed = null;
  msg.textContent = 'Showing the current time.';
  show();
});
```

- **167–168** Runs when you press Set, and cancels the normal submit.
- **169** Takes the city menu (its value is the zone) and the date and time.
- **170** Finds the moment that reading happens in that zone and holds every clock there.
- **171** Writes that moment in full, year included, in the chosen city's zone: `Friday, December 25, 2026 at 9:00 AM`.
- **172** Says what's on screen, with the city's name, as plain text.
- **173** Redraws the times.
- **174** Ends the handler.
- **176–180** Now clears the held moment, restores the message and redraws, so the clocks run live again.

**Lines 182–192: start**

```javascript
document.addEventListener('DOMContentLoaded', () => {
  cities = document.getElementById('city-data').textContent.trim().split(/\r?\n/).map(line => {
    const [city, country, zone] = line.split('|');
    return { label: city + ', ' + country, key: plain(city + ', ' + country), zone };
  }).filter(c => c.zone);
  for (const c of cities) document.getElementById('cities').append(new Option(c.label));
  places = load() ?? unique(['Beijing, China', 'Wellington, New Zealand', 'Chicago, United States'].map(findPlace));
  build();
  setInterval(show, 1000);
});
</script>
```

- **182** Waits until the whole page has been read. The city list comes after the script, so it isn't there when the script first runs.
- **183** Reads the list's text and splits it into lines. `\r?\n` also handles files saved with Windows line endings.
- **184** Splits each line at `|` into city, country and zone.
- **185** Makes the label (`Osaka, Japan`), its simplified form for matching, and keeps the zone.
- **186** Drops any line without a zone, so a damaged line can't fall back to your own time zone.
- **187** Fills the suggestions with every city, as plain text.
- **188** Your saved list, or the defaults: Beijing, Wellington and Chicago. They go through `findPlace()` like anything typed, so a default whose zone the browser doesn't know is skipped rather than breaking the page. To change the defaults, edit these names; each must match a line in the city list.
- **189** Draws the table for the first time.
- **190** Redraws the times every second. The display shows minutes, so it is never more than a second behind. While a time is set, it redraws the same moment.
- **191** Ends the start-up handler.
- **192** Ends the script.

## How setting a time works

Setting a time asks one question: at what moment does this city's clock show this reading? Usually there is exactly one answer. Around a daylight-saving change there can be none (the hour is skipped) or two (the hour repeats).

`toInstant()` makes two guesses. One uses the city's UTC offset from a day before the reading, the other from a day after. Clocks change at most once in any two days, so one guess uses the offset in force before any change and the other the offset after it. Each guess is then checked against the city's real clock.

| Reading in Chicago (2026) | Guess using the earlier offset | Guess using the later offset | Shown |
| --- | --- | --- | --- |
| Dec 25, 9:00 AM (ordinary day) | UTC−6: 3:00 PM UTC, reads 9:00 ✓ | UTC−6: same moment ✓ | 9:00 AM |
| Mar 8, 2:30 AM (clocks jump from 2:00 to 3:00) | UTC−6: 8:30 AM UTC, reads 3:30 ✗ | UTC−5: 7:30 AM UTC, reads 1:30 ✗ | 3:30 AM, the time just after the skip |
| Nov 1, 1:30 AM (clocks fall back from 2:00 to 1:00) | UTC−5: 6:30 AM UTC, reads 1:30 ✓ | UTC−6: 7:30 AM UTC, reads 1:30 ✓ | The first 1:30 AM |

These are the usual conventions, and the same rules work south of the equator and for half-hour zones such as Lord Howe Island. The app doesn't print a warning when a time is skipped. The list itself shows it, because the city you set reads 3:30 instead of 2:30.

## Publish and edit safely

Publishing takes one file and four steps, with nothing to build or install.

1. Create a repository on GitHub.
2. Choose **Add file → Upload files**, add `index.html`, and commit.
3. Open **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**, then `main` and `/ (root)`, and save.
4. After a minute or two the clock is live at `https://<your-user>.github.io/<repository>/`. Tick **Enforce HTTPS** if it's offered.

To use it without a connection, keep the tab open, or download `index.html` and open the file in a browser on a computer.

**Editing the city list (lines 195–1524)** needs no new fingerprint, because the list is data, not code. To add a city, add a line such as `Austin|United States|America/Chicago`. Put it among cities of similar size, because the order decides which of two same-named cities a search finds. Use an IANA zone name; a city whose zone the browser doesn't know can't be added. Never put a `<` in a line.

**Editing the script (lines 42–192) or the styles (lines 9–17)** means updating its fingerprint in line 5, or the browser will ignore it. Changes elsewhere in the HTML don't need this. Either way works:

- Open the edited page in Chrome or Edge and open the developer console. The error names the new fingerprint (`'sha256-…'`). Copy it into line 5, after `script-src` or `style-src`.
- Or run this in the folder with the file. It prints both fingerprints, taken from the first `<script>` block (the code) and the `<style>` block; paste each after `script-src` and `style-src` in line 5:

```bash
python3 -c "import re,hashlib,base64;h=open('index.html',encoding='utf-8').read();[print(t+':','sha256-'+base64.b64encode(hashlib.sha256(re.search('<'+t+'>(.*?)</'+t+'>',h,re.S).group(1).encode()).digest()).decode()) for t in ('script','style')]"
```

Never fix a blocked script or style by adding `'unsafe-inline'` to line 5. That switches off the main protection.

## What was tested, and known limits

Every test passed. They ran in Chromium on phone-sized screens; Safari wasn't available to test, so check the page on an iPhone once it's published.

| Area | Checks |
| --- | --- |
| Time conversion | 11 fixed cases: an ordinary day, a +5:45 zone (Kathmandu), skipped and repeated hours in Chicago and Sydney, Lord Howe Island's 30-minute change, the day Samoa skipped in 2011, a value with seconds, and the 1900 and 2199 limits. Plus 30,000 random times in 10 zones from 1950 to 2060, each converted to a clock reading and back |
| City list | Every zone is valid in the browser's time-zone database, all 1,330 labels are unique, no line holds a `<`, and every chosen town's zone was compared with time-zone boundary maps for 1970–2030 |
| Using the page | Defaults (Beijing, Wellington, Chicago, the same on Chicago and Indian devices). All 1,330 suggestions. Adding `osaka`, `Sao Paulo`, `new york`, `tripoli` (finds Libya), `Valencia, Spain`, `Europe/Paris`, `cologne`, `geneva`, `san francisco`, `xian`, `kobe` and `st johns`. Unknown and duplicate names, removing, Now. Setting 9:00 AM in Osaka shows 6:00 PM the day before in Chicago and 5:00 PM in Ciudad Juárez, and the status line reads “Friday, December 25, 2026 at 9:00 AM in Osaka, Japan” |
| Layout | No sideways scrolling at 390, 360 and 320 pixels wide, nor on a 1,024-pixel screen |
| Safety | Typed HTML shows as plain text. Tampered and damaged saved data are filtered or reset. No CSP violations. An edited script is refused until its fingerprint is updated, while an added city line works without one |
| Elsewhere | Dark mode, German date format, opening the file directly from disk |

Three of these checks come with the repository and run with `node --test`: the time conversion, the page's safety rules and city list, and the code excerpts in this tutorial (see [`tests/`](tests)). The browser checks were run separately and aren't included.

Known limits:

- A city that isn't on the list needs its zone typed (`America/Chicago`) or a line added to the list.
- “Largest” follows GeoNames' 2020 and Natural Earth's populations, which contain errors, so a few listed towns rank higher than they should.
- Ürümqi follows IANA's Xinjiang time (UTC+6). China's official time there is Beijing time (UTC+8); add Beijing for that.
- Zones were checked against boundary maps from 1970 on. Before 1970, a few towns may follow a neighbouring town's history.
- Times show to the minute. The table leaves out the year; the status line shows it when you set a time. Dates can be set from 1900 to 2199.
- On screens narrower than about 350 pixels, long city names break mid-word.
- Reopening the website with no connection won't work. An open tab or a downloaded copy will.
