import { pageMetadata } from "@/lib/seo";
import {publicText} from "@/lib/public-language";

import {getLocale} from "@/lib/locale";

import { SiteText } from "@/components/VisualContent";
import Link from 'next/link';
import { getUpcomingEvents, localized, getSiteText } from '@/lib/site-content';
export const dynamic='force-dynamic';
export async function generateMetadata() {
  const locale = await getLocale();
  return pageMetadata("/calendar", locale,
    locale === "en" ? "Flyvision calendar" : "Календарь Flyvision",
    locale === "en" ? "Concert dates and upcoming events at the Flyvision Song Contest." : "Расписание концертов и ближайшие события Flyvision Song Contest.",
  );
}
export default async function CalendarPage(){
  const uiLocale=await getLocale();
const events=await getUpcomingEvents();
const venueEn=await getSiteText("visual:text:venue.address.english","Ulyanovsk, Center for Children’s Creativity No. 2");
return <main className="fv-media-page fv-container"><h1><SiteText contentId="visual:text:app_calendar_page:aa11t4" fallback={"Календарь"}/></h1>{events.length?events.map(event=><section className="calendar-events" key={event.id}><h2>{localized(event.titleI18n,uiLocale)||`Flyvision · ${event.year}`}</h2><p>{event.startsAt?new Intl.DateTimeFormat(uiLocale,{dateStyle:'long',timeZone:'Europe/Samara'}).format(event.startsAt):event.slug==='china-2027'?(uiLocale==='en'?'Venue · '+venueEn:'Место проведения · '+(event.venue||'Ульяновск, ЦДТ №2')):publicText('Дата пока не объявлена',uiLocale)}</p><Link className="fv-button" href={event.slug==='china-2027'?'/china-2027/calendar':'/editions'}><SiteText contentId="visual:text:app_calendar_page:10ooizp" fallback={"Подробнее ↗"}/></Link></section>):<p><SiteText contentId="visual:text:app_calendar_page:ba0itc" fallback={"Предстоящие события пока не объявлены."}/></p>}</main>}
