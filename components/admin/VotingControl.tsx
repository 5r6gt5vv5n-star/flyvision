import RosterPreview from "./RosterPreview";
import LinkArrow from "@/components/LinkArrow";
import CountryFlag from "@/components/CountryFlag";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { votingControlData } from "@/lib/voting-control";
import { tiedLeaders } from "@/lib/vote-results";
import { AdminNotice } from "./AdminShell";
import ConfirmSubmitButton from "./ConfirmSubmitButton";

const qrCode = require("qrcode") as {
  toDataURL: (value: string, options: { width: number; margin: number }) => Promise<string>;
};
const states = {
  DRAFT: "Подготовка",
  SCHEDULED: "Запланировано",
  OPEN: "Открыто",
  CLOSED: "Закрыто",
  RESULTS: "Результаты",
};
export default async function VotingControl({
  action,
  organizer,
  error,
  saved,
}: {
  organizer: boolean;
  action: (kind: string, data: FormData) => Promise<void>;
  error?: string;
  saved?: string;
}) {
  const url = new URL("/vote", process.env.NEXT_PUBLIC_SITE_URL || "https://www.flyvision-song.ru").href;
  const [events, maintenance, qr] = await Promise.all([
    votingControlData(),
    prisma.siteSetting.findUnique({ where: { key: "site.maintenance" } }),
    qrCode.toDataURL(url, { width: 500, margin: 2 }),
  ]);
  return (
    <div className="voting-controls">
      {typeof maintenance?.value === "string" && maintenance.value.trim() && (
        <AdminNotice type="error">
          Публичный сайт закрыт на технические работы. Зрители смогут голосовать после открытия сайта.
        </AdminNotice>
      )}
      {error && <AdminNotice type="error">{error}</AdminNotice>}
      {saved && <AdminNotice>Изменения голосования сохранены.</AdminNotice>}
      <div className="admin-panel-card vote-public-tools">
        <Link className="admin-secondary-button" href="/vote" target="_blank">
          Страница зрителя <LinkArrow />
        </Link>
        <details className="voting-adjustment">
          <summary>QR-код для зрителей</summary>
          <img className="voting-qr" src={qr} alt="QR-код публичного голосования" />
          <p>{url}</p>
          <a className="admin-secondary-button" href={qr} download="flyvision-vote-qr.png">
            Скачать QR-код
          </a>
        </details>
      </div>
      {events.map(({ event, voting: v, rows, result }) => {
        const mutable = event.status !== "PAST";
        const countdown = v?.state === "RESULTS" && v.resultsPublishedAt && v.resultsPublishedAt > new Date();
        const total = rows.reduce((sum, p) => sum + p.count, 0);
        return (
          <section className="admin-panel-card voting-event" key={event.id}>
            <div className="admin-section-heading">
              <div>
                <h2>{event.slug === "china-2027" ? "Пекин 2027" : event.year + " · " + event.city}</h2>
                <p>
                  {countdown
                    ? `Отсчёт до ${v!.resultsPublishedAt!.toLocaleTimeString("ru-RU")}`
                    : v
                      ? states[v.state]
                      : "До открытия"}{" "}
                  · {total} голосов
                </p>
              </div>
            </div>
            {mutable && event.slug === "china-2027" && (!v || ["DRAFT", "SCHEDULED"].includes(v.state)) && (
              <>
                <div className="vote-composition">
                  <div className="desk-row">
                    <h3>Состав на сайте</h3>
                    <span className="admin-pill">{event.participants.length ? "Опубликован" : "Скрыт"}</span>
                  </div>
                  {!event.participants.length && (
                    <>
                      <p>Можно открыть голосование без публикации карточек. Гости в голосовании не участвуют.</p>
                    </>
                  )}
                  <details className="vote-lineup">
                    <summary>Проверить состав Backstage</summary>
                    <RosterPreview />
                  </details>
                  {organizer && (
                    <form action={action.bind(null, "PUBLISH_ROSTER")} className="voting-button-row">
                      <input type="hidden" name="id" value={event.id} />
                      <ConfirmSubmitButton
                        className="admin-secondary-button"
                        message="Опубликовать всех конкурсантов и гостей из Backstage? Карточки появятся на сайте, включая главную страницу и глобус."
                      >
                        {event.participants.length
                          ? "Обновить состав из Backstage"
                          : "Опубликовать состав на сайте"}
                      </ConfirmSubmitButton>
                    </form>
                  )}
                </div>
              </>
            )}
            {mutable && (
              <form
                className="voting-button-row"
                action={action.bind(
                  null,
                  v?.state === "OPEN" ? "CLOSED" : v?.state === "RESULTS" ? "HIDE" : "OPEN",
                )}
              >
                <input type="hidden" name="id" value={event.id} />
                {(!v || ["DRAFT", "SCHEDULED", "CLOSED"].includes(v.state)) && (
                  <ConfirmSubmitButton
                    className="admin-primary-button"
                    message="Открыть голосование сейчас? Зрители смогут сразу отдать свой голос."
                  >
                    {v?.state === "CLOSED" ? "Открыть снова" : "Открыть голосование"}
                  </ConfirmSubmitButton>
                )}
                {v?.state === "OPEN" && (
                  <ConfirmSubmitButton
                    className="admin-primary-button"
                    message="Завершить приём голосов зрителей?"
                  >
                    Закрыть голосование
                  </ConfirmSubmitButton>
                )}
                {v?.state === "RESULTS" && (
                  <button className="admin-secondary-button">
                    {countdown ? "Отменить отсчёт" : "Скрыть результаты"}
                  </button>
                )}
              </form>
            )}
            {mutable && v && (
              <details className="vote-reset-tools">
                <summary>Сброс голосования</summary>
                <form action={action.bind(null, "RESET")} className="voting-button-row voting-reset">
                  <input type="hidden" name="id" value={event.id} />
                  <ConfirmSubmitButton
                    className="admin-danger-button"
                    message="Обнулить голосование? Все голоса, корректировки, отсчёт и результаты этого выпуска будут удалены."
                  >
                    Обнулить голосование
                  </ConfirmSubmitButton>
                </form>
              </details>
            )}
            {v && rows.length > 0 && (
              <div className="backstage-table-scroll">
                <table className="backstage-data-table">
                  <thead>
                    <tr>
                      <th>Участник</th>
                      <th>Зрители</th>
                      <th>Корректировка</th>
                      <th>Итого</th>
                      <th>Доля</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <CountryFlag code={p.countryCode} /> {p.name}
                          <small>{p.song}</small>
                        </td>
                        <td>{p.raw}</td>
                        <td>
                          {p.adjustment > 0 ? "+" : ""}
                          {p.adjustment}
                        </td>
                        <td>
                          <strong>{p.count}</strong>
                        </td>
                        <td>
                          {total ? Math.round((p.count / total) * 100) : 0}%{" "}
                          <progress value={p.count} max={total || 1} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {mutable && v && ["OPEN", "CLOSED", "RESULTS"].includes(v.state) && rows.length > 0 && (
              <details className="voting-adjustment">
                <summary>Добавить или убрать голоса</summary>
                <form action={action.bind(null, "ADJUST")} className="admin-form-grid">
                  <input type="hidden" name="id" value={event.id} />
                  <label className="admin-field">
                    <span>Участник</span>
                    <select name="participant" required>
                      {rows.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} · {p.count}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="admin-field">
                    <span>Изменение (+ добавить, − убрать)</span>
                    <input
                      type="number"
                      name="delta"
                      placeholder="Например, -3"
                      required
                      min={-10000000}
                      max={10000000}
                    />
                  </label>
                  <label className="admin-field">
                    <span>Основание</span>
                    <textarea name="reason" required maxLength={1000} />
                  </label>
                  <div>
                    <button className="admin-secondary-button">Применить изменение</button>
                  </div>
                </form>
              </details>
            )}
            {mutable && v?.state === "CLOSED" && result && !result.winnerId && (
              <form action={action.bind(null, "JURY")} className="admin-form-grid">
                <input type="hidden" name="id" value={event.id} />
                <label className="admin-field">
                  Решение жюри
                  <select name="winner" required>
                    <option value="">Выберите победителя</option>
                    {tiedLeaders(result).map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} · {p.count}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="admin-field">
                  Основание
                  <textarea name="reason" required />
                </label>
                <div>
                  <button className="admin-primary-button">Подтвердить победителя</button>
                </div>
              </form>
            )}
            {result?.winnerId && v?.state !== "OPEN" && (
              <p>
                <strong>Победитель</strong> · {result.rows.find((p) => p.id === result.winnerId)?.name}
              </p>
            )}
            {mutable && v?.state === "CLOSED" && result?.winnerId && (
              <form action={action.bind(null, "COUNTDOWN")} className="voting-button-row">
                <input type="hidden" name="id" value={event.id} />
                <label className="admin-field">
                  <span>Отсчёт, секунд</span>
                  <input type="number" name="seconds" min={1} max={600} defaultValue={10} required />
                </label>
                <button className="admin-primary-button">Начать отсчёт</button>
                <button
                  formAction={action.bind(null, "RESULTS")}
                  className="admin-secondary-button"
                  formNoValidate
                >
                  Вывести результаты сразу
                </button>
              </form>
            )}
          </section>
        );
      })}
    </div>
  );
}
