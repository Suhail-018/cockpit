import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/modules/cockpit/server/auth";

export const dynamic = "force-dynamic";

/** The cockpit's own sign-in endpoints, at /api/cockpit/auth/* (the app's /api/auth stays its own). */
export const { GET, POST } = toNextJsHandler((req) => getAuth().handler(req));
