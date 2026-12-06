// next.config.ts · updated 06.12.2026 07:20 (Asia/Jerusalem) — build stamp: build time (Israel) + commit id,
// baked in at build so the top bar can show which version is live.
import type { NextConfig } from "next";

const BUILD_TIME = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jerusalem", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date()).replace(",", "");
const BUILD_COMMIT = (process.env.VERCEL_GIT_COMMIT_SHA || "local").slice(0, 7);

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_BUILD_TIME: BUILD_TIME, NEXT_PUBLIC_BUILD_COMMIT: BUILD_COMMIT },
};

export default nextConfig;
