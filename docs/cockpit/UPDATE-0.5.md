# Updating to 0.5.0 — the new My Trips (instructions for the person and for an AI assistant)

**What 0.5.0 adds:** the redesigned My Trips (trip hub) at `/my-trips`. The classic My Trips moves to
`/my-trips/classic`, unchanged. Same records, same sign-in, same API: **no database change, no migration, no new
setting required.** Details: `docs/cockpit/MYTRIPS-HUB.md`.

**What it changes in your folder:** 10 new files, about 13 files brought up to date (only files you never edited), the
`cockpit:build` script in `package.json` (only if you never edited it). Nothing outside the cockpit's own folders.

---

## For the AI assistant doing this update — read all of this first

You are updating the Four Winds cockpit drop-in (staff cockpit `/cockpit`, traveller portal `/my-trips`, public site
`/v3`) from version 0.4.0 to 0.5.0. The update is a script; your job is to find the right folders, run it, check it,
and report. Rules:

1. **Do not edit, move or delete anything by hand** in the user's repo. `scripts/cockpit/update.mjs` decides what
   changes. If it stops because the user changed a file, stop too and report the list — don't force it.
2. **No database commands** besides the read-only checks below. Never run `prisma migrate dev`, `prisma migrate reset`,
   `prisma db push`, or SQL that writes. 0.5.0 has no migration.
3. **Never commit `.env` / `.env.local`** or print their values. Don't change settings.
4. Work on a **git branch**, show the diff, and let the user decide to merge.
5. Files under `src/modules/*/legacy/` and `src/modules/mytrips/hub/page.html` are byte-for-byte copies of reviewed
   prototypes. Don't "fix" or reformat them (no Prettier/ESLint --fix on them).

### Step 1 — find the folders

There are up to two places that hold the cockpit. Find them; don't assume.

```bash
# where the zip was unpacked (the update's source) — it contains web/scripts/cockpit/update.mjs
ls ~/fw-update-0.5/web/scripts/cockpit/update.mjs

# every existing copy of the cockpit under ~/projects (standalone copy and/or installed into the app)
find ~/projects -path '*/node_modules' -prune -o -name permissions.ts -path '*src/modules/cockpit/server/*' -print
```

- A result like `~/projects/cockpit/web/src/modules/cockpit/server/permissions.ts` is the **standalone copy**
  (its folder is `~/projects/cockpit/web`).
- A result like `~/projects/4winds/web/src/modules/cockpit/server/permissions.ts` together with
  `~/projects/4winds/web/docs/cockpit/FILES.txt` is the cockpit **installed into the main app**
  (its folder is `~/projects/4winds/web`).
- Update each copy that exists (standalone first — it is the safe place to try).

### Step 2 — dry run, then apply (for each copy)

```bash
cd <that copy's folder>            # e.g. ~/projects/cockpit/web  or  ~/projects/4winds/web
git status                          # must be clean; if not, stop and ask the user
git switch -c cockpit-0.5.0

node ~/fw-update-0.5/web/scripts/cockpit/update.mjs .            # dry run: read the list it prints
node ~/fw-update-0.5/web/scripts/cockpit/update.mjs . --apply    # only if the dry run did not stop
```

Expected dry-run output for a standalone copy of 0.4.0 (an app it was installed into shows the same new files under
`src/app/…` if its routes live there, and may list a few more files "brought up to date"):

```
  new files: 10
    app/(mytrips)/my-trips/classic/route.ts
    docs/cockpit/MYTRIPS-HUB.md
    docs/cockpit/UPDATE-0.5.md
    scripts/cockpit/previous.json
    scripts/mytrips/build-hub.mjs
    src/modules/mytrips/hub/SOURCE.json
    src/modules/mytrips/hub/bridge.js
    src/modules/mytrips/hub/page.html
    src/modules/mytrips/server/hub.ts
    tests/cockpit/mytrips-hub.cockpit.ts
  files brought up to date (you had not changed them): 13
    .env.example, CLAUDE.md, README.md, app/(mytrips)/my-trips/route.ts, docs/cockpit/{MERGE,MYTRIPS,SAFETY}.md,
    scripts/cockpit/{install.mjs,shipped.json,update.mjs}, tests/cockpit/{mytrips-parity,mytrips,site}.cockpit.ts
  already up to date: 195
  package.json: updates script cockpit:build (now also builds the new My Trips)
  the database: nothing to migrate
```

