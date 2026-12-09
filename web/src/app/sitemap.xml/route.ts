import { getAllOrganSystems } from "@/lib/content/obsidian";

export const dynamic = "force-dynamic";

const BASE_URL = "https://di-rumah.com";

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const lastmod = new Date().toISOString();
  const urls: Array<{ loc: string; changefreq: string; priority: string }> = [
    { loc: BASE_URL, changefreq: "daily", priority: "1.0" },
    { loc: `${BASE_URL}/materi`, changefreq: "weekly", priority: "0.9" },
    { loc: `${BASE_URL}/feed`, changefreq: "daily", priority: "0.8" },
    { loc: `${BASE_URL}/communities`, changefreq: "weekly", priority: "0.7" },
    { loc: `${BASE_URL}/ranking`, changefreq: "daily", priority: "0.6" },
  ];

  const systems = getAllOrganSystems();
  for (const sys of systems) {
    urls.push({
      loc: `${BASE_URL}/materi/${sys.slug}`,
      changefreq: "weekly",
      priority: "0.85",
    });
    for (const lesson of sys.lessons) {
      urls.push({
        loc: `${BASE_URL}/materi/${sys.slug}/${lesson.slug}`,
        changefreq: "monthly",
        priority: "0.75",
      });
    }
  }

  const body = urls
    .map(
      (u) =>
        `  <url>\n    <loc>${escapeXml(u.loc)}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>`;

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
