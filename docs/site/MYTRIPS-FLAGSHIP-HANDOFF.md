# My Trips (trip hub) → Flagship restyle + backend handoff

Companion to `docs/site/MYTRIPS-FLAGSHIP-BRIEF.md`. Records what the flagship restyle of the **new** My Trips
(the 0.5.0 trip hub at `/my-trips`) does, how it is built, and the backend handoff contract (brief §5).

## What was delivered (this pass)

A **non-destructive, look-only flagship layer** for the new hub. Nothing the page *does* changed — only how it
looks — and it is removable by dropping two build patches.

| Piece | Path | Note |
|---|---|---|
| Override CSS (source, in git) | `src/modules/mytrips/hub/flagship.css` | the flagship layer; scoped under `html.mt-flag` |
| Served stylesheet (built) | `public/my-trips/hub-flagship.css` | copied by the build; gitignored like the other built assets |
| Build wiring | `scripts/mytrips/build-hub.mjs` | 2 new patches: add `class="mt-flag"` to `<html>`, link the CSS after the page's inline `<style>` (cache-busted `?v=<sha>`) |

The reviewed prototype `src/modules/mytrips/hub/page.html` is **untouched** (its sha256 in `SOURCE.json` still
matches; the build enforces it). The classic My Trips (`/my-trips/classic`) and the public site (`/v3`) are
unaffected — the layer only loads on `/my-trips`.

### How it aligns to the flagship system (brief §3)

- **Warm paper, not cool grey:** retargets the hub's tokens — `--bg #f8f7f5`, `--card #fff`, warm `--line/--line2`,
  warm `--ink/--ink2/--muted/--faint`, warm shadow (`rgba(45,38,30,…)`).
- **Crimson primary:** the hub drives every accent through `--teal`; remapped to `#bd1636` (hover `#9e112c`,
  tint `#fdf2f4`), so nav-active, buttons, links, progress, dots, focus ring all become 4winds crimson. `--coral
  #ff7b93` is the accent on the dark hero.
- **Distinct status hues (original scheme):** `--ok #1d7a3c` · `--amber #a3620a` · `--red #bd1636` · `--blue #2453a0`.
- **Editorial serif voice:** Newsreader on display headings (`h1/h2`, hero title, day headings, brand); Inter for UI;
  JetBrains Mono (tabular) for metrics/IDs (countdown, stats, totals, table numbers).
- **Original radii (no over-rounding):** the 999px tab bar is de-rounded to container `14px` / thumb `10px`; buttons
  stay `10px`; genuine status pills/chips stay pill.
- **Obsidian hero:** the trip hero goes from teal `#0b3d3a` to warm-black `#181715` with a warm scrim and coral links.
- `prefers-reduced-motion` is honored.

### Verified

- `npm run cockpit:build` → `14 patches … flagship css (v …)`; `npx tsc --noEmit` clean; `npm run build` ok.
- CSS braces balanced (22/22); `node --check` on the build script passes.
- Served live: `/my-trips` carries `class="mt-flag"` + the stylesheet link; `hub-flagship.css` returns `200 text/css`;
  `/my-trips/classic` has **no** flagship layer and loads the classic bundle; `/v3` returns `200`.

## Backend handoff contract (brief §5)

My Trips does not store a second copy of a booking — it **projects** each trip from `CockpitRecord` via
`src/modules/mytrips/server/project.ts`. The new hub talks to the server through `public/my-trips/hub.js`
(`bridge.js`): reads via `GET /api/my-trips/data` (+ `/state`) and writes via `POST /api/my-trips/state` with
`{ code, my }`, where `my` is the `posted` schema (`claims`, `tasks`, `files`, `changes`, `read`, `fb`); `sync()`
turns those into portal events + booking changes for the desks, audited. So most CTAs are **already wired** through
that one endpoint — no new write routes are required for the stage-1 loop.

| Portal action | Endpoint | Writes (`my.*`) | Serviced by (desk) | Reflected in | Status |
|---|---|---|---|---|---|
| Sign in (code + phone, SMS OTP) | `POST /api/my-trips/sign-in/{start,verify}` | session `fw-trips.*` | — | whole portal | **wired** |
| Load my trips | `GET /api/my-trips/data` + `/state` | — (reads `project.ts`) | — | dashboard | **wired** |
| Report a payment + slip | `POST /api/my-trips/state` | `claims` (→ `PENDING_VERIFICATION`) | Payments/Finance | schedule → "to verify" → paid | **wired** |
| Upload passport / photo | `POST /api/my-trips/state` | `files` (`ppcopy:*`, `photo:*`) | Visa desk | document/visa item status | **wired (filename only)** |
| Request a change | `POST /api/my-trips/state` | `changes` | Bookings/advisor | requests drawer status | **wired** |
| Post-trip feedback | `POST /api/my-trips/state` | `fb` | Reports | thanks state | **wired** |
| Pay online (Chapa/Telebirr) | *(to define)* | payment-init + webhook | webhook → Finance | schedule flips to paid | **gap — Stage 2** |

## Remaining (next passes, per brief §3/§6)

1. **Obsidian dark mode.** The hub hard-codes many light surfaces (37× `#fff` + tints), so a correct dark theme is a
   cockpit-1-sized override (`public/cockpit/cockpit-1.css` is the reference). Add `:root[data-theme=dark]` overrides
   for those surfaces + the `fw-theme` boot script so dark syncs with the public site, and wire a visible toggle.
2. **Amharic (EN/አማ)** strings — prototypes are EN-only (known gap).
3. **Real file storage** for uploads (today the desk sees the filename, not the file) and **online payments** — both
   Stage-2 infra inside `/home/suhail/projects/4winds`.
4. Per-page deep polish (premium cues: accent-tinted tiles, haloed dots, gradient charts) beyond the token alignment.
