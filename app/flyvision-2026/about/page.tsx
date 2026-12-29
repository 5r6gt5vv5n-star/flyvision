import ConcertNote from "@/components/ConcertNote";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import LinkArrow from "@/components/LinkArrow";
import MediaSlot from "@/components/MediaSlot";
import { SiteText } from "@/components/VisualContent";
import { archiveCards, overview } from "@/lib/archive-overview";
import { getLocale } from "@/lib/locale";

export async function generateMetadata() {
  const locale = await getLocale();
  return pageMetadata("/flyvision-2026/about", locale,
    locale === "en" ? "About the first edition" : "О первом выпуске",
    locale === "en" ? "The story and programme of the first Flyvision show at Kompas camp on 16 June 2026." : "Как прошёл первый концерт Flyvision в лагере «Компас» 16 июня 2026 года. Программа и история выпуска.",
  );
}
function text(field: typeof overview.title) {
  return (
    <SiteText
      contentId={field.id}
      fallback={field.initial}
      english={field.english}
    />
  );
}
export default function ArchiveOverview() {
  return (
    <main className="fv-media-page fv-container">
      <div className="edition-overview archive-overview">
        <header className="edition-intro">
          <p className="fv-eyebrow">{text(overview.eyebrow)}</p>
          <h1>{text(overview.title)}</h1>
          <p className="fv-media-intro">{text(overview.intro)}</p>
        </header>
        <div className="china-about-grid">
          {archiveCards.map((card) => (
            <Link key={card.href} href={card.href} className="china-about-card">
              <MediaSlot
                contentId={card.image.id}
                src={card.image.initial}
                ratio="16 / 9"
                className="china-about-media"
              />
              <span className="china-about-card-content">
                <span className="china-about-card-eyebrow">
                  {text(card.eyebrow)}
                </span>
                <span className="china-about-card-title">
                  {text(card.title)}
                </span>
                <span className="china-about-card-description">
                  {text(card.description)}
                </span>
                <span className="china-about-card-link">
                  {text(overview.open)}
                  <span aria-hidden="true">
                    <LinkArrow />
                  </span>
                </span>
              </span>
            </Link>
          ))}
        </div>
      </div>
      <ConcertNote/>
    </main>
  );
}
