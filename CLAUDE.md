# Notes for Claude

This project follows https://github.com/wzhang40/workbench/blob/main/PRINCIPLES.md (the `safe-dev-principles` skill). In order of priority: safety, the core function, simplicity, portability. MIT licence. Discuss proposed directions briefly before building, and record decisions in DECISIONS.md and lessons in LESSONS.md.

## This project

- **What it is:** a minimal world clock in one file, `index.html`. Pick cities from a built-in list of 1,330, set a date and time in one, and the others follow. Live at https://wzhang40.github.io/world-clock/
- **Files:**
  - `index.html`: the app and its city list
  - `TUTORIAL.md`: every line explained
  - `tests/`: time conversion, safety rules and city list, and the tutorial's excerpts
  - `tools/`: rebuilds and checks the city list (see `tools/README.md`)
  - `first-version/`: archived, still live, not maintained
- **Before every commit:** `node --test` passes. After editing the script or style block, update the fingerprints in line 5 (see the README). After any edit to `index.html`, update the line numbers and excerpts in TUTORIAL.md; `tests/tutorial.test.js` catches mismatches.
- **Must stay true:**
  - City lines are `City|Country|Time/Zone`.
  - The GeoNames credit stays on the page.
  - Saved and typed names are checked against the list and the browser's zones.
  - The page loads nothing from other sites and sends nothing.
  - It uses nothing iPhone Lockdown Mode turns off.
