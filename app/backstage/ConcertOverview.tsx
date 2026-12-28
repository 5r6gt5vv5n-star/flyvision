import CountryFlag from "@/components/CountryFlag";
import {
  getShowSummary,
  clockLabel,
  durationLabel,
  type ShowPlan,
  type Cue,
} from "@/lib/show-plan";
import CueStage from "@/components/CueStage";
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
export default function ConcertOverview({ plan, acts }: { plan: ShowPlan; acts: {id:string;title:string;showPerformanceId:string|null}[] }) {
  const summary = getShowSummary(plan);
  return (
    <div className="backstage-concert-workspace">
      <nav className="backstage-concert-nav" aria-label="Разделы постановки"><a href="#concert-schedule">Расписание</a><a href="#concert-stage">Сцены и свет</a><a href="#concert-acts">Номера</a><a href="#concert-changes">Переодевания</a><a href="#concert-artists">Артисты</a><a href="#concert-settings">Время</a></nav>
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
      <section id="concert-schedule" className="admin-panel-card">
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
          <table className="backstage-data-table concert-rows">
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
                  <td data-label="Начало">{clockLabel(c.start)}</td>
                  <td data-label="Конец">{clockLabel(c.end)}</td>
                  <td data-label="Эпизод">{c.title}</td>
                  <td data-label="Время">{durationLabel(c.duration)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section id="concert-stage" className="admin-panel-card">
        <h2>Сцены и свет</h2><p>План постановки и сценические схемы.</p>
        <div className="backstage-scene-grid">{summary.schedule.map(cue=>{const act=acts.find(a=>a.showPerformanceId===cue.performance?.id);const scene=plan.scenes.find(s=>s.target===`performance:${cue.performance?.id}`)??plan.scenes.find(s=>act&&s.target===`backstage:${act.id}`);return <details key={cue.id} className="backstage-scene-card"><summary><strong>{cue.title}</strong><small>{clockLabel(cue.start)} · {durationLabel(cue.duration)}</small></summary>{scene?<StageScenePreview scene={scene}/>:<CueStage cue={cue}/>}<div className="backstage-scene-info"><span>Свет · {cue.light}</span><span>Экран · {cue.screen}</span><span>Звук · {cue.audio}</span>{scene?.notes&&<p>{scene.notes}</p>}</div></details>;})}</div>
        {plan.scenes.filter(s=>s.target?.startsWith("backstage:")&&!acts.some(a=>s.target===`backstage:${a.id}`&&a.showPerformanceId)).map(scene=><details className="backstage-scene-card" key={scene.id}><summary><strong>{scene.name}</strong></summary><StageScenePreview scene={scene}/>{scene.notes&&<p>{scene.notes}</p>}</details>)}
      </section>
      <section id="concert-acts" className="admin-panel-card">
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
                      {i + 1}. <CountryFlag code={p.flag}/> {p.title}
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
      <section id="concert-changes" className="admin-panel-card">
        <h2>Переодевания и подготовка</h2>
        <p>
          Общий норматив {durationLabel(plan.settings.minimumChange)}.
          Индивидуальные нормативы включены в расчёт.
        </p>
        <div className="backstage-table-scroll">
          <table className="backstage-data-table concert-rows">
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
                  <td data-label="Артист">{c.artist.name}</td>
                  <td data-label="Между номерами">
                    {c.previous.title} → {c.next.title}
                  </td>
                  <td data-label="Доступно">{durationLabel(c.available)}</td>
                  <td data-label="Требуется">{durationLabel(c.required)}</td>
                  <td data-label="Статус">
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
      <section id="concert-artists" className="admin-panel-card">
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
      <section id="concert-settings" className="admin-panel-card">
        <h2>Параметры концерта</h2>
        <div className="backstage-info-grid">
          {(
            [
              ["targetEnd", "Плановое окончание"],
              ["delay", "Задержка"],
              ["opening", "Вступление и отсчёт"],
              ["gagaInterview", "Интервью после первого номера"],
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
    </div>
  );
}
