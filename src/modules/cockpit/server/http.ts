import "server-only";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { ConfigError } from "./env";
import { RecordError } from "./records";
import { AuthError } from "./session";

/**
 * Headers on every cockpit response. They are set here, by the cockpit itself, so the app's next.config.ts
 * does not need to change: staff data is never cached and the pages cannot be framed by another site.
 */
export const SECURITY_HEADERS: Record<string, string> = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
};

export function json(body: unknown, init: { status?: number } = {}): NextResponse {
  return NextResponse.json(body, { status: init.status, headers: SECURITY_HEADERS });
}

export function html(body: string, status = 200): NextResponse {
  return new NextResponse(body, { status, headers: { ...SECURITY_HEADERS, "Content-Type": "text/html; charset=utf-8" } });
}

/** One error envelope for every cockpit route: { ok:false, code, message }. */
export function fail(e: unknown): NextResponse {
  if (e instanceof AuthError || e instanceof RecordError) {
    return json({ ok: false, code: e.code, message: e.message }, { status: e.status });
  }
  if (e instanceof ConfigError) {
    console.error(e.message);
    return json({ ok: false, code: "not_set_up", message: "The cockpit is not set up yet — see docs/cockpit/MERGE.md" }, { status: 503 });
  }
  if (e instanceof ZodError) {
    return json({ ok: false, code: "invalid_argument", message: e.issues.map((i) => i.message).join("; ") }, { status: 400 });
  }
  console.error(e);
  return json({ ok: false, code: "unavailable", message: "Something went wrong on the server" }, { status: 500 });
}

export const clientMeta = (h: Headers) => ({ ip: h.get("x-forwarded-for")?.split(",")[0]?.trim(), ua: h.get("user-agent") ?? undefined });
