import ConcertNote from "@/components/ConcertNote";
import { pageMetadata } from "@/lib/seo";
import {archiveNav,archiveSummary} from "@/lib/archive-overview";

import {publicText} from "@/lib/public-language";
import {getLocale} from "@/lib/locale";

import { SiteBox, SiteImage, SiteText, SiteValue } from "@/components/VisualContent";
import MediaSlot from "@/components/MediaSlot";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { getPublicEvent, localized } from "@/lib/site-content";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const locale = await getLocale();
  return pageMetadata("/flyvision-2026", locale,
    locale === "en" ? "Flyvision 2026 — the first show in Ulyanovsk" : "Flyvision 2026 — первый концерт в Ульяновске",
    locale === "en" ? "Explore the nine teams and guest performances at the first Flyvision Song Contest, held on 16 June 2026 at Kompas camp in Ulyanovsk." : "16 июня 2026 года в лагере «Компас» прошёл первый Flyvision Song Contest. В архиве собраны выступления девяти отрядов и гостевые номера.",
  );
}

export default async function Flyvision2026() {
  const uiLocale=await getLocale();

  const event=await getPublicEvent("flyvision-2026");
  const titleValue="ПЕРВЫЙ КОНЦЕРТ", dateValue="16 ИЮНЯ 2026 · УЛЬЯНОВСК · «КОМПАС»";
  const title = event ? localized(event.titleI18n,uiLocale) || titleValue : titleValue;
  const eventDate = event?.startsAt
    ? new Intl.DateTimeFormat(uiLocale, { day: "numeric", month: "long", year: "numeric" }).format(event.startsAt).toUpperCase()
    : null;
  const date = event
    ? [eventDate || publicText("16 июня 2026",uiLocale), publicText(event.city,uiLocale), event.venue ? `«${publicText(event.venue,uiLocale)}»` : null].filter(Boolean).join(" · ")
    : dateValue;
  const image = "/images/flyvision-bg-purple.jpg";
  const winner=event?await prisma.winner.findUnique({where:{eventId:event.id}}).catch(()=>null):null;
  return (
    <main className="page-2026-new">
      {/* ============ HERO ============ */}
      <SiteBox contentId="visual:image:concert.2026.image" as="section"
        className="hero-2026"
        style={{ backgroundImage: `linear-gradient(180deg, rgba(14, 11, 18, 0.08) 0%, rgba(14, 11, 18, 0.12) 48%, rgba(14, 11, 18, 0.64) 100%), url("${image}")` }}
      >
        <div className="hero-2026-inner">
          <SiteImage contentId="visual:image:app_flyvision-2026_page:vfqr02"
            src="/images/flyvision-2026-logo.png"
            alt="Flyvision 2026"
            className="hero-2026-logo"
          />

          <h1 className="hero-2026-title"><SiteText contentId="visual:text:concert.2026.title" fallback={title}/></h1>
          <p className="hero-2026-date"><SiteText contentId="visual:text:concert.2026.date" fallback={date}/></p>

          <Link href="/flyvision-2026/map" className="hero-2026-btn">
            <SiteText contentId="visual:text:concert.2026.button" fallback="ОТКРЫТЬ ГЛОБУС"/>
          </Link>
        </div>
      </SiteBox>

      <nav className="fv-archive-nav" aria-label={publicText("Разделы первого концерта",uiLocale)}><Link href="/flyvision-2026/about"><SiteText contentId={archiveNav.id} fallback={archiveNav.initial} english={archiveNav.english}/></Link><a href="#story"><SiteText contentId="visual:text:app_flyvision-2026_page:qctzyt" fallback={"История"}/></a><a href="#teams"><SiteText contentId="visual:text:app_flyvision-2026_page:1kzgjr" fallback={"Участники"}/></a><a href="#hosts"><SiteText contentId="visual:text:app_flyvision-2026_page:rmmhmr" fallback={"Ведущие и жюри"}/></a><a href="#results"><SiteText contentId="visual:text:app_flyvision-2026_page:exmikg" fallback={"Результаты"}/></a><a href="#gallery"><SiteText contentId="visual:text:app_flyvision-2026_page:1e0ncx4" fallback={"Медиа"}/></a></nav>
      <section id="story" className="fv-archive-story fv-container"><p className="fv-eyebrow"><SiteText contentId="visual:text:app_flyvision-2026_page:ssk6tp" fallback={"Первый концерт"}/></p><h2><SiteText contentId="visual:text:app_flyvision-2026_page:19qzg4l" fallback={"От идеи — к первой сцене"}/></h2><p><SiteText contentId={archiveSummary.id} fallback={archiveSummary.initial} english={archiveSummary.english}/></p><Link href="/about"><SiteText contentId="visual:text:app_flyvision-2026_page:1h11z32" fallback={"История проекта ↗"}/></Link></section>
            {/* ============ ДВЕ СЕКЦИИ — ОТРЯДЫ И ГОСТИ ============ */}
      <section id="teams" className="explore-section">
        <div className="explore-grid">
          <Link href="/flyvision-2026/groups" className="explore-card">
            <SiteBox contentId="visual:image:app_flyvision-2026_page:1yvg0im" as="div"
              className="explore-photo"
              style={{ backgroundImage: 'url("/images/slide-6.jpg")' }}
            />
            <div className="explore-overlay">
              <h3 className="explore-title"><SiteText contentId="visual:text:app_flyvision-2026_page:1gvon8b" fallback={"ОТРЯДЫ"}/></h3>
              <p className="explore-sub"><SiteText contentId="visual:text:app_flyvision-2026_page:1atokti" fallback={"9 отрядов · Россия, Норвегия и Беларусь"}/></p>
            </div>
          </Link>

          <Link href="/flyvision-2026/guests" className="explore-card">
            <SiteBox contentId="visual:image:app_flyvision-2026_page:1nmooy2" as="div"
              className="explore-photo"
              style={{ backgroundImage: 'url("/images/guests-2026.jpg")' }}
            />
            <div className="explore-overlay">
              <h3 className="explore-title"><SiteText contentId="visual:text:app_flyvision-2026_page:r7z5zj" fallback={"ГОСТИ"}/></h3>
              <p className="explore-sub"><SiteText contentId="visual:text:app_flyvision-2026_page:687sr" fallback={"Греция · Грузия · США"}/></p>
            </div>
          </Link>
        </div>
      </section>
      <section id="hosts" className="fv-archive-gallery fv-container"><div className="fv-section-head"><h2><SiteText contentId="visual:text:app_flyvision-2026_page:rcmvxs" fallback={"Ведущие и жюри"}/></h2></div><div className="fv-archive-people"><article><MediaSlot contentId="visual:image:app_flyvision-2026_page:zm6h8z" src="/images/hosts.jpg" alt={publicText("Ведущие конкурса",uiLocale)} ratio="4 / 3"/><h3><SiteText contentId="visual:text:app_flyvision-2026_page:168pjxl" fallback={"Ведущие"}/></h3></article><article><MediaSlot contentId="visual:image:app_flyvision-2026_page:s04voe" src="/images/judges.jpg" alt={publicText("Жюри конкурса",uiLocale)} ratio="4 / 3"/><h3><SiteText contentId="visual:text:app_flyvision-2026_page:158m9rb" fallback={"Жюри"}/></h3></article></div></section>
      <section id="results" className="fv-archive-story fv-container"><h2><SiteText contentId="visual:text:app_flyvision-2026_page:1czm4ee" fallback={"Результаты первого конкурса"}/></h2>{winner?<div className="fv-archive-people"><MediaSlot contentId={`visual:record:winner:${winner.id}:photoUrl`} src={winner.photoUrl} alt={winner.name} ratio="4 / 3"/><div><h3><SiteValue scope="app_flyvision-2026_page" value={winner.name}/></h3><p><SiteValue scope="app_flyvision-2026_page" value={winner.song}/></p></div></div>:<p><SiteText contentId="visual:text:app_flyvision-2026_page:sz5fkp" fallback={"Официальная итоговая таблица будет добавлена после проверки архивных материалов."}/></p>}</section>
      <section id="gallery" className="fv-archive-gallery fv-container"><div className="fv-section-head"><h2><SiteText contentId="visual:text:app_flyvision-2026_page:c6220u" fallback={"Моменты концерта"}/></h2><Link href="/media"><SiteText contentId="visual:text:app_flyvision-2026_page:22rbn5" fallback={"Медиа ↗"}/></Link></div><div className="fv-archive-photos"><MediaSlot ratio="3 / 4" sizes="(max-width: 540px) 72vw, 33vw" contentId="visual:image:app_flyvision-2026_page:1glf127" src="/images/slide-1.jpg" alt={publicText("Первый концерт Flyvision",uiLocale)} /><MediaSlot ratio="3 / 4" sizes="(max-width: 540px) 72vw, 33vw" contentId="visual:image:app_flyvision-2026_page:3nk1aa" src="/images/slide-2.jpg" alt={publicText("Фото из архива Flyvision",uiLocale)} /><MediaSlot ratio="3 / 4" sizes="(max-width: 540px) 72vw, 33vw" contentId="visual:image:app_flyvision-2026_page:1rs114l" src="/images/slide-3.jpg" alt={publicText("Архивное фото Flyvision",uiLocale)} /></div></section>
      <ConcertNote/>
    </main>
  );
}
