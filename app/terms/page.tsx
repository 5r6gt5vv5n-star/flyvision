import LinkArrow from "@/components/LinkArrow";
import {localizePublicMetadata} from "@/lib/public-metadata";
import {getLocale} from "@/lib/locale";

import { SiteText } from "@/components/VisualContent";
import Link from "next/link";

export async function generateMetadata() {
  return localizePublicMetadata({
  title: "Условия использования",
  description: "Информация об использовании публичного сайта Flyvision.",
}, await getLocale());
}

export default function TermsPage() {
  return (
    <main className="privacy-page terms-page">
      <article className="privacy-card">
        <p className="contact-eyebrow"><SiteText contentId="visual:text:app_terms_page:dlz86m" fallback={"ИНФОРМАЦИЯ О САЙТЕ"}/></p>
        <h1 className="privacy-title"><SiteText contentId="visual:text:app_terms_page:16yt30t" fallback={"Условия использования"}/></h1>

        <p className="privacy-text"><SiteText contentId="visual:text:app_terms_page:1x6sm62" fallback={"Сайт знакомит с проектом Flyvision, его выпусками и материалами. Информация о датах, программе, участниках и площадках обновляется по мере подтверждения организаторами."}/></p>

        <h2 className="privacy-subtitle"><SiteText contentId="visual:text:app_terms_page:4xiz4a" fallback={"Материалы сайта"}/></h2>
        <p className="privacy-text"><SiteText contentId="visual:text:app_terms_page:14sq2c1" fallback={"Фотографии и другие материалы показывают историю проекта и его участников. Если вы обнаружили неточность или хотите уточнить порядок использования материала, свяжитесь с организаторами."}/></p>

        <h2 className="privacy-subtitle"><SiteText contentId="visual:text:app_terms_page:1cngh8l" fallback={"Внешние ссылки"}/></h2>
        <p className="privacy-text"><SiteText contentId="visual:text:app_terms_page:6kw62y" fallback={"Некоторые ссылки ведут на сторонние платформы. После перехода на них действуют правила и политика конфиденциальности соответствующего сервиса."}/></p>

        <p className="privacy-text terms-contact">
          <Link href="/contact"><SiteText contentId="visual:text:app_terms_page:1tb1tz6" fallback={"Связаться с организаторами "}/><span aria-hidden="true"><LinkArrow/></span></Link>
        </p>
      </article>
    </main>
  );
}
