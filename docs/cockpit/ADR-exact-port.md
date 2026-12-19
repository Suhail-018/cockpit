# Decision: port the staff cockpit exactly first, rewrite desks later — and keep it fenced off from the app

## Context

The staff cockpit prototype (12 desks, about 690 KB of hand-written JavaScript) is the agreed design and behaviour for
staff. Rewriting it in React before it runs on real data would take months and drift from what staff approved.

## Decision

Move the cockpit into Next.js unchanged and replace only its data door with a real back end: Postgres via Prisma,
Better Auth sign-in, server-side role checks and an audit log. Store records as JSON documents (`CockpitRecord`) in
phase 1; normalise collection by collection in phase 2; rewrite desks in React in phase 3, each against a parity test.

A second decision (12 December 2026): the cockpit joins the **existing** app and database without changing anything
in them. It gets its own URLs (`/cockpit`, `/api/cockpit/*`), its own sign-in (own tables, secret and cookies), its own
Postgres schema `cockpit` with its own migration history, its own Prisma client, and ideally its own database login
that cannot see the app's tables. See `SAFETY.md`.

## Consequences

- Staff get the approved cockpit on real data in weeks, with identical screens (37 of 39 screens word-for-word).
- Business rules still run in the browser in phase 1; the server enforces roles and field-level permissions but not yet
  every invariant. Phase 2 moves each collection's rules into services.
- The cockpit page is served as a plain HTML document, outside React, until its desks are rewritten.
- The app and the cockpit can't break each other: no shared tables, settings, routes or styles. The price is that
  for now the cockpit works on its own records (the demo agency) and does not see the app's bookings. Joining the two
  is a later, explicit step: first read-only, then one collection at a time, each with a before/after check.

## Alternatives considered

- **Full React rewrite first** — cleaner code sooner, but long, and small differences from the approved design are likely.
- **Normalised tables from day one** — right end state, but every desk would need changes before anything ran.
- **Add the cockpit's models to the app's `schema.prisma`** — one schema file, but every cockpit migration would sit
  in the app's migration history and run against the app's schema. Rejected: the owner asked that nothing in the
  existing database can be affected.

## Status

Accepted, December 2026.
