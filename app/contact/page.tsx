import Link from "next/link";
import {localizePublicMetadata} from "@/lib/public-metadata";
import {getLocale} from "@/lib/locale";
import {getSiteText} from "@/lib/site-content";
import {SiteText} from "@/components/VisualContent";
import {ChatCircleDots, Phone} from "@phosphor-icons/react/dist/ssr";
import ContactEmail from "./ContactEmail";

export async function generateMetadata() {
  return localizePublicMetadata({ title: "Контакты", description: "Контакты проекта Flyvision." }, await getLocale());
}
export default async function ContactPage() {
  const en=(await getLocale())==="en";
  const phone=await getSiteText("visual:text:venue.phone","+86 137 1629 3796");
  return <main className="privacy-page contact-page"><section className="privacy-card">
    <p className="contact-eyebrow"><SiteText contentId="visual:text:app_contact_page:z5lj4d" fallback="FLYVISION SONG CONTEST"/></p>
    <h1 className="privacy-title"><SiteText contentId="visual:text:app_contact_page:a1rwpt" fallback="Контакты"/></h1>
    <p className="privacy-text"><SiteText contentId="visual:text:app_contact_page:486lly" fallback="Связаться с командой Flyvision можно через сообщество лагеря «Компас»."/></p>
    <div className="contact-actions">
      <a className="contact-link" href="https://vk.me/club121722754" target="_blank" rel="noopener noreferrer"><ChatCircleDots size={22}/>{en?"Message us on VK":"Написать в VK"}</a>
      <ContactEmail/>
      {phone && <a className="contact-link" href={"tel:"+phone.replace(/[^+\d]/g,"")}><Phone size={20}/>{phone}</a>}
    </div>
    <nav className="contact-more">
      <a href="https://vk.ru/club121722754" target="_blank" rel="noopener noreferrer"><SiteText contentId="visual:text:app_contact_page:13fcvhs" fallback="Группа ВК лагеря «Компас» ↗"/></a>
      <Link href="/venue">{en?"Venue address":"Адрес площадки"}</Link>
      <Link href="/china-2027/calendar">{en?"Concert date":"Дата концерта"}</Link>
    </nav>
  </section></main>;
}
