"use client";
import { SiteImage, SiteText } from "@/components/VisualContent";


import Link from "next/link";
import CountryFlag from "./CountryFlag";
import { LanguageSwitch, useTranslate } from "./LocaleProvider";
import { usePathname, useSelectedLayoutSegment } from "next/navigation";
import { useEffect, useState, useRef } from "react";

type Menu = "contests" | "learn" | null;

import FestiveGreeting from "./FestiveGreeting";
import Winter from "./Winter";

export default function Header({winter}: {winter:boolean}) {
  const path = usePathname();
  // Middleware rewrites hidden sections to the shared coming-soon screen.
  const pathname = useSelectedLayoutSegment() === "coming-soon" ? "/coming-soon" : path;
  const t=useTranslate();
  const contentRef = useRef<HTMLDivElement>(null);
  const [menuHeight, setMenuHeight] = useState(0);
  const [shownMenu, setShownMenu] = useState<Menu>("contests");
  const [menu, setMenu] = useState<Menu>(null);
  const [scrolled, setScrolled] = useState(false);
  const china = (pathname.startsWith("/china-2027")||pathname.startsWith("/editions/china-2027")) || ["/vote", "/venue", "/tickets", "/news/beijing"].includes(pathname);
  const archive = (pathname.startsWith("/flyvision-2026")||pathname.startsWith("/editions/flyvision-2026"));
  useEffect(() => { setMenu(null); }, [pathname]);
  useEffect(() => { if (menu) setShownMenu(menu); }, [menu]);
  useEffect(()=>{
    const links=contentRef.current?.querySelectorAll<HTMLAnchorElement>(".fv-mega a");
    links?.forEach(link=>{
      if(link.pathname===path)link.setAttribute("aria-current","page");
      else link.removeAttribute("aria-current");
    });
  },[path,shownMenu]);
  useEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    const measure = () => setMenuHeight(menu ? el.scrollHeight : 0);
    const observer = new ResizeObserver(measure);
    observer.observe(el); measure();
    return () => observer.disconnect();
  }, [menu, shownMenu]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 32);
    const onKey = (event: KeyboardEvent) => {
      const header=document.querySelector<HTMLElement>(".fv-header");
      if(!header || event.defaultPrevented || document.querySelector("dialog[open]"))return;
      if(event.key==="Escape") {
        header.querySelector<HTMLElement>('.fv-header-inner button[aria-expanded="true"]')?.focus();
        setMenu(null);
      }
      if(event.key==="/" && !event.altKey && !event.ctrlKey && !event.metaKey &&
         !(event.target as HTMLElement)?.closest?.("input,textarea,select,[contenteditable]")) {
        event.preventDefault();
        const input=document.getElementById("search-query");
        if(input) input.focus();
        else header.querySelector<HTMLAnchorElement>(".fv-search-icon")?.click();
        setMenu(null);
      }
    };
    onScroll(); window.addEventListener("scroll", onScroll, { passive: true }); window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("keydown", onKey); };
  }, []);
  if (pathname.startsWith("/admin") || pathname.startsWith("/backstage")||pathname==="/maintenance") return null;
  return <>
    {winter && <Winter/>}
    {menu && <button tabIndex={-1} className="fv-menu-backdrop" type="button" aria-label={t("Закрыть меню","Close menu")} onClick={() => setMenu(null)} />}
    <header onBlur={e=>{if(e.relatedTarget && !e.currentTarget.contains(e.relatedTarget))setMenu(null)}} onClick={e=>{if((e.target as Element).closest("a"))setMenu(null)}} className={`fv-header ${china ? "fv-header--china" : archive ? "fv-header--archive" : "fv-header--base"} ${scrolled ? "fv-header--compact" : ""} ${menu ? "fv-header--open" : ""}`}>
      <div className="fv-header-inner">
        <Link href="/" className={`fv-header-logo${!china&&!archive?" fv-header-logo--base":""}`} aria-label={t("Flyvision — главная","Flyvision home")} onClick={() => setMenu(null)}><SiteImage sizes="155px" contentId={china?"visual:image:header:china":archive?"visual:image:header:archive":"visual:image:header:base"} src={china?"/images/china-2027-logo.png":archive?"/images/flyvision-2026-logo.png":"/images/flyvision-logo.png"} alt={china?"Flyvision Beijing 2027":archive?"Flyvision Ulyanovsk 2026":"Flyvision Song Contest"}/></Link>
        {(china||archive)&&<CountryFlag code={china?"CN":"RU"} className="header-country-flag"/>}
        <span className="fv-header-divider" aria-hidden="true" />
        <nav className="fv-desktop-nav" aria-label={t("Основная навигация","Main navigation")}><button type="button" aria-expanded={menu === "contests"} aria-controls="fv-expanded-menu" onClick={() => setMenu(menu === "contests" ? null : "contests")}><SiteText contentId="visual:text:components_Header:2h1gjv" fallback={t("Конкурсы","Contests")}/> <svg className="fv-nav-chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"/></svg></button><button type="button" aria-expanded={menu === "learn"} aria-controls="fv-expanded-menu" onClick={() => setMenu(menu === "learn" ? null : "learn")}><SiteText contentId="visual:text:components_Header:1wd3by" fallback={t("Узнать","Discover")}/> <svg className="fv-nav-chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"/></svg></button>
          <Link className="header-direct" href="/news" aria-current={path==="/news"?"page":undefined}>{t("Новости","News")}</Link>
          <Link className="header-direct" href="/contact" aria-current={path==="/contact"?"page":undefined}>{t("Контакты","Contact")}</Link>
        </nav>
        {winter && <FestiveGreeting/>}
        <Link href="/search" onClick={() => setMenu(null)} className="fv-search-icon" aria-keyshortcuts="/" title={t("Поиск по сайту (/)","Search (/)")} aria-label={t("Поиск","Search")}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5" strokeLinecap="round"/></svg></Link>
        <button className="fv-menu-toggle" type="button" aria-label={menu ? t("Закрыть меню","Close menu") : t("Открыть меню","Open menu")} aria-expanded={!!menu} aria-controls="fv-expanded-menu" onClick={() => setMenu(menu ? null : "contests")}><span /><span /><span /></button>
      </div>
      <div id="fv-expanded-menu" className="fv-menu-expansion" style={{height: menuHeight}} inert={!menu} aria-hidden={!menu}><div ref={contentRef} onClick={(event) => { if ((event.target as HTMLElement).closest("a")) setMenu(null); }}>
      <div className="fv-mobile-menu-tabs"><Link href="/" aria-current={pathname === "/" ? "page" : undefined}>{t("Главная","Home")}</Link><button type="button" aria-pressed={menu === "contests"} onClick={()=>setMenu("contests")}><SiteText contentId="visual:text:components_Header:271uuw" fallback={t("Конкурсы","Contests")}/></button><button type="button" aria-pressed={menu === "learn"} onClick={()=>setMenu("learn")}><SiteText contentId="visual:text:components_Header:26cp0x" fallback={t("Узнать","Discover")}/></button></div>
      {shownMenu === "contests" && <nav id="fv-contests-menu" className="fv-mega" aria-label={t("Конкурсы","Contests")}><div><h2><SiteText contentId="visual:text:components_Header:1we7wkn" fallback={"Flyvision China · 2027"}/></h2><Link href="/china-2027"><SiteText contentId="visual:text:components_Header:98rpin" fallback={t("О конкурсе","About the contest")}/></Link><Link href="/vote" onClick={()=>setMenu(null)}>{t("Голосовать","Vote")}</Link><Link href="/china-2027/participants"><SiteText contentId="visual:text:components_Header:1kzgjr" fallback={t("Участники","Participants")}/></Link><Link href="/china-2027/guests">{t("Гости концерта","Concert guests")}</Link><Link href="/china-2027/calendar"><SiteText contentId="visual:text:components_Header:aa11t4" fallback={t("Календарь","Calendar")}/></Link><Link href="/venue"><SiteText contentId="visual:text:components_Header:15dx8uw" fallback={t("Место проведения","Venue")}/></Link><Link href="/tickets"><SiteText contentId="visual:text:components_Header:1ih9tol" fallback={t("Билеты","Tickets")}/></Link></div><div><h2><SiteText contentId="visual:text:components_Header:qctzyt" fallback={t("История","History")}/></h2><Link href="/flyvision-2026"><SiteText contentId="visual:text:components_Header:1wvdvo6" fallback={t("Ульяновск 2026","Ulyanovsk 2026")}/></Link><Link href="/flyvision-2026/groups">{t("Отряды 2026","Teams 2026")}</Link><Link href="/flyvision-2026/guests">{t("Гости концерта","Concert guests")}</Link><Link href="/editions"><SiteText contentId="visual:text:components_Header:407xyv" fallback={t("Все конкурсы","All contests")}/></Link><Link href="/history-concerts"><SiteText contentId="visual:text:components_Header:1180ktp" fallback={t("История концертов","Contest history")}/></Link><Link href="/journey"><SiteText contentId="visual:text:components_Header:1aoo1ao" fallback={t("Путешествие Flyvision","Flyvision Journey")}/></Link></div></nav>}
      {shownMenu === "learn" && <nav id="fv-learn-menu" className="fv-mega" aria-label={t("Узнать","Discover")}><div><h2><SiteText contentId="visual:text:components_Header:1ndumy0" fallback={"Flyvision"}/></h2><Link href="/about"><SiteText contentId="visual:text:components_Header:1adk8cv" fallback={t("О нас и история создания","About us and our story")}/></Link><Link href="/contact"><SiteText contentId="visual:text:components_Header:a1rwpt" fallback={t("Контакты","Contact")}/></Link></div><div><h2><SiteText contentId="visual:text:components_Header:13eglek" fallback={t("Новости и медиа","News and media")}/></h2><Link href="/news"><SiteText contentId="visual:text:components_Header:1h62df5" fallback={t("Новости","News")}/></Link><Link href="/media"><SiteText contentId="visual:text:components_Header:1s5sk53" fallback={t("Фотографии и видео","Photos and video")}/></Link><Link href="/search"><SiteText contentId="visual:text:components_Header:xy52mp" fallback={t("Поиск по сайту","Search")}/></Link></div></nav>}
      <div className="fv-mobile-menu-language"><Link href="/contact">{t("Контакты","Contact")}</Link><LanguageSwitch /></div>
      </div></div>
    </header>
  </>;
}
