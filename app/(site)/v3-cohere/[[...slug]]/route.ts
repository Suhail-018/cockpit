import type { NextRequest } from "next/server";
import { handleVariantGet } from "@/modules/site/server/variant";
import { V3_COHERE_PAGES } from "@/modules/site/v3_cohere/pages";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, ctx: { params: Promise<{ slug?: string[] }> }) {
  return handleVariantGet(req, ctx, "/v3-cohere", V3_COHERE_PAGES);
}
