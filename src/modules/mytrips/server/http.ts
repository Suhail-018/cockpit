import "server-only";
import type { NextResponse } from "next/server";

/** The trip the traveller last opened (a code, not a secret): the page opens on it next time. */
export const CODE_COOKIE = "fw-trips.code";
export function rememberCode(res: NextResponse, code: string | null): NextResponse {
  if (code) res.cookies.set(CODE_COOKIE, code, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30 });
  else res.cookies.delete(CODE_COOKIE);
  return res;
}
/** Copies the session cookies Better Auth set on its own response onto ours. Call it last: setting a cookie through
 *  NextResponse.cookies afterwards would rewrite the set-cookie header without them. */
export function passCookies(from: Response, to: NextResponse): NextResponse {
  for (const c of from.headers.getSetCookie()) to.headers.append("set-cookie", c);
  return to;
}
