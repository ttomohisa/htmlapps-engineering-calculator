# Offline Verification

Engineering Calculator is designed to keep calculation data in the browser and to work from the generated single HTML without runtime network access.

## Readable standalone build

1. Run `build-standalone.bat` on Windows.
2. Open `dist/index.html` directly with `file://`.
3. Open browser developer tools, clear the Network and Console panels, then enable offline mode or disconnect the device.
4. Reload the local HTML and confirm the application starts without an external resource error.
5. Verify search, category navigation, Favorites, Recent calculations, Japanese/English switching, display precision, and browser Back/Forward. Confirm Enter commits Japanese text without opening a calculation while the IME is active; after Escape closes the results, Enter must not open a hidden result. Type again and use arrows and Enter to select.
6. Open representative calculators from mechanical, bolt, beam, gear, spring, bearing, fluid, thermal, electrical, tolerance/fit, and unit-conversion categories and confirm results update when inputs and units change.
7. Verify the M3–M24 metric-coarse bolt helper and the ISO 286 H7/g6 helper can be switched back to manual input.
8. Open **Parameter sweep & graph**, confirm the default ±20% range, change a range preset, and copy sampled data as CSV.
9. Open **Share & save → Copy condition link**. The link should use the public HTTPS app address, not `file://`, and store the conditions only after `#`. While offline, append that fragment to the local HTML URL and open it in a fresh tab. Check that the values and units are restored without a network request.
10. Change a calculation value, reopen the calculator, and confirm restored inputs are visibly indicated and can be reset to defaults.
11. Check the 390 px smartphone layout: only one mobile page is active, the three bottom navigation items remain usable, and there is no horizontal page overflow.
12. In **Compare two conditions**, record A, change the input for B, then change the output unit. Verify A, B, and B − A use the same unit. Clear A, record it again, and reload: A should be empty.
13. Confirm the Network panel contains no runtime HTTP(S), WebSocket, analytics, telemetry, remote font, or CDN request and the Console contains no application error.

For GitHub Pages, one initial request downloads the HTML. After the page has loaded, clear the Network panel and repeat the relevant checks. Entered calculation values must not be transmitted by the application.

## Self-extracting variant

1. Open `dist/index.self-extract.html` directly.
2. Confirm the loading text and favicon render correctly and the loader expands to the same Engineering Calculator UI.
3. Repeat the offline checks above.
4. Confirm no decompression or CSP error appears in the Console.
5. Run `scripts/verify-self-extract.ps1`; it must confirm an ASCII-only loader and byte-for-byte restoration of `dist/index.html`.

## Release package

After the repository check passes, run:

```powershell
./scripts/package-release.ps1 -OutputDirectory ./dist/release-check
```

Verify the SHA-256 sums of the two HTML files and ZIP. Extract the ZIP, check that both HTML variants match the separate downloads, and check the README links to the bundled documentation and screenshots. On a version bump in `app.config.json`, a push to `main` builds and verifies the release before creating the tag at that commit and publishing the assets on GitHub. GitHub Pages deploys separately. No tag or release is created by PR checks.
