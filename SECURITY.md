# Security

The World Clock is built to leave attackers nothing to work with:

- A Content Security Policy lets only the page's own script and styles run, matched by SHA-256 fingerprint, and blocks every request to other sites.
- All text reaches the page as plain text. The code never builds HTML from data.
- City names and time zones, whether typed or saved, are checked against the built-in list and the browser's time-zone database before use.
- Nothing is sent anywhere. Your city list stays in your browser's storage.

[TUTORIAL.md](TUTORIAL.md#how-it-stays-safe) explains each protection and the lines that provide it. `node --test` checks the fingerprints and the safety rules.

## Reporting a problem

Please report security problems privately. On GitHub, open this repository's **Security** tab and choose **Report a vulnerability**. If that option isn't there, open an issue asking for a private contact, and leave out the details of the problem.

Only the current `index.html` at the repository root is maintained. The archived `first-version/` follows the same safety model but isn't updated.
