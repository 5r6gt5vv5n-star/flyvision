import {localizePublicMetadata} from "@/lib/public-metadata";
import {getLocale} from "@/lib/locale";

import { SiteText } from "@/components/VisualContent";
import ContactEmail from "./ContactEmail";
export async function generateMetadata() {
  return localizePublicMetadata({ title: "Контакты", description: "Контакты проекта Flyvision." }, await getLocale());
}

export default function ContactPage() {
  return <main className="privacy-page contact-page"><section className="privacy-card"><p className="contact-eyebrow"><SiteText contentId="visual:text:app_contact_page:z5lj4d" fallback={"FLYVISION SONG CONTEST"}/></p><h1 className="privacy-title"><SiteText contentId="visual:text:app_contact_page:a1rwpt" fallback={"Контакты"}/></h1><p className="privacy-text"><SiteText contentId="visual:text:app_contact_page:486lly" fallback={"Связаться с командой Flyvision можно через сообщество лагеря «Компас»."}/></p><div className="contact-actions"><ContactEmail/><a className="contact-link" href="https://vk.ru/club121722754" target="_blank" rel="noopener noreferrer"><SiteText contentId="visual:text:app_contact_page:13fcvhs" fallback={"Группа ВК лагеря «Компас» ↗"}/></a></div></section></main>;
}
