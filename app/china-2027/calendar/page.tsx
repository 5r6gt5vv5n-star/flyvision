import { pageMetadata } from "@/lib/seo";
import {publicText} from "@/lib/public-language";
import {getLocale} from "@/lib/locale";

import { SiteText } from "@/components/VisualContent";
import { getPublicEvent } from '@/lib/site-content';
import MediaSlot from '@/components/MediaSlot';
export const dynamic = 'force-dynamic';
export async function generateMetadata() {
  const locale = await getLocale();
  return pageMetadata("/china-2027/calendar", locale,
    locale === "en" ? "Flyvision China 2027 calendar" : "Календарь Flyvision China 2027",
    locale === "en" ? "Dates and schedule for the Beijing edition of Flyvision China 2027." : "Даты и расписание событий выпуска Flyvision China 2027.",
  );
}
export default async function ChinaCalendar(){const locale=await getLocale();const event=await getPublicEvent('china-2027');return <main className="fv-media-page fv-container"><p className="fv-eyebrow"><SiteText contentId="visual:text:app_china-2027_calendar_page:1we7wkn" fallback={"Flyvision China · 2027"}/></p><h1><SiteText contentId="visual:text:app_china-2027_calendar_page:aa11t4" fallback={"Календарь"}/></h1><p className="fv-media-intro">{!event?.startsAt && <><SiteText contentId="visual:text:china.calendar.pending" fallback="Дата и время будут объявлены позже."/><br/></>}{event?.startsAt ? new Intl.DateTimeFormat(locale,{dateStyle:'long',timeStyle:'short',timeZone:'Europe/Samara'}).format(event.startsAt)+' '+(locale==='en'?'· Ulyanovsk time':'· Ульяновское время') : <SiteText contentId="visual:text:china.calendar.location" fallback={locale==='en'?'Flyvision in Beijing · 2027 · Ulyanovsk, Center for Children’s Creativity No. 2':'Flyvision в Пекине · 2027 · Ульяновск, ЦДТ №2'}/>}</p><MediaSlot contentId="visual:image:app_china-2027_calendar_page:16ncos0" src="/images/china-venue-1.jpg" ratio="16 / 9"/></main>}
