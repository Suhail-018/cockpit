import "server-only";
import { z } from "zod";
import { prisma } from "./db";
import { Prisma } from "@/generated/cockpit-prisma/client";
import { type Actor, type Collection, COLLECTIONS, canDelete, canWrite, isCollection } from "./permissions";

export class RecordError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

const idSchema = z.string().regex(/^[A-Za-z0-9_.:~|-]{1,120}$/, "Record ids are letters, digits and - _ . : ~ |");
const MAX_BYTES = 512 * 1024;

type Doc = Record<string, unknown>;
export interface RecordOut { id: string; data: Doc; version: number }

function parseCollection(c: string): Collection {
  if (!isCollection(c)) throw new RecordError(404, "not_found", `Unknown collection ${c}`);
  return c;
}

/** Every live record of the agency, grouped by collection — what a cockpit loads when it opens. */
export async function listAll(agencyId: string): Promise<{ now: string; collections: Record<string, RecordOut[]> }> {
  const now = new Date();
  const rows = await prisma.cockpitRecord.findMany({
    where: { agencyId, deletedAt: null },
    select: { collection: true, id: true, data: true, version: true },
    orderBy: { seq: "asc" },
  });
  const collections: Record<string, RecordOut[]> = Object.fromEntries(COLLECTIONS.map((c) => [c, []]));
  for (const r of rows) collections[r.collection]?.push({ id: r.id, data: r.data as Doc, version: r.version });
  return { now: now.toISOString(), collections };
}

/**
 * What changed since a moment, deletions included. The cockpit asks every few seconds; asking a little
 * earlier than its last answer (overlap) and comparing versions means no change is ever missed.
 */
export async function changesSince(agencyId: string, since: Date) {
  const now = new Date();
  const rows = await prisma.cockpitRecord.findMany({
    where: { agencyId, collection: { in: [...COLLECTIONS] }, updatedAt: { gt: new Date(since.getTime() - 2000) } },
    select: { collection: true, id: true, data: true, version: true, deletedAt: true },
    orderBy: { updatedAt: "asc" },
    take: 1000,
  });
  return {
    now: now.toISOString(),
    changes: rows.map((r) => ({ c: r.collection, id: r.id, version: r.version, deleted: !!r.deletedAt, data: r.deletedAt ? null : (r.data as Doc) })),
  };
}

export async function getOne(agencyId: string, collection: string, id: string): Promise<RecordOut | null> {
  const c = parseCollection(collection);
  const r = await prisma.cockpitRecord.findUnique({ where: { agencyId_collection_id: { agencyId, collection: c, id } } });
  return r && !r.deletedAt ? { id: r.id, data: r.data as Doc, version: r.version } : null;
}

/**
 * Writes one record as the cockpit shaped it: checks the role, keeps the before/after in the audit log.
 * Last write wins, as in the prototype; pass ifVersion to refuse a write over someone else's newer change.
 */
export async function putRecord(actor: Actor, collection: string, id: string, raw: unknown, ifVersion?: number, meta?: { ip?: string; ua?: string }): Promise<RecordOut> {
  const c = parseCollection(collection);
  idSchema.parse(id);
  const data = z.record(z.string(), z.unknown()).parse(raw);
  if (Buffer.byteLength(JSON.stringify(data)) > MAX_BYTES) throw new RecordError(413, "too_large", "This record is too large");
  data.id = id;

  return prisma.$transaction(async (tx) => {
    const key = { agencyId_collection_id: { agencyId: actor.agencyId, collection: c, id } };
    const cur = await tx.cockpitRecord.findUnique({ where: key });
    const before = cur && !cur.deletedAt ? (cur.data as Doc) : null;
    if (ifVersion !== undefined && cur && cur.version !== ifVersion) throw new RecordError(409, "aborted", "Someone changed this record first — it has been reloaded");
    const refused = canWrite(actor, c, id, before, data);
    if (refused) throw new RecordError(403, "permission-denied", refused);
    const row = await tx.cockpitRecord.upsert({
      where: key,
      create: { agencyId: actor.agencyId, collection: c, id, data: data as Prisma.InputJsonValue, updatedBy: actor.cockpitId },
      update: { data: data as Prisma.InputJsonValue, version: { increment: 1 }, updatedBy: actor.cockpitId, deletedAt: null },
    });
    await tx.auditLog.create({
      data: {
        agencyId: actor.agencyId, actorId: actor.staffId, action: before ? "UPDATE" : "CREATE", collection: c, recordId: id,
        before: (before ?? Prisma.JsonNull) as Prisma.InputJsonValue, after: data as Prisma.InputJsonValue, ip: meta?.ip, userAgent: meta?.ua,
      },
    });
    return { id, data, version: row.version };
  });
}

export async function deleteRecord(actor: Actor, collection: string, id: string, meta?: { ip?: string; ua?: string }): Promise<void> {
  const c = parseCollection(collection);
  idSchema.parse(id);
  const refused = canDelete(actor, c);
  if (refused) throw new RecordError(403, "permission-denied", refused);
  await prisma.$transaction(async (tx) => {
    const key = { agencyId_collection_id: { agencyId: actor.agencyId, collection: c, id } };
    const cur = await tx.cockpitRecord.findUnique({ where: key });
    if (!cur || cur.deletedAt) return;
    await tx.cockpitRecord.update({ where: key, data: { deletedAt: new Date(), version: { increment: 1 }, updatedBy: actor.cockpitId } });
    await tx.auditLog.create({
      data: { agencyId: actor.agencyId, actorId: actor.staffId, action: "DELETE", collection: c, recordId: id, before: cur.data as Prisma.InputJsonValue, ip: meta?.ip, userAgent: meta?.ua },
    });
  });
}

/** Writes made by the system itself (website reservations, My Trips events): same table, actor type recorded. */
export async function systemPut(agencyId: string, collection: Collection, id: string, data: Doc, actorType: "WEBSITE" | "PORTAL"): Promise<void> {
  data.id = id;
  await prisma.$transaction(async (tx) => {
    const key = { agencyId_collection_id: { agencyId, collection, id } };
    const cur = await tx.cockpitRecord.findUnique({ where: key });
    await tx.cockpitRecord.upsert({
      where: key,
      create: { agencyId, collection, id, data: data as Prisma.InputJsonValue, updatedBy: actorType.toLowerCase() },
      update: { data: data as Prisma.InputJsonValue, version: { increment: 1 }, updatedBy: actorType.toLowerCase(), deletedAt: null },
    });
    await tx.auditLog.create({
      data: { agencyId, actorType, action: cur ? "UPDATE" : "CREATE", collection, recordId: id, before: (cur?.data ?? Prisma.JsonNull) as Prisma.InputJsonValue, after: data as Prisma.InputJsonValue },
    });
  });
}
