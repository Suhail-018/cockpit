import "server-only";
import { statSync } from "node:fs";
import path from "node:path";

const json = (v: unknown) =>
  JSON.stringify(v)
    .replace(/</g, "\\u003c")
    .replace(/[\u2028\u2029]/g, (c) => (c === "\u2028" ? "\\u2028" : "\\u2029"));

function assetV(rel: string): string {
  try {
    return String(Math.floor(statSync(path.join(process.cwd(), "public", rel)).mtimeMs / 1000));
  } catch {
    return "1";
  }
}

export interface QuotePageBoot {
  quoteId: string;
  unlocked: boolean;
  staffPreview?: boolean;
  demo: boolean;
  teaser?: unknown;
  proposal?: unknown;
  notFound?: boolean;
}

export function quoteProposalPage(boot: QuotePageBoot): string {
  const cssV = assetV("my-trips/quote-proposal.css");
  const jsV = assetV("my-trips/quote-proposal.js");
  const title = boot.notFound
    ? "Proposal Not Found · Four Winds"
    : `Proposal ${boot.quoteId.replace(/[^A-Za-z0-9-]/g, "")} · Four Winds Travel`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${title}</title>
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#faf9f5">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/my-trips/quote-proposal.css?v=${cssV}">
</head>
<body>
<div id="qp-root"></div>
<div id="qp-modal-root"></div>
<div id="qp-toast" role="status" aria-live="polite"></div>
<script>window.__FW_QP__=${json(boot)};</script>
<script src="/my-trips/quote-proposal.js?v=${jsV}"></script>
<noscript><p style="padding:32px;font-family:sans-serif">Please enable JavaScript to view and respond to your Four Winds travel proposal.</p></noscript>
</body>
</html>`;
}
