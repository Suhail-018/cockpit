# My Trips (Customer Portal) → Flagship Restyle + Backend Handoff — Brief for a Fresh Chat

> **Read this first, in full.** It is the complete briefing for the next piece of work:
> taking a **new My Trips design** (delivered as a ZIP), aligning it 1:1 to the **Flagship
> public-site design system**, updating every page, and then **wiring it to — or documenting
> the handoff to — the backend**. This is **Stage 1, Step 1C** of the plan in
> `web/docs/site/FLAGSHIP-MIGRATION-ARCHITECTURE.md` (Public ✅ → Staff Cockpit ✅/in-progress → **My Trips** → Stage-2 merge into `/home/suhail/projects/4winds`).
>
> This chat runs **in parallel** with the staff-cockpit work. Both land in the same repo
> (`/home/suhail/projects/cockpit/web`) on the same records, so follow the shared rules below.

---

## 0. Working agreement (how this chat should operate)

The user will drive it in this order. **Do not invent the design — wait for the ZIP.**

1. **Unzip.** The user provides the **ZIP path + the exact unzip command**. Run it, unzip into a
   scratch/working dir (not into `src/` yet), and list what came out. Confirm before moving anything.
2. **Analyze.** Inventory the new design: every page/screen, components, assets, fonts, colors,
   JS/logic, and how it's structured (static HTML? a build? a framework?). Produce a short
   page-by-page map.
3. **Map to the Flagship design system** (Section 3). For **each page**, decide how its colors,
   type, components, spacing, radii, motion, and interaction logic translate to the flagship
   system — then **update that page** to match. One page at a time; show before/after reasoning.
4. **Connect or document the handoff** (Section 5). For each page, either wire it to the real
   `/api/my-trips/*` + `project.ts` data, **or** — where that's heavier than this stage needs —
   write the explicit contract (endpoint, payload, which cockpit desk services it, which portal
   view reflects it) so Stage 2 can implement it cleanly.

Deliverables: the updated My Trips surface + a **handoff contract section** appended to this file
(or a sibling doc) so nothing is implicit.

---

## 1. What My Trips is (current reality — verify before trusting)

The traveller portal at **`/my-trips`**. A traveller signs in and tracks their journeys, visas and
flight requests; what they do (report a payment, upload a passport, request a change, leave
feedback) lands on the cockpit desk that finishes it, and what a desk does shows back up here.

**It is built exactly like the cockpit (non-destructive port), so mirror that pattern:**

| Piece | Path |
| --- | --- |
| Prototype (**DO NOT EDIT** — sha256-checked) | `src/modules/mytrips/legacy/` (`mt.css`, `core.js`, `ui.js`, `ov.js`, `v9.js`, `v10.js`, `legacy.js`, sprites, `prototype-data.json`) |
| Generated shell / sprite | `src/modules/mytrips/generated/shell.ts`, `visa.ts` |
| Server (page render) | `src/modules/mytrips/server/pages.ts` |
| **Data projection** (trips derived from records) | `src/modules/mytrips/server/project.ts` |
| Dual auth (traveller cookies `fw-trips.*`) | `src/modules/mytrips/server/auth.ts` |
| Browser glue | `src/modules/mytrips/adapter/bridge.js` |
| Served assets | `public/my-trips/mytrips.css`, `mytrips.js`, `bridge.js` |
| Route | `app/(mytrips)/my-trips/route.ts` |
| APIs | `app/api/my-trips/{data,state,sign-out}/route.ts`, `app/api/my-trips/sign-in/{start,verify,demo}/route.ts` |
| Existing docs | `docs/cockpit/MYTRIPS.md`, `docs/site/BACKEND.md`, `docs/site/COMPARE.md` |

