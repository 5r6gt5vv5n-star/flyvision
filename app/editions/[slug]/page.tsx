import { pageMetadata } from "@/lib/seo";

import { SiteBox, SiteText, SiteValue, SiteImage } from "@/components/VisualContent";
import {recordVisualId} from "@/lib/visual-content";
import {getLocale} from "@/lib/locale";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicEvent,getPublishedParticipants,localized,localImagePath } from "@/lib/site-content";
import { publicText } from "@/lib/public-language";
import { editionHref, participantHref } from "@/lib/editions";
import { prisma } from "@/lib/prisma";
import MediaSlot from "@/components/MediaSlot";
import { resultKey,resultSchema } from "@/lib/vote-results";
export const dynamic="force-dynamic";
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await getPublicEvent(slug);
  if (!event) return { robots: { index: false } };
  const locale = await getLocale();
  const title = localized(event.titleI18n, locale) || event.city;
  return pageMetadata(editionHref(slug), locale, title,
    localized(event.descriptionI18n, locale) || title + " · Flyvision Song Contest " + event.year);
}

export default async function EditionPage({params}:{params:Promise<{slug:string}>}){
  const {slug}=await params;
  const event=await getPublicEvent(slug);
  if(!event)notFound();
  const [participants,details]=await Promise.all([getPublishedParticipants(slug),prisma.event.findUnique({where:{id:event.id},include:{winner:true,voting:true}})]);
  const result=details?.voting?.state==="RESULTS"&&details.voting.resultsPublishedAt&&details.voting.resultsPublishedAt<=new Date()?resultSchema.safeParse((await prisma.siteSetting.findUnique({where:{key:resultKey(details.voting.id)}}))?.value):null;
  const locale=await getLocale();
  const title=localized(event.titleI18n,locale)||event.city;
  const field=(property:string)=>recordVisualId("event",event.id,property);
  return <main className="fv-home">
    <SiteBox contentId={field("heroUrl")} colorId={field("accent")} as="section" className="fv-hero" style={{backgroundImage:event.heroUrl?`linear-gradient(90deg,#121016b0,#12101630),url("${localImagePath(event.heroUrl,"")}")`:undefined,backgroundColor:event.accent}}>
      <div className="fv-hero-content"><SiteImage contentId={field("logoUrl")} src={event.logoUrl??undefined} alt={title} className="fv-hero-logo"/><h1><SiteText contentId={field("titleI18n")} fallback={title}/></h1><p className="fv-hero-subtitle"><SiteText contentId={field(event.conceptCity?"conceptCity":"city")} fallback={event.conceptCity||event.city}/> · {event.year}</p>{(slug==="china-2027"||slug==="flyvision-2026")&&<Link className="fv-button" href={editionHref(slug)}>{publicText("Открыть страницу выпуска",locale)}</Link>}{event.startsAt&&<p>{event.startsAt.toLocaleDateString("ru-RU")}</p>}{event.status==="LIVE"&&details?.voting?.state==="OPEN"&&<Link className="fv-button" href="/vote"><SiteText contentId="visual:text:app_editions_slug_page:19mxm1g" fallback={"Голосовать"}/></Link>}</div>
    </SiteBox>
    <section className="fv-container fv-home-feature"><h2><SiteText contentId="visual:text:app_editions_slug_page:1wkyo9q" fallback={"О выпуске"}/></h2><p><SiteText contentId={field("descriptionI18n")} fallback={localized(event.descriptionI18n,locale)||"Информация о выпуске будет дополнена."}/></p><p className="visual-event-venue"><SiteText contentId={field("venue")} fallback={event.venue??""}/></p>{details?.winner&&<div><h2><SiteText contentId="visual:text:app_editions_slug_page:7rupra" fallback={"Победитель"}/></h2><MediaSlot contentId={`visual:record:winner:${details.winner.id}:photoUrl`} src={details.winner.photoUrl} alt={details.winner.name} ratio="3 / 2"/><h3><SiteValue scope="app_editions_slug_page" value={details.winner.name}/></h3><p><SiteValue scope="app_editions_slug_page" value={details.winner.song}/></p></div>}</section>
    <section className="fv-container fv-home-feature"><h2><SiteText contentId="visual:text:app_editions_slug_page:1kzgjr" fallback={"Участники"}/></h2><div className="fv-participant-grid">{participants.map(p=><Link className="fv-participant-card" key={p.id} href={participantHref(slug,p.id)}><MediaSlot contentId={`visual:record:participant:${p.id}:photoUrl`} src={p.photoUrl} alt={p.name} ratio="3 / 4"/><h3><SiteValue scope="app_editions_slug_page" value={p.name}/></h3><p><SiteValue scope="app_editions_slug_page" value={p.song}/></p></Link>)}</div>{!participants.length&&<p><SiteText contentId="visual:text:app_editions_slug_page:743lcu" fallback={"Состав будет опубликован после подтверждения."}/></p>}</section>
    {result?.success&&<section className="fv-container fv-home-feature"><h2><SiteText contentId="visual:text:app_editions_slug_page:exmikg" fallback={"Результаты"}/></h2>{[...result.data.rows].sort((a,b)=>b.count-a.count).map(p=><p key={p.id}><SiteValue scope="app_editions_slug_page" value={p.name}/> · {p.count}<SiteText contentId="visual:text:app_editions_slug_page:yjtp0q" fallback={" голосов "}/><SiteValue scope="app_editions_slug_page" value={p.id===result.data.winnerId?"· Победитель":""}/></p>)}</section>}
  </main>;
}
