export default {
  devIndicators: false,
  poweredByHeader: false,
  serverExternalPackages: ["pg", "nodemailer", "sharp"],
  async headers() {
    return [
      ...["/admin/:path*","/api/:path*","/health"].map((source) => ({
        source, headers: [{key:"X-Robots-Tag", value:"noindex, nofollow"}],
      })),
      {
        source: "/:path*",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};
