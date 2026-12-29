import { newsHref } from "@/lib/news-href";
import { pageMetadata } from "@/lib/seo";

import { SiteText } from "@/components/VisualContent";
import { getLocale } from "@/lib/locale";
import Link from "next/link";
import MediaSlot from "@/components/MediaSlot";
import { getPublishedNews, localized, localImagePath } from "@/lib/site-content";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const locale = await getLocale();
  return pageMetadata("/news", locale,
    locale === "en" ? "Flyvision Song Contest news" : "Новости Flyvision Song Contest",
    locale === "en" ? "Follow Flyvision Song Contest news, preparations for upcoming shows and stories from the performers." : "Новости музыкального конкурса Flyvision, подготовка новых выпусков и истории участников.",
  );
}

export default async function NewsPage() {
  const locale=await getLocale();
  const t=(ru:string,en:string)=>locale==="en"?en:ru;
  const news = await getPublishedNews();
  return <main className="fv-media-page fv-container"><p className="fv-eyebrow"><SiteText contentId="visual:text:app_news_page:1ndumy0" fallback={"Flyvision"}/></p><h1><SiteText contentId="visual:text:app_news_page:1h62df5" fallback={t("Новости","News")}/></h1>
    {news.length > 0 ? <div className="fv-media-grid fv-news-grid">{news.map(item => <Link className="fv-media-card" key={item.id} href={newsHref(item)}>
      <MediaSlot contentId={`visual:record:news:${item.id}:coverUrl`} src={item.coverUrl} />
      <h2>{localized(item.titleI18n,locale)}</h2><p>{item.category || "Flyvision"}</p>
    </Link>)}</div> : <div className="fv-empty-news"><Link href="/news/beijing" className="fv-media-card"><MediaSlot contentId="visual:image:app_news_page:n9nrcw" src="/images/beijing-news-bg-v3.jpg" ratio="16 / 9"/><h2><SiteText contentId="visual:text:app_news_page:z7klik" fallback={t("Flyvision China · Пекин 2027","Flyvision China · Beijing 2027")}/></h2></Link></div>}
  </main>;
}
