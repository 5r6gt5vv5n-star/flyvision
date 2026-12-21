"use client";
import { useMemo, useRef, useState, type CSSProperties } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import type { Atlas, GlobeStop } from "@/lib/atlas";
import { publicText } from "@/lib/public-language";
import { useLocale, useTranslate } from "./LocaleProvider";
import { SiteText, SiteValue } from "./VisualContent";

import CountryFlag from "./CountryFlag";
import MediaSlot from "./MediaSlot";
import "./atlas.css";
const Stage = dynamic(() => import("./EarthStage"), {
  ssr: false,
  loading: () => <div className="earth-stage" />,
});
export default function ConcertGlobe({
  atlas,
  title,
  intro,
  primary = false,
  externalSwitch = false,
}: {
  atlas: Atlas;
  title: string;
  intro: string;
  primary?: boolean;
  externalSwitch?: boolean;
}) {
  const locale = useLocale(),
    t = useTranslate();
  const [cards, setCards] = useState(false),
    [id, setId] = useState(""),
    [query, setQuery] = useState("");
  const panel = useRef<HTMLElement>(null);
  const history = atlas.scope === "journey",
    china = atlas.scope === "participants" || atlas.scope === "guests";
  const points = useMemo(
    () =>
      atlas.points
        .filter((p) => !p.hidden && !(china && p.id === "venue"))
        .sort((a, b) => (history ? (a.year ?? 0) - (b.year ?? 0) : 0)),
    [atlas, history, china],
  );
  const view = useMemo(() => ({ ...atlas, points }), [atlas, points]);
  const selected = points.find((p) => p.id === id);
  const Heading = primary ? "h1" : "h2";
  const name = (p: GlobeStop) =>
    (p.year ? p.year + " · " : "") + publicText(p.country, locale);
  const countries: Record<string, string> = {
    RU: "Россия",
    CN: "Китай",
    FR: "Франция",
    BY: "Беларусь",
    NO: "Норвегия",
    ES: "Испания",
    GE: "Грузия",
    US: "США",
    GR: "Греция",
  };
  const countryName = (p: GlobeStop) =>
    publicText(countries[p.countryCode] || p.countryCode, locale);
  const subtitle = (p: GlobeStop) =>
    [
      china && p.id !== "venue" ? countryName(p) : "",
      publicText(p.description, locale),
    ]
      .filter(Boolean)
      .join(" · ");
  const matches = points.filter((p) =>
    [
      p.country,
      name(p),
      p.countryCode,
      countries[p.countryCode],
      countryName(p),
      p.number,
      p.description,
      publicText(p.description, locale),
    ]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  function choose(p: GlobeStop) {
    setId(p.id);
    if (innerWidth <= 850)
      requestAnimationFrame(() => {
        const box = panel.current?.getBoundingClientRect();
        if (box && (box.top > innerHeight - 180 || box.top < 80))
          panel.current?.scrollIntoView({
            block: "center",
            behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
              ? "instant"
              : "smooth",
          });
      });
  }
  if (!points.length)
    return (
      <p>
        <SiteText
          contentId="visual:text:components_ConcertGlobe:1swp5xn"
          fallback="Нет точек для выбранного фильтра."
        />
      </p>
    );
  return (
    <section
      className="atlas"
      data-china={china}
      style={{ "--atlas": atlas.color } as CSSProperties}
    >
      {title && (
        <header className="atlas-title">
          <Heading>
            <SiteValue scope="components_ConcertGlobe" value={title} />
          </Heading>
          <p>{intro}</p>
        </header>
      )}
      {history && (
        <div className="atlas-tools">
          <button
            type="button"
            aria-pressed={!selected}
            onClick={() => setId("")}
          >
            {t("Все годы", "All years")}
          </button>
          {points.map((p) => (
            <button
              type="button"
              key={p.id}
              aria-pressed={p === selected}
              onClick={() => choose(p)}
            >
              {name(p)}
            </button>
          ))}
        </div>
      )}
      <div className="atlas-frame" data-cards={cards}>
        <div className="atlas-space">
          {!externalSwitch && (
            <div className="atlas-modes">
              {[t("Глобус", "Globe"), t("Карточки", "Cards")].map(
                (label, i) => (
                  <button
                    type="button"
                    key={label}
                    aria-pressed={cards === !!i}
                    onClick={() => setCards(!!i)}
                  >
                    {label}
                  </button>
                ),
              )}
            </div>
          )}
          {cards ? (
            <div className="atlas-cards">
              {matches.map((p) => (
                <button
                  type="button"
                  key={p.id}
                  aria-pressed={p === selected}
                  onClick={() => choose(p)}
                >
                  {p.photo && <MediaSlot src={p.photo} alt="" ratio="16 / 9" />}
                  <strong>
                    <CountryFlag code={p.countryCode} />
                    {name(p)}
                  </strong>
                  <small>{subtitle(p)}</small>
                </button>
              ))}
              {!matches.length && <p>{t("Ничего не найдено", "No matches")}</p>}
            </div>
          ) : (
            <Stage
              atlas={view}
              selected={selected}
              choose={choose}
              reset={() => {
                setId("");
                setQuery("");
              }}
              name={name}
            />
          )}
        </div>
        <aside ref={panel} className="atlas-panel">
          {selected ? (
            <article aria-live="polite">
              <button
                className="atlas-back"
                type="button"
                onClick={() => setId("")}
              >
                ← {t("Все точки", "All locations")}
              </button>
              {selected.photo && (
                <MediaSlot
                  src={selected.photo}
                  ratio="16 / 10"
                  alt={selected.country}
                />
              )}
              <small>
                {selected.number
                  ? publicText(selected.number, locale)
                  : selected.id === "venue"
                    ? t("Площадка", "Venue")
                    : history
                      ? "Flyvision"
                      : china
                        ? selected.guest || atlas.scope === "guests"
                          ? t("Гости концерта", "Concert guests")
                          : t("Участники", "Participants")
                        : selected.id.startsWith("custom-")
                          ? t("Место", "Location")
                          : t("Гости концерта", "Concert guests")}
              </small>
              <h3>{name(selected)}</h3>
              <p>{subtitle(selected)}</p>
              {selected.href && (
                <Link className="atlas-link" href={selected.href}>
                  <SiteText
                    contentId="visual:text:components_ConcertGlobe:1qf7mea"
                    fallback="Подробнее →"
                  />
                </Link>
              )}
            </article>
          ) : (
            <>
              <div className="atlas-label">
                <strong>
                  {cards ? t("Карточки","Cards") : history ? (
                    t("Выпуски", "Editions")
                  ) : (
                    <SiteText
                      contentId="visual:text:components_ConcertGlobe:14ood89"
                      fallback="Выберите точку"
                    />
                  )}
                </strong>
                <span>{matches.length}</span>
              </div>
              <input
                type="search"
                aria-label={t("Поиск по списку", "Search locations")}
                placeholder={
                  history
                    ? t("Город или год", "City or year")
                    : t("Страна, город, артист", "Country, city, artist")
                }
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <div className="atlas-list">
                {matches.map((p) => (
                  <button type="button" key={p.id} onClick={() => choose(p)}>
                    <span className="atlas-flag">
                      <CountryFlag code={p.countryCode} />
                    </span>
                    <span>
                      {name(p)}
                      <small>{subtitle(p)}</small>
                    </span>
                    <span>›</span>
                  </button>
                ))}
                {!matches.length && (
                  <p>{t("Ничего не найдено", "No matches")}</p>
                )}
              </div>
            </>
          )}
        </aside>
      </div>
    </section>
  );
}
