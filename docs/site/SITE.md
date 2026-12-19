# The public website in Next.js: how it is built

The ten public pages approved on claude.ai now run inside the app at **`/v3`**. They are wired to the same records as the
staff cockpit and My Trips. This file covers how the port is built. `BACKEND.md` covers what the server does and the
end-to-end flows. `COMPARE.md` maps all of it onto the main repo's data model. `PLAN.md` is the plan, with its status.

## Where things are

| URL | Page | Source (claude.ai, approved version) |
| --- | --- | --- |
| `/v3` | Home | Home v3 · `1797177714-025e` |
| `/v3/journeys` | Journeys | Journeys · `1797175332-7b8f` |
| `/v3/journeys/uae` | UAE Circuit (trip page) | UAE Circuit · `1797175334-f898` |
| `/v3/reserve` | Reserve (booking wizard) | Reserve · `1797175335-08e4` |
| `/v3/plan` | Plan a trip | Plan · `1797175336-4c01` |
| `/v3/explore` | Explore | Explore · `1797175338-19bf` |
| `/v3/visa` | Visa Hub | Visa Hub · `1797175339-056a` |
| `/v3/flights` | Flights | Flights · `1797175340-55fd` |
| `/v3/canton-fair` | Canton Fair 2027 | Canton Fair 2027 · `1797175342-93a3` |
| `/v3/about` | About us | About us · `1797175343-079a` |

The "My Trips" links go to `/my-trips`. Any other journey (`/v3/journeys/china`, …) goes to `/v3/journeys`, where it
opens in the quick view, as in the design. Any other path under `/v3` returns a plain 404 page.

| Path in this package | What it is |
| --- | --- |
| `src/modules/site/legacy/*.html` + `SOURCES.json` | The ten published pages, **byte for byte**, with their sha256 and artifact versions. Don't edit these. |
| `src/modules/site/site.json` | The mount path (`/v3`). It must match the folder `app/(site)/v3`; the build checks this. |
| `scripts/site/build.mjs` | Turns the legacy pages into the app's pages: links, picture paths, live data and form wiring (see below). |
| `src/modules/site/generated/` | Build output (`pages.ts`, `catalog.ts`, `bridge-version.ts`). Never edited, not in git. |
| `src/modules/site/adapter/bridge.js` → `public/site/bridge.js` | The only new browser code. It puts live data into the pages and sends forms. |
| `src/modules/site/server/` | The server: `catalog.ts` (live numbers), `leads.ts`, `reserve.ts`, `routing.ts`, `store.ts`, `guard.ts`, `pages.ts`. |
| `app/(site)/v3/[[...slug]]/route.ts` | Serves the pages. |
| `app/api/site/*` | The site's API: `leads`, `leads/choice`, `reserve`, `subscribe`, `live`. |
| `public/site/img/` | The 58 pictures the pages use (same files as on claude.ai; same-named files were checked to be identical). |
| `tests/cockpit/site.cockpit.ts` | Seven end-to-end tests (see "Tests"). |

## How a page is built (the "exact port")

`npm run cockpit:build` runs `scripts/site/build.mjs` after the cockpit's and My Trips' builds. For each page it:

1. **Checks the page is the approved one.** If a sha256 differs from `SOURCES.json`, the build stops.
2. **Rewrites links.** Every `https://claude.ai/artifact/…` link becomes its app path (`/v3/…`, `/my-trips`). Inside the
   schema.org data, links get the site's real origin when the page is served. If an unknown link is left, the build
   stops.
3. **Moves pictures** from `img/…` to `/site/img/…`. If it finds an image path it does not understand, the build stops.
4. **Wraps the page's own data in a bridge call.** For example, `const J=[…]` becomes `const J=FWS.j([…])`. The literal
   itself is untouched. Six data sets are wrapped: `TRIPS` and `NEXT` (Home), `J` (six pages), `JR` (the trip page)
   and `TRIP` (Reserve).
