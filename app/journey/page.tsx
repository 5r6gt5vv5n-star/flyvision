import LinkArrow from "@/components/LinkArrow";
import { localizePublicMetadata } from "@/lib/public-metadata";

import { publicText } from "@/lib/public-language";
import { getLocale } from "@/lib/locale";

import { SiteText, SiteValue } from "@/components/VisualContent";
import Link from "next/link";
import { editionHref } from "@/lib/editions";
import { editions as getEditions, getAtlas } from "@/lib/atlas-server";
import ConcertGlobe from "@/components/ConcertGlobe";
import "./journey.css";

export async function generateMetadata() {
  return localizePublicMetadata(
    {
      title: "Путешествие Flyvision",
      description: "Города и история выпусков Flyvision.",
    },
    await getLocale(),
  );
}
export const dynamic = "force-dynamic";

function distance(a: [number, number], b: [number, number]) {
  const rad = Math.PI / 180,
    lat = (b[1] - a[1]) * rad,
    lon = (b[0] - a[0]) * rad;
  const h =
    Math.sin(lat / 2) ** 2 +
    Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin(lon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}
export default async function JourneyPage() {
  const uiLocale = await getLocale();

  const [editions, atlas] = await Promise.all([
    getEditions(),
    getAtlas("journey"),
  ]);
  for (const edition of editions) {
    const pin = atlas.points.find((p) => p.id === edition.slug);
    if (pin) edition.coordinate = [pin.lon, pin.lat];
  }
  const done = editions.filter((e) => e.status === "PAST");
  const known = done.filter((e) => !!e.coordinate);
  const segments = done
    .slice(1)
    .flatMap((e, i) =>
      e.coordinate && done[i].coordinate
        ? [[done[i].coordinate!, e.coordinate] as const]
        : [],
    );
  const total = segments.reduce((sum, [a, b]) => sum + distance(a, b), 0);
  return (
    <main className="journey-page fv-container">
      <header className="journey-intro">
        <h1>
          <SiteText
            contentId="visual:text:app_journey_page:1aoo1ao"
            fallback={"Путешествие Flyvision"}
          />
        </h1>
        <p>
          <SiteText
            contentId="visual:text:app_journey_page:dngknf"
            fallback={
              "История конкурса, рассказанная через города его выпусков."
            }
          />
        </p>
      </header>
      <ConcertGlobe atlas={atlas} title="" intro="" />
      <div className="journey-stats">
        {[
          ["Конкурсов", done.length],
          ["Городов", new Set(done.map((e) => e.city)).size],
          ["Стран", new Set(done.map((e) => e.country)).size],
          [
            "Расстояние",
            Math.round(total).toLocaleString(uiLocale) +
              " " +
              publicText("км", uiLocale),
          ],
        ].map(([label, value]) => (
          <div key={label}>
            <strong>{value}</strong>
            <span>
              <SiteValue scope="app_journey_page" value={label} />
            </span>
          </div>
        ))}
      </div>
      <p className="journey-caption">
        <SiteText
          contentId="visual:text:app_journey_page:sxthay"
          fallback={
            "Расстояние — сумма кратчайших географических дуг между городами завершённых выпусков. Города отражают айдентику конкурсов."
          }
        />
        <SiteValue
          scope="app_journey_page"
          value={
            known.length < done.length
              ? " Для части выпусков координаты ещё не добавлены."
              : ""
          }
        />
      </p>
      <section className="journey-history">
        <h2>
          <SiteText
            contentId="visual:text:app_journey_page:uxih9q"
            fallback={"Хронология"}
          />
        </h2>
        {editions.map((e) => (
          <Link key={e.slug} href={editionHref(e.slug)}>
            <span>{e.year}</span>
            <strong>
              <SiteValue scope="app_journey_page" value={e.city} />
            </strong>
            <small>
              {publicText(
                e.status === "PAST"
                  ? "Завершён"
                  : e.status === "LIVE"
                    ? "Проходит сейчас"
                    : "Предстоящий",
                uiLocale,
              )}
            </small>
            <span aria-hidden="true">
              <LinkArrow />
            </span>
          </Link>
        ))}
      </section>
    </main>
  );
}
