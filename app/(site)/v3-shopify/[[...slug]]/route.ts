import type { NextRequest } from "next/server";
import { handleVariantGet } from "@/modules/site/server/variant";
import { V3_SHOPIFY_PAGES } from "@/modules/site/v3_shopify/pages";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, ctx: { params: Promise<{ slug?: string[] }> }) {
  return handleVariantGet(req, ctx, "/v3-shopify", V3_SHOPIFY_PAGES);
}
