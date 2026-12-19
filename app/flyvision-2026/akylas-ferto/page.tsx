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
      <section className="page-section" style={{ paddingTop: "160px" }}>
        <div className="artist-layout">
          {/* Фото артиста слева — вертикально */}
          <div className="artist-photo-side">
            <MediaSlot contentId="visual:image:app_flyvision-2026_akylas-ferto_page:qsinap" src="/images/guest-greece-card.jpg" ratio="3 / 4" className="artist-photo"/>
          </div>

          {/* Текст справа — в стеклянной карточке */}
          <div className="artist-text-side">
            <span className="artist-country"><SiteText contentId="visual:text:app_flyvision-2026_akylas-ferto_page:wuxhsa" fallback={"ГРЕЦИЯ"}/></span>
            <h1 className="artist-name"><SiteText contentId="visual:text:app_flyvision-2026_akylas-ferto_page:1pq7o4i" fallback={"AKYLAS — FERTO"}/></h1>

            <div className="artist-description">
              <p><SiteText contentId="visual:text:app_flyvision-2026_akylas-ferto_page:vmt13k" fallback={"В программе первого Flyvision прозвучал пародийный номер «Ferto», вдохновлённый образом и музыкой Akylas. Его исполнили участники проекта; сам артист на концерте не выступал."}/></p>
              <p><SiteText contentId="visual:text:app_flyvision-2026_akylas-ferto_page:1t888vo" fallback={"На этой странице собраны материалы номера из архива выпуска."}/></p>
            </div>
          </div>
        </div>
      </section>

      <section className="page-section" style={{ paddingBottom: "120px" }}>
        <h3 className="section-title-bold"><SiteText contentId="visual:text:app_flyvision-2026_akylas-ferto_page:1f1dy0n" fallback={"ВЫСТУПЛЕНИЕ"}/></h3>
        <div className="video-wrapper">
          <video controls className="video-player">
            <source src="/videos/akylas-small.mp4" type="video/mp4" />
          </video>
        </div>
      </section>
    </main>
  );
}
