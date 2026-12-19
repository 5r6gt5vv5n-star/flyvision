import {localizePublicMetadata} from "@/lib/public-metadata";
import {getLocale} from "@/lib/locale";

import { SiteImage, SiteText } from "@/components/VisualContent";
import Link from "next/link";

export async function generateMetadata() {
  return localizePublicMetadata({
  title: "Flyvision China · Пекин 2027",
  description: "Информация о следующем выпуске Flyvision China · Пекин 2027.",
}, await getLocale());
}

export default function China2027Page() {
  return (
    <main className="china-page">
      <section className="china-home-panel" aria-labelledby="china-home-title">
        <p className="china-home-eyebrow"><SiteText contentId="visual:text:app_china-2027_page:70k7mh" fallback={"СЛЕДУЮЩИЙ ВЫПУСК"}/></p>
        <SiteImage contentId="visual:image:app_china-2027_page:oooj99"
          src="/images/china-2027-logo.png"
          alt="Flyvision China"
          className="china-home-logo"
        />
        <h1 id="china-home-title" className="china-home-title"><SiteText contentId="visual:text:app_china-2027_page:iuxmee" fallback={"ПЕКИН · 2027"}/></h1>
        <p className="china-home-copy"><SiteText contentId="visual:text:app_china-2027_page:1kijn6b" fallback={"Пекин — тема оформления следующего выпуска. Фактическое место проведения, программа и состав появятся после подтверждения."}/></p>
        <Link href="/china-2027/about" className="china-home-link"><SiteText contentId="visual:text:app_china-2027_page:1wkyo9q" fallback={"О выпуске "}/><span aria-hidden="true">↗</span>
        </Link>
      </section>
    </main>
  );
}
