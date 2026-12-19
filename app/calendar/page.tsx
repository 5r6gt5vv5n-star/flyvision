
import { SiteText } from "@/components/VisualContent";
import Link from 'next/link';
import type { Metadata } from 'next';
import { getUpcomingEvents, localized } from '@/lib/site-content';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Календарь Flyvision'};
export default async function CalendarPage(){const events=await getUpcomingEvents();return <main className="fv-media-page fv-container"><h1><SiteText contentId="visual:text:app_calendar_page:aa11t4" fallback={"Календарь"}/></h1>{events.length?events.map(event=><section className="calendar-events" key={event.id}><h2>{localized(event.titleI18n)||`Flyvision · ${event.year}`}</h2><p>{event.startsAt?new Intl.DateTimeFormat('ru-RU',{dateStyle:'long',timeZone:'Europe/Samara'}).format(event.startsAt):'Дата пока не объявлена'}</p><Link className="fv-button" href={event.slug==='china-2027'?'/china-2027/calendar':'/editions'}><SiteText contentId="visual:text:app_calendar_page:10ooizp" fallback={"Подробнее ↗"}/></Link></section>):<p><SiteText contentId="visual:text:app_calendar_page:ba0itc" fallback={"Предстоящие события пока не объявлены."}/></p>}</main>}
