# Adding the cockpit, My Trips and the public website to the Four Winds app

(Already running the cockpit from the first zip? See "Updating a copy you already have" at the end.)

About 20 minutes. Work on a git branch, so your main branch stays as it is until you decide.

## 1. Put the files in place

```bash
# in WSL, with this folder unzipped at C:\Users\Suhail\projects\4winds\cockpit-dropin
cd ~/projects/4winds/web
git switch -c cockpit

node /mnt/c/Users/Suhail/projects/4winds/cockpit-dropin/web/scripts/cockpit/install.mjs .          # dry run: shows the plan
node /mnt/c/Users/Suhail/projects/4winds/cockpit-dropin/web/scripts/cockpit/install.mjs . --apply  # does it

git status        # only new files, plus additions in package.json and .gitignore
npm install
```

If the dry run says your app already has a `predev` or `prebuild` script, add `--chain-scripts` to the `--apply` line:
the cockpit's build step then runs first and yours runs right after, unchanged.

The installer stops, without changing anything, if any cockpit path already exists in the app. It also prints a few
things to look at by hand (for example a `proxy.ts` that redirects signed-out visitors: let `/cockpit` through).

## 2. A database login for the cockpit (once)

Best on a Supabase branch or a local copy first; then the same on the real project.

1. Supabase › SQL editor: paste `prisma-cockpit/setup-role.sql`, put a long random password in it, run it.
   It creates the login `fw_cockpit` and the empty schema `cockpit`. Nothing else.
2. Add to `.env.local` (copy the `COCKPIT_` lines from `.env.example` in this folder):

```bash
COCKPIT_DATABASE_URL="postgresql://fw_cockpit.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres?schema=cockpit"
COCKPIT_AUTH_SECRET="<openssl rand -base64 32>"
COCKPIT_URL="http://localhost:3000"
COCKPIT_DEMO="1"
COCKPIT_DEMO_PASSWORD="fourwinds-demo"
```

Your `DATABASE_URL` and Better Auth settings stay as they are; the cockpit doesn't read them.

## 3. Create the cockpit's tables and demo data

```bash
npm run cockpit:db:fingerprint -- --out ~/cockpit-before.json   # snapshot of your app's database (read only)
npm run cockpit:db:check                                        # the safety check
npm run cockpit:db:deploy                                       # creates the cockpit's tables, in schema cockpit
npm run cockpit:db:seed                                         # adds the demo agency (insert-only)
npm run cockpit:db:fingerprint -- --compare ~/cockpit-before.json   # must say "Identical"
```

## 4. Open it

```bash
npm run dev
```

Open http://localhost:3000/cockpit. Sign in with any of the demo staff; the password is `fourwinds-demo`:

| Sign in as | Who | Desk focus |
| --- | --- | --- |
| ruth@fourwinds.example | Ruth Asfaw, general manager | everything |
| hana@fourwinds.example | Hana Tesfaye, sales lead | leads, quotes, bookings |
| dawit@fourwinds.example | Dawit Bekele, business travel | leads, quotes, bookings |
| meron@fourwinds.example | Meron Alemu, leisure advisor | leads, quotes, bookings |
| yonas@fourwinds.example | Yonas Girma, operations | flights, suppliers, departures |
| selam@fourwinds.example | Selam Haile, finance | payments |
| liya@fourwinds.example | Liya Mekonnen, visa desk | visa |
| abel@fourwinds.example | Abel Tadesse, content and Telegram | content |

All 12 desks are there, with the same look, words, demo data and actions as the prototype. Your app's own pages work
exactly as before.

Then open http://localhost:3000/my-trips — the traveller portal, on the same bookings (the classic design is at
/my-trips/classic). Click one of the six demo
travellers, or sign in as a traveller would:

