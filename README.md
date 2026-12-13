# World Clock

A minimal world clock in one HTML file. Pick cities from a list of 1,330, set a date and time in one of them, and every other city follows. It opens on the current time in Beijing, Wellington and Chicago.

Live: https://wzhang40.github.io/world-clock/

- **One file, no dependencies.** Plain HTML, CSS and JavaScript, using the browser's built-in time-zone data. It works in iOS Lockdown Mode.
- **Safe by design.** A Content Security Policy lets only the page's own script and styles run, matched by SHA-256 fingerprint. The page loads nothing from other sites, sends nothing anywhere, and never turns text into HTML.
- **Your list stays on your device**, in the browser's local storage.

## Editing

The city list at the end of `index.html` is plain data, one `City|Country|Time/Zone` per line, and can be edited freely.

If you change the script or the styles, update their fingerprints in line 5, or the browser will block them. This prints both:

```bash
python3 -c "import re,hashlib,base64;h=open('index.html',encoding='utf-8').read();[print(t+':','sha256-'+base64.b64encode(hashlib.sha256(re.search('<'+t+'>(.*?)</'+t+'>',h,re.S).group(1).encode()).digest()).decode()) for t in ('script','style')]"
```

## Data

City list adapted from [GeoNames](https://www.geonames.org/) (CC BY 4.0) and [Natural Earth](https://www.naturalearthdata.com/) (public domain). Time-zone rules come from the browser.
