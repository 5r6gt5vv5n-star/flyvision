import type { MetadataRoute } from "next";
import { isBeijingSection } from "@/lib/beijing-sections";
import { prisma } from "@/lib/prisma";
import { publicPages, visibilityKey } from "@/lib/public-pages";
import { siteUrl } from "@/lib/seo";
import { publishedNewsWhere } from "@/lib/site-content";

// Publication times and visibility switches can change without a deployment.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const paths = new Set<string>();
  for (const [path] of publicPages) {
    if (path !== "/search") paths.add(path);
  }

  const visibility = new Map<string, unknown>();
  if (process.env.DATABASE_URL) {
    const [news, settings] = await Promise.all([
      prisma.news.findMany({
        where: publishedNewsWhere(),
        select: { slug: true, href: true },
        orderBy: { slug: "asc" },
      }),
      prisma.siteSetting.findMany({
        where: { key: { startsWith: visibilityKey("") } },
        select: { key: true, value: true },
      }),
    ]);
    for (const setting of settings) visibility.set(setting.key, setting.value);
    for (const { slug, href } of news) {
      // Only local article pages, never external links or arbitrary CMS URLs.
      if (!slug || /[/?#\\]/.test(slug) || slug === "." || slug === "..") continue;
      const path = "/news/" + encodeURIComponent(slug);
      if (!href || href === path || href === "/news/" + slug) paths.add(path);
    }
  }

  const entries: MetadataRoute.Sitemap = [];
  for (const path of paths) {
    const visible = visibility.get(visibilityKey(path));
    if (isBeijingSection(path) ? visible !== true : visible === false) continue;
    entries.push({ url: new URL(path, siteUrl).href });
  }
  return entries;
}
