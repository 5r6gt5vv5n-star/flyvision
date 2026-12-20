import Link from "next/link";
import {getLocale} from "@/lib/locale";
import {getPublicEvent} from "@/lib/site-content";
import {SiteText} from "@/components/VisualContent";
import MediaSlot from "@/components/MediaSlot";
import CountryFlag from "@/components/CountryFlag";
import LinkArrow from "@/components/LinkArrow";
import "./venue.css";

export const dynamic = "force-dynamic";
export async function generateMetadata(){
  return {title:(await getLocale())==="en"?"Venue · Beijing 2027":"Место проведения · Пекин 2027"};
}
export default async function VenuePage(){
  const [locale,event] = await Promise.all([getLocale(),getPublicEvent("china-2027")]);
  const en=locale==="en";
  const address = event?.venue || "Россия, город Ульяновск, ЦДТ №2";
  const contacts = [
    ["ru","Русский",address,"Телефон"],
    ["en","English","Russia, Ulyanovsk, Center for Children’s Creativity No. 2","Phone"],
    ["zh","中文","俄罗斯，乌里扬诺夫斯克市，第二儿童创意中心","电话"],
  ];
  return <main className="fv-edition-china host-city">
    <div className="fv-container">
      <section className="host-hero">
        <MediaSlot contentId="visual:image:app_venue_page:16ncos0" src="/images/venue-bg-new.jpg" alt={en?"Beijing":"Пекин"} ratio="16 / 9"/>
        <div className="host-title">
          <p className="fv-eyebrow"><CountryFlag code="CN"/> <SiteText contentId="visual:text:app_venue_page:1we7wkn" fallback="Flyvision China · 2027"/></p>
          <h1><SiteText contentId="visual:text:app_venue_page:me67ai" fallback="Место проведения"/></h1>
          <p>{en?"China / Beijing":"Китай / Пекин"} <span lang="zh">中国 / 北京</span></p>
        </div>
      </section>
      <section className="host-info">
        <div>
          <h2>{en?"Address and contact":"Адрес и контакты"}</h2>
          <p><SiteText contentId="visual:text:app_venue_page:1jni5to" fallback="Концерт «Flyvision в Пекине» пройдёт в Ульяновске."/></p>
          <div className="host-addresses">
            {contacts.map(([lang,title,place,phone])=><address key={lang} lang={lang}>
              <strong>{title}</strong>
              <span>{place}</span>
              <a href="tel:+8613716293796">{phone}{lang==="zh"?"：":": "}+86 137 1629 3796</a>
            </address>)}
          </div>
          {event?.startsAt && <p>{new Intl.DateTimeFormat(locale,{timeZone:"Europe/Samara",dateStyle:"long",timeStyle:"short"}).format(event.startsAt)} · {en?"Ulyanovsk time":"Ульяновское время"}</p>}
          <nav><Link className="fv-button" href="/contact">{en?"Contact the team":"Связаться с командой"} <LinkArrow/></Link>
          <Link className="fv-button" href="/china-2027/calendar">{en?"Calendar":"Календарь"} <LinkArrow/></Link></nav>
        </div>
        <MediaSlot src="/images/china-venue-2.jpg" alt={en?"Temple of Heaven":"Храм Неба"} ratio="4 / 3"/>
      </section>
    </div>
  </main>;
}
