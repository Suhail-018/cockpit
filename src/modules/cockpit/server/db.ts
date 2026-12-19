import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/cockpit-prisma/client";
import { cockpitConnection } from "./env";

/**
 * The cockpit's own Prisma client. It is generated from prisma-cockpit/schema.prisma (not the app's schema) and every
 * query it makes is aimed at the "cockpit" schema, so it cannot read or write the app's tables.
 * It connects on first use (see env.ts), never while the app builds.
 */
const g = globalThis as unknown as { cockpitPrisma?: PrismaClient };

export function getPrisma(): PrismaClient {
  if (g.cockpitPrisma) return g.cockpitPrisma;
  const { connectionString, schema } = cockpitConnection();
  return (g.cockpitPrisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }, { schema }) }));
}

/** Same as getPrisma(), usable as `prisma.cockpitRecord.findMany(…)`. */
export const prisma = new Proxy({} as PrismaClient, {
  get(_t, key) {
    const c = getPrisma();
    const v = Reflect.get(c, key, c);
    return typeof v === "function" ? v.bind(c) : v;
  },
});
