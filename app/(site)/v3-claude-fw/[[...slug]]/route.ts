import type { NextRequest } from "next/server";
import { handleVariantGet } from "@/modules/site/server/variant";
import { V3_CLAUDE_FW_PAGES } from "@/modules/site/v3_claude_fw/pages";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, ctx: { params: Promise<{ slug?: string[] }> }) {
  return handleVariantGet(req, ctx, "/v3-claude-fw", V3_CLAUDE_FW_PAGES);
}
