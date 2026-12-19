# Target data model for the cockpit (phase 2)

Phase 1 stores each cockpit record as one JSON document (`CockpitRecord`). Phase 2 moves each collection into its own
tables, one collection per pull request, behind the same records door — so the screens never notice. The repo's rules
apply throughout: cuid ids, money as integer minor units + currency, UTC timestamps, `agencyId` on every table,
an `AuditLog` row for every change.

| Cockpit collection | Demo records | Target models | Change to `docs/DATA-MODEL.md` |
| --- | --- | --- | --- |
| staff | 8 | `Staff`, Better Auth `User`, `Session` | Roles: MANAGER, SALES, OPERATIONS, FINANCE, VISA, CONTENT; `isLead` |
| leads | 44 | `Lead`, `LeadEvent`, needs as JSON | 6 stages (new, contacted, qualified, quoted, won, lost); channel; reply clock; needs |
| quotes | 7 | `Quote`, `QuoteVersion`, `QuoteOption`, `QuoteLine` | New |
| bookings | 19 | `Booking`, `Traveller`, `Room`, `PaymentDue`, `Payment`, `BookingEvent` | `clientCode` (My Trips), seat hold, 12 stages, plan lines separate from money received |
| journeys | 10 | `Package`, `Departure`, service plan as JSON | kind (fixed, template, event), target margin, minimum seats |
| suppliers | 15 | `Supplier`, `Rate`, `Allotment`, `Contract` | Rates and allotments are new |
| requests | 20 | `ServiceRequest` | New: one request per service on a booking |
| flights | 6 | `AirBooking`, `AirPassenger`, `AirSale`, `GroupBlock` | New |
| visas | 9 | `VisaCase`, `VisaChecklistItem`, `Document` | Stages: collecting, ready, submitted, approved, refused |
| content | 33 | `TelegramPost`, `ExploreFact`, `Quiz`, `Guide` | Explore, quizzes and guides are new |
| settings | 6 | `RoutingRule`, `ReplyTemplate`, `FxRate`, `BankStatementLine`, agency settings | One settings document split into tables |
| portal | 6 | `PortalEvent` | New: what travellers do in My Trips, with its status |

## Order of moves

1. **leads** (most writes, simplest shape) — proves the pattern: model, migration, backfill from `CockpitRecord`,
   adapter reads/writes the new tables, parity test green, old rows removed.
2. **bookings + portal** together (one booking record for staff, My Trips and the website).
3. **visas, requests, flights**, then **quotes**, **journeys**, **suppliers**, **content**, **settings**, **staff**.

## Booking references

Keep two fields on `Booking`: `ref` for staff (today `B2612-23`; the repo proposed `4W-YY-NNNN` — pick one) and
`clientCode` for travellers (`FW-UAE-T5LZ`). Both unique per agency, generated on the server.
