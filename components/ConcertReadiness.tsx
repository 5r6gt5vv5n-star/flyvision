import type { CSSProperties } from "react";
import Link from "next/link";
import { SiteText } from "./VisualContent";
import type { ConcertReadiness as Readiness } from "@/lib/concert-readiness";
import ProgressSlider from "@/app/backstage/ProgressSlider";

export default function ConcertReadiness({
  data,
  editable = false,
  locale = "ru",
  publicView = false,
  configure = false,
}: {
  data: Readiness;
  editable?: boolean;
  locale?: "ru" | "en";
  publicView?: boolean;
  configure?: boolean;
}) {
  const english = locale === "en";
  const label = english ? "Concert readiness" : "Готовность концерта";
  const numbersLabel = english ? "Performances" : "Концертные номера";
  const entries = [{ key: "numbers", ru: numbersLabel, en: numbersLabel, value: data.numbers, color: "#c3a5ff", description: "" }, ...data.items];
  return (
    <section id="concert-readiness" className={publicView ? "concert-readiness public-concert-readiness fv-container" : "concert-readiness admin-panel-card"}>
      <header className="readiness-heading">
        <h2>{publicView ? <SiteText contentId="visual:text:concert.readiness.title" fallback={label}/> : label}</h2><strong>{data.total}%</strong>
      </header>
      <progress className="readiness-total" aria-label={label} value={data.total} max={100}/>
      <p className="readiness-note">{publicView ? <SiteText contentId="visual:text:concert.readiness.note" fallback={english ? "Average across all preparation areas." : "Общий процент рассчитывается по всем направлениям подготовки."}/> : "Общий процент рассчитывается по всем направлениям подготовки."}</p>
      {configure && <Link className="admin-secondary-button readiness-config-link" href="/admin/readiness">Настроить направления готовности</Link>}
      <div className="readiness-grid">
        {entries.map(item => {
          const title = english ? item.en : item.ru;
          if (editable && item.key !== "numbers") {
            return <ProgressSlider key={item.key} id="china-2027" field={item.key} label={title} initial={item.value} concert disabled={false} color={item.color} description={item.description}/>;
          }
          return <div key={item.key} className="readiness-item" data-field={item.key} data-complete={item.value === 100} style={{"--tint":item.value===100?"#76e3bd":item.color} as CSSProperties}>
            <div><span>{title}</span><strong>{item.value}%</strong></div>
            <progress aria-label={title} value={item.value} max={100}/>
            {!publicView && item.description && <small>{item.description}</small>}
            {editable && <small>Рассчитывается по номерам</small>}
          </div>;
        })}
      </div>
    </section>
  );
}
