import { newsHref } from "@/lib/news-href";
import { homeMetadata, websiteSchema } from "@/lib/seo";
import VoteNotice from "@/components/VoteNotice";
import LinkArrow from "@/components/LinkArrow";

import {publicText} from "@/lib/public-language";

import { SiteBox, SiteImage, SiteText, SiteValue } from "@/components/VisualContent";
import { getLocale } from "@/lib/locale";
import Link from "next/link";
import {archiveTeamHref,archiveTeamVkUrl} from "@/lib/archive-teams";
import Countdown from "@/app/calendar/Countdown";
import { participantHref, editionHref } from "@/lib/editions";
import MediaSlot from "@/components/MediaSlot";
import { activeVoting } from "@/lib/live";
import HorizontalCarousel from "@/components/HorizontalCarousel";
import { getPublicEvent, getPublishedNews, getPublishedParticipants, getSiteText, localImagePath, localized } from "@/lib/site-content";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return homeMetadata(await getLocale());
}

export default async function Home() {
  const locale=await getLocale();
  const t=(ru:string,en:string)=>locale==="en"?en:ru;
  const activeSlug=await getSiteText("home.activeEdition","china-2027");
  const active=await getPublicEvent(activeSlug);
  const defaultTitle=activeSlug==="china-2027"?t("У Китая есть новая песня для Flyvision","China has a new song for Flyvision"):active?localized(active.titleI18n,locale)||"Flyvision":"Flyvision";
  const [heroTitle, news, participants, voting] = await Promise.all([
    getSiteText(locale==="en"?"home.hero.title.en":"home.hero.title", defaultTitle),
    getPublishedNews(),
    getPublishedParticipants(activeSlug),
    activeVoting(),
  ]);
  const heroImage = localImagePath(active?.heroUrl, "/images/hero-bg-beijing.jpg");
  return <main className="fv-home">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema(locale)).replace(/</g, "\\u003c") }} />
    <SiteBox contentId="visual:image:home.hero.image" as="section" className="fv-hero" style={{ backgroundImage: `linear-gradient(90deg, rgba(14,9,16,.76), rgba(14,9,16,.1)), url("${heroImage}")` }}>
      <div className="fv-hero-content"><SiteImage sizes="(max-width: 700px) 75vw, 460px" contentId="visual:image:home.hero.logo" className="fv-hero-logo" src={localImagePath(active?.logoUrl,activeSlug==="china-2027"?"/images/china-2027-logo.png":activeSlug==="flyvision-2026"?"/images/flyvision-2026-logo.png":"/images/flyvision-header-logo.png")} alt={heroTitle} /><p className="fv-hero-kicker"><SiteText contentId="visual:text:app_page:bm6fzy" fallback={t("Новая глава Flyvision","A new chapter of Flyvision")}/></p><h1><SiteText contentId="visual:text:home.hero.title" fallback={defaultTitle}/></h1><p className="fv-hero-subtitle"><SiteText contentId="visual:text:home.hero.subtitle" fallback={activeSlug==="china-2027"?t("Добро пожаловать в Азию","Welcome to Asia"):""}/></p><div className="hero-actions"><Link className="fv-button fv-button--china" href={editionHref(activeSlug)}><SiteText contentId="visual:text:app_page:1wkyo9q" fallback={t("О выпуске","About the contest")}/> <span aria-hidden="true"><LinkArrow/></span></Link>
      {activeSlug==="china-2027" && <Link className="fv-button" href="/china-2027/calendar">{t("Календарь","Calendar")} <LinkArrow/></Link>}
      <VoteNotice initial={voting?.state==="OPEN"}><SiteText contentId="visual:text:app_page:iixboq" fallback={t("Голосование открыто · Голосовать ↗","Voting is open · Vote ↗")}/></VoteNotice></div></div>
      {activeSlug==="china-2027"&&<span className="fv-hero-caption"><SiteText contentId="visual:text:app_page:191wcxt" fallback={t("Пекин, Китай · 2027","Beijing, China · 2027")}/></span>}
    </SiteBox>
    {active?.startsAt&&active.status==="UPCOMING"&&<Countdown targetDate={active.startsAt.toISOString()} title={heroTitle}/>}
    <section className="fv-home-intro fv-container"><p><SiteText contentId="visual:text:app_page:1g8tsod" fallback={"Flyvision Song Contest"}/></p><h2><SiteText contentId="visual:text:app_page:1s0oj45" fallback={t("Музыка, сцена и истории, которые мы создаём вместе.","Music, the stage, and stories we create together.")}/></h2><Link href="/about"><SiteText contentId="visual:text:app_page:1adk8cv" fallback={t("О нас","About us")}/> <span aria-hidden="true"><LinkArrow/></span></Link></section>
    {<section className="fv-home-news fv-container"><div className="fv-section-head"><h2><SiteText contentId="visual:text:app_page:1h62df5" fallback={t("Новости","News")}/></h2><Link href="/news"><SiteText contentId="visual:text:app_page:18zi7c4" fallback={t("Все новости ↗","All news ↗")}/></Link></div><HorizontalCarousel label={publicText("Последние новости",locale)}>{news.length?news.slice(0, 5).map(item => <Link className="fv-news-item" href={newsHref(item)} key={item.id}><MediaSlot contentId={`visual:record:news:${item.id}:coverUrl`} src={item.coverUrl} className="fv-news-image" /><h3>{localized(item.titleI18n,locale)}</h3><span>{item.category || "Flyvision"}</span></Link>):<Link href="/news/beijing" className="fv-news-item fv-news-item--featured"><MediaSlot contentId="visual:image:app_page:n9nrcw" src="/images/beijing-news-bg-v3.jpg" className="fv-news-image"/><h3><SiteText contentId="visual:text:app_page:z7klik" fallback={t("Flyvision China · Пекин 2027","Flyvision China · Beijing 2027")}/></h3><span><SiteText contentId="visual:text:app_page:wavtl" fallback={t("Следующий выпуск","Next contest")}/></span></Link>}</HorizontalCarousel></section>}
    {participants.length > 0 && <section className="fv-home-feature fv-container"><div className="fv-section-head"><h2><SiteText contentId="visual:text:app_page:1kzgjr" fallback={t("Участники","Participants")}/></h2><Link href={activeSlug==="china-2027"?"/china-2027/participants":editionHref(activeSlug)}><SiteText contentId="visual:text:app_page:1fav272" fallback={t("Все участники ↗","All participants ↗")}/></Link></div><div className="fv-participant-grid">{participants.slice(0, 4).map(person => <Link href={participantHref(activeSlug,person.id)} className="fv-participant-card" key={person.id}><MediaSlot contentId={`visual:record:participant:${person.id}:photoUrl`} src={person.photoUrl} alt={person.name} ratio="3 / 4" sizes="(max-width: 700px) 48vw, 25vw" /><h3><SiteValue scope="app_page" value={person.name}/></h3><p><SiteValue scope="app_page" value={person.song}/></p></Link>)}</div></section>}
    {!participants.length&&<section className="fv-home-feature fv-container"><div className="fv-section-head"><h2><SiteText contentId="visual:text:app_page:1l11pun" fallback={t("Участники первого конкурса","Participants of the first contest")}/></h2><Link href="/flyvision-2026/groups"><SiteText contentId="visual:text:app_page:1iqszoa" fallback={t("Все отряды ↗","All teams ↗")}/></Link></div><div className="fv-participant-grid">{[["Москва","Moscow","/images/city-moscow.jpg"],["Санкт-Петербург","Saint Petersburg","/images/city-spb.jpg"],["Норвегия","Norway","/images/city-norway.jpg"],["Новосибирск","Novosibirsk","/images/city-siberia.jpg"]].map(([ru,en,photo],index)=><article className="fv-participant-card fv-home-archive-card" key={ru}><Link href={archiveTeamHref(index+1)}><MediaSlot src={photo} alt={t(ru,en)} ratio="3 / 4" sizes="(max-width: 700px) 48vw, 25vw"/><h3><SiteValue scope="app_page" value={t(ru,en)}/></h3></Link><a className="archive-card-vk" href={archiveTeamVkUrl(index+1)} target="_blank" rel="noopener noreferrer"><SiteText contentId="visual:text:archive:watch-vk" fallback={t("Смотреть в VK","Watch on VK")}/> <span aria-hidden="true"><LinkArrow/></span></a></article>)}</div></section>}
    <SiteBox contentId="visual:image:app_page:5f4xw8" as="section" className="fv-city" style={{ backgroundImage: 'linear-gradient(90deg, rgba(22,9,9,.78), rgba(22,9,9,.12)), url("/images/china-bg-2.jpg")' }}><div className="fv-container"><p><SiteText contentId="visual:text:app_page:1we7wkn" fallback={"Flyvision China · 2027"}/></p><h2><SiteText contentId="visual:text:app_page:m5y2fw" fallback={t("Пекин в новой истории Flyvision","Beijing in the new Flyvision story")}/></h2><Link className="fv-button fv-button--china" href="/china-2027"><SiteText contentId="visual:text:app_page:bjg7b0" fallback={t("Исследовать выпуск ↗","Explore the contest ↗")}/></Link></div></SiteBox>
    <section className="fv-archive fv-container"><div><p><SiteText contentId="visual:text:app_page:vi75zg" fallback={t("Архив","Archive")}/></p><h2><SiteText contentId="visual:text:app_page:crls23" fallback={t("С чего всё началось","Where it all began")}/></h2><span><SiteText contentId="visual:text:app_page:1srirmf" fallback={t("16 июня 2026 · Ульяновск · «Компас»","16 June 2026 · Ulyanovsk · Kompas")}/></span><Link className="fv-button fv-archive-cta" href="/flyvision-2026"><SiteText contentId="visual:text:app_page:azoq50" fallback={t("Первый концерт ↗","First concert ↗")}/></Link></div><SiteImage contentId="visual:image:app_page:vfqr02" src="/images/flyvision-2026-logo.png" alt="Flyvision 2026" /></section>
  </main>;
}
