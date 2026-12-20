import { isKnownGuest } from "@/lib/vote-results";
import type { BackstageAct } from "@prisma/client";
import type { Performance, StageScene } from "@/lib/show-plan";
import { saveAct, updateActStatus } from "./actions";
import ProgressSlider from "./ProgressSlider";
import Materials from "./Materials";
import StageScenePreview from "@/components/StageScenePreview";

export const categories = [
  ["music", "Песня"],
  ["dance", "Танец"],
  ["costume", "Костюм"],
  ["character", "Образ"],
] as const;
export function readiness(act: BackstageAct) {
  return Math.min(categories.every(([key])=>act[key]===100)?100:99, Math.round(
    categories.reduce((sum, [key]) => sum + act[key], 0) / categories.length,
  ));
}
type Act = BackstageAct & {
  materials: { id: string; name: string; bytes: number }[];
};
function ActForm({
  act,
  performances,
}: {
  act?: BackstageAct;
  performances: Performance[];
}) {
  return (
    <form action={saveAct} className="admin-form-grid backstage-act-edit">
      {act && <input type="hidden" name="id" value={act.id} />}
      <label className="admin-field">
        <span>Название / персонаж</span>
        <input
          name="title"
          defaultValue={act?.title ?? ""}
          required
          maxLength={500}
        />
      </label>
      <label className="admin-field">
        <span>Страна</span>
        <input name="country" defaultValue={act?.country ?? ""} />
      </label>
      <label className="admin-field">
        <span>Код страны для голосования (например, RU)</span>
        <input
          name="countryCode"
          defaultValue={act?.countryCode ?? ""}
          maxLength={2}
          pattern="[A-Za-z]{2}"
        />
      </label>
      <label className="admin-field admin-field--check">
        <input
          type="checkbox"
          name="guest"
          defaultChecked={!!act && (act.guest || isKnownGuest(act.title, "china-2027"))}
        />
        <span>Гостевой номер</span>
      </label>
      <label className="admin-field">
        <span>Песня</span>
        <input name="song" defaultValue={act?.song ?? ""} />
      </label>
      <label className="admin-field">
        <span>Связь с концертным планом</span>
        <select
          name="showPerformanceId"
          defaultValue={act?.showPerformanceId ?? ""}
        >
          <option value="">Отдельный рабочий номер</option>
          {performances.map((p) => (
            <option key={p.id} value={p.id}>
              {p.country} · {p.title}
            </option>
          ))}
        </select>
      </label>
      <label className="admin-field">
        <span>Состав и роли</span>
        <textarea name="people" defaultValue={act?.people ?? ""} />
      </label>
      <label className="admin-field">
        <span>Описание и задачи</span>
        <textarea name="description" defaultValue={act?.description ?? ""} />
      </label>
      <div>
        <button className="admin-primary-button">
          {act ? "Сохранить номер" : "Добавить номер"}
        </button>
      </div>
    </form>
  );
}
export default function ActForms({
  acts,
  performances,
  scenes,
  selected,
  archive = false,
}: {
  acts: Act[];
  performances: Performance[];
  scenes: StageScene[];
  selected?: string;
  archive?: boolean;
}) {
  const visible = acts.filter((a) =>
    archive ? a.archived || a.deletedAt : !a.archived && !a.deletedAt,
  );
  return (
    <>
      {!archive && (
        <details className="admin-panel-card backstage-add">
          <summary>＋ Добавить концертный номер</summary>
          <ActForm performances={performances} />
        </details>
      )}
      {!visible.length && (
        <div className="admin-panel-card">
          <p>
            {archive
              ? "Архив и корзина пусты."
              : "Рабочих номеров пока нет. Добавьте первый номер."}
          </p>
        </div>
      )}
      {visible.map((act) => {
        const scene =
          scenes.find((s) => s.target === `backstage:${act.id}`) ??
          scenes.find(
            (s) => s.target === `performance:${act.showPerformanceId}`,
          );
        const score = readiness(act);
        return (
          <details id={`act-${act.id}`} open={selected===act.id} className="admin-record backstage-work-act" key={act.id}>
            <summary>
              <span className="admin-record-title">
                <strong>{act.title}</strong>
                <small>
                  {[act.country, act.song].filter(Boolean).join(" · ")}
                </small>
              </span>
              <span className="backstage-act-score">
                <strong>
                  {act.deletedAt
                    ? "В корзине"
                    : act.archived
                      ? "В архиве"
                      : `${score}%`}
                </strong>
                {!archive && <progress aria-label={act.title} value={score} max={100} />}
              </span>
            </summary>
            <div className="admin-record-body">
              <div className="backstage-info-grid">
                <div>
                  <span>Состав и роли</span>
                  <p>{act.people || "Не указан"}</p>
                </div>
                <div>
                  <span>Описание</span>
                  <p>{act.description || "Не указано"}</p>
                </div>
              </div>
              <h3>Готовность номера</h3>
              <div className="backstage-slider-grid">
                {categories.map(([field, label]) => (
                  <ProgressSlider
                    key={field}
                    id={act.id}
                    field={field}
                    label={label}
                    initial={act[field]}
                    disabled={archive}
                  />
                ))}
              </div>
              {scene && (
                <section>
                  <h3>Сцена · {scene.name}</h3>
                  <StageScenePreview scene={scene} />
                  {scene.notes && <p>{scene.notes}</p>}
                </section>
              )}
              <Materials
                actId={act.id}
                archived={archive}
                items={act.materials}
              />
              {!archive && (
                <details className="backstage-edit-panel">
                  <summary>Редактировать номер</summary>
                  <ActForm act={act} performances={performances} />
                </details>
              )}
              <form
                className="voting-button-row"
                action={updateActStatus.bind(
                  null,
                  archive ? "restore" : "archive",
                )}
              >
                <input type="hidden" name="id" value={act.id} />
                {archive ? (
                  <button className="admin-primary-button">
                    Восстановить номер
                  </button>
                ) : (
                  <>
                    <button className="admin-secondary-button">В архив</button>
                    <button
                      className="admin-danger-button"
                      formAction={updateActStatus.bind(null, "delete")}
                    >
                      В корзину
                    </button>
                  </>
                )}
              </form>
            </div>
          </details>
        );
      })}
    </>
  );
}
