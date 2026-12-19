import { NextResponse } from "next/server";
import { V3_4W_FLAGSHIP_FLIGHTS_HTML } from "@/modules/site/v3_4w_flagship/flights";

export const dynamic = "force-static";

export async function GET() {
  return new NextResponse(V3_4W_FLAGSHIP_FLIGHTS_HTML, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
