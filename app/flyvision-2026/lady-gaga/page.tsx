import {localizePublicMetadata} from "@/lib/public-metadata";
import {getLocale} from "@/lib/locale";

import { SiteText } from "@/components/VisualContent";
import MediaSlot from "@/components/MediaSlot";
import Link from "next/link";
export async function generateMetadata() {
  return localizePublicMetadata({
  title: "Lady Gaga · Bad Romance",
  description: "Пародийный музыкальный номер первого концерта Flyvision.",
}, await getLocale());
}

export default function LadyGagaPage() {
  return (
    <main className="team-page team-page--lady-gaga">
      <section className="edition-artist">
        <div className="team-layout">
          {/* Фото артиста слева — вертикально */}
          <div className="team-photo-side">
            <MediaSlot contentId="visual:image:app_flyvision-2026_lady-gaga_page:hoim41" src="/images/guest-usa-2.jpg" ratio="3 / 4" className="team-photo"/>
          </div>

          {/* Текст справа — в стеклянной карточке */}
          <div className="team-text-side">
            <span className="team-number"><SiteText contentId="visual:text:app_flyvision-2026_lady-gaga_page:109ywxa" fallback={"США"}/></span>
            <h1 className="team-title"><SiteText contentId="visual:text:app_flyvision-2026_lady-gaga_page:kkxvrf" fallback={"LADY GAGA — BAD ROMANCE"}/></h1>

            <div className="team-description-block">
              <p className="team-description"><SiteText contentId="visual:text:app_flyvision-2026_lady-gaga_page:1vymn7w" fallback={"В программе первого Flyvision был пародийный номер «Bad Romance», вдохновлённый сценическим образом Lady Gaga. Его исполнили участники проекта; сама певица на концерте не выступала."}/></p>
              <p className="team-description"><SiteText contentId="visual:text:app_flyvision-2026_lady-gaga_page:1t888vo" fallback={"На этой странице собраны материалы номера из архива выпуска."}/></p>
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
