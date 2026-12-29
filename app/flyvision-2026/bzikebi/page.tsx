import ConcertNote from "@/components/ConcertNote";
import {localizePublicMetadata} from "@/lib/public-metadata";
import {getLocale} from "@/lib/locale";

import { SiteText } from "@/components/VisualContent";
import MediaSlot from "@/components/MediaSlot";
import Link from "next/link";
export async function generateMetadata() {
  return localizePublicMetadata({
  title: "Bzikebi · On Replay",
  description: "Музыкальный номер первого концерта Flyvision в Ульяновске.",
}, await getLocale());
}

export default function BzikebiPage() {
  return (
    <main className="team-page team-page--bzikebi">
      <section className="edition-artist">
        <div className="team-layout">
          {/* Фото артиста слева — вертикально */}
          <div className="team-photo-side">
            <MediaSlot contentId="visual:image:app_flyvision-2026_bzikebi_page:47k5cj" src="/images/guest-georgia-1.jpg" ratio="3 / 4" className="team-photo"/>
          </div>

          {/* Текст справа — в стеклянной карточке */}
          <div className="team-text-side">
            <span className="team-number"><SiteText contentId="visual:text:app_flyvision-2026_bzikebi_page:1ia9str" fallback={"ГРУЗИЯ"}/></span>
            <h1 className="team-title"><SiteText contentId="visual:text:app_flyvision-2026_bzikebi_page:m8lpmn" fallback={"BZIKEBI — ON REPLAY"}/></h1>

            <div className="team-description-block">
              <p className="team-description"><SiteText contentId="visual:text:app_flyvision-2026_bzikebi_page:14wi00b" fallback={"В гостевой программе Flyvision прозвучала «On Replay» группы Bzikebi. Этот номер представлял Грузию."}/></p>
              <p className="team-description"><SiteText contentId="visual:text:app_flyvision-2026_bzikebi_page:1t888vo" fallback={"16 июня 2026 года · Ульяновск, лагерь «Компас»"}/></p>
            </div>
            <div className="team-buttons">
              <Link className="team-back-btn" href="/flyvision-2026/guests">← <SiteText contentId="visual:text:archive.guest.back" fallback="Гости концерта"/></Link>
            </div>
          </div>
        </div>
      </section>

      <ConcertNote single/>
    </main>
  );
}
