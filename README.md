# World Clock

A minimal world clock in one HTML file. Pick cities from a list of 1,330, set a date and time in one of them, and every other city follows. It opens on the current time in Beijing, Wellington and Chicago.

Live: https://wzhang40.github.io/world-clock/

- **One file, no dependencies.** Plain HTML, CSS and JavaScript, using the browser's built-in time-zone data. It uses nothing that iOS Lockdown Mode turns off.
- **Safe by design.** A Content Security Policy lets only the page's own script and styles run, matched by SHA-256 fingerprint. The page loads nothing from other sites, sends nothing anywhere, and never turns text into HTML.
- **Your list stays on your device**, in the browser's local storage.

## How it works

[TUTORIAL.md](TUTORIAL.md) explains the design, the safety model, how a time set in one city is converted for the others, and every line of `index.html`.

## What's here

| Path | What it is |
| --- | --- |
| `index.html` | The whole app |
| `TUTORIAL.md` | Design and line-by-line explanation |
| `tests/` | Checks for the time conversion, the safety rules and city list, and the tutorial's code excerpts |
| `tools/` | Scripts that build and check the city list ([how to use them](tools/README.md)) |
| `SECURITY.md` | The safety model in brief, and how to report a problem |
| `first-version/` | The first, fuller design (offline app with a day strip), archived. Live at [/first-version/](https://wzhang40.github.io/world-clock/first-version/) |
| `DECISIONS.md` | Each major design decision, with the options and trade-offs |
| `LESSONS.md` | What building this taught |
| `CLAUDE.md` | Working notes for Claude: what must stay true, and what to run |
| `.nojekyll` | Tells GitHub Pages to serve the files exactly as they are |

## Editing

The city list at the end of `index.html` is plain data, one `City|Country|Time/Zone` per line, and can be edited freely.

If you change the script or the styles, update their fingerprints in line 5, or the browser will block them. This prints both:

```bash
python3 -c "import re,hashlib,base64;h=open('index.html',encoding='utf-8').read();[print(t+':','sha256-'+base64.b64encode(hashlib.sha256(re.search('<'+t+'>(.*?)</'+t+'>',h,re.S).group(1).encode()).digest()).decode()) for t in ('script','style')]"
```

Then run the checks with Node.js 18 or later:

```bash
node --test
```

## How it's made

It follows the principles in [wzhang40/workbench](https://github.com/wzhang40/workbench/blob/main/PRINCIPLES.md): safety first, the core function and nothing more, simple enough to check, and portable.

## Licence and data

The code is released under the [MIT Licence](LICENSE).

The city list is adapted from [GeoNames](https://www.geonames.org/) (CC BY 4.0) and [Natural Earth](https://www.naturalearthdata.com/) (public domain). Time-zone rules come from the browser.
