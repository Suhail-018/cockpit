import type { NextRequest } from "next/server";
import { handleVariantGet } from "@/modules/site/server/variant";
import { V3_ELEVENLABS_PAGES } from "@/modules/site/v3_elevenlabs/pages";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, ctx: { params: Promise<{ slug?: string[] }> }) {
  return handleVariantGet(req, ctx, "/v3-elevenlabs", V3_ELEVENLABS_PAGES);
}
