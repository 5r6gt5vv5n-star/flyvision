
import { SiteText } from "@/components/VisualContent";
import { getPublicEvent } from '@/lib/site-content';
import MediaSlot from '@/components/MediaSlot';
export const dynamic = 'force-dynamic';
export const metadata = {title:'Календарь Flyvision China 2027'};
export default async function ChinaCalendar(){const event=await getPublicEvent('china-2027');return <main className="fv-media-page fv-container"><p className="fv-eyebrow"><SiteText contentId="visual:text:app_china-2027_calendar_page:1we7wkn" fallback={"Flyvision China · 2027"}/></p><h1><SiteText contentId="visual:text:app_china-2027_calendar_page:aa11t4" fallback={"Календарь"}/></h1><p className="fv-media-intro">{event?.startsAt ? new Intl.DateTimeFormat('ru-RU',{dateStyle:'long',timeStyle:'short',timeZone:'Europe/Samara'}).format(event.startsAt)+' · Ульяновское время' : 'Дата и время выпуска пока не объявлены.'}</p><MediaSlot contentId="visual:image:app_china-2027_calendar_page:16ncos0" ratio="16 / 9"/></main>}
