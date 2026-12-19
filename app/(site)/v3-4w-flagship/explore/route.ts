import { NextResponse } from "next/server";
import { V3_4W_FLAGSHIP_EXPLORE_HTML } from "@/modules/site/v3_4w_flagship/explore";

export const dynamic = "force-dynamic";

export function GET() {
  return new NextResponse(V3_4W_FLAGSHIP_EXPLORE_HTML, {
    status: 200,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}
