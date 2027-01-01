# Daybook

Planner and habit tracker website. React + TypeScript + Vite, also installable on an iPhone as a PWA.

Signed out: home, `/login` and `/register`. Signed in: the app at `/`. The website (`src/site/`) also has features, how it works, install, help, about and privacy pages, open to everyone. A new page goes in `SITE_PAGES` and `vercel.json`.

## Commands
- `npm run dev` / `npm run build`
- `npm run clips` films the app again for the website after a design change (Mac only)
- `npm run typecheck`, `npm test` (unit), `npm run e2e` (Playwright, iPhone size)

Run all three checks before calling work done.

## Rules
- `src/domain/` is pure logic: no React, storage or clock access. Pass `today` in.
- Calendar days are `YYYY-MM-DD` strings in the device's local time. Never derive one from `toISOString()`. Weeks start on Monday.
- Only `src/data/` touches the database. Change synced records only through `write()` in `src/data/write.ts`, which saves on the phone and queues the change for the server.
- Sync: newest `updatedAt` wins. The server schema and access rules are in `supabase/schema.sql`; a new saved field must be added there, in `src/domain/` and in the backup checks.
- The app must open and work offline. Never wait for the network before showing or saving something.
- Notifications: `src/data/push.ts` asks and saves the device, `public/push.js` shows them, and `supabase/functions/push` sends them. The user deploys that function in the Supabase dashboard. Every minute `send_reminders()` in `supabase/schema.sql` queues what is due and calls it. `habit_due` there must match `isDueOn`; `tests/schema.test.ts` compares them.
- Only public values go in `VITE_` variables. Tests never contact the real Supabase project.
- Every record has a `space` (`work` or `personal`). Every query filters by it.
- Editing a habit's schedule adds an entry to `schedules`; it never rewrites past days. Pauses are kept as date ranges.
- When the database shape changes, add a new `db.version(n)` in `src/data/db.ts`. Never edit an existing version.
- When a saved field is added or changed, update the checks in `src/domain/backup.ts`, and keep old backup files importable.
- Deletes are soft (`deletedAt`) so they can be undone and, later, synced.
- Tap targets are at least 44px and input text at least 16px.
- Support phones, tablets and computers. `src/styles.css` is the phone layout, `src/wide.css` adds wider ones and `src/site/site.css` is the website. Check new screens at the sizes in `e2e/website.spec.ts`.
- Tabs are Tasks, Habits, Calendar and Settings. Habits are ticked in Habits or on a day in Calendar. Tasks shows only task data and Habits only habit data.
- A daily task is saved as one task for each day, with the id `series:date`. Lists show later days of a series as one line.
- The website describes only features that are built, with no invented reviews or numbers of users. Update its Help and Privacy pages when behaviour or data handling changes. Animations stop by themselves, recordings have a pause button, and both stay still when the visitor prefers reduced motion.
- Flat colours only, no gradients. Use the variables in `src/styles.css`.
