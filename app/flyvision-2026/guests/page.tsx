import {localizePublicMetadata} from "@/lib/public-metadata";
import {getLocale} from "@/lib/locale";

import { SiteText, SiteValue } from "@/components/VisualContent";
import GuestTile from "@/components/GuestTile";
export async function generateMetadata() {
  return localizePublicMetadata({
  title: "Пародийные номера",
  description: "Музыкальные номера первого концерта Flyvision, вдохновлённые артистами из разных стран.",
}, await getLocale());
}

const guests = [
  {
    id: 1,
    name: "Akylas · Ferto",
    href: "/flyvision-2026/akylas-ferto",
    photo: "/images/guest-greece-card.jpg",
    color: "pink",
    position: "center 30%",
  },
  {
    id: 2,
    name: "Bzikebi · On Replay",
    href: "/flyvision-2026/bzikebi",
    photo: "/images/guest-georgia-1.jpg",
    color: "blue",
    position: "70% 20%",
  },
  {
    id: 3,
    name: "Lady Gaga",
    href: "/flyvision-2026/lady-gaga",
    photo: "/images/guest-usa-2.jpg",
    color: "green",
    position: "8% 35%",
  },
];

export default function GuestsPage() {
  return (
    <main className="groups-page archive-guests">
      <section className="groups-hero">
        <div className="groups-hero-content">
        <h1 className="groups-hero-title"><SiteText contentId="visual:text:app_flyvision-2026_guests_page:1txf3sk" fallback={"Пародийные номера"}/></h1>
        <p className="groups-hero-sub"><SiteText contentId="visual:text:app_flyvision-2026_guests_page:vbxrm1" fallback={"FLYVISION SONG CONTEST 2026"}/></p>
        <p className="guests-disclosure"><SiteText contentId="visual:text:app_flyvision-2026_guests_page:jd0nxn" fallback={"Номера исполнили участники проекта. Артисты, чьи образы использованы, на концерте не выступали."}/></p>
        </div>
      </section>

      <section className="groups-content">
        <div className="guests-tiles-grid">
          {guests.map((g) => (
            <GuestTile key={g.id} href={g.href} photo={g.photo} position={g.position} color={g.color}
              name={<SiteValue scope="app_flyvision-2026_guests_page" value={g.name}/>}
              label={<SiteText contentId="visual:text:app_flyvision-2026_guests_page:b14zky" fallback="О номере" english="About the act"/>}
            />
          ))}
        </div>
      </section>
    </main>
  );
}
