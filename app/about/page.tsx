import { pageMetadata } from "@/lib/seo";
import {getLocale} from "@/lib/locale";

import { SiteBox, SiteImage, SiteText, SiteValue } from "@/components/VisualContent";
import { story, dialogue } from "@/lib/about-story";
import Link from "next/link";
import MediaSlot from "@/components/MediaSlot";
export async function generateMetadata() {
  const locale = await getLocale();
  return pageMetadata("/about", locale,
    locale === "en" ? "About Flyvision Song Contest" : "О конкурсе Flyvision Song Contest",
    locale === "en" ? "How the Flyvision Song Contest began, who created the show and how the first concert came together in Ulyanovsk." : "Как появился музыкальный конкурс Flyvision (Флайвижн), кто придумал шоу и как прошёл первый концерт в Ульяновске.",
  );
}, await getLocale());
}

function StoryText({field}: {field: (typeof story)[number][number]}) {
  return <SiteText contentId={field.id} fallback={field.initial} english={field.english} />;
}

function StorySection({number}: {number: number}) {
  const [heading, ...paragraphs] = story[number - 1];
  return (
    <div className="about-text">
      <h2 className="about-title"><StoryText field={heading} /></h2>
      {paragraphs.map(field => (
        <p key={field.id}>{field.bold ? <strong><StoryText field={field} /></strong> : <StoryText field={field} />}</p>
      ))}
      {number === 5 && (
        <p>
          <strong><StoryText field={dialogue[0]} /></strong>{" "}<StoryText field={dialogue[1]} />
          <br />
          <strong><StoryText field={dialogue[2]} /></strong>{" "}<StoryText field={dialogue[3]} />
        </p>
      )}
    </div>
  );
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
          <StorySection number={1} />
          <SiteBox contentId="visual:image:app_about_page:1dnohjb" as="div" className="about-image" style={{ backgroundImage: 'url("/images/about-1.jpg")' }} />
        </div>
      </section>

      {/* Блок 2 */}
      <section className="page-section">
        <div className="about-block about-reverse">
          <StorySection number={2} />
          <SiteBox contentId="visual:image:app_about_page:1al0zka" as="div" className="about-image" style={{ backgroundImage: 'url("/images/about-2.jpg")' }} />
        </div>
      </section>

      <section className="fv-origin-team fv-container"><h2><SiteText contentId="visual:text:app_about_page:1az5l53" fallback={"Люди Flyvision"}/></h2><div className="fv-origin-team-grid">{[["Михаил Бабаев","Генеральный продюсер"],["Екатерина Тарасова","Автор проекта"],["Владимир Геннадьевич Косяков","Соавтор"],["Татьяна Андреевна Гуркова","Постановка"],["Ксения Солдатова","Постановка"],["Арина Шарипова","Постановка"]].map(([name,role])=><article key={name}><MediaSlot contentId={"visual:image:about:"+({"Михаил Бабаев":"creator","Екатерина Тарасова":"tarasova","Владимир Геннадьевич Косяков":"kosyakov","Татьяна Андреевна Гуркова":"gurkova","Ксения Солдатова":"soldatova","Арина Шарипова":"sharipova"} as Record<string,string>)[name]} alt={name} ratio="3 / 4"/><h3><SiteValue scope="app_about_page" value={name}/></h3><p><SiteValue scope="app_about_page" value={role}/></p></article>)}</div></section>
      {/* Блок 3 */}
      <section className="page-section">
        <div className="about-block">
          <StorySection number={3} />
          <SiteBox contentId="visual:image:app_about_page:d2oycz" as="div" className="about-image" style={{ backgroundImage: 'url("/images/about-5.jpg")' }} />
        </div>
      </section>

      {/* Блок 4 */}
      <section className="page-section">
        <div className="about-block about-reverse">
          <StorySection number={4} />
          <SiteBox contentId="visual:image:app_about_page:11hcdrc" as="div" className="about-image" style={{ backgroundImage: 'url("/images/about-4.jpg")' }} />
        </div>
      </section>

      {/* Блок 5 */}
      <section className="page-section">
        <div className="about-block">
          <StorySection number={5} />
          <SiteBox contentId="visual:image:app_about_page:zao63h" as="div" className="about-image" style={{ backgroundImage: 'url("/images/about-3.jpg")' }} />
        </div>
      </section>

      {/* Блок 6 */}
      <section className="page-section" style={{ paddingBottom: "120px" }}>
        <div className="about-block about-reverse">
          <StorySection number={6} />
          <SiteBox contentId="visual:image:app_about_page:1azwobt" as="div" className="about-image" style={{ backgroundImage: 'url("/images/about-7.jpg")' }} />
        </div>
      </section>
      <section className="fv-origin-end fv-container"><SiteImage contentId="visual:image:app_about_page:d232e7" src="/images/flyvision-header-logo.png" alt="Flyvision"/><Link className="fv-button" href="/history-concerts"><SiteText contentId="visual:text:app_about_page:1ku962v" fallback={"История конкурсов ↗"}/></Link></section>
    </main>
  );
}
