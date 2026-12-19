import {localizePublicMetadata} from "@/lib/public-metadata";
import {getLocale} from "@/lib/locale";

import { SiteText, SiteValue } from "@/components/VisualContent";
import MediaSlot from "@/components/MediaSlot";
import Link from "next/link";
export async function generateMetadata() {
  return localizePublicMetadata({
  title: "Пародийные номера",
  description: "Музыкальные номера первого концерта Flyvision, вдохновлённые артистами из разных стран.",
}, await getLocale());
}

const guests = [
  {
    id: 1,
    name: "AKYLAS FERTO",
    href: "/flyvision-2026/akylas-ferto",
    photo: "/images/guest-greece-card.jpg",
    color: "pink",
    position: "center 30%",
  },
  {
    id: 2,
    name: "BZIKEBI ON REPLAY",
    href: "/flyvision-2026/bzikebi",
    photo: "/images/guest-georgia-1.jpg",
    color: "blue",
    position: "70% 20%",
  },
  {
    id: 3,
    name: "LADY GAGA",
    href: "/flyvision-2026/lady-gaga",
    photo: "/images/guest-usa-2.jpg",
    color: "green",
    position: "8% 35%",
  },
];

export default function GuestsPage() {
  return (
    <main className="guests-page-new">
      <section className="guests-hero-new">
        <h1 className="guests-title-new"><SiteText contentId="visual:text:app_flyvision-2026_guests_page:1txf3sk" fallback={"ПАРОДИЙНЫЕ НОМЕРА"}/></h1>
        <p className="guests-sub-new"><SiteText contentId="visual:text:app_flyvision-2026_guests_page:vbxrm1" fallback={"FLYVISION SONG CONTEST 2026"}/></p>
        <p className="guests-disclosure"><SiteText contentId="visual:text:app_flyvision-2026_guests_page:jd0nxn" fallback={"Номера исполнили участники проекта. Артисты, чьи образы использованы, на концерте не выступали."}/></p>
      </section>

      <section className="guests-tiles-section">
        <div className="guests-tiles-grid">
          {guests.map((g) => (
            <Link
              key={g.id}
              href={g.href}
              className={`guest-tile guest-tile--${g.color}`}
            >
              <MediaSlot src={g.photo} ratio="3 / 4" className="guest-tile-bg"/>

              {/* Угловые полупрозрачные градиенты */}
              <div className="guest-tile-shape guest-tile-shape-1" />
              <div className="guest-tile-shape guest-tile-shape-2" />

              <div className="guest-tile-content">
                <h3 className="guest-tile-name"><SiteValue scope="app_flyvision-2026_guests_page" value={g.name}/></h3>
                <span className="guest-tile-label"><SiteText contentId="visual:text:app_flyvision-2026_guests_page:b14zky" fallback={"О НОМЕРЕ"}/></span>
                <span className="guest-tile-line" />
              </div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
