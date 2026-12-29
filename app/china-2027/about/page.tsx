import { pageMetadata } from "@/lib/seo";
import LinkArrow from "@/components/LinkArrow";
import {getLocale} from "@/lib/locale";

import { SiteText, SiteValue } from "@/components/VisualContent";
import Link from "next/link";
import MediaSlot from "@/components/MediaSlot";

export async function generateMetadata() {
  const locale = await getLocale();
  return pageMetadata("/china-2027/about", locale,
    locale === "en" ? "About Flyvision China 2027" : "О выпуске Flyvision China 2027",
    locale === "en" ? "Discover the Beijing inspiration behind Flyvision China 2027, meet the performers and follow the latest news." : "Чем Пекин вдохновил команду Flyvision China 2027. История выпуска, новости и участники концерта.",
  );
}, await getLocale());
}

const sections = [
  {
    eyebrow: "ОБНОВЛЕНИЯ",
    title: "Новости",
    description: "Подтверждённые новости по мере подготовки выпуска.",
    href: "/china-2027/news",
    image: "/images/beijing-news-bg-v3.jpg",
    imageAlt: "Красные китайские фонари",
  },
  {
    eyebrow: "КОМАНДА",
    title: "Участники",
    description: "Артисты, песни и гостевые номера.",
    href: "/china-2027/participants",
    image: null,
    imageAlt: "",
  },
  {
    eyebrow: "ПЕКИН · КИТАЙ",
    title: "Место проведения",
    description: "Пекин, Китай. Информация о городе и контакты команды.",
    href: "/venue",
    image: "/images/china-venue-3.jpg",
    imageAlt: "",
  },
];

export default function ChinaAboutPage() {
  return (
    <main className="fv-media-page fv-container">
      <div className="edition-overview">
        <header className="edition-intro">
          <p className="fv-eyebrow"><SiteText contentId="visual:text:app_china-2027_about_page:1fk5ugc" fallback={"FLYVISION CHINA · ПЕКИН 2027"}/></p>
          <h1><SiteText contentId="visual:text:app_china-2027_about_page:ujjg8u" fallback={"Информация о выпуске"}/></h1>
          <p className="fv-media-intro"><SiteText contentId="visual:text:app_china-2027_about_page:2e849m" fallback={"Пекин, Китай · Новости, участники и место проведения."}/></p>
        </header>

        <div className="china-about-grid">
          {sections.map((section) => (
            <Link
              key={section.title}
              href={section.href}
              className={`china-about-card${section.image ? "" : " china-about-card--quiet"}`}
            >
              <MediaSlot contentId={"visual:image:china-about:"+ (section.href.endsWith("/news")?"news":section.href.endsWith("/participants")?"participants":"venue")} src={section.image} alt={section.imageAlt} ratio="16 / 9" className="china-about-media"/>
              <span className="china-about-card-shade" aria-hidden="true" />
              <span className="china-about-card-content">
                <span className="china-about-card-eyebrow"><SiteValue scope="app_china-2027_about_page" value={section.eyebrow}/></span>
                <span className="china-about-card-title"><SiteValue scope="app_china-2027_about_page" value={section.title}/></span>
                <span className="china-about-card-description"><SiteValue scope="app_china-2027_about_page" value={section.description}/></span>
                <span className="china-about-card-link"><SiteText contentId="visual:text:app_china-2027_about_page:h0pmw4" fallback={"Открыть "}/><span aria-hidden="true"><LinkArrow/></span></span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
