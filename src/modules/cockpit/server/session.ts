import "server-only";
import { getAuth } from "./auth";
import { prisma } from "./db";
import type { Actor } from "./permissions";

export class AuthError extends Error {
  constructor(public status: 401 | 403, public code: "unauthenticated" | "forbidden", message: string) {
    super(message);
  }
}

/** The signed-in member of staff, or null. Every route that touches cockpit records starts here. */
export async function getStaff(headers: Headers): Promise<Actor | null> {
  const session = await getAuth().api.getSession({ headers });
  if (!session) return null;
  const staff = await prisma.staff.findUnique({ where: { userId: session.user.id } });
  if (!staff || !staff.isActive) return null;
  return {
    userId: session.user.id,
    staffId: staff.id,
    cockpitId: staff.cockpitId,
    agencyId: staff.agencyId,
    role: staff.role,
    isLead: staff.isLead,
    name: staff.name,
  };
}

export async function requireStaff(headers: Headers): Promise<Actor> {
  const actor = await getStaff(headers);
  if (!actor) throw new AuthError(401, "unauthenticated", "Sign in to use the cockpit");
  return actor;
}
