"use client";
import { useState } from "react";
import type { Performance, StageScene } from "@/lib/show-plan";
import StageScenePreview from "@/components/StageScenePreview";

function newScene(): StageScene {
  return {
    id: crypto.randomUUID(),
    name: "Новая сцена",
    floor: "#151515",
    screenColor: "#343434",
    screenText: "Графика номера",
    lights: Array(6).fill("#7950e8"),
    notes: "",
    objects: [],
    target: null,
  };
}
export default function SceneEditor({
  scenes,
  performances,
  acts,
  onChange,
}: {
  scenes: StageScene[];
  performances: Performance[];
  acts: { id: string; title: string; showPerformanceId: string | null }[];
  onChange: (scenes: StageScene[]) => void;
}) {
  const [selected, setSelected] = useState(scenes[0]?.id ?? "");
  const [target, setTarget] = useState("");
  const scene = scenes.find((s) => s.id === selected);
  function patch(data: Partial<StageScene>) {
    onChange(scenes.map((s) => (s.id === selected ? { ...s, ...data } : s)));
  }
  function attach() {
    if (!target) return;
    onChange(
      scenes.map((s) =>
        s.id === selected
          ? { ...s, target }
          : s.target === target
            ? { ...s, target: null }
            : s,
      ),
    );
  }
  const targets = [
    ...performances.map((p) => ({
      id: `performance:${p.id}`,
      label: `${p.country} · ${p.title}`,
    })),
    ...acts.map((a) => ({
      id: `backstage:${a.id}`,
      label: `Backstage · ${a.title}`,
    })),
  ];
  return (
    <div className="show-columns stage-editor">
      <section className="show-card">
        <h2>Сцены номеров</h2>
        <button
          className="show-primary"
          onClick={() => {
            const s = newScene();
            onChange([...scenes, s]);
            setSelected(s.id);
            setTarget("");
          }}
        >
          + Создать сцену
        </button>
        {scenes.map((s) => (
          <button
            type="button"
            className={`stage-scene-list-item${selected === s.id ? " selected" : ""}`}
            key={s.id}
            onClick={() => {
              setSelected(s.id);
              setTarget(s.target ?? "");
            }}
          >
            <strong>{s.name}</strong>
            <small>
              {targets.find((t) => t.id === s.target)?.label ??
                (s.target ? "Номер недоступен" : "Без привязки")}
            </small>
          </button>
        ))}
        {!scenes.length && (
          <p>Создайте сцену, настройте свет, экран и расположение объектов.</p>
        )}
      </section>
      {scene && (
        <section className="show-card" key={scene.id}>
          <h2>Редактор сцены</h2>
          <label>
            Название
            <input
              value={scene.name}
              onChange={(e) => patch({ name: e.target.value })}
            />
          </label>
          <StageScenePreview scene={scene} />
          <div className="show-command-grid">
            <label>
              Пол сцены
              <input
                type="color"
                value={scene.floor}
                onChange={(e) => patch({ floor: e.target.value })}
              />
            </label>
            <label>
              Цвет экрана
              <input
                type="color"
                value={scene.screenColor}
                onChange={(e) => patch({ screenColor: e.target.value })}
              />
            </label>
            <label>
              Текст на экране
              <input
                value={scene.screenText}
                maxLength={120}
                onChange={(e) => patch({ screenText: e.target.value })}
              />
            </label>
          </div>
          <h3>Световые приборы</h3>
          <div className="stage-light-grid">
            {scene.lights.map((color, i) => (
              <label key={i}>
                {i < 4 ? `Задний ${i + 1}` : `Передний ${i - 3}`}
                <input
                  type="color"
                  value={color}
                  onChange={(e) =>
                    patch({
                      lights: scene.lights.map((c, index) =>
                        index === i ? e.target.value : c,
                      ),
                    })
                  }
                />
              </label>
            ))}
          </div>
          <h3>Артисты и реквизит</h3>
          <button
            disabled={scene.objects.length >= 35}
            onClick={() =>
              patch({
                objects: [
                  ...scene.objects,
                  {
                    id: crypto.randomUUID(),
                    kind: "artist",
                    label: "Артист",
                    x: 50,
                    y: 45,
                    color: "#ffffff",
                  },
                ],
              })
            }
          >
            + Добавить объект
          </button>
          {scene.objects.map((o) => (
            <div key={o.id} className="stage-object-row">
              {(() => {
                const update = (d: Partial<typeof o>) =>
                  patch({
                    objects: scene.objects.map((v) =>
                      v.id === o.id ? { ...v, ...d } : v,
                    ),
                  });
                return (
                  <>
                    <label>
                      Название
                      <input
                        value={o.label}
                        onChange={(e) => update({ label: e.target.value })}
                      />
                    </label>
                    <label>
                      Тип
                      <select
                        value={o.kind}
                        onChange={(e) =>
                          update({ kind: e.target.value as typeof o.kind })
                        }
                      >
                        <option value="artist">Артист</option>
                        <option value="prop">Реквизит</option>
                      </select>
                    </label>
                    <label>
                      Цвет
                      <input
                        type="color"
                        value={o.color}
                        onChange={(e) => update({ color: e.target.value })}
                      />
                    </label>
                    <label>
                      Слева / справа
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={o.x}
                        onChange={(e) => update({ x: +e.target.value })}
                      />
                    </label>
                    <label>
                      Глубина
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={o.y}
                        onChange={(e) => update({ y: +e.target.value })}
                      />
                    </label>
                    <button
                      onClick={() =>
                        patch({
                          objects: scene.objects.filter((v) => v.id !== o.id),
                        })
                      }
                    >
                      Удалить
                    </button>
                  </>
                );
              })()}
            </div>
          ))}
          <label>
            Заметки к постановке
            <textarea
              value={scene.notes}
              maxLength={2000}
              onChange={(e) => patch({ notes: e.target.value })}
            />
          </label>
          <label>
            Концертный номер
            <select value={target} onChange={(e) => setTarget(e.target.value)}>
              <option value="">Выберите номер</option>
              {targets.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          <div className="show-actions">
            <button
              className="show-primary"
              disabled={!target}
              onClick={() => {
                if (
                  scenes.some(
                    (s) => s.id !== selected && s.target === target,
                  ) &&
                  !confirm("Заменить прежнюю сцену номера?")
                )
                  return;
                attach();
              }}
            >
              Добавить эту сцену к номеру
            </button>
            {scene.target && (
              <button
                onClick={() => {
                  patch({ target: null });
                  setTarget("");
                }}
              >
                Открепить
              </button>
            )}
            <button
              onClick={() => {
                if (confirm("Удалить сцену?")) {
                  onChange(scenes.filter((s) => s.id !== selected));
                  setSelected("");
                  setTarget("");
                }
              }}
            >
              Удалить сцену
            </button>
          </div>
          <p className="show-muted">
            Сохраните концертный план, чтобы опубликовать изменения для команды.
          </p>
        </section>
      )}
    </div>
  );
}
