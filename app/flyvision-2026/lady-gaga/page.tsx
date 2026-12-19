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
      <section className="page-section" style={{ paddingTop: "160px" }}>
        <div className="artist-layout">
          {/* Фото артиста слева — вертикально */}
          <div className="artist-photo-side">
            <MediaSlot contentId="visual:image:app_flyvision-2026_lady-gaga_page:hoim41" src="/images/guest-usa-2.jpg" ratio="3 / 4" className="artist-photo"/>
          </div>

          {/* Текст справа — в стеклянной карточке */}
          <div className="artist-text-side">
            <span className="artist-country"><SiteText contentId="visual:text:app_flyvision-2026_lady-gaga_page:109ywxa" fallback={"США"}/></span>
            <h1 className="artist-name"><SiteText contentId="visual:text:app_flyvision-2026_lady-gaga_page:kkxvrf" fallback={"LADY GAGA — BAD ROMANCE"}/></h1>

            <div className="artist-description">
              <p><SiteText contentId="visual:text:app_flyvision-2026_lady-gaga_page:1vymn7w" fallback={"В программе первого Flyvision был пародийный номер «Bad Romance», вдохновлённый сценическим образом Lady Gaga. Его исполнили участники проекта; сама певица на концерте не выступала."}/></p>
              <p><SiteText contentId="visual:text:app_flyvision-2026_lady-gaga_page:1t888vo" fallback={"На этой странице собраны материалы номера из архива выпуска."}/></p>
            </div>
          </div>
        </div>
      </section>

      <section className="page-section" style={{ paddingBottom: "120px" }}>
        <h3 className="section-title-bold"><SiteText contentId="visual:text:app_flyvision-2026_lady-gaga_page:1f1dy0n" fallback={"ВЫСТУПЛЕНИЕ"}/></h3>
        <div className="video-wrapper">
          <video controls className="video-player">
            <source src="/videos/lady-gaga-small.mp4" type="video/mp4" />
          </video>
        </div>
      </section>
    </main>
  );
}
