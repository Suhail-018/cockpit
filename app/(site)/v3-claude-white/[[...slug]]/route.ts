import type { NextRequest } from "next/server";
import { handleVariantGet } from "@/modules/site/server/variant";
import { V3_CLAUDE_WHITE_PAGES } from "@/modules/site/v3_claude_white/pages";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, ctx: { params: Promise<{ slug?: string[] }> }) {
  return handleVariantGet(req, ctx, "/v3-claude-white", V3_CLAUDE_WHITE_PAGES);
}
