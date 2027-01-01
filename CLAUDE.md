# Daybook

Personal planner and habit tracker. React + TypeScript + Vite, installed on an iPhone as a PWA.

## Commands
- `npm run dev` / `npm run build`
- `npm run typecheck`, `npm test` (unit), `npm run e2e` (Playwright, iPhone size)

Run all three checks before calling work done.

## Rules
- `src/domain/` is pure logic: no React, storage or clock access. Pass `today` in.
- Calendar days are `YYYY-MM-DD` strings in the device's local time. Never derive one from `toISOString()`. Weeks start on Monday.
- Only `src/data/` touches the database. Change synced records only through `write()` in `src/data/write.ts`, which saves on the phone and queues the change for the server.
- Sync: newest `updatedAt` wins. The server schema and access rules are in `supabase/schema.sql`; a new saved field must be added there, in `src/domain/` and in the backup checks.
- The app must open and work offline. Never wait for the network before showing or saving something.
- Only public values go in `VITE_` variables. Tests never contact the real Supabase project.
- Every record has a `space` (`work` or `personal`). Every query filters by it.
- Editing a habit's schedule adds an entry to `schedules`; it never rewrites past days. Pauses are kept as date ranges.
- When the database shape changes, add a new `db.version(n)` in `src/data/db.ts`. Never edit an existing version.
- When a saved field is added or changed, update the checks in `src/domain/backup.ts`, and keep old backup files importable.
- Deletes are soft (`deletedAt`) so they can be undone and, later, synced.
- Tap targets are at least 44px and input text at least 16px.
- Flat colours only, no gradients. Use the variables in `src/styles.css`.
