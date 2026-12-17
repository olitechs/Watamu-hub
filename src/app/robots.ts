import type { MetadataRoute } from "next";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://watamuhub.example";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Private dashboards, sign-in screens and API routes (incl. calendar
        // subscription tokens) should never be crawled or indexed.
        disallow: ["/admin", "/villas/dashboard", "/villas/login", "/api/"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
