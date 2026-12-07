# Working on this repository

- The app source is in `src/`; `index.html` is generated. After any change to the app (`src/`, `build.mjs`, `sw.js`, `manifest.webmanifest`), run `npm run build && npm test` and report the result. Update tests that encode deliberately changed behaviour; do not delete failing checks to get green.
- Bump `VERSION` in `sw.js` when the app changes, so installed copies pick up the update.
- Keep `demo.md` in step with the features: when a feature is added or changed, update the demo and the README.
