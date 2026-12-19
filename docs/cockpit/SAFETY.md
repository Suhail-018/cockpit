# Why the cockpit can't change the app or its data

The cockpit is added to the existing Four Winds app and can use the same Supabase database, but it is fenced off.
Nothing that already exists is changed: not a table, not a row, not a migration, not a setting, not a page.

## The fences

| What | The app keeps | The cockpit gets | Enforced by |
| --- | --- | --- | --- |
| Database tables | its schema (`public`) | its own schema, `cockpit` | `COCKPIT_DATABASE_URL` must end with `?schema=cockpit`; the Prisma client is fixed to that schema |
| Database login | its own | `fw_cockpit`, which can't read, change, drop or add anything in `public` | Postgres permissions (`prisma-cockpit/setup-role.sql`) |
| Migrations | `prisma/schema.prisma`, `prisma/migrations`, `public._prisma_migrations` | `prisma-cockpit/…` and `cockpit._prisma_migrations` | separate config (`prisma-cockpit/prisma.config.ts`); `cockpit:db:check` refuses any migration that drops, deletes, renames, alters a column or names another schema |
| Data model names | its models, e.g. `Staff`, `user`, `session` | the same names may exist, in `cockpit` | separate schema and a separate generated client (`src/generated/cockpit-prisma`) |
| Demo data | its data | 183 demo records and 8 demo sign-ins | the seed only adds what is missing, never updates; it refuses when `COCKPIT_DEMO=0` |
| Sign-in | its Better Auth (`/api/auth`, its cookies, its secret) | staff: `/api/cockpit/auth`, cookies `fw-cockpit.*`; travellers: My Trips' own, cookies `fw-trips.*`; both with `COCKPIT_AUTH_SECRET` | separate instances, tables in schema `cockpit`, separate cookie names |
| Settings | `DATABASE_URL`, `BETTER_AUTH_*`, … | `COCKPIT_*` only | the cockpit never reads the app's settings |
| Pages and API | every route it has | `/cockpit`, `/cockpit/sign-in`, `/api/cockpit/*`, `/my-trips`, `/api/my-trips/*` | the installer stops if any of these already exists |
| Files | every file it has | new folders only (list below) | the installer never overwrites; it stops before copying anything if a path is taken |
| Styles and fonts | its layout, CSS, fonts | the cockpit page is a whole document of its own | served by route handlers, outside the app's root layout |
| Build | builds as before | adds `cockpit:*` scripts; builds without the `COCKPIT_*` settings | settings are read on first use; `/cockpit` answers 503 "not set up yet" until they exist |
| Tests | its test run | `tests/cockpit/*.cockpit.ts`, run only by `npm run cockpit:test` | file names the app's Playwright run doesn't match |

## Files the cockpit adds

```
app/(cockpit)/cockpit/…          the page and its sign-in
app/api/cockpit/…                records, changes, sign-in, health, website reservations
app/(mytrips)/my-trips/…         My Trips, the traveller portal (new at /my-trips, classic at /my-trips/classic)
app/api/my-trips/…               its sign-in (code + phone + SMS code), data and actions
src/modules/cockpit/…            server code, browser adapter, the prototype's desks (legacy/)
src/modules/mytrips/…            My Trips: server code, browser adapter, the prototype's pages (legacy/)
prisma-cockpit/…                 the cockpit's own Prisma: config, schema, migrations, seed, setup-role.sql
                                 (outside the app's prisma/ folder, so the app's Prisma never sees it)
public/cockpit/img/…             pictures, shared by both (the built js and css land in public/cockpit/ and public/my-trips/)
scripts/cockpit/…                build, safety check, fingerprint, installer, updater
scripts/mytrips/…                My Trips' build
tests/cockpit/…                  the cockpit's own tests
docs/cockpit/…                   these notes; FILES.txt lists every file added
```

Existing files the installer touches, by adding only: `package.json` (the `cockpit:*` scripts, `predev`/`prebuild`
if you have none, and any missing package) and `.gitignore` (the cockpit's build output). Nothing in them is changed or
removed. `.env` files are never touched.

## No miscalculations

The app's totals (bookings, payments, balances) are computed from the app's tables, which the cockpit can't reach, so
they can't change. The cockpit's and My Trips' figures are computed from the cockpit's records only, and both read
the same booking, so a payment verified at the Payments desk is the same payment the traveller sees as paid. Nothing is counted twice,
because nothing is shared yet. Connecting the cockpit to the app's real bookings is a separate, later step (read-only
first) and will get its own before/after check.

## Check it yourself

```bash
npm run cockpit:db:fingerprint -- --out before.json      # before you start: every table, column and row outside "cockpit"
npm run cockpit:db:check                                 # the safety check (it runs before deploy and seed anyway)
npm run cockpit:db:deploy && npm run cockpit:db:seed
npm run cockpit:db:fingerprint -- --compare before.json  # after: "Identical: …" or the exact tables that differ
```

The fingerprint only reads. It uses the app's own login (`DATABASE_URL`), because the cockpit's login can't see the
app's tables. If the app is in use meanwhile, its own new rows show up as differences, so compare on a quiet moment or on
a Supabase branch.

## Taking the cockpit out again

- Files: delete what `docs/cockpit/FILES.txt` lists (or don't merge the git branch).
- Database: `DROP SCHEMA cockpit CASCADE; DROP ROLE fw_cockpit;` removes only the cockpit's tables and login.

The test run in `PROOF.md` does exactly this at the end, and the app's database is identical to before.

## Supabase notes

- The `cockpit` schema is not exposed through Supabase's automatic API (only the schemas listed under
  Settings › API are), and its tables have no grants for `anon` or `authenticated`.
- For the limited login through the pooler, the user name is `fw_cockpit.<project-ref>`.
- Use the Session pooler (port 5432) for `cockpit:db:deploy`; WSL often has no IPv6, which the direct address needs.
