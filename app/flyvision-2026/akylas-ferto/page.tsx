import {localizePublicMetadata} from "@/lib/public-metadata";
import {getLocale} from "@/lib/locale";

import { SiteText } from "@/components/VisualContent";
import MediaSlot from "@/components/MediaSlot";
import Link from "next/link";
export async function generateMetadata() {
  return localizePublicMetadata({
  title: "Akylas · Ferto",
  description: "Пародийный музыкальный номер первого концерта Flyvision.",
}, await getLocale());
}

export default function AkylasPage() {
  return (
    <main className="team-page team-page--akylas">
      <section className="edition-artist">
        <div className="team-layout">
          {/* Фото артиста слева — вертикально */}
          <div className="team-photo-side">
            <MediaSlot contentId="visual:image:app_flyvision-2026_akylas-ferto_page:qsinap" src="/images/guest-greece-card.jpg" ratio="3 / 4" className="team-photo"/>
          </div>

          {/* Текст справа — в стеклянной карточке */}
          <div className="team-text-side">
            <span className="team-number"><SiteText contentId="visual:text:app_flyvision-2026_akylas-ferto_page:wuxhsa" fallback={"ГРЕЦИЯ"}/></span>
            <h1 className="team-title"><SiteText contentId="visual:text:app_flyvision-2026_akylas-ferto_page:1pq7o4i" fallback={"AKYLAS — FERTO"}/></h1>

            <div className="team-description-block">
              <p className="team-description"><SiteText contentId="visual:text:app_flyvision-2026_akylas-ferto_page:vmt13k" fallback={"В программе первого Flyvision прозвучал пародийный номер «Ferto», вдохновлённый образом и музыкой Akylas. Его исполнили участники проекта; сам артист на концерте не выступал."}/></p>
              <p className="team-description"><SiteText contentId="visual:text:app_flyvision-2026_akylas-ferto_page:1t888vo" fallback={"На этой странице собраны материалы номера из архива выпуска."}/></p>
            </div>
            <div className="team-buttons">
              <Link className="team-back-btn" href="/flyvision-2026/guests">← <SiteText contentId="visual:text:archive.guest.back" fallback="Гости концерта"/></Link>
            </div>
          </div>
        </div>
      </section>

    </main>
  );
}
