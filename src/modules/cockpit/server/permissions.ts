import "server-only";
import type { StaffRole } from "@/generated/cockpit-prisma/enums";

/** The cockpit's 12 collections. Nothing else can be written through the records door. */
export const COLLECTIONS = [
  "staff", "journeys", "leads", "quotes", "bookings", "settings",
  "suppliers", "requests", "flights", "visas", "content", "portal",
] as const;
export type Collection = (typeof COLLECTIONS)[number];
export const isCollection = (c: string): c is Collection => (COLLECTIONS as readonly string[]).includes(c);

/**
 * Who may change what. Mirrors the permission table on the cockpit's Reports › Team tab (PERM in reports.js):
 * "all" = any change, a list = only those top-level fields may change, absent = no changes.
 * Field lists cover the cases where a desk touches another desk's record, e.g. finance verifying a payment on a booking.
 */
type Rule = "all" | readonly string[];
const ALL: Record<Collection, Rule> = Object.fromEntries(COLLECTIONS.map((c) => [c, "all"])) as Record<Collection, Rule>;

const WRITE: Record<StaffRole, Partial<Record<Collection, Rule>>> = {
  MANAGER: ALL,
  SALES: {
    leads: "all", quotes: "all", bookings: "all", portal: "all",
    journeys: ["deps"], // waitlist places on a full departure
    settings: [],
  },
  OPERATIONS: {
    bookings: "all", requests: "all", flights: "all", visas: "all", suppliers: "all", journeys: "all", portal: "all",
  },
  FINANCE: {
    bookings: ["pay", "log", "stage", "cx", "sent"],
    flights: ["sale", "log"],
    requests: ["settle", "log"],
    portal: "all",
  },
  VISA: { leads: "all", quotes: "all", bookings: "all", visas: "all", portal: "all" },
  CONTENT: { content: "all", journeys: "all" },
};

/** Settings documents some non-managers own: finance imports bank statements, content keeps the Telegram channel. */
const SETTINGS_DOC: Record<string, readonly StaffRole[]> = { bank: ["FINANCE"], tg: ["CONTENT"] };

export interface Actor {
  userId: string;
  staffId: string;
  cockpitId: string;
  agencyId: string;
  role: StaffRole;
  isLead: boolean;
  name: string;
}

const effectiveRole = (a: Actor): StaffRole => (a.isLead ? "MANAGER" : a.role);

/** Top-level fields whose value differs between two versions of a record (timestamps ignored). */
export function changedFields(before: Record<string, unknown> | null, after: Record<string, unknown>): string[] {
  const keys = new Set([...Object.keys(before ?? {}), ...Object.keys(after)]);
  keys.delete("updatedAt");
  keys.delete("id");
  return [...keys].filter((k) => JSON.stringify(before?.[k]) !== JSON.stringify(after[k]));
}

/** Returns null when the change is allowed, or the reason it is refused. */
export function canWrite(
  actor: Actor,
  collection: Collection,
  id: string,
  before: Record<string, unknown> | null,
  after: Record<string, unknown>,
): string | null {
  const role = effectiveRole(actor);
  if (collection === "settings" && SETTINGS_DOC[id]?.includes(actor.role)) return null;
  const rule = WRITE[role][collection];
  if (!rule) return `${actor.role.toLowerCase()} can't change ${collection}`;
  if (rule === "all") return null;
  if (!before) return `${actor.role.toLowerCase()} can't create ${collection}`;
  const extra = changedFields(before, after).filter((k) => !rule.includes(k));
  return extra.length ? `${actor.role.toLowerCase()} can't change ${extra.join(", ")} on ${collection}` : null;
}

/** Deleting is rarer: managers, plus content for their own posts and sales when merging duplicate leads. */
export function canDelete(actor: Actor, collection: Collection): string | null {
  const role = effectiveRole(actor);
  if (role === "MANAGER") return null;
  if (collection === "content" && role === "CONTENT") return null;
  if (collection === "leads" && role === "SALES") return null;
  return `${actor.role.toLowerCase()} can't delete ${collection}`;
}
