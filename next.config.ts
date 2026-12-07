import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  // The v2 report PDF reads its fonts and logo from /public by computed file names,
  // and @sparticuz/chromium finds its compressed browser in bin/ at runtime, so the
  // tracer cannot find these files on its own. The report generator reads Imane's
  // writing instructions from the repo root at runtime, so ship that file with it too.
  outputFileTracingIncludes: {
    "/api/report/\\[id\\]/pdf": [
      "./public/fonts/**/*",
      "./public/brand/**/*",
      "./node_modules/@sparticuz/chromium/bin/**/*",
    ],
    "/api/report/\\[id\\]/generate": ["./sakanbody-report-instructions.md"],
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