5. **Applies 46 asserted text patches** (76 changes over the ten pages, since some apply to seven pages). Each one
   must match exactly as often as stated, or the build stops. They:
   - replace every "this preview isn't connected… nothing has been sent" screen with a real send and an honest
     confirmation (reference number on success, "copy it and send it to us on Telegram @fourwindstravel or call 8283"
     on failure);
   - remove the simulated payments ("Simulate approval", "Simulate payment") and the "Prototype —" notes. Nothing is
     ever marked paid by the website;
   - apply the cockpit's rule that a departure less than three weeks away is paid in full. The deposit card is
     disabled for those dates and says why;
   - stop the pop-up form's summary listing the name and phone twice (a prototype slip; that summary is now the
     lead's message).
6. **Fails on any "preview" wording that is left.** A last check stops the build if a page still says it is a preview.
7. **Takes the add-on prices from the Reserve page itself** (`ADDONS`, `ROOMS` → `generated/catalog.ts`), so the
   server charges what the page shows.

`node scripts/site/build.mjs --prototype /tmp/v3-original` writes the ten pages exactly as published, with their
pictures, for side-by-side comparison.

## What the server adds when it serves a page

`app/(site)/v3/[[...slug]]/route.ts` → `renderPage()`. Before the page's own script it inserts two things:

```html
<script id="fw-live" type="application/json">{ "live": true, "journeys": { … }, "api": { … } }</script>
<script src="/site/bridge.js?v=<hash>"></script>
```

`journeys` is the live catalogue from the cockpit's records: price, nights and departures with seats left and "on sale"
(see `BACKEND.md`). The bridge runs first, so the page draws with live numbers straight away: no flash, no second
request.

**If the database can't be reached**, the page still opens with the prototype's own numbers (`"live": false`). Its
forms then fall back to "copy the details and send them to us". The site never shows a blank page because the back
end is down.

Caching: `Cache-Control: public, s-maxage=30, stale-while-revalidate=30`, plus a 10-second cache on the server. A
change on the Journeys desk therefore shows on the site within about 40 seconds. That is inside the 60-second rule in
`docs/API-CONTRACTS.md` §7.

## Changing a page

The approved pages are the specification, as the cockpit's are. To change one:

1. Change it on claude.ai (or in the prototype source) and publish.
2. Copy the published `index.html` over `src/modules/site/legacy/<page>.html`, and put its new sha256 and version in
   `SOURCES.json`.
3. Run `node scripts/site/build.mjs`. If a patch no longer matches, the build names it; adjust that patch in
   `build.mjs`.
4. Run `npm run cockpit:test -- site`.

Don't hand-edit `generated/` or `public/site/bridge.js`: the next build overwrites them.

## Moving the site to another path (for example `/en` when you switch over)

1. Rename the folder `app/(site)/v3` → `app/(site)/<new>`.
2. Set `"base"` in `src/modules/site/site.json` to `/<new>`.
3. Rebuild. Every link in the ten pages follows.

`MERGE.md` covers the app's `proxy.ts` / `middleware.ts` (next-intl): it must let the site's paths through untouched.

## Tests

`npm run cockpit:test -- site` (part of `npm run cockpit:test`), on freshly seeded demo data:

1. The ten legacy pages are byte-identical to the published ones.
2. Every page opens on desktop (1440) and phone (390) with live data. No script errors, no failed requests, no
   claude.ai links left.
3. Prices and seats on Journeys, Home and Reserve are the cockpit's.
4. A Canton Fair request becomes a lead on Dawit's Leads desk, routed by the cockpit's rule.
5. A reservation removes one seat from that date at once. It appears on the Bookings desk with the seats held,
   Finance sees the reported bank payment as "to verify", and the traveller signs in to My Trips with the new booking
   code and phone.
6. The server refuses a sold-out date, a changed price and a bad phone number.
7. `/v3` answers only for its own pages.

The test run of 13 December 2026: 26 tests across the cockpit, My Trips and the site. 25 passed, and one was skipped
(the cockpit-against-prototype comparison, which needs `PROTOTYPE_URL`). The database fingerprint was identical before
and after.
