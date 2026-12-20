"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { maps, type Atlas, type GlobeStop } from "@/lib/atlas";
import ConcertGlobe from "@/components/ConcertGlobe";
import { uploadFile } from "@/lib/upload-file";
import { publishAtlas } from "./actions";
import "./maps.css";
export default function MapEditor({
  atlas,
  base,
  revision,
}: {
  atlas: Atlas;
  base: GlobeStop[];
  revision: string;
}) {
  const [draft, setDraft] = useState(atlas),
    [id, setId] = useState(atlas.points[0]?.id || ""),
    [busy, setBusy] = useState(false),
    [message, status] = useState("");
  const router = useRouter();
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (new URLSearchParams(location.search).has("saved"))
      status("Карта сохранена.");
  }, [revision]);
  const p = draft.points.find((p) => p.id === id),
    original = base.find((b) => b.id === id);
  function patch(update: Partial<Atlas>) {
    setDraft({ ...draft, ...update });
    status("");
  }
  function edit(update: Partial<GlobeStop>) {
    patch({
      points: draft.points.map((item) =>
        item === p ? { ...item, ...update } : item,
      ),
    });
  }
  async function upload(file: File) {
    setBusy(true);
    try {
      edit({ photo: (await uploadFile("/api/admin/media", file)).url });
    } catch (e) {
      status(e instanceof Error ? e.message : "Не удалось загрузить фото.");
    } finally {
      setBusy(false);
    }
  }
  async function save() {
    setBusy(true);
    try {
      const error = await publishAtlas(draft, revision);
      status(error || "Карта сохранена.");
      if (!error)
        router.replace("/admin/maps?map=" + atlas.scope + "&saved=1", {
          scroll: false,
        });
      if (!error) router.refresh();
    } catch {
      status("Не удалось сохранить карту. Попробуйте ещё раз.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="map-editor">
      <fieldset disabled={busy}>
        <label className="admin-field">
          Карта
          <select
            value={atlas.scope}
            onChange={(e) => {
              if (
                draft === atlas ||
                confirm("Перейти без сохранения изменений?")
              )
                router.push("/admin/maps?map=" + e.target.value);
            }}
          >
            {Object.entries(maps).map(([v, n]) => (
              <option key={v} value={v}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <div className="map-fields">
          <label className="admin-field">
            {atlas.scope === "journey" ? "Цвет точек и маршрута" : "Цвет точек"}
            <input
              type="color"
              value={draft.color}
              onChange={(e) => patch({ color: e.target.value })}
            />
          </label>
          <label className="admin-field">
            Вращение · {draft.speed} °/с
            <input
              type="range"
              min="0"
              max="10"
              step=".1"
              value={draft.speed}
              onChange={(e) => patch({ speed: +e.target.value })}
            />
          </label>
          {atlas.scope === "journey" && (
            <label>
              <input
                type="checkbox"
                checked={draft.routes}
                onChange={(e) => patch({ routes: e.target.checked })}
              />{" "}
              Показывать маршрут
            </label>
          )}
        </div>
        <div className="map-fields">
          <label className="admin-field">
            Точка на карте
            <select value={id} onChange={(e) => setId(e.target.value)}>
              {draft.points.map((p) => (
                <option value={p.id} key={p.id}>
                  {p.hidden ? "Скрыто · " : ""}
                  {p.country} {p.year}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="admin-primary-button"
            onClick={() => {
              const id = "custom-" + crypto.randomUUID();
              patch({
                points: [
                  ...draft.points,
                  {
                    id,
                    country: "Новая точка",
                    countryCode: "",
                    description: "",
                    lat: 0,
                    lon: 0,
                    href: "",
                    photo: "",
                    ...(atlas.scope === "journey"
                      ? { year: new Date().getFullYear() }
                      : {}),
                  },
                ],
              });
              setId(id);
            }}
          >
            Добавить точку
          </button>
        </div>
        {p && (
          <div className="map-fields" key={p.id + version}>
            <label className="admin-field">
              Название
              <input
                value={p.country}
                maxLength={240}
                onChange={(e) => edit({ country: e.target.value })}
              />
            </label>
            <label className="admin-field">
              Код страны · RU, CN, FR
              <input
                value={p.countryCode}
                maxLength={2}
                onChange={(e) =>
                  edit({ countryCode: e.target.value.toUpperCase() })
                }
              />
            </label>
            {atlas.scope === "journey" && (
              <label className="admin-field">
                Год
                <input
                  type="number"
                  defaultValue={p.year}
                  onChange={(e) => edit({ year: e.target.valueAsNumber })}
                />
              </label>
            )}
            {(["lat", "lon"] as const).map((k) => (
              <label key={k} className="admin-field">
                {k === "lat" ? "Широта от −90 до 90" : "Долгота от −180 до 180"}
                <input
                  type="number"
                  step="any"
                  defaultValue={p[k]}
                  onChange={(e) => edit({ [k]: e.target.valueAsNumber })}
                />
              </label>
            ))}
            <label className="admin-field">
              Описание
              <textarea
                maxLength={800}
                value={p.description}
                onChange={(e) => edit({ description: e.target.value })}
              />
            </label>
            <label className="admin-field">
              Ссылка на страницу
              <input
                value={p.href}
                placeholder="/venue"
                onChange={(e) => edit({ href: e.target.value })}
              />
            </label>
            <label className="admin-field">
              Фото · адрес на сайте
              <input
                value={p.photo}
                placeholder="/images/…"
                onChange={(e) => edit({ photo: e.target.value })}
              />
            </label>
            <label className="admin-field">
              Загрузить фото
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void upload(f);
                }}
              />
            </label>
            <label className="admin-field">
              Цвет точки
              <input
                type="color"
                value={p.color || draft.color}
                onChange={(e) => edit({ color: e.target.value })}
              />
            </label>
            <label>
              <input
                type="checkbox"
                checked={!p.hidden}
                onChange={(e) => edit({ hidden: !e.target.checked })}
              />{" "}
              Показывать точку
            </label>
            {original ? (
              <button
                className="admin-secondary-button"
                onClick={() => {
                  patch({
                    points: draft.points.map((item) =>
                      item === p ? original : item,
                    ),
                  });
                  setVersion(version + 1);
                }}
              >
                Вернуть исходные данные
              </button>
            ) : (
              <button
                className="admin-danger-button"
                onClick={() => {
                  const points = draft.points.filter((item) => item !== p);
                  patch({ points });
                  setId(points[0]?.id || "");
                }}
              >
                Удалить точку
              </button>
            )}
          </div>
        )}
        <button type="button" className="admin-primary-button" onClick={save}>
          {busy ? "Подождите…" : "Сохранить карту"}
        </button>
        <span role="status">
          {message || (draft !== atlas ? " Есть несохранённые изменения" : "")}
        </span>
      </fieldset>
      <ConcertGlobe
        atlas={{
          ...draft,
          points: draft.points.filter(
            (p) => Number.isFinite(p.lat) && Number.isFinite(p.lon),
          ),
        }}
        title="Предпросмотр"
        intro=""
      />
    </div>
  );
}
