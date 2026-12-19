import type { NextRequest } from "next/server";
import { handleVariantGet } from "@/modules/site/server/variant";
import { V3_BEST_SIMPLE_PAGES } from "@/modules/site/v3_best_simple/pages";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, ctx: { params: Promise<{ slug?: string[] }> }) {
  return handleVariantGet(req, ctx, "/v3-best-simple", V3_BEST_SIMPLE_PAGES);
}
