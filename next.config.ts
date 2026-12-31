import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@prisma/adapter-pg", "pg"],
  // Browser automation and some local setups hit 127.0.0.1 while `next dev` binds as localhost.
  allowedDevOrigins: ["127.0.0.1"],
  experimental: {
    agentFeedback: true,
    // Task attachments allow files up to 10 MB, but the proxy's default
    // buffered-body limit is also 10 MB — a max-size file plus multipart
    // overhead exceeds it and the body is truncated before the route can
    // validate it. Give the proxy headroom; the route still enforces the
    // real 10 MB per-file limit itself.
    proxyClientMaxBodySize: "12mb",
    // Auth redirects inside Suspense trip automatic instant validation (Next.js false positive).
    // Validate only segments that opt in with `export const instant`.
    instantInsights: {
      validationLevel: "manual-warning",
    },
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
