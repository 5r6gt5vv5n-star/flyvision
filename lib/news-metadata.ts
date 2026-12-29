import type { Metadata } from "next";
import { getLocale } from "./locale";
import { prisma } from "./prisma";
import { pageMetadata } from "./seo";
import { publishedNewsWhere, localized, localImagePath } from "./site-content";

export async function newsMetadata(slug: string, chinaOnly = false): Promise<Metadata> {
  const missing = { robots: { index: false, follow: true } };
  if (!process.env.DATABASE_URL) return missing;
  const item = await prisma.news.findFirst({
    where: {
      ...publishedNewsWhere(), slug,
      ...(chinaOnly ? { event: { slug: "china-2027", published: true, deletedAt: null } } : {}),
    },
    select: { titleI18n: true, excerptI18n: true, bodyI18n: true, coverUrl: true },
  }).catch(() => null);
  if (!item) return missing;
  const locale = await getLocale();
  const title = localized(item.titleI18n, locale) || "Flyvision";
  const summary = localized(item.excerptI18n, locale) || localized(item.bodyI18n, locale) || title;
  const description = summary.replace(/\s+/g, " ").trim();
  return pageMetadata("/news/" + encodeURIComponent(slug), locale, title,
    description.length > 170 ? description.slice(0, 167).trimEnd() + "…" : description,
    localImagePath(item.coverUrl, "/images/hero-bg-beijing.jpg"),
  );
}
