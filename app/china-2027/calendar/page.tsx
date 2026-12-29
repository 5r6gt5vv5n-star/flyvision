import Link from "next/link";
import { CalendarBlank, MapPin } from "@phosphor-icons/react/dist/ssr";
import LinkArrow from "@/components/LinkArrow";
import MediaSlot from "@/components/MediaSlot";
import { SiteText } from "@/components/VisualContent";
import { getLocale } from "@/lib/locale";
import { getPublicEvent, getSiteText } from "@/lib/site-content";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  const locale = await getLocale();
  return pageMetadata("/china-2027/calendar", locale,
    locale === "en" ? "Flyvision China 2027 calendar" : "Календарь Flyvision China 2027",
    locale === "en" ? "Dates and schedule for the Beijing edition of Flyvision China 2027." : "Даты и расписание событий выпуска Flyvision China 2027.",
  );
}
export const dynamic = "force-dynamic";

export default async function ChinaCalendar() {
  const [locale,event] = await Promise.all([getLocale(),getPublicEvent("china-2027")]);
  const en = locale === "en";
  const venue = en ? await getSiteText("visual:text:venue.address.english","Ulyanovsk, Center for Children’s Creativity No. 2") : event?.venue;
  return <main className="concert-calendar fv-edition-china">
    <article className="fv-container">
      <MediaSlot priority contentId="visual:image:app_china-2027_calendar_page:16ncos0" src="/images/china-venue-1.jpg" ratio="16 / 9" sizes="100vw" />
      <div className="concert-details">
        <p className="fv-eyebrow"><SiteText contentId="visual:text:app_china-2027_calendar_page:1we7wkn" fallback="Flyvision China · 2027"/></p>
        <h1><SiteText contentId="visual:text:app_china-2027_calendar_page:aa11t4" fallback="Календарь"/></h1>
        <dl>
          <div><dt><CalendarBlank/>{en?"Date and time":"Дата и время"}</dt>
          <dd>{event?.startsAt ? <time dateTime={event.startsAt.toISOString()}>{new Intl.DateTimeFormat(locale,{dateStyle:"long",timeStyle:"short",timeZone:"Europe/Samara"}).format(event.startsAt)} {en?"· Ulyanovsk time":"· Ульяновское время"}</time> :
          <SiteText contentId="visual:text:china.calendar.pending" fallback="Дата и время будут объявлены позже." english="Date and time to be announced."/>}</dd></div>
          <div><dt><MapPin/>{en?"Venue":"Место проведения"}</dt>
          <dd>{venue || <SiteText contentId="visual:text:china.calendar.location" fallback="Ульяновск, ЦДТ №2"/>}</dd></div>
        </dl>
        <nav><Link className="fv-button" href="/venue">{en?"Venue details":"О площадке"} <LinkArrow/></Link>
        <Link className="fv-button" href="/china-2027">{en?"Contest":"О выпуске"} <LinkArrow/></Link></nav>
      </div>
    </article>
  </main>;
}
