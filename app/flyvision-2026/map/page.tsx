
import {publicText} from "@/lib/public-language";
import {getLocale} from "@/lib/locale";

import { SiteText } from "@/components/VisualContent";
import MediaSlot from "@/components/MediaSlot";
import ConcertGlobe from "@/components/ConcertGlobe";

const points = [
  { id: "team-3", type: "team", number: "ОТРЯД 3", country: "Норвегия", artist: "Александр Рыбак", photo: "/images/team-3-norway.jpg", lat: 62, lon: 10 },
  { id: "team-6", type: "team", number: "ОТРЯД 6", country: "Россия, Мурманск", artist: "Анна Немченко", photo: "/images/team-6-murmansk.jpg", lat: 68.97, lon: 33.08 },
  { id: "team-2", type: "team", number: "ОТРЯД 2", country: "Россия, Санкт-Петербург", artist: "Поли Котик", photo: "/images/team-2-spb.jpg", lat: 59.93, lon: 30.32 },
  { id: "team-1", type: "team", number: "ОТРЯД 1", country: "Россия, Москва", artist: "Вики Шоу", photo: "/images/team-1-moscow.jpg", lat: 55.75, lon: 37.62 },
  { id: "team-8", type: "team", number: "ОТРЯД 8", country: "Беларусь", artist: "Ёлка Прованс", photo: "/images/team-8-belarus.jpg", lat: 53.7, lon: 27.9 },
  { id: "team-5", type: "team", number: "ОТРЯД 5", country: "Россия, Казань", artist: "Марьяна Локель", photo: "/images/team-5-kazan.jpg", lat: 55.79, lon: 49.12 },
  { id: "venue", type: "venue", country: "Ульяновск", artist: "Место проведения", photo: "/images/slide-1.jpg", lat: 54.31, lon: 48.4 },
  { id: "team-4", type: "team", number: "ОТРЯД 4", country: "Россия, Новосибирск", artist: "Дискотека Авария", photo: "/images/team-4-siberia.jpg", lat: 55, lon: 82.92 },
  { id: "team-9", type: "team", number: "ОТРЯД 9", country: "Россия, Омск", artist: "Надежда Кадышева", photo: "/images/team-9-omsk.jpg", lat: 54.99, lon: 73.37 },
  { id: "team-7", type: "team", number: "ОТРЯД 7", country: "Россия, Владивосток", artist: "Ваня Дмитриенко", photo: "/images/team-7-vladivostok.jpg", lat: 43.12, lon: 131.89 },
  { id: "guest-1", type: "guest", country: "Греция", artist: "AKYLAS — FERTO", photo: "/images/guest-greece.jpg", lat: 39, lon: 22 },
  { id: "guest-2", type: "guest", country: "Грузия", artist: "BZIKEBI — On Replay", photo: "/images/guest-georgia.jpg", lat: 42, lon: 43.5 },
  { id: "guest-3", type: "guest", country: "США", artist: "LADY GAGA — Bad Romance", photo: "/images/guest-usa.jpg", lat: 39, lon: -98 },
];

const stops = points.map(p => ({...p, description: p.type === "venue" ? p.artist : `Номер по мотивам: ${p.artist}`, href: `/flyvision-2026/team/${p.id}`}));
export default async function MapPage() {
  const uiLocale=await getLocale();

  return <>
    <main className="concert-orbit"><ConcertGlobe stops={stops} title={publicText("География первого концерта",uiLocale)} intro={publicText("16 июня 2026 года в Ульяновске девять отрядов представили музыкальные номера. Выберите точку, чтобы познакомиться с её историей.",uiLocale)} />
    <p className="orbit-credit"><SiteText contentId="visual:text:app_flyvision-2026_map_page:rh268z" fallback={"Автор проекта — Екатерина Тарасова. Генеральный продюсер — Михаил Бабаев. Образы гостей из Греции, Грузии и США исполнили участники Flyvision."}/></p></main>
      <section className="after-map">
        <div className="hosts-section">
          <div className="hosts-text">
            <h3 className="hosts-title"><SiteText contentId="visual:text:app_flyvision-2026_map_page:19tv4mh" fallback={"ВЕДУЩИЕ"}/></h3>
            <p className="hosts-text-p"><SiteText contentId="visual:text:app_flyvision-2026_map_page:8lxclf" fallback={"В первом концерте Flyvision были представлены пародийные сценические образы ведущих. Их исполнили участники проекта; Сергей Лазарев и Лера Кудрявцева на концерте не выступали."}/></p>
          </div>

          <div className="hosts-photo-frame">
            <MediaSlot contentId="visual:image:app_flyvision-2026_map_page:zm6h8z" src="/images/hosts.jpg" ratio="16 / 9" className="hosts-photo"/>
          </div>
        </div>

        <div className="judges-section">
          <div className="judges-photo-frame">
            <MediaSlot contentId="visual:image:app_flyvision-2026_map_page:s04voe" src="/images/judges.jpg" ratio="16 / 9" className="judges-photo"/>
          </div>

          <div className="judges-text">
            <h3 className="judges-title"><SiteText contentId="visual:text:app_flyvision-2026_map_page:kpbxjb" fallback={"ЖЮРИ"}/></h3>
            <p className="judges-text-p"><SiteText contentId="visual:text:app_flyvision-2026_map_page:ikn9ko" fallback={"В выпуске были представлены пародийные сценические образы членов жюри. Их исполнили участники проекта; перечисленные артисты на концерте не выступали."}/></p>
          </div>
        </div>
      </section>
    </>;
}
