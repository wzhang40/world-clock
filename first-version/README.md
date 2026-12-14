# World Clock: first version (archived)

This is the first, fuller design of the World Clock, kept for reference. It isn't maintained. The current app is the single-file version in the [repository root](../README.md).

Live: https://wzhang40.github.io/world-clock/first-version/

It runs separately from the current app. Its offline copy and saved city list are its own, so the two don't affect each other.

## What it has that the current version doesn't

- Works offline: a service worker keeps a copy after the first visit, and it can be added to a phone's home screen with its own icon.
- A day strip under each city, running from midnight to midnight, so the stacked rows show who is in daytime at a glance.
- Large time digits with seconds, and a "Next day" or "Previous day" badge.
- 230 hand-picked cities with ranked search, plus every IANA time zone the browser knows.
- Reorder cities with **Edit list**, and undo a removal for a few seconds.
- Tap any city's time to set a date and time there, with ±1 hour and ±1 day buttons. It explains daylight-saving gaps and repeats when you hit one.
- A 12-hour or 24-hour switch.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The app |
| `sw.js` | Service worker that keeps the offline copy |
| `manifest.webmanifest`, `*.png` | Home-screen name and icons |
| `update-csp.py` | Updates the security fingerprints after an edit |

## Security

- A strict Content-Security-Policy is set in a `<meta>` tag. It allows only the page's own inline script and style, matched by SHA-256 hash. Nothing can load from other sites, and the page has no frames or plugins.
- Trusted Types are required in browsers that support them, so script URLs can't be injected.
- All text is written with `textContent`. The app never builds HTML from data, and never uses `eval`.
- The saved city list in `localStorage` is validated on load. Unknown fields, bad time zones, control characters and oversized data are dropped.
- The service worker handles only this app's own files, and its cache name includes the site path, so other projects on the same `github.io` address are not affected.
- The page sends no referrer and makes no network requests after it loads, apart from refreshing its own files.

## Editing

If you change the `<script>` or `<style>` in `index.html`, update the fingerprints or the browser will block the page:

```bash
python3 update-csp.py
```

If you add or rename files that should work offline, list them in `FILES` in `sw.js` and change `VERSION`.

## Testing

It passed 44 browser checks in Chromium, run from this folder's web address, including offline use and the security rules. It wasn't tested in Safari. It uses nothing that iOS Lockdown Mode turns off; WebKit re-enabled service workers in Lockdown Mode after briefly disabling them.
