import type { NextRequest } from "next/server";
import { handleVariantGet } from "@/modules/site/server/variant";
import { V3_4W_ORIG_PPLX_PAGES } from "@/modules/site/v3_4w_orig_pplx/pages";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, ctx: { params: Promise<{ slug?: string[] }> }) {
  return handleVariantGet(req, ctx, "/v3-4w-orig-pplx", V3_4W_ORIG_PPLX_PAGES);
}
