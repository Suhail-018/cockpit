# Lead Flows — per-path workflow map (public form → staff desk → quote/case → booking)

> Not every lead follows New→Contacted→Qualified→Quoted→Won. The path depends on where it started.
> Status key: ✅ done & verified · 🟡 data done, desk-display needs `leads.js`/`quotes.js` work (locked → build patches or a cockpit-1 layer) · ⬜ not started.

## 1. Quote persona — **Plan a trip** (`plan`) / **Full bespoke** (`bespoke`, planner "surprise me")
- **Public (planner):** collects dest, month/dates, nights, pax mix, budget, style, pace, interests, **stay** (resort/hotel class), **flight** (origin + cabin), **transport**, **visa-help**, notes.
- **Lead:** category `quote`; **every field auto-mapped** onto the lead (`dest`, `when`, `nights`, `pax`, `budget`, `style`, `rooms`/`stay`, `flight`, `transport`, `visaWanted`) + full brief as the message. ✅ **verified** — the desk checklist (destination/travellers/month/budget) is satisfied; stay/flight already answered, so **nothing is re-asked**.
- **Desk:** `next` = "Qualify, then build a trip quote from the planner brief." Advisor qualifies (no re-ask) → builds quote.
- **Quote:** prefills journey/dest/pax/budget from the lead (`newQuoteFor`). 🟡 **rooming should be presented as a quote OPTION based on the chosen stay; the flight origin/cabin should carry into the quote** — this is `quotes.js` (locked).
- **Booking (after quote accepted):** only NOW ask the deep details — **passport numbers, exact rooming, traveller DOBs** — in Booking/My Trips (never on the public form; rule #5). ✅ existing booking flow.

## 2. Quote persona — **Customise a trip** (`customise`)
- **Public:** journey detail → customise modal (options, pax, rooms, add-ons, dates) on a **base journey**.
- **Lead:** category `quote`, `journey` set, options in `web.fields`; `next` = "Build a customised quote from <journey>." ✅ wired.
- **Quote:** prefills from the base journey + the customise deltas. 🟡 deltas→quote-lines is `quotes.js`.

## 3. Enquiry — **Question** (`question`) / explore / quiz / advisor / callback
- **Lead:** category `enquiry`; `next` = "Answer the question / Call back." **Does NOT go to quote** unless it becomes a trip. ✅ wired (question/about; explore/quiz funnel via plan).

## 4. **Visa** (`visa-app` / `visa`)  — its own path, NOT the quote pipeline
- **Public (visa hub):** dest, travel dates, purpose, applicants, docs ready/later. **No passport numbers** (rule #5).
- **Lead:** category `visa`, owner **Liya** (visa desk), `next` = "Review the visa case FWV-…". ✅
- **Visa case** auto-created on the **Visa desk** (`visas` collection): `{lead, dest, dep, status:'docs', channel:'online'|'embassy', checklist}`. ✅ verified.
- **Desk flow (visa, not quote):** docs → submitted → appointment → decision; documents collected in authenticated My Trips. 🟡 **the Leads desk still renders the quote pipeline (New→…→Quoted) for the visa lead** — it should show the visa path and link straight to the case. Needs `leads.js` patch or a cockpit-1 layer keyed on `lead.category==='visa'`. 🟡 cross-link the case ↔ public flagship visa hub.

## 5. **Partnership / Business** (`business`)
- **Lead:** category `partnership`, owner **Ruth (manager)**, company captured, `Partnership` tag; `next` = "Manager: review partnership." **No quote.** ✅ verified.

## 6. **Booking / Reserve** (`reserve`, existing)
- Seat reservation → booking + won lead (`intake.ts`), 48h hold; deep details (passport, rooming, docs) collected in Booking/My Trips. ✅ existing.

---

## What's working vs. remaining (reconsidered)
**Working & verified:** all 6 paths create correctly-categorized leads with tailored first actions; the **planner brief is fully mapped** (dest/month/stay/flight/transport/visa — no re-asking); visa case created on the Visa desk; business→manager; quote-category leads carry journey/budget/pax for prefill.

**Remaining (all are the locked `leads.js`/`quotes.js` display, not the data):**
1. **Visa leads** should render a visa path + link to the case, not the quote pipeline. → `leads.js` patch or cockpit-1 layer on `lead.category`.
2. **Per-category board lanes/labels** (visa/partnership/enquiry vs quote). → same.
3. **Quote builder:** rooming as an option from the chosen stay; flight origin/cabin into the quote. → `quotes.js`.
4. **Cross-links:** visa case ↔ public flagship visa hub.
Each needs either `scripts/cockpit/build.mjs` exact-match patches (risky) or a non-destructive **cockpit-1** enhancement read against the authenticated `/cockpit-1` desk.