If it **stops** with "you changed these files", do not apply anything else: report the list to the user (they will
send it back to be merged).

### Step 3 — build and check

```bash
npm install
npm run cockpit:build          # must print: "my trips hub: page 166 KB, 12 patches, bridge → public/my-trips/hub.js"
npx tsc --noEmit               # no errors
npm run build                  # the route list must include /my-trips and /my-trips/classic
```

In the app with next-intl (`~/projects/4winds/web`): `/my-trips` was already let through the proxy/middleware in
0.3/0.4; `/my-trips/classic` is under the same prefix, so nothing to change. If `/my-trips/classic` shows the app's
404, check that the matcher excludes `my-trips` as a prefix (see `docs/cockpit/MERGE.md`).

### Step 4 — try it

```bash
npm run dev                    # or: npm run start after npm run build
```

- http://localhost:3000/my-trips — the new My Trips. With `COCKPIT_DEMO=1` the sign-in page lists six demo
  travellers; click one, then open every tab (Overview, To do, Trip, Payments, Documents, Visa, Requests, Profile).
- http://localhost:3000/my-trips/classic — the classic My Trips, as before.
- http://localhost:3000/cockpit — staff (demo password in `.env`, `COCKPIT_DEMO_PASSWORD`).

### Step 5 — tests (on a test database only)

The tests write demo data (payment reports, requests). Run them only against a local/test database that was seeded
with `npm run cockpit:db:seed`, never against the live one.

```bash
npm run cockpit:test                                 # all; expect 38 passed, 1 skipped
npx playwright test -c tests/cockpit mytrips-hub     # only the new My Trips (13 tests)
npm run cockpit:db:fingerprint -- --compare <your before.json>   # if you kept one: the app's own tables are unchanged
```

### Step 6 — report and commit

Report to the user: what the update script printed, the build result, what you saw on `/my-trips` and
`/my-trips/classic`, the test result. Then:

```bash
git add -A
git status                       # .env must NOT be listed
git commit -m "Cockpit 0.5.0: new My Trips at /my-trips, classic at /my-trips/classic"
```

### If something is wrong

- To put the classic My Trips back at `/my-trips` without undoing anything: add `COCKPIT_MYTRIPS_UI=classic` to `.env`
  and restart. Remove the line to switch back.
- To undo the update completely: `git switch -` (back to the previous branch) and `git branch -D cockpit-0.5.0`.
- `cockpit:build` stops with `hub patch "…": expected 1 match(es)` → `src/modules/mytrips/hub/page.html` was changed;
  restore it from the zip (`~/fw-update-0.5/web/src/modules/mytrips/hub/page.html`).

---

## For the person: the short version

```bash
# 1. unzip (Windows Downloads folder, seen from WSL)
mkdir -p ~/fw-update-0.5
unzip -o /mnt/c/Users/Suhail/Downloads/fourwinds-cockpit-0.5.0.zip -d ~/fw-update-0.5

# 2. update your cockpit copy (dry run, then apply)
cd ~/projects/cockpit/web            # your copy; if it lives elsewhere, use that folder
git switch -c cockpit-0.5.0
node ~/fw-update-0.5/web/scripts/cockpit/update.mjs .
node ~/fw-update-0.5/web/scripts/cockpit/update.mjs . --apply

# 3. build and run
npm install && npm run build && npm run start     # then open http://localhost:3000/my-trips
```
