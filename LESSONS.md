# Lessons

What building this taught, collected on 14 December 2026 from the documents and the development chat. Lessons marked **(general)** are also in https://github.com/wzhang40/workbench/blob/main/LESSONS.md.

- **(general) Measure what a constraint costs before dropping it.** Lockdown Mode support cost no code at all. Offline support (service worker, manifest, icons, caching) was most of the code.
- **(general) Keep the fuller earlier version** when simplifying. `first-version/` still runs, and the comparison table in TUTORIAL.md shows exactly what was traded away.
- **(general) Don't claim what hasn't been tested.** An early README said the app "works in iOS Lockdown Mode" before it had been tried on a device. It was reworded to what was actually known: the app uses nothing Lockdown Mode turns off.
- **(general) Test time code with both edge cases and random round trips.** The conversion passed 11 daylight-saving edge cases (gaps and repeated hours) and 30,000 random round trips.
- **(general) Saved data is untrusted input.** A tampered or damaged saved list is filtered or reset, not trusted.
- **Generated data is easier to trust than hand-picked data.** Written rules, public sources and a file of every hand-made fix make the city list auditable and rebuildable.
- **Browsers know some zones by old names,** such as Asia/Calcutta for Kolkata. The list and the search had to allow for that.
- **(general) Tie the tutorial to the code with a test.** `tests/tutorial.test.js` fails if any excerpt in TUTORIAL.md no longer matches the lines of `index.html` it names.
