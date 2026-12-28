"use client";
import { useState, type Dispatch, type SetStateAction } from "react";
import {
  clockLabel,
  durationLabel,
  withoutPerformance,
  type ShowPlan,
  type Performance,
  type Cue,
} from "@/lib/show-plan";
import { Player, type MusicAct } from "@/app/backstage/Materials";
import { countryCode } from "@/lib/countries";
import CountryFlag from "@/components/CountryFlag";

export type WorkAct = MusicAct & {
  showPerformanceId: string | null;
  country: string;
  guest: boolean;
};
export default function ProgramEditor({
  plan,
  setPlan,
  schedule,
  acts,
}: {
  plan: ShowPlan;
  setPlan: Dispatch<SetStateAction<ShowPlan>>;
  schedule: Cue[];
  acts: WorkAct[];
}) {
  const [expanded, expand] = useState("");
  const [newName, setName] = useState("");
  const [drag, dragging] = useState("");
  const list = plan.performances;
  function patch(id: string, values: Partial<Performance>) {
    setPlan((prev) => ({
      ...prev,
      performances: prev.performances.map((p) =>
        p.id === id ? { ...p, ...values } : p,
      ),
    }));
  }
  function move(from: number, to: number, swap = false) {
    if (from < 0 || to < 0 || to >= list.length || from === to) return;
    const items = [...list];
    if (swap) [items[from], items[to]] = [items[to], items[from]];
    else items.splice(to, 0, items.splice(from, 1)[0]);
    setPlan({ ...plan, performances: items });
  }
  function add(act?: WorkAct) {
    const id = crypto.randomUUID();
    const item: Performance = {
      id,
      title: act ? [act.title, act.song].filter(Boolean).join(" — ") : "",
      country: act?.country || "",
      flag: act?.countryCode || "",
      guest: act?.guest ?? false,
      duration: 180,
      roles: [],
      castComplete: false,
      unknownRoles: "Состав уточняется",
      sourceActId: act?.id,
    };
    setPlan({ ...plan, performances: [...list, item] });
    expand(id);
    setName("");
    requestAnimationFrame(() =>
      document.getElementById("title-" + id)?.focus(),
    );
  }
  const available = acts.filter(
    (a) => !a.showPerformanceId && !list.some((p) => p.sourceActId === a.id),
  );
  return (
    <section className="program">
      <div className="show-actions">
        <button className="show-primary" onClick={() => add()}>
          ＋ Добавить номер
        </button>
        {available.length > 0 && (
          <select
            aria-label="Добавить из Backstage"
            value=""
            onChange={(e) => {
              const a = available.find((x) => x.id === e.target.value);
              if (a) add(a);
            }}
          >
            <option value="">Из Backstage…</option>
            {available.map((a) => (
              <option key={a.id} value={a.id}>
                {a.title} · {a.song}
              </option>
            ))}
          </select>
        )}
        <span>
          {list.length} в программе ·{" "}
          {durationLabel(list.reduce((sum, p) => sum + p.duration, 0))} музыки
        </span>
      </div>
      <p className="show-muted">
        Нажмите на номер для редактирования. Меняйте порядок стрелками или выберите позицию для обмена.
      </p>
      {list.map((p, i) => {
        const cue = schedule.find((c) => c.performance?.id === p.id)!;
        const act = acts.find(
          (a) => a.showPerformanceId === p.id || a.id === p.sourceActId,
        );
        const audio =
          act?.materials.filter((m) => m.mediaType.startsWith("audio/")) ?? [];
        const open = p.id === expanded;
        const label = p.title || "Новый номер";
        const names = p.roles
          .map((r) => plan.artists.find((a) => a.id === r.artistId)?.name)
          .filter(Boolean);
        return (
          <article
            className={"program-item" + (open ? " expanded" : "")}
            key={p.id}
            onDragOver={(e) => {
              if (drag) e.preventDefault();
            }}
            onDrop={(e) => {
              e.preventDefault();
              move(
                list.findIndex((x) => x.id === drag),
                i,
              );
              dragging("");
            }}
          >
            <div className="program-row">
              <span
                className="program-pos"
                title="Перетащить"
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData("text/plain", p.id);
                  dragging(p.id);
                }}
                onDragEnd={() => dragging("")}
              >
                ⠿ {String(i + 1).padStart(2, "0")}
              </span>
              <button
                className="program-name"
                aria-expanded={open}
                onClick={() => {
                  expand(open ? "" : p.id);
                  setName("");
                }}
              >
                <strong>
                  <CountryFlag code={p.flag} /> {label} <span aria-hidden="true" className="program-expand">{open?"−":"+"}</span>
                </strong>
                <small>
                  {clockLabel(cue.start)} · {durationLabel(p.duration)} ·{" "}
                  {p.guest ? "Гость" : "Конкурс"}
                  {audio.length ? " · ♫ " + audio.length : ""}
                </small>
                <small>{names.join(", ") || "Состав уточняется"}</small>
              </button>
              <div className="program-order">
                <button
                  disabled={!i}
                  aria-label={"Выше · " + label}
                  onClick={() => move(i, i - 1)}
                >
                  ↑
                </button>
                <button
                  disabled={i === list.length - 1}
                  aria-label={"Ниже · " + label}
                  onClick={() => move(i, i + 1)}
                >
                  ↓
                </button>
                <select
                  title="Поменять местами"
                  aria-label={"Поменять местами · " + label}
                  value={i}
                  onChange={(e) => move(i, Number(e.target.value), true)}
                >
                  {list.map((x, j) => (
                    <option value={j} key={x.id}>
                      {j === i ? "⇄ № " + (i + 1) : j + 1 + ". " + x.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {open && (
              <div className="program-fields">
                <div className="program-grid">
                  <label>
                    Исполнитель или название
                    <input
                      id={"title-" + p.id}
                      placeholder="Исполнитель"
                      maxLength={120}
                      value={p.title.split(" — ")[0]}
                      onChange={(e) =>
                        patch(p.id, {
                          title: [
                            e.target.value,
                            ...p.title.split(" — ").slice(1),
                          ].join(" — "),
                        })
                      }
                    />
                  </label>
                  <label>
                    Песня
                    <input
                      placeholder="Название песни"
                      maxLength={120}
                      value={p.title.split(" — ").slice(1).join(" — ")}
                      onChange={(e) =>
                        patch(p.id, {
                          title: [p.title.split(" — ")[0], e.target.value].join(
                            " — ",
                          ),
                        })
                      }
                    />
                  </label>
                </div>
                <div className="program-grid">
                  <label>
                    Страна
                    <input
                      maxLength={120}
                      value={p.country}
                      onChange={(e) => {
                        const country = e.target.value;
                        patch(p.id, { country, flag: countryCode(country) ?? p.flag });
                      }}
                    />
                  </label>
                  <label>
                    Код страны
                    <input
                      placeholder="US"
                      value={p.flag}
                      maxLength={2}
                      onChange={(e) =>
                        patch(p.id, { flag: e.target.value.toUpperCase() })
                      }
                    />
                  </label>
                  <label>
                    Тип номера
                    <select
                      value={p.guest ? "guest" : "contest"}
                      onChange={(e) =>
                        patch(p.id, { guest: e.target.value === "guest" })
                      }
                    >
                      <option value="contest">Конкурсный</option>
                      <option value="guest">Гостевой</option>
                    </select>
                  </label>
                  <div className="show-duration">
                    <label>
                      Минуты
                      <input
                        type="number"
                        min={0}
                        max={60}
                        value={Math.floor(p.duration / 60)}
                        onChange={(e) =>
                          patch(p.id, {
                            duration:
                              Number(e.target.value) * 60 + (p.duration % 60),
                          })
                        }
                      />
                    </label>
                    <label>
                      Секунды
                      <input
                        type="number"
                        min={0}
                        max={59}
                        value={p.duration % 60}
                        onChange={(e) =>
                          patch(p.id, {
                            duration:
                              Math.floor(p.duration / 60) * 60 +
                              Number(e.target.value),
                          })
                        }
                      />
                    </label>
                  </div>
                </div>
                <h3>Артисты и роли</h3>
                {p.roles.map(({ artistId, role }, index) => (
                  <div className="program-role" key={artistId}>
                    <select
                      aria-label={"Артист " + (index + 1)}
                      value={artistId}
                      onChange={(e) =>
                        patch(p.id, {
                          roles: p.roles.map((r) =>
                            r.artistId === artistId
                              ? { ...r, artistId: e.target.value }
                              : r,
                          ),
                        })
                      }
                    >
                      {plan.artists
                        .filter(
                          (a) =>
                            a.id === artistId ||
                            !p.roles.some((r) => r.artistId === a.id),
                        )
                        .map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name}
                          </option>
                        ))}
                    </select>
                    <input
                      aria-label={"Роль " + (index + 1)}
                      placeholder="Роль"
                      maxLength={120}
                      value={role}
                      onChange={(e) =>
                        patch(p.id, {
                          roles: p.roles.map((r) =>
                            r.artistId === artistId
                              ? { ...r, role: e.target.value }
                              : r,
                          ),
                        })
                      }
                    />
                    <button
                      aria-label={"Убрать из состава " + names[index]}
                      onClick={() =>
                        patch(p.id, {
                          roles: p.roles.filter((r) => r.artistId !== artistId),
                        })
                      }
                    >
                      ×
                    </button>
                  </div>
                ))}
                <form
                  className="show-actions"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const name = newName.trim();
                    if (!name) return;
                    const artist = plan.artists.find(
                      (a) => a.name.toLowerCase() === name.toLowerCase(),
                    ) ?? {
                      id: crypto.randomUUID(),
                      name,
                      preparation: 0,
                      minimumChange: null,
                    };
                    if (!plan.artists.includes(artist))
                      setPlan((prev) => ({
                        ...prev,
                        artists: [...prev.artists, artist],
                      }));
                    if (!p.roles.some((r) => r.artistId === artist.id))
                      patch(p.id, {
                        roles: [
                          ...p.roles,
                          { artistId: artist.id, role: "Артист" },
                        ],
                      });
                    setName("");
                  }}
                >
                  <select
                    aria-label="Добавить артиста"
                    value=""
                    onChange={(e) => {
                      if (e.target.value)
                        patch(p.id, {
                          roles: [
                            ...p.roles,
                            { artistId: e.target.value, role: "Артист" },
                          ],
                        });
                    }}
                  >
                    <option value="">＋ Из списка</option>
                    {plan.artists
                      .filter((a) => !p.roles.some((r) => r.artistId === a.id))
                      .map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                  </select>
                  <input
                    value={newName}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Имя нового артиста"
                    maxLength={120}
                  />
                  <button type="submit" disabled={!newName.trim()}>
                    Добавить в состав
                  </button>
                </form>
                <label>
                  <input
                    type="checkbox"
                    checked={p.castComplete}
                    onChange={(e) =>
                      patch(p.id, {
                        castComplete: e.target.checked,
                        unknownRoles: p.unknownRoles || "Состав уточняется",
                      })
                    }
                  />
                  Состав подтверждён
                </label>
                {!p.castComplete && (
                  <label>
                    Кого ещё нужно назначить
                    <textarea
                      value={p.unknownRoles}
                      onChange={(e) =>
                        patch(p.id, { unknownRoles: e.target.value })
                      }
                    />
                  </label>
                )}
                {audio.map((item) => (
                  <div key={item.id}>
                    <p>{item.name}</p>
                    <Player item={item} />
                  </div>
                ))}
                <div className="show-actions">
                  {act && (
                    <a
                      href={`/backstage?section=acts&act=${act.id}#act-${act.id}`}
                      target="_blank"
                      rel="noopener"
                    >
                      Материалы и готовность ↗
                    </a>
                  )}
                  <button
                    disabled={list.length === 1}
                    onClick={() => {
                      if (
                        confirm(
                          "Убрать номер из программы? После сохранения его рабочая карточка и файлы останутся в архиве Backstage.",
                        )
                      ) {
                        setPlan(withoutPerformance(plan, p.id));
                        expand("");
                      }
                    }}
                  >
                    Убрать из программы
                  </button>
                  <button onClick={() => expand("")}>Свернуть</button>
                </div>
              </div>
            )}
          </article>
        );
      })}
    </section>
  );
}
