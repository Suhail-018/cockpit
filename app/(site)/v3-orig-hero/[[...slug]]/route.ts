import type { NextRequest } from "next/server";
import { handleVariantGet } from "@/modules/site/server/variant";
import { V3_ORIG_HERO_PAGES } from "@/modules/site/v3_orig_hero/pages";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, ctx: { params: Promise<{ slug?: string[] }> }) {
  return handleVariantGet(req, ctx, "/v3-orig-hero", V3_ORIG_HERO_PAGES);
}
