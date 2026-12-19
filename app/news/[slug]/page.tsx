
import { SiteText } from "@/components/VisualContent";
import {recordVisualId} from "@/lib/visual-content";
import {getLocale} from "@/lib/locale";
import type { Metadata } from "next";
import MediaSlot from "@/components/MediaSlot";
import { notFound } from "next/navigation";
import { publishedNewsWhere } from "@/lib/site-content";
import { prisma } from "@/lib/prisma";
import { localized, localImagePath } from "@/lib/site-content";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const uiLocale=await getLocale();

  const { slug } = await params;
  if (!process.env.DATABASE_URL) return { title: "Материал не найден" };
  try {
    const item = await prisma.news.findFirst({ where: { ...publishedNewsWhere(), slug } });
    return item ? { title: localized(item.titleI18n,uiLocale), description: localized(item.excerptI18n,uiLocale) || undefined } : { title: "Материал не найден" };
  } catch {
    return { title: "Материал не найден" };
  }
}

export default async function ManagedNewsArticle({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!process.env.DATABASE_URL) notFound();
  const item = await prisma.news.findFirst({ where: { ...publishedNewsWhere(), slug } }).catch(() => null);
  if (!item) notFound();
  const locale=await getLocale();
  const title = localized(item.titleI18n,locale);
  const field=(property:string)=>recordVisualId("news",item.id,property);
  const cover = item.coverUrl;
  return (
    <main className="managed-news-page">
      <article className="managed-news-article">
        <MediaSlot contentId={field("coverUrl")} src={cover} ratio="16 / 9" className="managed-news-cover" />
        <div className="managed-news-copy">
          <p className="admin-eyebrow"><SiteText contentId={field("category")} fallback={item.category??""}/></p>
          <h1><SiteText contentId={field("titleI18n")} fallback={title}/></h1>
          <p className="managed-news-excerpt"><SiteText contentId={field("excerptI18n")} fallback={localized(item.excerptI18n,locale)}/></p>
          <div className="managed-news-body"><SiteText contentId={field("bodyI18n")} fallback={localized(item.bodyI18n,locale)||"Материал скоро появится."}/></div>
          <a className="managed-news-back" href="/news"><SiteText contentId="visual:text:app_news_slug_page:eid1sb" fallback={"← Ко всем материалам"}/></a>
        </div>
      </article>
    </main>
  );
}
