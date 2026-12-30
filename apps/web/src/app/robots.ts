import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL || "https://solar.primenexttech.solutions";

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/feed", "/vendors", "/vendors/*", "/terms", "/privacy"],
        disallow: ["/api/", "/my-submissions", "/login", "/admin/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
