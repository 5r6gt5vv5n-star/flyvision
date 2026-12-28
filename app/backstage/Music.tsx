import RecordList from "@/components/admin/RecordList";
import CountryFlag from "@/components/CountryFlag";
import Materials, { type MusicAct } from "./Materials";
import { countryName } from "@/lib/countries";
import { LIBRARY_ID } from "@/lib/show-plan";

export default function Music({ acts, admin }: { acts: MusicAct[]; admin: boolean }) {
  const tracks = acts.map((a) => ({
    ...a,
    materials: a.materials.filter((m) => m.mediaType.startsWith("audio/")),
  }));
  const targets = admin ? tracks.map(({ id, title }) => ({ id, title })) : undefined;
  return (
    <section className="bs-music">
      <p className="bs-summary">
        Аудиофайлов · {tracks.reduce((n, a) => n + a.materials.length, 0)}. Раскройте номер, чтобы послушать или
        скачать трек.
      </p>
      <RecordList
        placeholder="Исполнитель, песня или имя файла"
        empty="Нет доступных номеров"
        rows={tracks.map((act) => ({
          id: act.id,
          text: [
            act.title,
            act.song,
            act.countryCode && countryName(act.countryCode, "ru"),
            ...act.materials.map((m) => m.name),
          ].join(" "),
          group: act.id === LIBRARY_ID ? "Общие" : act.materials.length ? "С музыкой" : "Без музыки",
          content: (
            <details key={act.id} className="admin-record">
              <summary>
                <span className="admin-record-title">
                  <strong>
                    {act.countryCode && <CountryFlag code={act.countryCode} />} {act.title}
                  </strong>
                  <small>{act.id === LIBRARY_ID ? "Переходы, голосование и финал" : act.song}</small>
                </span>
                <span>♫ {act.materials.length}</span>
              </summary>
              <div className="admin-record-body">
                <Materials
                  actId={act.id}
                  archived={!admin && act.id === LIBRARY_ID}
                  items={act.materials}
                  audioOnly
                  targets={targets}
                />
              </div>
            </details>
          ),
        }))}
      />
    </section>
  );
}
