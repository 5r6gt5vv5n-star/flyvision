"use client";
import ConcertNote from "@/components/ConcertNote";
import LinkArrow from "@/components/LinkArrow";
import {publicText} from "@/lib/public-language";
import {useLocale} from "@/components/LocaleProvider";

import { SiteImage, SiteText, SiteValue } from "@/components/VisualContent";


import MediaSlot from "@/components/MediaSlot";
import { useState } from "react";
import Link from "next/link";
import {archiveTeamHref,archiveTeamVkUrl} from "@/lib/archive-teams";
import ConcertGlobe from "@/components/ConcertGlobe";

import { groups } from "@/lib/archive-groups";

type Tab = "all" | "russia" | "europe";

export default function GroupsPage({atlas}:{atlas:import("@/lib/atlas").Atlas}) {
  const uiLocale=useLocale();

  const [tab, setTab] = useState<Tab>("all");
  const [view, setView] = useState<"cards" | "globe">("cards");

  const filtered = groups.filter((g) => {
    if (tab === "all") return true;
    return g.region === tab;
  });

  return (
    <main className="groups-page">
      <section className="groups-hero">
        <div className="groups-hero-glow" aria-hidden="true" />
        <div className="groups-hero-content">
          <h1 className="groups-hero-title"><SiteText contentId="visual:text:app_flyvision-2026_groups_page:1n7wcg7" fallback={"Участники"}/></h1>
          <p className="groups-hero-sub"><SiteText contentId="visual:text:app_flyvision-2026_groups_page:vbxrm1" fallback={"FLYVISION SONG CONTEST 2026"}/></p>
          <p className="groups-hero-stats" aria-live="polite">{tab==="all" ? <SiteText contentId="visual:text:app_flyvision-2026_groups_page:uplw6c" fallback={"9 отрядов"}/> : uiLocale==="en" ? filtered.length+" teams" : filtered.length+(filtered.length===2?" отряда":" отрядов")}</p>
        </div>
        <div className="groups-hero-side">
          <span className="groups-hero-side-line" />
          <p className="groups-hero-side-text"><SiteText contentId="visual:text:app_flyvision-2026_groups_page:1h4oq5e" fallback={"МУЗЫКА"}/><br /><SiteText contentId="visual:text:app_flyvision-2026_groups_page:sdorgs" fallback={"ОБЪЕДИНЯЕТ"}/><br /><SiteText contentId="visual:text:app_flyvision-2026_groups_page:16ezltl" fallback={"МИР"}/></p>
          <span className="groups-hero-side-line" />
        </div>
      </section>

      <section className="groups-content">
        <div className="groups-tabs" role="group" aria-label={publicText("Фильтр отрядов",uiLocale)}>
          <button
            type="button"
            aria-pressed={tab === "all"}
            className={`groups-tab ${tab === "all" ? "active" : ""}`}
            onClick={() => setTab("all")}
          ><SiteText contentId="visual:text:app_flyvision-2026_groups_page:12s3mp5" fallback={"Все"}/></button>
          <button
            type="button"
            aria-pressed={tab === "russia"}
            className={`groups-tab ${tab === "russia" ? "active" : ""}`}
            onClick={() => setTab("russia")}
          ><SiteText contentId="visual:text:app_flyvision-2026_groups_page:cba1e" fallback={"Россия"}/></button>
          <button
            type="button"
            aria-pressed={tab === "europe"}
            className={`groups-tab ${tab === "europe" ? "active" : ""}`}
            onClick={() => setTab("europe")}
          ><SiteText contentId="visual:text:app_flyvision-2026_groups_page:4d6g9d" fallback={"Европа"}/></button>
        </div>

        <div className="groups-view-switch" role="group" aria-label={publicText("Вид участников",uiLocale)}><button type="button" aria-pressed={view === "cards"} onClick={() => setView("cards")}><SiteText contentId="visual:text:app_flyvision-2026_groups_page:apvzh6" fallback={"Карточки"}/></button><button type="button" aria-pressed={view === "globe"} onClick={() => setView("globe")}><SiteText contentId="visual:text:app_flyvision-2026_groups_page:10w3bmc" fallback={"Глобус"}/></button></div>
        {view === "globe" ? <ConcertGlobe externalSwitch title={publicText("География участников",uiLocale)} intro={publicText("Девять отрядов первого концерта Flyvision",uiLocale)} atlas={{...atlas,points:atlas.points.filter(p=>p.id==="venue"||filtered.some(g=>p.id==="team-"+g.num)||(p.id.startsWith("custom-")&&(tab==="all"||(tab==="russia")===(p.countryCode==="RU"))))}} /> : <div className="groups-cards-grid" key={tab}>
          {filtered.map((g) => (
            <div key={g.num} className="group-entry">
            <Link href={archiveTeamHref(g.num)} className="group-tile" style={{ ["--accent" as string]: "rgba(56,36,95,.65)" }}>
              <MediaSlot priority={g === filtered[0]} src={g.photo} ratio="5 / 4" className="group-tile-bg"/>
              <div className="group-tile-overlay" />

              <div className="group-tile-content">
                <div className="group-tile-bottom">
                  <div className="group-tile-info">
                    <div className="group-tile-city-row">
                      <SiteImage
                        src={g.flag}
                        alt={g.country}
                        className="group-tile-flag"
                      />
                      <span className="group-tile-city"><SiteValue scope="app_flyvision-2026_groups_page" value={g.city}/></span>
                    </div>
                    <span className="group-tile-label"><SiteText contentId="visual:text:app_flyvision-2026_groups_page:1msbzhe" fallback={"Отряд "}/>{String(g.num).padStart(2,"0")}</span>
                  </div>

                  <span className="group-tile-arrow" aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </span>
                </div>
              </div>
            </Link>
            <a className="archive-card-vk" href={archiveTeamVkUrl(g.num)} target="_blank" rel="noopener noreferrer"><SiteText contentId="visual:text:archive:watch-vk" fallback="Смотреть в VK"/> <span aria-hidden="true"><LinkArrow/></span></a>
            </div>
          ))}
        </div>}
      </section>
      <ConcertNote/>
    </main>
  );
}