| Booking code | Phone on the booking | Who |
| --- | --- | --- |
| FW-UAE-T5LZ | 0900 000 123 | Tsion Alemu · UAE Circuit |
| FW-CHN-K8QM | 0900 000 140 | Selamawit Girma · Discover China, balance due |
| FW-DXB-G3YN | 0900 000 124 | Getnet Ayele · Dubai with three children |
| FW-MRU-N7HB | 0900 000 143 | Natnael Girma · Mauritius, on the trip |
| FW-SAF-D2WK | 0900 000 144 | Daniel Worku · East Africa Safari, back home |
| FWV-2611-R7K | 0900 000 227 | Rahel Desta · UK visa only |

In the demo the 6-digit code shows on screen (and in the server log); with an SMS provider set it goes by SMS.
Try it end to end: as Selamawit, report the balance under Payments; in the cockpit as selam@fourwinds.example, open
Payments › To verify and press Verify; back in My Trips the balance shows *Paid*.

## 4b. The public website at /v3

The same install adds the ten approved public pages at **`/v3`**, on the same records. Your current site at `/en` keeps
working, unchanged.

If your app has a `proxy.ts` / `middleware.ts` (next-intl adds `/en` to every path), let the website's paths through
untouched. Otherwise `/v3` gets redirected to `/en/v3`. With the usual next-intl matcher that is one word per path:

```ts
// before
export const config = { matcher: ["/((?!api|_next|_vercel|cockpit|my-trips|.*\\..*).*)"] };
// after
export const config = { matcher: ["/((?!api|_next|_vercel|cockpit|my-trips|v3|site|.*\\..*).*)"] };
```

Then open:

| | |
| --- | --- |
| http://localhost:3000/v3 | Home, with the next departure and seats from the Journeys desk |
| http://localhost:3000/v3/journeys/uae → "Reserve" | Reserve: pick a date, add a traveller, pay by bank with any reference (e.g. `FT26DEMO01`) → a booking code `FW-UAE-XXXX` |
| /cockpit as selam@fourwinds.example | Payments › To verify: that reference, waiting for Finance |
| /my-trips | sign in with that booking code and the phone you entered |
| /v3/canton-fair → "Reserve a seat" | a lead on Dawit's Leads desk (rule: Canton Fair → business travel) |

How it works: `docs/site/SITE.md`. The server and the end-to-end flows: `docs/site/BACKEND.md`. How it lines up with
your main repo's back end: `docs/site/COMPARE.md`. Nothing to do in the database: it uses the cockpit's tables.

## 5. Tests

```bash
npm run build && npm run cockpit:test     # cockpit: 6 end-to-end tests · My Trips: 6 end-to-end tests and 37 pages vs the prototype · website: 7
```

The old-against-new check needs the prototype running and fresh demo data:
`PROTOTYPE_URL=http://localhost:8813/index.html npm run cockpit:test -- parity`.

## Updating a copy you already have

If you made an earlier zip's folder into its own repo (or installed it into the app), update it in place. This adds
the website (and My Trips, if you had only the cockpit):

```bash
cd <your cockpit folder> && git status          # commit or stash your own changes first
node ~/cockpit-mytrips/web/scripts/cockpit/update.mjs .            # dry run: what it adds and updates
node ~/cockpit-mytrips/web/scripts/cockpit/update.mjs . --apply
git status && npm install && npm run build
```

It adds the new files, brings up to date only the files you never changed, merges `package.json` and `.gitignore`
(adding only), and stops — changing nothing — if you edited a file it would update. No database step: My Trips and
the website use the cockpit's tables. In an app, it also stops if `/v3`, `/api/site`, `public/site` or
`src/modules/site` already belong to something else.

## Undo

Delete the files in `docs/cockpit/FILES.txt` (or drop the branch), and in the SQL editor:
`DROP SCHEMA cockpit CASCADE; DROP ROLE fw_cockpit;`. That removes only what the cockpit added.

## In production

Set `COCKPIT_DEMO="0"` (the seed then refuses to run, and "Work as" disappears), set `COCKPIT_URL` to the live
address and use a new `COCKPIT_AUTH_SECRET`. Real staff sign-ins replace the demo ones before going live; so far
only the demo seed creates sign-ins (see "Known gaps" in `PORT.md`).
