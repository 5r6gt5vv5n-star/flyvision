import {localizePublicMetadata} from "@/lib/public-metadata";
import {getLocale} from "@/lib/locale";

import { SiteText } from "@/components/VisualContent";
export async function generateMetadata() {
  return localizePublicMetadata({
  title: "Политика конфиденциальности",
  description: "Как публичный сайт Flyvision обращается с данными и внешними ссылками.",
}, await getLocale());
}

export default function PrivacyPage() {
  return (
    <main className="privacy-page">
      <article className="privacy-card">
        <p className="contact-eyebrow"><SiteText contentId="visual:text:app_privacy_page:z5lj4d" fallback={"FLYVISION SONG CONTEST"}/></p>
        <h1 className="privacy-title"><SiteText contentId="visual:text:app_privacy_page:gt7akz" fallback={"Политика конфиденциальности"}/></h1>

        <p className="privacy-text"><SiteText contentId="visual:text:app_privacy_page:1tb7ipc" fallback={"На текущем этапе на сайте нет регистрации, личных кабинетов и форм для отправки обращений. Голосование закрыто; отправить голос через сайт сейчас нельзя."}/></p>

        <h2 className="privacy-subtitle"><SiteText contentId="visual:text:app_privacy_page:1hjrct0" fallback={"Связь с организаторами"}/></h2>
        <p className="privacy-text"><SiteText contentId="visual:text:app_privacy_page:eqikns" fallback={"Ссылка на странице контактов ведёт на сообщество во VK. Если вы отправите сообщение на этой платформе, его обработка будет зависеть от правил и политики конфиденциальности VK."}/></p>

        <h2 className="privacy-subtitle"><SiteText contentId="visual:text:app_privacy_page:1ldklgq" fallback={"Технические данные"}/></h2>
        <p className="privacy-text"><SiteText contentId="visual:text:app_privacy_page:pnqyae" fallback={"Сайт не подключает рекламные пиксели и сервисы поведенческой аналитики. Технические журналы могут вестись инфраструктурой, на которой размещён сайт."}/></p>

        <h2 className="privacy-subtitle"><SiteText contentId="visual:text:app_privacy_page:jq3m49" fallback={"Обновления политики"}/></h2>
        <p className="privacy-text"><SiteText contentId="visual:text:app_privacy_page:2bsadx" fallback={"Если на сайте появятся формы, регистрация или голосование, описание обработки данных будет обновлено до запуска этих функций."}/></p>
      </article>
    </main>
  );
}
