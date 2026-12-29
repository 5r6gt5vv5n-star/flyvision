import { pageMetadata } from "@/lib/seo";
import {beijingSections} from "@/lib/beijing-sections";
import {visibilityKey} from "@/lib/public-pages";
import {prisma} from "@/lib/prisma";
import LinkArrow from "@/components/LinkArrow";
import {getLocale} from "@/lib/locale";

import { SiteBox, SiteImage, SiteText } from "@/components/VisualContent";
import Link from "next/link";

export async function generateMetadata() {
  const locale = await getLocale();
  return pageMetadata("/china-2027", locale,
    locale === "en" ? "Flyvision China 2027 — Beijing" : "Flyvision China 2027 — Пекин",
    locale === "en" ? "Beijing inspires the next Flyvision Song Contest in Ulyanovsk. Explore the show, its lineup and the concert programme." : "Пекин стал темой нового выпуска Flyvision Song Contest в Ульяновске. Узнайте о подготовке шоу, участниках и программе концерта.",
  );
}

export const dynamic = "force-dynamic";

export default async function China2027Page() {
  const settings=await prisma.siteSetting.findMany({where:{key:{in:beijingSections.map(s=>visibilityKey(s.path))}}}).catch(()=>[]);
  const published=beijingSections.filter(s=>settings.some(row=>row.key===visibilityKey(s.path)&&row.value===true));
  return <main className="page-2026-new china-edition-home fv-edition-china">
    <SiteBox as="section" contentId="visual:image:china.home.hero" className="hero-2026" style={{backgroundImage:'linear-gradient(180deg,rgba(49,12,16,.12),rgba(36,9,15,.72)),url("/images/hero-bg-china.jpg")'}}>
      <div className="hero-2026-inner"><SiteImage contentId="visual:image:app_china-2027_page:oooj99" src="/images/china-2027-logo.png" alt="Flyvision China" className="hero-2026-logo"/><h1 className="hero-2026-title"><SiteText contentId="visual:text:app_china-2027_page:iuxmee" fallback="ПЕКИН · 2027"/></h1><p className="hero-2026-date"><SiteText contentId="visual:text:app_china-2027_page:70k7mh" fallback="СЛЕДУЮЩИЙ ВЫПУСК"/></p><Link className="hero-2026-btn" href="/china-2027/about"><SiteText contentId="visual:text:app_china-2027_page:1wkyo9q" fallback="О выпуске"/> <LinkArrow/></Link></div>
    </SiteBox>
    <nav className="fv-archive-nav"><a href="#story"><SiteText contentId="visual:text:app_china-2027_page:1wkyo9q" fallback="О выпуске"/></a><Link href="/china-2027/participants"><SiteText contentId="visual:text:china.roster.contestants" fallback="Участники"/></Link><Link href="/china-2027/guests"><SiteText contentId="visual:text:china.roster.guests" fallback="Гости концерта"/></Link><Link href="/venue"><SiteText contentId="visual:text:components_Header:15dx8uw" fallback="Место проведения"/></Link><Link href="/china-2027/calendar"><SiteText contentId="visual:text:china.home.calendar" fallback="Календарь"/></Link><Link href="/china-2027/news"><SiteText contentId="visual:text:china.home.news" fallback="Новости"/></Link>{published.map(s=><Link key={s.path} href={s.path}><SiteText contentId={"visual:text:beijing."+s.slug+".title"} fallback={s.ru} english={s.en}/></Link>)}</nav>
    <section id="story" className="fv-archive-story fv-container"><h2><SiteText contentId="visual:text:china.home.story" fallback="Flyvision China 2027"/></h2><p><SiteText contentId="visual:text:app_china-2027_page:1kijn6b" english="The 2027 edition, Flyvision in Beijing, will take place at the Center for Children’s Creativity No. 2 in Ulyanovsk." fallback="«Flyvision в Пекине» — выпуск 2027 года. Концерт пройдёт в ЦДТ №2 в Ульяновске."/></p></section>
    <section className="explore-section"><div className="explore-grid">
      <Link href="/china-2027/participants" className="explore-card"><SiteBox as="div" contentId="visual:image:china.home.participants" className="explore-photo" style={{backgroundImage:'url("/images/china-section-1.jpg")'}}/><div className="explore-overlay"><h3 className="explore-title"><SiteText contentId="visual:text:china.roster.contestants" fallback="Участники"/></h3><p className="explore-sub"><SiteText contentId="visual:text:china.home.contestants.description" english="Contest entries" fallback="Конкурсные номера"/></p></div></Link>
      <Link href="/china-2027/guests" className="explore-card"><SiteBox as="div" contentId="visual:image:china.home.guests" className="explore-photo" style={{backgroundImage:'url("/images/china-section-2.jpg")'}}/><div className="explore-overlay"><h3 className="explore-title"><SiteText contentId="visual:text:china.roster.guests" fallback="Гости концерта"/></h3><p className="explore-sub"><SiteText contentId="visual:text:china.home.guests.description" english="Guest performances" fallback="Гостевые выступления"/></p></div></Link>
    </div></section>
  </main>;
}
