import {
  getShowSummary,
  clockLabel,
  durationLabel,
  type ShowPlan,
  type Cue,
} from "@/lib/show-plan";
import StageScenePreview from "@/components/StageScenePreview";

const colors: Record<Cue["kind"], string> = {
  opening: "#888888",
  performance: "#9471cd",
  host: "#6795ba",
  interview: "#82a990",
  voting: "#d7aa62",
  results: "#cc8499",
  closing: "#aaaaaa",
};
export default function ConcertOverview({ plan }: { plan: ShowPlan }) {
  const summary = getShowSummary(plan);
  return (
    <>
      <div className="backstage-stat-grid">
        {[
          ["Начало", clockLabel(summary.start)],
          ["Конец", clockLabel(summary.end)],
          ["Длительность", durationLabel(summary.duration)],
          ["Музыка", durationLabel(summary.music)],
          ["Конфликты", summary.conflicts],
          [
            "Минимальный перерыв",
            summary.minimum === null ? "—" : durationLabel(summary.minimum),
          ],
        ].map(([label, value]) => (
          <div className="admin-panel-card backstage-stat" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <section className="admin-panel-card">
        <h2>Расписание концерта</h2>
        <p>
          {summary.overrun > 0
            ? `Превышение планового времени на ${durationLabel(summary.overrun)}.`
            : "Концерт укладывается в плановый слот."}
        </p>
        <div className="backstage-timeline">
          {summary.schedule.map((c) => (
            <span
              key={c.id}
              style={{ flexGrow: c.duration, background: colors[c.kind] }}
              title={`${clockLabel(c.start)} · ${c.title}`}
            />
          ))}
        </div>
        <div className="backstage-table-scroll">
          <table className="backstage-data-table">
            <thead>
              <tr>
                <th>Начало</th>
                <th>Конец</th>
                <th>Эпизод</th>
                <th>Время</th>
              </tr>
            </thead>
            <tbody>
              {summary.schedule.map((c) => (
                <tr key={c.id}>
                  <td>{clockLabel(c.start)}</td>
                  <td>{clockLabel(c.end)}</td>
                  <td>{c.title}</td>
                  <td>{durationLabel(c.duration)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="admin-panel-card">
        <h2>Концертные номера и артисты</h2>
        <div className="backstage-concert-list">
          {plan.performances.map((p, i) => {
            const scene = plan.scenes.find(
              (s) => s.target === `performance:${p.id}`,
            );
            return (
              <details className="admin-record" key={p.id}>
                <summary>
                  <span className="admin-record-title">
                    <strong>
                      {i + 1}. {p.flag} {p.title}
                    </strong>
                    <small>
                      {p.country} · {p.guest ? "Гость" : "Конкурсант"} ·{" "}
                      {durationLabel(p.duration)}
                    </small>
                  </span>
                </summary>
                <div className="admin-record-body">
                  <p>
                    {p.roles
                      .map(
                        (r) =>
                          `${plan.artists.find((a) => a.id === r.artistId)?.name ?? r.artistId} — ${r.role}`,
                      )
                      .join(", ") || "Состав уточняется"}
                  </p>
                  {!p.castComplete && <p>{p.unknownRoles}</p>}
                  {scene && (
                    <>
                      <h3>{scene.name}</h3>
                      <StageScenePreview scene={scene} />
                      {scene.notes && <p>{scene.notes}</p>}
                    </>
                  )}
                </div>
              </details>
            );
          })}
        </div>
      </section>
      <section className="admin-panel-card">
        <h2>Переодевания и подготовка</h2>
        <p>
          Общий норматив {durationLabel(plan.settings.minimumChange)}.
          Индивидуальные нормативы включены в расчёт.
        </p>
        <div className="backstage-table-scroll">
          <table className="backstage-data-table">
            <thead>
              <tr>
                <th>Артист</th>
                <th>Между номерами</th>
                <th>Доступно</th>
                <th>Требуется</th>
                <th>Статус</th>
              </tr>
            </thead>
            <tbody>
              {summary.changes.map((c) => (
                <tr key={c.artist.id + c.previous.id + c.next.id}>
                  <td>{c.artist.name}</td>
                  <td>
                    {c.previous.title} → {c.next.title}
                  </td>
                  <td>{durationLabel(c.available)}</td>
                  <td>{durationLabel(c.required)}</td>
                  <td>
                    {c.conflict
                      ? "Не хватает " + durationLabel(c.required - c.available)
                      : "Достаточно"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="admin-panel-card">
        <h2>Сценическое время и занятость</h2>
        <div className="backstage-table-scroll">
          <table className="backstage-data-table backstage-artist-table">
            <thead>
              <tr>
                <th>Артист</th>
                <th>Всего</th>
                <th>Номера</th>
                <th>
                  Занятость с {clockLabel(summary.start)} до{" "}
                  {clockLabel(summary.end)}
                </th>
              </tr>
            </thead>
            <tbody>
              {summary.artists.map((a) => (
                <tr key={a.artist.id}>
                  <td>{a.artist.name}</td>
                  <td>{durationLabel(a.total)}</td>
                  <td>{a.acts.length}</td>
                  <td>
                    <div className="backstage-gantt">
                      {a.intervals.map((c) => (
                        <span
                          key={c.id}
                          title={`${c.title} · ${clockLabel(c.start)}`}
                          style={{
                            left: `${((c.start - summary.start) / summary.duration) * 100}%`,
                            width: `${(c.duration / summary.duration) * 100}%`,
                            background: colors[c.kind],
                          }}
                        />
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="admin-panel-card">
        <h2>Параметры концерта</h2>
        <div className="backstage-info-grid">
          {(
            [
              ["targetEnd", "Плановое окончание"],
              ["delay", "Задержка"],
              ["opening", "Вступление и отсчёт"],
              ["gagaInterview", "Интервью Гаги"],
              ["officialOpening", "Официальное открытие"],
              ["introduction", "Подводки"],
              ["audienceInterview", "Интервью зала"],
              ["voting", "Голосование"],
              ["results", "Результаты"],
              ["closing", "Финал"],
            ] as const
          ).map(([key, label]) => (
            <div key={key}>
              <span>{label}</span>
              <strong>
                {key === "targetEnd"
                  ? clockLabel(plan.settings[key])
                  : durationLabel(plan.settings[key])}
              </strong>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
