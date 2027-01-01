# Daybook

Personal planner and habit tracker. React + TypeScript + Vite, installed on an iPhone as a PWA.

## Commands
- `npm run dev` / `npm run build`
- `npm run typecheck`, `npm test` (unit), `npm run e2e` (Playwright, iPhone size)

Run all three checks before calling work done.

## Rules
- `src/domain/` is pure logic: no React, storage or clock access. Pass `today` in.
- Calendar days are `YYYY-MM-DD` strings in the device's local time. Never derive one from `toISOString()`. Weeks start on Monday.
- Only `src/data/` touches the database. Writes go to the phone first.
- Every record has a `space` (`work` or `personal`). Every query filters by it.
- Editing a habit's schedule adds an entry to `schedules`; it never rewrites past days. Pauses are kept as date ranges.
- When the database shape changes, add a new `db.version(n)` in `src/data/db.ts`. Never edit an existing version.
- Deletes are soft (`deletedAt`) so they can be undone and, later, synced.
- Tap targets are at least 44px and input text at least 16px.
- Flat colours only, no gradients. Use the variables in `src/styles.css`.
