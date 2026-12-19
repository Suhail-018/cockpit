import type { NextRequest } from "next/server";
import { handleVariantGet } from "@/modules/site/server/variant";
import { V3_HYBRID_CLAUDE_PAGES } from "@/modules/site/v3_hybrid_claude/pages";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, ctx: { params: Promise<{ slug?: string[] }> }) {
  return handleVariantGet(req, ctx, "/v3-hybrid-claude", V3_HYBRID_CLAUDE_PAGES);
}
