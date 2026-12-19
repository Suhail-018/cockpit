/**
 * Seeds the cockpit's demo agency into the "cockpit" schema ONLY: the same records the prototype ships with
 * (prisma-cockpit/seed/demo-agency.json), moved to today's date exactly as the prototype does, plus one sign-in per
 * member of staff. Synthetic data only.
 *
 * Non-destructive: it only ADDS what is missing. A record, person or sign-in that already exists is left exactly as
 * it is, so running it twice changes nothing. It refuses to run when COCKPIT_DEMO=0 (production).
 *
 *   npm run cockpit:db:seed     (COCKPIT_DEMO_PASSWORD sets the shared demo password)
 */
import { config } from "dotenv";

config({ path: [".env.local", ".env"], quiet: true }); // the same files Next.js reads; values already set win
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { hashPassword } from "better-auth/crypto";
import { Prisma, PrismaClient } from "../src/generated/cockpit-prisma/client";
import type { StaffRole } from "../src/generated/cockpit-prisma/enums";

const raw = new URL(process.env.COCKPIT_DATABASE_URL ?? "postgresql://missing");
if (raw.searchParams.get("schema") !== "cockpit") throw new Error("COCKPIT_DATABASE_URL must end with ?schema=cockpit");
if (process.env.COCKPIT_DEMO === "0") throw new Error("COCKPIT_DEMO=0 (production): the demo agency is not seeded");
raw.searchParams.delete("schema");
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: raw.toString() }, { schema: "cockpit" }) });
const AGENCY_ID = "fourwinds";
const FIXNOW = Date.parse("2026-12-08T22:40:00Z");
const DAY = 864e5;

/** The prototype's shiftFix(): whole days only, so office-hour maths stays true. */
function shiftFix<T>(F: T): T {
  const aday = (t: number) => Math.floor((t + 3 * 36e5) / DAY);
  const dd = aday(Date.now()) - aday(FIXNOW);
  const dm = Math.round(dd / 30.44);
  const two = (n: number) => String(n).padStart(2, "0");
  const iso = (t: number) => new Date(t).toISOString().replace(/\.\d{3}Z$/, "Z");
  const sh = (v: unknown): unknown => {
    if (typeof v === "string") {
      if (/^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(v)) return iso(Date.parse(v) + dd * DAY);
      if (dd && /^\d{4}-\d{2}-\d{2}$/.test(v)) return iso(Date.parse(v + "T12:00:00Z") + dd * DAY).slice(0, 10);
      if (dm && /^\d{4}-\d{2}$/.test(v)) { const [y, m] = v.split("-").map(Number) as [number, number]; const t = y * 12 + m - 1 + dm; return `${Math.floor(t / 12)}-${two((t % 12) + 1)}`; }
      return v;
    }
    if (Array.isArray(v)) return v.map(sh);
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, sh(x)]));
    return v;
  };
  return dd ? (sh(F) as T) : F;
}

const ROLE: Record<string, StaffRole> = { manager: "MANAGER", sales: "SALES", ops: "OPERATIONS", finance: "FINANCE", visa: "VISA", content: "CONTENT" };

async function main() {
  const fixture = shiftFix(JSON.parse(readFileSync(join(__dirname, "seed/demo-agency.json"), "utf8")) as Record<string, Array<Record<string, unknown> & { id: string }>>);
  const password = process.env.COCKPIT_DEMO_PASSWORD ?? "fourwinds-demo";
  const agency = fixture.settings?.find((s) => s.id === "agency") as { name?: string } | undefined;

  await prisma.agency.upsert({ where: { id: AGENCY_ID }, create: { id: AGENCY_ID, name: agency?.name ?? "Four Winds" }, update: {} }); // existing: unchanged

  // one sign-in per member of staff: <id>@fourwinds.example — only for people who don't have one yet
  const hash = await hashPassword(password);
  let added = 0;
  for (const s of fixture.staff ?? []) {
    const email = `${s.id}@fourwinds.example`;
    if (await prisma.user.findUnique({ where: { email } })) continue;
    const user = await prisma.user.create({ data: { id: randomUUID(), name: String(s.name), email, emailVerified: true } });
    await prisma.account.create({ data: { id: randomUUID(), accountId: user.id, providerId: "credential", userId: user.id, password: hash } });
    await prisma.staff.create({
      data: { agencyId: AGENCY_ID, userId: user.id, cockpitId: s.id, name: String(s.name), title: String(s.title ?? ""), role: ROLE[String(s.role)] ?? "SALES", isLead: s.id === "hana" },
    });
    added++;
  }

  // every cockpit record, as the screens shape it — added only where that record does not exist yet
  const rows = Object.entries(fixture).flatMap(([collection, docs]) =>
    docs.map((d) => ({ agencyId: AGENCY_ID, collection, id: d.id, data: d as Prisma.InputJsonValue, updatedBy: "seed" })));
  const res = await prisma.cockpitRecord.createMany({ data: rows, skipDuplicates: true });
  console.log(`Cockpit seed: added ${res.count} of ${rows.length} records and ${added} staff sign-ins (password: ${password}); everything that already existed was left as it is.`);
}

main().then(() => prisma.$disconnect(), async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
