import type { NextConfig } from "next";

// Only for running the cockpit on its own. In the app, keep the app's own next.config.ts: the cockpit needs nothing
// in it (its routes set their own security headers).
const config: NextConfig = { poweredByHeader: false };

export default config;
