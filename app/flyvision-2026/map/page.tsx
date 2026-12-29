import { pageMetadata } from "@/lib/seo";

import {publicText} from "@/lib/public-language";
import {getLocale} from "@/lib/locale";

import { SiteText } from "@/components/VisualContent";
import MediaSlot from "@/components/MediaSlot";
import ConcertGlobe from "@/components/ConcertGlobe";

import {getAtlas} from "@/lib/atlas-server";
export async function generateMetadata() {
  const locale = await getLocale();
  return pageMetadata("/flyvision-2026/map", locale,
    locale === "en" ? "First concert map" : "География первого концерта",
    locale === "en" ? "Explore the cities and countries represented by the nine teams at the first Flyvision concert on the interactive globe." : "Какие города и страны представили девять отрядов на первом концерте Flyvision. Выберите выступление на интерактивном глобусе.",
  );
}

export default async function MapPage() {
  const uiLocale=await getLocale();

  return <>
    <main className="concert-orbit"><ConcertGlobe atlas={await getAtlas("archive")} primary title={publicText("География первого концерта",uiLocale)} intro={publicText("16 июня 2026 года в Ульяновске девять отрядов представили музыкальные номера. Выберите точку, чтобы познакомиться с её историей.",uiLocale)} />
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
