import Link from "next/link";
import {getLocale} from "@/lib/locale";
import {getPublicEvent,getSiteText} from "@/lib/site-content";
import {SiteText} from "@/components/VisualContent";
import MediaSlot from "@/components/MediaSlot";
import CountryFlag from "@/components/CountryFlag";
import LinkArrow from "@/components/LinkArrow";
import "./venue.css";

export const dynamic = "force-dynamic";
export async function generateMetadata(){
  const locale = await getLocale();
  const en = locale === "en";
  const suffix = en ? ":en" : "";
  const [title, description] = await Promise.all([
    getSiteText("visual:text:value:app_venue_page:o6n0w" + suffix,en?"Venue · Beijing 2027":"Место проведения · Пекин 2027"),
    getSiteText("visual:text:value:app_venue_page:fj7x81" + suffix,en?"Concert venue information and contacts.":"Информация о месте проведения концерта и контактах."),
  ]);
  return {title,description};
}
export default async function VenuePage(){
  const [locale,event,englishAddress,chineseAddress,phoneNumber,chineseCity] = await Promise.all([
    getLocale(),getPublicEvent("china-2027"),
    getSiteText("visual:text:venue.address.english","Russia, Ulyanovsk, Center for Children’s Creativity No. 2"),
    getSiteText("visual:text:venue.address.zh","俄罗斯，乌里扬诺夫斯克市，第二儿童创意中心"),
    getSiteText("visual:text:venue.phone","+86 137 1629 3796"),
    getSiteText("visual:text:venue.city.zh","中国 / 北京"),
  ]);
  const phoneHref = "tel:" + phoneNumber.replace(/[^+\d]/g,"");
  const en=locale==="en";
  const address = event?.venue || "Россия, город Ульяновск, ЦДТ №2";
  const contacts = [
    ["ru","Русский",address,"Телефон"],
    ["en","English",englishAddress,"Phone"],
    ["zh","中文",chineseAddress,"电话"],
  ];
  return <main className="fv-edition-china host-city">
    <div className="fv-container">
      <section className="host-hero">
        <MediaSlot priority sizes="100vw" contentId="visual:image:app_venue_page:16ncos0" src="/images/venue-bg-new.jpg" alt={en?"Beijing":"Пекин"} ratio="16 / 9"/>
        <div className="host-title">
          <p className="fv-eyebrow"><CountryFlag code="CN"/> <SiteText contentId="visual:text:app_venue_page:1we7wkn" fallback="Flyvision China · 2027"/></p>
          <h1><SiteText contentId="visual:text:app_venue_page:me67ai" fallback="Место проведения"/></h1>
          <p><SiteText contentId="visual:text:venue.city" fallback={en?"China / Beijing":"Китай / Пекин"}/> <span lang="zh">{chineseCity}</span></p>
        </div>
      </section>
      <section className="host-info">
        <div>
          <h2><SiteText contentId="visual:text:venue.contacts" fallback={en?"Address and contact":"Адрес и контакты"}/></h2>
          <p><SiteText contentId="visual:text:app_venue_page:1jni5to" fallback="Концерт «Flyvision в Пекине» пройдёт в Ульяновске."/></p>
          <div className="host-addresses">
            {contacts.map(([lang,title,place,phone])=><address key={lang} lang={lang}>
              <strong>{title}</strong>
              <span>{place}</span>
              <a href={phoneHref}>{phone}{lang==="zh"?"：":": "}{phoneNumber}</a>
            </address>)}
          </div>
          {event?.startsAt && <p>{new Intl.DateTimeFormat(locale,{timeZone:"Europe/Samara",dateStyle:"long",timeStyle:"short"}).format(event.startsAt)} · {en?"Ulyanovsk time":"Ульяновское время"}</p>}
          <nav><Link className="fv-button" href="/contact"><SiteText contentId="visual:text:venue.contact.button" fallback={en?"Contact the team":"Связаться с командой"}/> <LinkArrow/></Link>
          <Link className="fv-button" href="/china-2027/calendar"><SiteText contentId="visual:text:venue.calendar.button" fallback={en?"Calendar":"Календарь"}/> <LinkArrow/></Link></nav>
        </div>
        <MediaSlot src="/images/china-venue-2.jpg" alt={en?"Temple of Heaven":"Храм Неба"} ratio="4 / 3"/>
      </section>
    </div>
  </main>;
}
