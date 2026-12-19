import { NextResponse, type NextRequest } from "next/server";

/** Only for running the cockpit on its own: / opens the cockpit. Not copied into the app (its / stays its own). */
export function GET(req: NextRequest) {
  return NextResponse.redirect(new URL("/cockpit", req.url));
}
