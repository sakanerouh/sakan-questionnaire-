import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  // The v2 report PDF reads its fonts and logo from /public by computed file names,
  // and @sparticuz/chromium finds its compressed browser in bin/ at runtime, so the
  // tracer cannot find these files on its own.
  outputFileTracingIncludes: {
    "/api/report/\\[id\\]/pdf": [
      "./public/fonts/**/*",
      "./public/brand/**/*",
      "./node_modules/@sparticuz/chromium/bin/**/*",
    ],
  },
  async redirects() {
    return [
      {
        source: "/fr/:path*",
        destination: "/en/:path*",
        permanent: false,
      },
    ];
  },
};

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

export default withNextIntl(nextConfig);
