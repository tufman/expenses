# Project guidance

- Build the app with React, TypeScript, and Vite. Keep components and domain logic in `src/`; use the existing CSS variables and styles rather than introducing a second styling system.
- The product is a Hebrew-first household budget app. Preserve `lang="he"`, RTL layout, accessible Hebrew labels, responsive layouts, and both light and dark themes.
- Keep personal data on the device. Persist app data in LocalStorage; do not add a backend or send financial data to external services.
- Store monetary amounts as integer agorot and transaction dates as local `YYYY-MM-DD` strings. Editing a recurring transaction applies from the selected month forward across all linked series segments; preserve earlier months when splitting a series.
- Preserve recurring-transaction behavior when filtering, navigating months, importing, or exporting data.
- Validate imported data and user-entered amounts. Keep JSON backup and CSV export working when changing the data model.
- Before finishing, run `npm run check`, `npm run lint`, and `npm run build`.
