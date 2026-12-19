import { V3_4W_FLAGSHIP_PLAN_HTML } from "@/modules/site/v3_4w_flagship/plan";

export const dynamic = "force-static";

export function GET() {
  return new Response(V3_4W_FLAGSHIP_PLAN_HTML, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
