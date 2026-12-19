import "server-only";
import { randomInt } from "node:crypto";
import { prisma } from "@/modules/cockpit/server/db";
import { Prisma } from "@/generated/cockpit-prisma/client";

/*
 * The website reads and writes the cockpit's own records (table cockpit."CockpitRecord"), exactly as a desk would:
 * a lead the website creates is a lead the Leads desk sees, a reservation is a booking the Bookings desk sees.
 * Every write is in a transaction with its audit-log row (actor type WEBSITE), like the cockpit's systemPut.
 *
 * Two collections are the website's own and are invisible to the cockpit (its loader only reads its 12 collections):
 *   site_idem         one row per submitted form (its Idempotency key), so a double click never makes two leads
 *   site_subscribers  newsletter sign-ups with the consent wording and time
 */
export const AGENCY_ID = "fourwinds";
export type Doc = Record<string, unknown> & { id: string };
export type Tx = Prisma.TransactionClient;
type Db = Tx | typeof prisma;

const Z = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const rid = (n: number) => Array.from({ length: n }, () => Z[randomInt(Z.length)]).join("");
export const iso = (d = new Date()) => d.toISOString().replace(/\.\d{3}Z$/, "Z");
/** today's date in Addis Ababa (UTC+3, no daylight saving) */
export const today = (now = new Date()) => new Date(now.getTime() + 3 * 36e5).toISOString().slice(0, 10);
export const yymm = (now = new Date()) => iso(now).slice(2, 4) + iso(now).slice(5, 7);

export async function docs(db: Db, collection: string): Promise<Doc[]> {
  const rows = await db.cockpitRecord.findMany({ where: { agencyId: AGENCY_ID, collection, deletedAt: null }, select: { data: true }, orderBy: { seq: "asc" } });
  return rows.map((r) => r.data as Doc);
}

export async function one(db: Db, collection: string, id: string): Promise<Doc | null> {
  const r = await db.cockpitRecord.findUnique({ where: { agencyId_collection_id: { agencyId: AGENCY_ID, collection, id } } });
  return r && !r.deletedAt ? (r.data as Doc) : null;
}

/** Create or replace one record and write its audit row, inside the caller's transaction. */
export async function put(tx: Tx, collection: string, id: string, data: Doc, meta?: { ip?: string; ua?: string }): Promise<void> {
  data.id = id;
  const key = { agencyId_collection_id: { agencyId: AGENCY_ID, collection, id } };
  const cur = await tx.cockpitRecord.findUnique({ where: key });
  await tx.cockpitRecord.upsert({
    where: key,
    create: { agencyId: AGENCY_ID, collection, id, data: data as Prisma.InputJsonValue, updatedBy: "website" },
    update: { data: data as Prisma.InputJsonValue, version: { increment: 1 }, updatedBy: "website", deletedAt: null },
  });
  await tx.auditLog.create({
    data: { agencyId: AGENCY_ID, actorType: "WEBSITE", action: cur ? "UPDATE" : "CREATE", collection, recordId: id, before: (cur?.data ?? Prisma.JsonNull) as Prisma.InputJsonValue, after: data as Prisma.InputJsonValue, ip: meta?.ip, userAgent: meta?.ua },
  });
}

/** One transaction that no other website write for the same key can interleave with (Postgres advisory lock). */
export function locked<T>(key: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT 1 FROM pg_advisory_xact_lock(hashtext(${"fw-site:" + key}))`;
    return fn(tx);
  }, { timeout: 15000 });
}

/** The result stored for an idempotency key, if this form was already received. */
export async function seen<T>(tx: Tx, idem: string): Promise<T | null> {
  const d = await one(tx, "site_idem", idem);
  return d ? (d.result as T) : null;
}
export async function remember(tx: Tx, idem: string, kind: string, result: unknown): Promise<void> {
  // a receipt, not business data: no audit row (the records it points at have theirs)
  await tx.cockpitRecord.create({ data: { agencyId: AGENCY_ID, collection: "site_idem", id: idem, data: { id: idem, kind, at: iso(), result } as Prisma.InputJsonValue, updatedBy: "website" } });
}
