# Four Winds staff cockpit, My Trips and the public website — drop-in for the existing app

Three prototypes, running in Next.js on Postgres with real sign-in, on **one set of records**:

- **the staff cockpit** (all 12 desks, same look, words, demo data and actions) at `/cockpit`;
- **My Trips**, the traveller portal, at `/my-trips` — the new design (trip hub, 0.5.0); the classic one stays at
  `/my-trips/classic`. What a traveller sends lands on the cockpit desk that finishes it, and what the team does shows
  up in My Trips;
- **the public website** (the ten approved pages) at `/v3` — live prices and seats from the Journeys desk; every form
  is a routed lead on the Leads desk; Reserve holds seats as a booking that Finance and My Trips see.

Packaged so they can join the existing Four Winds app **without changing anything in it**: not its tables, data,
migrations, settings, pages or files.

- Their own addresses: `/cockpit` (staff sign-in at `/cockpit/sign-in`, API under `/api/cockpit`), `/my-trips`
  (traveller sign-in with booking code + phone + SMS code, API under `/api/my-trips`) and `/v3` (the website, API under
  `/api/site`, pictures under `/site`). Your current site at `/en` is not touched.
- Its own database schema `cockpit` in the same database, with its own migration history, and a database login that
  can't see the app's tables.
- Their own sign-ins (cookies `fw-cockpit.*` and `fw-trips.*`), their own settings (`COCKPIT_*`), their own Prisma client.
- An installer that only adds files and refuses to overwrite any.

Start with `docs/cockpit/MERGE.md`. Why it can't harm the app: `docs/cockpit/SAFETY.md`. The test run that shows it:
`docs/cockpit/PROOF.md`. How the cockpit port works: `docs/cockpit/PORT.md`; My Trips and how it connects:
`docs/cockpit/MYTRIPS.md` (classic) and `docs/cockpit/MYTRIPS-HUB.md` (the new one). The website: `docs/site/SITE.md` (the port), `docs/site/BACKEND.md` (the server and the
end-to-end flows), `docs/site/COMPARE.md` (against your main repo's back end), `docs/site/PLAN.md` (the plan and its status).

## Updating from 0.4.0 (or earlier) to 0.5.0

Step by step, also written for an AI assistant: `docs/cockpit/UPDATE-0.5.md`.

## Already have the cockpit from an earlier zip?

```bash
node <this folder>/scripts/cockpit/update.mjs <your cockpit folder>            # dry run
node <this folder>/scripts/cockpit/update.mjs <your cockpit folder> --apply    # adds My Trips and the website, updates what you never changed
```

It stops, changing nothing, if you edited any file it would update. Nothing to do in the database.

## Try it on its own first (optional)

```bash
docker compose up -d            # a throwaway local Postgres (or use any test database)
cp .env.example .env.local      # then set COCKPIT_DATABASE_URL="postgresql://postgres:postgres@localhost:5432/fourwinds?schema=cockpit"
npm install
npm run cockpit:db:deploy && npm run cockpit:db:seed
npm run dev                     # http://localhost:3000/cockpit — sign in as ruth@fourwinds.example / fourwinds-demo
                                # http://localhost:3000/my-trips — "open a demo traveller", or sign in with a code
                                # http://localhost:3000/v3 — the public website, on the same records
```

Only in this standalone copy: `package.json`, `next.config.ts`, `tsconfig.json`, `app/route.ts` (sends `/` to
`/cockpit`), `CLAUDE.md`, `docker-compose.yml`. The installer never copies these into the app.

## Add it to the app

```bash
cd ~/projects/4winds/web && git switch -c cockpit
node <this folder>/scripts/cockpit/install.mjs .            # dry run
node <this folder>/scripts/cockpit/install.mjs . --apply    # adds the files (see MERGE.md for the rest)
```
