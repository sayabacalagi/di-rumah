export const dynamic = "force-dynamic";
import type { MetadataRoute } from "next";
import { getAllOrganSystems } from "@/lib/content/obsidian";

const BASE_URL = "https://di-rumah.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: BASE_URL, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${BASE_URL}/materi`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${BASE_URL}/feed`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${BASE_URL}/communities`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${BASE_URL}/ranking`, lastModified: now, changeFrequency: "daily", priority: 0.6 },
  ];

  const systems = getAllOrganSystems();
  const systemRoutes: MetadataRoute.Sitemap = [];
  const lessonRoutes: MetadataRoute.Sitemap = [];

  for (const sys of systems) {
    systemRoutes.push({
      url: `${BASE_URL}/materi/${sys.slug}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    });

    for (const lesson of sys.lessons) {
      lessonRoutes.push({
        url: `${BASE_URL}/materi/${sys.slug}/${lesson.slug}`,
        lastModified: now,
        changeFrequency: "monthly",
        priority: 0.75,
      });
    }
  }

  return [...staticRoutes, ...systemRoutes, ...lessonRoutes];
}
