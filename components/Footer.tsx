"use client";
import { Garland } from "./Winter";
import CopySiteLink from "./CopySiteLink";
import { SiteImage, SiteText, SiteValue } from "@/components/VisualContent";


import Link from "next/link";
import { usePathname } from "next/navigation";
import { LanguageSwitch, useLocale } from "./LocaleProvider";

const groups = [
  { title: "Flyvision", links: [["/about", "О проекте"], ["/history-concerts", "История концертов"], ["/journey", "Путешествие Flyvision"], ["/contact", "Контакты"]] },
  { title: "Выпуски", links: [["/flyvision-2026", "Flyvision 2026"], ["/china-2027", "Flyvision China 2027"], ["/editions", "Все выпуски"]] },
  { title: "Разделы", links: [["/news", "Новости"], ["/china-2027/participants", "Участники"], ["/media", "Медиа"], ["/calendar", "Календарь"], ["/venue", "Площадка"], ["/vote", "Видео и голосование"]] },
  { title: "Информация", links: [["/privacy", "Конфиденциальность"], ["/terms", "Условия использования"]] },
];

export default function Footer({winter}: {winter:boolean}) {
  const pathname = usePathname();
  const locale=useLocale();
  const translations:Record<string,string>={"О проекте":"About","История концертов":"Contest history","Путешествие Flyvision":"Flyvision Journey","Контакты":"Contact","Выпуски":"Contests","Все выпуски":"All contests","Разделы":"Explore","Новости":"News","Участники":"Participants","Медиа":"Media","Календарь":"Calendar","Площадка":"Venue","Видео и голосование":"Video and voting","Информация":"Information","Конфиденциальность":"Privacy","Условия использования":"Terms","О конкурсе":"About the contest","Информация о выпуске":"Contest information","Выпуск 2027":"2027 contest","Новости выпуска":"Contest news","Сувенирный билет":"Souvenir ticket","Администратор":"Administrator"};
  const t=(text:string)=>locale==="en"?translations[text]??text:text;
  if (pathname.startsWith("/admin") || pathname.startsWith("/backstage")||pathname==="/maintenance") return null;
  return (
    <footer className="site-footer signature-footer">
      <div className="signature-container signature-footer-grid">
        <div className="signature-footer-brand">
          <Link href="/" aria-label={locale === "en" ? "Flyvision home" : "Flyvision — главная"}><SiteImage sizes="155px" loading="lazy" src="/images/flyvision-logo.png" alt="Flyvision Song Contest" /></Link>
          <p><SiteValue scope="components_Footer" value={locale==="en"?"Flyvision is an original music project.":"Flyvision — авторский музыкальный проект."}/></p>
        </div>
        {groups.map(group => <div key={group.title} className="signature-footer-group">
          <h2><SiteValue scope="components_Footer" value={t(group.title)}/></h2>
          {group.links.map(([href, text]) => <Link key={href} href={href}><SiteValue scope="components_Footer" value={t(text)}/></Link>)}
        </div>)}
      </div>
      <div className="signature-container signature-footer-bottom">
        <span><SiteText contentId="visual:text:components_Footer:2sc82w" fallback={"© Flyvision Song Contest"}/></span>
        <div className="fv-footer-controls"><Link href="/backstage"><SiteText contentId="visual:text:components_Footer:18avdzq" fallback={"Backstage"}/></Link><Link href="/admin/login"><SiteText contentId="visual:text:components_Footer:h95c5z" fallback={t("Администратор")}/></Link><LanguageSwitch /></div>
      </div>
      <CopySiteLink/>
      {winter && <Garland footer />}
    </footer>
  );
}
