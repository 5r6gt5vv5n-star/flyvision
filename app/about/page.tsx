import {localizePublicMetadata} from "@/lib/public-metadata";
import {getLocale} from "@/lib/locale";

import { SiteBox, SiteImage, SiteText, SiteValue } from "@/components/VisualContent";
import Link from "next/link";
import MediaSlot from "@/components/MediaSlot";
export async function generateMetadata() {
  return localizePublicMetadata({
  title: "История проекта",
  description: "Как появилась идея Flyvision, прошёл первый концерт и сформировался новый выпуск.",
}, await getLocale());
}

export default function AboutPage() {
  return (
    <main className="page-2026 fv-origins">
      <section className="page-hero-2026">
        <h1 className="section-title-bold"><SiteText contentId="visual:text:app_about_page:tj9z5b" fallback={"О НАС"}/></h1>
      </section>

      {/* Блок 1 */}
      <section className="page-section">
        <div className="about-block">
          <div className="about-text">
            <h2 className="about-title"><SiteText contentId="visual:text:app_about_page:wiwmln" fallback={"Всё началось с идеи"}/></h2>
            <p><SiteText contentId="visual:text:app_about_page:xcw0v4" fallback={"В лагере «Огонёк» Екатерина Тарасова предложила создать пародийное музыкальное шоу, где соединятся музыка, юмор и танец. Михаил Бабаев развил идею и сформировал концепцию Flyvision."}/></p>
            <p><SiteText contentId="visual:text:app_about_page:18r182t" fallback={"Fly — от названия вожатского отряда «Лететь», vision — «видение». Так идея концерта выросла в собственный формат музыкального шоу."}/></p>
          </div>
          <SiteBox contentId="visual:image:app_about_page:1dnohjb" as="div" className="about-image" style={{ backgroundImage: 'url("/images/about-1.jpg")' }} />
        </div>
      </section>

      {/* Блок 2 */}
      <section className="page-section">
        <div className="about-block about-reverse">
          <div className="about-text">
            <h2 className="about-title"><SiteText contentId="visual:text:app_about_page:1jwdpqo" fallback={"Как появилась первая сцена Flyvision"}/></h2>
            <p><SiteText contentId="visual:text:app_about_page:kmnxk7" fallback={"Подготовка началась в апреле. Первый концерт прошёл 16 июня 2026 года в лагере «Компас» (ЦДТ №2)."}/></p>
            <p><SiteText contentId="visual:text:app_about_page:1338e29" fallback={"Вожатые девяти отрядов готовили и исполняли музыкальные номера. Дети стали зрителями первого концерта."}/></p>
            <p><SiteText contentId="visual:text:app_about_page:1lf17dl" fallback={"Автор проекта — Екатерина Тарасова, генеральный продюсер — Михаил Бабаев, соавтор — Владимир Геннадьевич Косяков. В постановке помогали Татьяна Андреевна Гуркова, Ксения Солдатова и Арина Шарипова."}/></p>
          </div>
          <SiteBox contentId="visual:image:app_about_page:1al0zka" as="div" className="about-image" style={{ backgroundImage: 'url("/images/about-2.jpg")' }} />
        </div>
      </section>

      <section className="fv-origin-team fv-container"><h2><SiteText contentId="visual:text:app_about_page:1az5l53" fallback={"Люди Flyvision"}/></h2><div className="fv-origin-team-grid">{[["Михаил Бабаев","Генеральный продюсер"],["Екатерина Тарасова","Автор проекта"],["Владимир Геннадьевич Косяков","Соавтор"],["Татьяна Андреевна Гуркова","Постановка"],["Ксения Солдатова","Постановка"],["Арина Шарипова","Постановка"]].map(([name,role])=><article key={name}><MediaSlot contentId={"visual:image:about:"+({"Михаил Бабаев":"creator","Екатерина Тарасова":"tarasova","Владимир Геннадьевич Косяков":"kosyakov","Татьяна Андреевна Гуркова":"gurkova","Ксения Солдатова":"soldatova","Арина Шарипова":"sharipova"} as Record<string,string>)[name]} alt={name} ratio="3 / 4"/><h3><SiteValue scope="app_about_page" value={name}/></h3><p><SiteValue scope="app_about_page" value={role}/></p></article>)}</div></section>
      {/* Блок 3 */}
      <section className="page-section">
        <div className="about-block">
          <div className="about-text">
            <h2 className="about-title"><SiteText contentId="visual:text:app_about_page:ma8inw" fallback={"Первый Flyvision"}/></h2>
            <p><SiteText contentId="visual:text:app_about_page:2lkd1k" fallback={"Девять отрядов представили музыкальные номера, вдохновлённые разными странами. В шоу соединились музыка, танцевальные постановки и сценические образы."}/></p>
            <p><SiteText contentId="visual:text:app_about_page:1ig28s6" fallback={"После премьеры команда решила продолжить проект и готовить новые выпуски."}/></p>
          </div>
          <SiteBox contentId="visual:image:app_about_page:d2oycz" as="div" className="about-image" style={{ backgroundImage: 'url("/images/about-5.jpg")' }} />
        </div>
      </section>

      {/* Блок 4 */}
      <section className="page-section">
        <div className="about-block about-reverse">
          <div className="about-text">
            <h2 className="about-title"><SiteText contentId="visual:text:app_about_page:187l2ut" fallback={"Вожатский отряд «Лететь»"}/></h2>
            <p><SiteText contentId="visual:text:app_about_page:15jq0uk" fallback={"Отряд участвовал в постановке и подготовил собственные номера. Вожатые выступали на сцене для детей."}/></p>
          </div>
          <SiteBox contentId="visual:image:app_about_page:11hcdrc" as="div" className="about-image" style={{ backgroundImage: 'url("/images/about-4.jpg")' }} />
        </div>
      </section>

      {/* Блок 5 */}
      <section className="page-section">
        <div className="about-block">
          <div className="about-text">
            <h2 className="about-title"><SiteText contentId="visual:text:app_about_page:1y80wts" fallback={"От концерта — к вселенной"}/></h2>
            <p><SiteText contentId="visual:text:app_about_page:r0fl38" fallback={"В конце июля 2026 года на третьей смене появилась «Эпоха» — музыкальное путешествие по истории музыки и предыстория Flyvision."}/></p>
            <p><SiteText contentId="visual:text:app_about_page:1h08iln" fallback={"«Эпоха» рассказывает, откуда пришла музыка; Flyvision — какой она стала."}/></p>
          </div>
          <SiteBox contentId="visual:image:app_about_page:zao63h" as="div" className="about-image" style={{ backgroundImage: 'url("/images/about-3.jpg")' }} />
        </div>
      </section>

      {/* Блок 6 */}
      <section className="page-section" style={{ paddingBottom: "120px" }}>
        <div className="about-block about-reverse">
          <div className="about-text">
            <h2 className="about-title"><SiteText contentId="visual:text:app_about_page:sx3es0" fallback={"И это только начало"}/></h2>
            <p><SiteText contentId="visual:text:app_about_page:1qbf0ov" fallback={"Flyvision продолжает расти: каждый новый выпуск открывает сцену для новых участников и музыкальных историй."}/></p>
            <p><SiteText contentId="visual:text:app_about_page:12a18lx" fallback={"Следующий выпуск получит творческую айдентику Flyvision China · Пекин 2027. Это тема оформления, а не место проведения концерта."}/></p>
          </div>
          <SiteBox contentId="visual:image:app_about_page:1azwobt" as="div" className="about-image" style={{ backgroundImage: 'url("/images/about-7.jpg")' }} />
        </div>
      </section>
      <section className="fv-origin-end fv-container"><SiteImage contentId="visual:image:app_about_page:d232e7" src="/images/flyvision-header-logo.png" alt="Flyvision"/><Link className="fv-button" href="/history-concerts"><SiteText contentId="visual:text:app_about_page:1ku962v" fallback={"История конкурсов ↗"}/></Link></section>
    </main>
  );
}