**Recommended restyle pattern (same as the staff cockpit's `cockpit-1`):** don't fork the app.
Add a **non-destructive flagship layer** — a new `my-trips-1` (or similar) route + a `page.ts` in
`src/modules/mytrips/mytrips_1/` that serves the SAME shell/app, plus an override CSS
(`public/my-trips/my-trips-1.css`) and any JS, scoped under a body class. See how `cockpit-1` does
it: `src/modules/cockpit/cockpit_1/page.ts`, `app/(cockpit)/cockpit-1/`,
`public/cockpit/cockpit-1.css`, `public/cockpit/cockpit-1-charts.js`. **If** the new ZIP is instead
a full replacement design, align it to the system (Section 3) and keep the data/auth wiring intact.

---

## 2. Shared rules that MUST hold (from `web/CLAUDE.md`)

1. **Non-destructive.** Never edit `legacy/` files. Changes go in adapters, `server/`, override
   CSS/JS, or build patches. Everything lives in Postgres schema `cockpit`; migrations only add.
   Never `prisma migrate dev` / `reset` / `db push` on a shared DB.
2. **Settings are `COCKPIT_*` only.** Dev server runs on **:3001** (`npm run dev`).
3. **Two sign-ins.** Travellers: **booking code + phone + SMS code**, cookies `fw-trips.*`
   (staff use `fw-cockpit.*`). Plan adds **Email OTP** as a second channel.
4. **The portal never marks anything paid.** A reported payment creates a `PENDING_VERIFICATION`
   claim (+ slip); only Finance or a signed Chapa/Telebirr webhook flips it to paid. The **server**
   re-computes every total/seat and refuses a price the client didn't see.
5. **Demo data stays demo**; `COCKPIT_DEMO=0` in prod. **ETB and USD are never auto-converted.**
   Passport numbers are **masked** and scans live in private encrypted storage (when added).
   Every user-facing string will need **Amharic** (prototypes are EN-only — known gap).
6. **WSL2 gotchas (this environment):** new nested routes can 404 until `touch`ed (dev file-watcher
   miss); DNS to the DB can throw transient `EAI_AGAIN` — not a code bug. Cache-bust CSS with
   `?v=…` when curling. Hard-refresh (Ctrl+Shift+R) to see CSS changes.

---

## 3. The Flagship design system to align every page to

**Source of truth:** the public site at `src/modules/site/v3_4w_flagship/*.ts` (routes
`/v3-4w-flagship/*`). The exact design tokens live in the `:root` of `page.ts`. The staff cockpit
restyle (`public/cockpit/cockpit-1.css`) is the **reference implementation** of this system on a
dense app — copy its decisions.

### 3.1 Identity (pulled 1:1 from the flagship `:root`)
It is **warm paper + obsidian + 4winds crimson + editorial serif** — NOT cool silver/grey.

**Light (warm paper):**
- Canvas floor `--bg2 #f8f7f5`, cards `--bg/#ffffff`, well/soft `#f1efe9`
- Ink `#141413`, body `#3d3d3a`, muted (warm taupe) `#6c6a64`
- Hairline `#e6e4df`, hairline-strong `#d4d1ca`

**Dark (obsidian):**
- Canvas `#121215`, card/surface `#17171a`, soft `#1c1c20`, soft-2 `#26262b`
- Ink `#f5f2ec`, body `#c9c4bc`, muted `#aba59c`

**Brand & accent:**
- Crimson **`#bd1636`** (primary), darker `#9e112c` / on-dark `#a21030`
- **Coral-pink `#ff7b93`** — the signature accent on dark surfaces (active rails, links, `em`)
- Amber `#b06a2c` / warn `#e0a650`; teal `#0f766e`; green ok `#1d7a3c`; warm-black `#181715`

### 3.2 Status colours — use the ORIGINAL cockpit's distinct multi-hue scheme
The user explicitly prefers these (distinct > all-warm; blue/purple are the cool anchors):
- new **crimson** `#bd1636` · contacted **amber** `#a3620a` · qualified **blue** `#2453a0` ·
  quoted **purple** `#6d3fb5` · won **green** `#1d7a3c` · lost **grey** `#77756a`
  (dark variants: `#f2879a / #e5ad55 / #8db1ee / #b79cf0 / #5cc185 / #a8a493`)
- For a portal these map to trip/visa/flight states (e.g. deposit due, balance due, confirmed,
  travelling, completed, blocked). Keep the hues distinct and consistent with the pills.

### 3.3 Type, shape, motion
- **Display/headings:** Newsreader serif, weight 400, tight tracking (−.02em). *Keep the serif —
  it is the 4winds voice; do not swap to a generic bold sans.*
- **UI/body:** Inter. **Data/IDs/metrics:** JetBrains Mono (tabular). Amharic: Noto Sans/Serif Ethiopic.
- **Radii (original, NOT pill):** buttons 10px, cards ~16px, tabs 14px / tab-thumb 10px, segments 10px,
  tags 7px. **Only genuine status pills and count/delta chips are pill (999px).** (The user pushed
  back hard on over-rounding — don't circle tabs/toggles/buttons.)
- **Elevation:** color-block first, soft warm shadows (`rgba(45,38,30,…)`), not blue-black.
- **Motion:** one quiet entrance (rise+fade on view change) + subtle CTA press, both behind
  `@media (prefers-reduced-motion: no-preference)`. Nothing flashy.
- **Premium cues to carry (from the Selvo reference pass):** one accent-tinted "hero/attention"
  tile among plain ones (restrained tint, not a heavy wash), haloed status dots, pastel owner/
  monogram chips, gradient area-fill + dashed-grid charts, airy tables. **Restraint is the brief —
  the heavy pink wash looked "weird"; keep tints subtle.**

### 3.4 Public-site components to match for continuity
The portal shares chrome with the public flagship: the **Navbar + brand mark**, the **mobile
curtain nav**, the **obsidian footer**, **dark-mode toggle** (persisted in `localStorage("fw-theme")`,
synced via `data-theme` on `<html>`), the **EN/አማ switcher**, and 3-view calendars / custom
selects. Reuse these patterns so `/my-trips` feels like one product with `/v3-4w-flagship/*`.

---

## 4. My Trips page/feature spec (from the architecture doc, Step 1C)

Align each of these to Section 3, then wire/document (Section 5):

1. **Unified sign-in** — dual channel: **code + phone (SMS OTP)** OR **code + email (Email OTP)**;
   works for Journeys `FW-*`, standalone Visas `FWV-*`, and Flight requests `FWF-*`. Anti-enumeration:
   wrong code/phone/email returns the **same** error; rate-limited.
2. **"All my trips" switcher** — one verified phone/email surfaces every active & past journey,
   visa and flight tied to that traveller (unified customer).
3. **Trip dashboard** — boarding-pass header + countdown; day-by-day itinerary; **live payment
   schedule** (50% deposit / 21-day balance / report-payment+upload-slip / online Chapa·Telebirr
   button — but the portal **never** marks paid); interactive **visa checklist + passport/photo
   upload** cards; **flight PNR + e-ticket** download; **change-request** drawer; **post-trip
   feedback**.
4. **Outbound nav** points to the flagship public site (`/v3-4w-flagship/*` → `/` on cutover).

---

## 5. The backend handoff / connection contract (what to wire or document)

My Trips does **not** store a second copy of a booking — it **projects** each trip from
`CockpitRecord` via `src/modules/mytrips/server/project.ts`. So "connecting" a page means: read via
`project.ts` / `/api/my-trips/data` (+ `state`), and write via the portal APIs that create the
right record/claim for a cockpit desk to finish.

For **each page**, document a row: **CTA/action → endpoint → payload → DB write → cockpit desk that
services it → portal view that reflects the result.** Example skeleton to fill in:

| Portal action | Endpoint | Writes | Serviced by (desk) | Reflected in |
| --- | --- | --- | --- | --- |
| Sign in (phone/email OTP) | `POST /api/my-trips/sign-in/{start,verify}` | session `fw-trips.*` | — | whole portal |
| Load my trips | `GET /api/my-trips/data` + `/state` | — (reads `project.ts`) | — | dashboard |
| Report a payment + slip | *(define)* | `PENDING_VERIFICATION` claim + slip doc | **Payments** | payment schedule → "to verify" → paid |
| Upload passport/visa doc | *(define)* | `Document` (private, encrypted) | **Visa desk** | visa checklist item status |
| Pay online | *(define)* | Chapa/Telebirr init | webhook → **Finance** | schedule flips to paid |
| Request a change | *(define)* | `PortalEvent(CHANGE)` | **Bookings** | change-request drawer status |
| Post-trip feedback | *(define)* | `PortalEvent(FEEDBACK)` | **Reports** | thanks state |

Confirm the existing endpoints (`data`, `state`, `sign-in/*`, `sign-out`) and the `project.ts`
shape first, then specify the missing write paths. Where a write needs infra not in Stage 1 (R2,
Chapa, SMS), **document the contract** and stub to a cockpit record so the loop is demonstrable —
heavy integration happens once in Stage 2 inside `/home/suhail/projects/4winds`.

---

## 6. Definition of done (per page)

- Visually matches the flagship system (Section 3): warm paper, crimson/coral, serif headings,
  original radii (no over-rounding), distinct status hues, subtle premium cues, dark mode + EN/አማ.
- Non-destructive: no `legacy/` edits; override layer or clean new design wired to existing data/auth.
- Every CTA has a documented handoff row (Section 5) — wired or specified.
- No misalignment/overflow; responsive (mobile curtain, stacked cards); `prefers-reduced-motion` honored.
- Validated: CSS braces balanced, `node --check` on any JS, routes serve 200 (cache-bust + hard refresh).

---

## 7. Ready-to-paste kickoff prompt for the new chat

> *"Read `web/docs/site/MYTRIPS-FLAGSHIP-BRIEF.md` and `web/docs/site/FLAGSHIP-MIGRATION-ARCHITECTURE.md`
> in full, plus `web/CLAUDE.md` and `docs/cockpit/MYTRIPS.md`. Then wait: I'll give you the path to a
> ZIP of the new My Trips design and the unzip command. Unzip it, inventory it page by page, and show
> me the map before changing anything. Then, one page at a time, align it to the Flagship design system
> (warm paper #f8f7f5 + crimson #bd1636 + coral #ff7b93 on dark + Newsreader serif + original non-pill
> radii + the original distinct status colours), keeping it non-destructive and wired to the existing
> `/api/my-trips/*` + `project.ts` data and `fw-trips.*` auth. For every CTA, fill in the handoff
> contract table (action → endpoint → write → cockpit desk → portal view). Mirror how `cockpit-1` was
> done. Dev server is on :3001; hard-refresh to see CSS."*

---

## 8. Cross-references
- Overall plan & Stage-2 merge: `web/docs/site/FLAGSHIP-MIGRATION-ARCHITECTURE.md`
- Repo rules & commands: `web/CLAUDE.md`
- Existing portal behaviour: `docs/cockpit/MYTRIPS.md`; backend map: `docs/site/{BACKEND,COMPARE}.md`
- Reference restyle (the pattern to mirror): `cockpit-1` —
  `src/modules/cockpit/cockpit_1/page.ts`, `app/(cockpit)/cockpit-1/`,
  `public/cockpit/cockpit-1.css`, `public/cockpit/cockpit-1-charts.js`
- Flagship design tokens: `:root` in `src/modules/site/v3_4w_flagship/page.ts`
