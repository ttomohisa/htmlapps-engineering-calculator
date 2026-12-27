# Changelog

## 1.0.9 - 2026-12-28

- Favorites and inputs for different calculators keep changes made in other tabs. Conflicting edits to the same calculator stay in the tab, with a reminder to save a note before reloading.

## 1.0.8 - 2026-12-28

- If the browser cannot save calculator inputs or favorites, a warning stays visible. Retry saves the latest values for just the entries that failed.

## 1.0.7 - 2026-12-26

- Update the accessible names for both search fields and the quick calculator when switching languages.

## Unreleased

- Place the version and app license in the desktop footer. Make version details, source and the license available offline in Help on phones and desktops.
- Add a version-only copy action with a manual fallback when clipboard access is denied.

## 1.0.6

- Keep search open during Japanese text conversion; dismissed search results no longer respond to Enter.
- Copy a public web link from the offline app instead of a local file path.
- Correct the standalone download links and add a checked GitHub Release build on main when the version changes.
- Put formulas and assumptions directly below results. Group sharing and text export in a collapsed section, with filename entry shown only when saving a note.
- Match multiple search terms in any order and prioritize matches in calculation names.
- Add an optional same-calculator comparison with a tab-local baseline, the current result and the difference in one unit.

- Shorten bilingual Help to the basic steps and key cautions, match the app information icon to Large Print Tiler, and let the app name wrap in narrow smartphone headers.

- Remove the header version and the visible hero heading. Put app information and the offline MIT license at the end of Help, align the desktop footer, and hide the mobile local-processing badge.

- Hide the informational footer at the existing 680px smartphone breakpoint; retain mobile navigation.

- Standardize the equivalent English local-processing label without changing application behavior or existing responsive Help layout.

## 1.0.5 - 2026-10-27

- Keep the header version badge visible at narrow widths by truncating only the app title.
- Remove redundant language-switching instructions from Japanese and English Help. Preserve the adjacent state-retention, accessibility, and dialog guidance where present.

## 1.0.4 - 2026-10-11

- Keep the background stationary while native Help or Settings is open.
- Localize the three numeric significant-digit options in English while retaining their values and current selection.
- Keep the Help header and Close button visible while its body scrolls at short heights.
- Preserve existing controls and the local-processing shield; update bilingual guidance and source/generated regression contracts.

## 1.0.3 - 2026-10-09

- Replace the header icon and favicon with the supplied rounded green SVG artwork, preserving the existing responsive icon dimensions.
- Regenerate the standalone downloads and add exact icon-parity checks across source, readable, root-download, and self-extract artifacts.

## 1.0.2 - 2026-10-09

- Add a representative English application screenshot for the app catalog and English README.

## 1.0.1 - 2026-10-07

- Standardize the header language targets to EN / JA with localized target-language tooltips and accessible labels.
- Refresh quick-expression errors when switching language without changing the entered expression.

## 1.0.0

Initial public release.

- Added 80 engineering calculators across mechanical basics, rotation and power, bolts, shafts, beams, gears, springs, bearings, fluids, thermal, electrical, tolerances/fits, and unit conversion.
- Added Japanese/English search, category browsing, favorites, recent history, keyboard-first search, and browser Back/Forward navigation.
- Added unit-aware inputs/results, representative material presets, section-property helpers, M3–M24 metric-coarse bolt helpers, and an ISO 286 H7/g6 helper preset for nominal sizes 1–500 mm.
- Added common parameter sweeps for all registered calculators, ±10% / ±20% / ±50% / 0.5–2× / manual ranges, 11 / 21 / 51 samples, native SVG graphs, and CSV copy.
- Added visible calculation assumptions, full formula/scope details, configurable significant-digit formatting, and restored-input disclosure with reset/Undo.
- Added condition sharing through URL fragments without a server, plus result/condition copy actions.
- Added smartphone Calculate / Find / Favorites page tabs and desktop category workbench navigation.
- Added standalone readable and self-extracting single-HTML builds with zero third-party runtime dependencies and `connect-src 'none'`.
- Added release documentation for formulas, limitations, privacy, architecture, GitHub Pages deployment, and contribution/security guidance.
- Fixed repository validation so it checks Engineering Calculator behavior instead of requiring the base template's unused text-output filename field.

## Historical fixes (through 1.0.5)

- Add a user-named UTF-8 calculation-note download with current inputs, displayed results/precision, full localized formula/assumptions, and engineering caution; prevent invalid or detached stale exports and release temporary download resources.
- Fix thrown clipboard fallback failures so every copy action reports failure, removes its temporary textarea, preserves current focus, and can be retried.
- Exercise note downloads and clipboard recovery against source, readable, and restored self-extract runtimes without changing the 80 calculators or their numerical behavior.

- Reject blank numeric inputs instead of silently calculating with zero; preserve explicit zero/negative values permitted by each formula.
- Restore copy/share and sweep controls after correcting invalid saved inputs without replacing the active numeric field; suppress non-finite and stale results/exports.
- Preserve manual sweep edits through validation and reload, with a visible error and no graph/CSV for blank or equal bounds.
- Add dependency-free regressions across all 80 calculators and run them against source and generated HTML in the repository check.
