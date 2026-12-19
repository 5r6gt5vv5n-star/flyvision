import LinkArrow from "@/components/LinkArrow";
import {localizePublicMetadata} from "@/lib/public-metadata";

import {publicText} from "@/lib/public-language";
import {getLocale} from "@/lib/locale";

import { SiteBox, SiteText } from "@/components/VisualContent";
import Link from "next/link";

export async function generateMetadata() {
  return localizePublicMetadata({
  title: "Flyvision China — Пекин 2027",
  description: "Следующий выпуск Flyvision оформлен в теме China · Пекин 2027.",
}, await getLocale());
}

export default async function BeijingNewsPage() {
  const uiLocale=await getLocale();

  return (
    <main className="beijing-news-page">
      <div className="beijing-news-container">
        <section className="beijing-news-row">
          <div className="beijing-news-text">
            <p className="beijing-news-kicker"><SiteText contentId="visual:text:app_news_beijing_page:lg733h" fallback={"СЛЕДУЮЩИЙ ВЫПУСК · 2027"}/></p>
            <h1 className="beijing-news-title"><SiteText contentId="visual:text:app_news_beijing_page:wc2kpb" fallback={"FLYVISION CHINA В ПЕКИНЕ"}/></h1>
            <p><SiteText contentId="visual:text:app_news_beijing_page:91oy5v" fallback={"Пекин — творческая айдентика следующего выпуска. Дата, фактическая площадка и программа появятся после подтверждения."}/></p>
            <Link href="/china-2027" className="beijing-news-link"><SiteText contentId="visual:text:app_news_beijing_page:1rfj6og" fallback={"О проекте Flyvision China "}/><span aria-hidden="true"><LinkArrow/></span>
            </Link>
          </div>
          <SiteBox contentId="visual:image:app_news_beijing_page:wxujab" as="div"
            className="beijing-news-photo"
            role="img"
            aria-label={publicText("Вид на архитектуру Пекина",uiLocale)}
            style={{ backgroundImage: 'url("/images/china-venue-1.jpg")' }}
          />
        </section>

        <section className="beijing-news-row beijing-news-row--reverse">
          <div className="beijing-news-text">
            <p className="beijing-news-kicker"><SiteText contentId="visual:text:app_news_beijing_page:1to4ply" fallback={"КИТАЙ · ПЕКИН"}/></p>
            <h2 className="beijing-news-title"><SiteText contentId="visual:text:app_news_beijing_page:i7q1um" fallback={"НОВАЯ ГЛАВА FLYVISION"}/></h2>
            <p><SiteText contentId="visual:text:app_news_beijing_page:q5ghkb" fallback={"Новый выпуск использует китайскую культурную айдентику. Подробности программы будут опубликованы по мере подготовки."}/></p>
          </div>
          <SiteBox contentId="visual:image:app_news_beijing_page:1pcf86u" as="div"
            className="beijing-news-photo"
            role="img"
            aria-label={publicText("Городской пейзаж Пекина",uiLocale)}
            style={{ backgroundImage: 'url("/images/china-section-2.jpg")' }}
          />
        </section>
      </div>
    </main>
  );
}
