import type { NextRequest } from "next/server";
import { handleVariantGet } from "@/modules/site/server/variant";
import { V3_HYBRID_4W_PAGES } from "@/modules/site/v3_hybrid_4w/pages";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, ctx: { params: Promise<{ slug?: string[] }> }) {
  return handleVariantGet(req, ctx, "/v3-hybrid-4w", V3_HYBRID_4W_PAGES);
}
