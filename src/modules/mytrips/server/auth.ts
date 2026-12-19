import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { phoneNumber } from "better-auth/plugins";
import { getPrisma } from "@/modules/cockpit/server/db";
import { getEnv, isDemo } from "@/modules/cockpit/server/env";
import { sendSms } from "@/modules/cockpit/server/sms";

/**
 * Traveller sign-in for My Trips: the booking code and the phone number on the booking, then a 6-digit code by SMS.
 * A Better Auth instance of its own, so a traveller and a member of staff can be signed in in the same browser:
 * its cookies are fw-trips.*, the cockpit's are fw-cockpit.*. It shares the cockpit schema's sign-in tables.
 * A traveller account can never open the cockpit (that needs a staff record), and a staff account has no trips.
 *
 * Its endpoints are not exposed over HTTP: the routes in app/api/my-trips/sign-in call it on the server after
 * checking the booking code, so nobody can make it send a code to a number that is not on a booking.
 */

/** The last code sent to each phone, kept only in the demo so the sign-in screen can show it. */
export const demoCodes = new Map<string, string>();

function create() {
  const env = getEnv();
  return betterAuth({
    appName: "Four Winds My Trips",
    secret: env.COCKPIT_AUTH_SECRET,
    baseURL: env.COCKPIT_URL,
    basePath: "/api/my-trips/auth",
    database: prismaAdapter(getPrisma(), { provider: "postgresql" }),
    emailAndPassword: { enabled: false },
    session: { expiresIn: 60 * 60 * 24 * 14, updateAge: 60 * 60 * 24 },
    rateLimit: { enabled: false }, // limits live in the sign-in routes, which are the only way in
    advanced: { cookiePrefix: "fw-trips" },
    plugins: [
      phoneNumber({
        otpLength: 6,
        expiresIn: 300,
        allowedAttempts: 5,
        sendOTP: async ({ phoneNumber: to, code }) => {
          if (isDemo()) demoCodes.set(to, code);
          await sendSms(to, `Four Winds My Trips: your code is ${code}. It expires in 5 minutes. We never ask for it by phone.`);
        },
        signUpOnVerification: {
          getTempEmail: (p) => `${p.replace(/\D/g, "")}@my-trips.fourwinds.example`,
          getTempName: (p) => p,
        },
      }),
    ],
  });
}

type TripsAuth = ReturnType<typeof create>;
let cached: TripsAuth | undefined;
/** Built on first use, like the cockpit's (see cockpit/server/env.ts). */
export const getTripsAuth = (): TripsAuth => (cached ??= create());

/** The signed-in traveller's verified phone number, or null. */
export async function getTravellerPhone(headers: Headers): Promise<{ userId: string; phone: string } | null> {
  const s = await getTripsAuth().api.getSession({ headers });
  const u = s?.user as { id: string; phoneNumber?: string | null; phoneNumberVerified?: boolean | null } | undefined;
  return u?.phoneNumber && u.phoneNumberVerified ? { userId: u.id, phone: u.phoneNumber } : null;
}
