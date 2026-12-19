import {localizePublicMetadata} from "@/lib/public-metadata";
import {getLocale} from "@/lib/locale";

import { SiteBox, SiteText } from "@/components/VisualContent";
import MediaSlot from "@/components/MediaSlot";
import Link from "next/link";
export async function generateMetadata() {
  return localizePublicMetadata({
  title: "Bzikebi · On Replay",
  description: "Пародийный музыкальный номер первого концерта Flyvision.",
}, await getLocale());
}

export default function BzikebiPage() {
  return (
    <main className="team-page team-page--bzikebi">
      <section className="page-section" style={{ paddingTop: "160px" }}>
        <div className="artist-layout">
          {/* Фото артиста слева — вертикально */}
          <div className="artist-photo-side">
            <SiteBox contentId="visual:image:app_flyvision-2026_bzikebi_page:47k5cj" as="div"
              className="artist-photo artist-photo--bzikebi"
              style={{ backgroundImage: 'url("/images/guest-georgia-1.jpg")' }}
            />
          </div>

          {/* Текст справа — в стеклянной карточке */}
          <div className="artist-text-side">
            <span className="artist-country"><SiteText contentId="visual:text:app_flyvision-2026_bzikebi_page:1ia9str" fallback={"ГРУЗИЯ"}/></span>
            <h1 className="artist-name"><SiteText contentId="visual:text:app_flyvision-2026_bzikebi_page:m8lpmn" fallback={"BZIKEBI — ON REPLAY"}/></h1>

            <div className="artist-description">
              <p><SiteText contentId="visual:text:app_flyvision-2026_bzikebi_page:14wi00b" fallback={"В программе первого Flyvision был пародийный номер «On Replay», вдохновлённый сценическим образом Bzikebi. Его исполнили участники проекта; группа Bzikebi на концерте не выступала."}/></p>
              <p><SiteText contentId="visual:text:app_flyvision-2026_bzikebi_page:1t888vo" fallback={"На этой странице собраны материалы номера из архива выпуска."}/></p>
            </div>
          </div>
        </div>
      </section>

      <section className="page-section" style={{ paddingBottom: "120px" }}>
        <h3 className="section-title-bold"><SiteText contentId="visual:text:app_flyvision-2026_bzikebi_page:1f1dy0n" fallback={"ВЫСТУПЛЕНИЕ"}/></h3>
        <div className="video-wrapper">
          <video controls className="video-player">
            <source src="/videos/bzikebi-small.mp4" type="video/mp4" />
          </video>
        </div>
      </section>
    </main>
  );
}
