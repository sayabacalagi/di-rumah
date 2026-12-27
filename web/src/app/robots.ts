export const dynamic = "force-dynamic";
import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/auth",
        "/messages",
        "/notifications",
        "/bookmarks",
        "/settings",
        "/raport",
        "/offline",
      ],
    },
    sitemap: "https://di-rumah.com/sitemap.xml",
  };
}
