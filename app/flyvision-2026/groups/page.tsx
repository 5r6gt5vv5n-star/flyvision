"use client";
import LinkArrow from "@/components/LinkArrow";
import {publicText} from "@/lib/public-language";
import {useLocale} from "@/components/LocaleProvider";

import { SiteImage, SiteText, SiteValue } from "@/components/VisualContent";


import MediaSlot from "@/components/MediaSlot";
import { useState } from "react";
import Link from "next/link";
import {archiveTeamHref,archiveTeamVkUrl} from "@/lib/archive-teams";
import ConcertGlobe from "@/components/ConcertGlobe";

type Group = {
  num: number;
  city: string;
  country: string;
  region: "russia" | "europe";
  flag: string;
  photo: string;
  accent: string;
};

const groups: Group[] = [
  {
    num: 1,
    city: "Москва",
    country: "Россия",
    region: "russia",
    flag: "/images/flags/ru.png",
    photo: "/images/city-moscow.jpg",
    accent: "rgba(60, 100, 220, 0.85)",      // синий
  },
  {
    num: 2,
    city: "Санкт-Петербург",
    country: "Россия",
    region: "russia",
    flag: "/images/flags/ru.png",
    photo: "/images/city-spb.jpg",
    accent: "rgba(50, 130, 230, 0.85)",      // голубой
  },
  {
    num: 3,
    city: "Норвегия",
    country: "Норвегия",
    region: "europe",
    flag: "/images/flags/no.png",
    photo: "/images/city-norway.jpg",
    accent: "rgba(180, 60, 200, 0.85)",      // фиолетово-розовый
  },
  {
    num: 4,
    city: "Новосибирск",
    country: "Россия",
    region: "russia",
    flag: "/images/flags/ru.png",
    photo: "/images/city-siberia.jpg",
    accent: "rgba(40, 180, 170, 0.85)",      // бирюзово-зелёный
  },
  {
    num: 5,
    city: "Казань",
    country: "Россия",
    region: "russia",
    flag: "/images/flags/ru.png",
    photo: "/images/city-kazan.jpg",
    accent: "rgba(240, 130, 60, 0.85)",      // оранжево-розовый
  },
  {
    num: 6,
    city: "Мурманск",
    country: "Россия",
    region: "russia",
    flag: "/images/flags/ru.png",
    photo: "/images/city-murmansk.jpg",
    accent: "rgba(40, 90, 220, 0.85)",       // синий
  },
  {
    num: 7,
    city: "Владивосток",
    country: "Россия",
    region: "russia",
    flag: "/images/flags/ru.png",
    photo: "/images/city-vladivostok.jpg",
    accent: "rgba(60, 120, 200, 0.85)",      // морской
  },
  {
    num: 8,
    city: "Беларусь",
    country: "Беларусь",
    region: "europe",
    flag: "/images/flags/by.png",
    photo: "/images/city-belarus.jpg",
    accent: "rgba(190, 50, 90, 0.85)",       // красно-розовый
  },
  {
    num: 9,
    city: "Омск",
    country: "Россия",
    region: "russia",
    flag: "/images/flags/ru.png",
    photo: "/images/city-omsk.jpg",
    accent: "rgba(80, 60, 180, 0.85)",       // индиго
  },
];

type Tab = "all" | "russia" | "europe";

export default function GroupsPage() {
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
          <h1 className="groups-hero-title"><SiteText contentId="visual:text:app_flyvision-2026_groups_page:1n7wcg7" fallback={"УЧАСТНИКИ"}/></h1>
          <p className="groups-hero-sub"><SiteText contentId="visual:text:app_flyvision-2026_groups_page:vbxrm1" fallback={"FLYVISION SONG CONTEST 2026"}/></p>
          <p className="groups-hero-stats"><SiteText contentId="visual:text:app_flyvision-2026_groups_page:uplw6c" fallback={"9 отрядов  ·  9 городов"}/></p>
        </div>
        <div className="groups-hero-side">
          <span className="groups-hero-side-line" />
          <p className="groups-hero-side-text"><SiteText contentId="visual:text:app_flyvision-2026_groups_page:1h4oq5e" fallback={"МУЗЫКА"}/><br /><SiteText contentId="visual:text:app_flyvision-2026_groups_page:sdorgs" fallback={"ОБЪЕДИНЯЕТ"}/><br /><SiteText contentId="visual:text:app_flyvision-2026_groups_page:16ezltl" fallback={"МИР"}/></p>
          <span className="groups-hero-side-line" />
        </div>
      </section>

      <section className="groups-content">
        <div className="groups-tabs" role="tablist" aria-label={publicText("Фильтр отрядов",uiLocale)}>
          <button
            role="tab"
            aria-selected={tab === "all"}
            className={`groups-tab ${tab === "all" ? "active" : ""}`}
            onClick={() => setTab("all")}
          ><SiteText contentId="visual:text:app_flyvision-2026_groups_page:12s3mp5" fallback={"Все"}/></button>
          <button
            role="tab"
            aria-selected={tab === "russia"}
            className={`groups-tab ${tab === "russia" ? "active" : ""}`}
            onClick={() => setTab("russia")}
          ><SiteText contentId="visual:text:app_flyvision-2026_groups_page:cba1e" fallback={"Россия"}/></button>
          <button
            role="tab"
            aria-selected={tab === "europe"}
            className={`groups-tab ${tab === "europe" ? "active" : ""}`}
            onClick={() => setTab("europe")}
          ><SiteText contentId="visual:text:app_flyvision-2026_groups_page:4d6g9d" fallback={"Европа"}/></button>
        </div>

        <div className="groups-view-switch" role="group" aria-label={publicText("Вид участников",uiLocale)}><button type="button" aria-pressed={view === "cards"} onClick={() => setView("cards")}><SiteText contentId="visual:text:app_flyvision-2026_groups_page:apvzh6" fallback={"Карточки"}/></button><button type="button" aria-pressed={view === "globe"} onClick={() => setView("globe")}><SiteText contentId="visual:text:app_flyvision-2026_groups_page:10w3bmc" fallback={"Глобус"}/></button></div>
        {view === "globe" ? <ConcertGlobe title={publicText("География участников",uiLocale)} intro={publicText("Девять отрядов первого концерта Flyvision",uiLocale)} stops={filtered.map(g => ({ id: `team-${g.num}`, country: g.city, lat: [55.75,59.93,62,55,55.79,68.97,43.12,53.7,54.99][g.num-1], lon: [37.62,30.32,10,82.92,49.12,33.08,131.89,27.9,73.37][g.num-1], photo: g.photo, description: `Отряд ${g.num} · ${g.country}`, href: archiveTeamHref(g.num) }))} /> : <div className="groups-cards-grid">
          {filtered.map((g) => (
            <div key={g.num} className="group-entry">
            <Link href={archiveTeamHref(g.num)} className="group-tile" style={{ ["--accent" as string]: "rgba(56,36,95,.65)" }}>
              <MediaSlot src={g.photo} ratio="5 / 4" className="group-tile-bg"/>
              <div className="group-tile-overlay" />

              <div className="group-tile-content">
                <div className="group-tile-num">
                  {String(g.num).padStart(2, "0")}
                </div>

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
                    <span className="group-tile-label"><SiteText contentId="visual:text:app_flyvision-2026_groups_page:1msbzhe" fallback={"ОТРЯД "}/>{g.num}</span>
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
    </main>
  );
}