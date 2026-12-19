import Link from "next/link";
import { backstageSession } from "@/lib/backstage";
import { prisma } from "@/lib/prisma";
import {
  initialShowPlan,
  SHOW_PLAN_KEY,
  showPlanSchema,
  clockLabel,
  getShowSummary,
} from "@/lib/show-plan";
import { activeVoting } from "@/lib/live";
import { AdminPageHeading } from "@/components/admin/AdminShell";
import { login, logout, nickname } from "./actions";
import TeamChat from "./TeamChat";
import ActForms, { readiness } from "./ActForms";
import ConcertOverview from "./ConcertOverview";
import VotingControl from "@/components/admin/VotingControl";
import { backstageVotingAction } from "@/app/admin/live/actions";
import RefreshStatus from "@/app/vote/RefreshStatus";
import "./backstage.css";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Backstage",
  robots: { index: false, follow: false },
};
const navigation = [
  [
    "overview",
    "Обзор",
    "M3 3h7v7H3z M14 3h7v7h-7z M14 14h7v7h-7z M3 14h7v7H3z",
  ],
  ["acts", "Концертные номера", "M4 5h16v14H4z M8 9h8 M8 13h5 M8 16h8"],
  ["concert", "Постановка концерта", "M4 5h16v16H4z M8 3v4 M16 3v4 M4 10h16"],
  ["voting", "Голосование", "M5 19V9h3v10 M10 19V5h3v14 M15 19v-7h4v7"],
  ["chat", "Чат команды", "M3 4h18v13H9l-5 4v-4H3z"],
  [
    "archive",
    "Архив и корзина",
    "M3 6h18 M9 6V3h6v3 M6 6l1 15h10l1-15 M10 10v7 M14 10v7",
  ],
] as const;

export default async function Backstage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; section?: string; saved?: string }>;
}) {
  const session = await backstageSession();
  const { error, section, saved } = await searchParams;
  if (!session)
    return (
      <main className="backstage-login">
        <section className="backstage-signin">
          <img src="/images/flyvision-header-logo.png" alt="Flyvision" />
          <h1>Backstage</h1>
          <p>Рабочее пространство команды</p>
          <form action={login}>
            <label>
              Никнейм при первом входе
              <input name="nickname" maxLength={40} autoComplete="nickname" />
            </label>
            <label>
              Рабочий пароль
              <input
                name="password"
                type="password"
                required
                autoComplete="current-password"
              />
            </label>
            <button className="fv-button">Войти</button>
            {error && <p role="alert">Проверьте пароль и никнейм.</p>}
          </form>
        </section>
      </main>
    );
  const activeSection =
    navigation.find((n) => n[0] === section)?.[0] ?? "overview";
  const [acts, announcement, setting, voting] = await Promise.all([
    prisma.backstageAct.findMany({
      include: { materials: { select: { id: true, name: true, bytes: true } } },
      orderBy: { title: "asc" },
    }),
    prisma.siteSetting.findUnique({ where: { key: "backstage.announcement" } }),
    prisma.siteSetting.findUnique({ where: { key: SHOW_PLAN_KEY } }),
    activeVoting(),
  ]);
  const plan = showPlanSchema.parse(setting?.value ?? initialShowPlan());
  const summary = getShowSummary(plan);
  const active = acts.filter((a) => !a.archived && !a.deletedAt);
  const total = active.length
    ? Math.round(
        active.reduce((sum, a) => sum + readiness(a), 0) / active.length,
      )
    : 0;
  const canVote = session.number === 0 || session.canManageVoting;
  const names = {
    overview: "Обзор Backstage",
    acts: "Концертные номера",
    concert: "Постановка концерта",
    voting: "Управление голосованием",
    chat: "Чат команды",
    archive: "Архив и корзина",
  };
  return (
    <div className="admin-shell backstage-shell">
      <aside className="admin-sidebar">
        <Link href="/backstage" className="admin-brand">
          <img
            className="admin-brand-logo"
            src="/images/flyvision-header-logo.png"
            alt="Flyvision"
          />
          <span>
            <small>Backstage</small>
          </span>
        </Link>
        <nav className="admin-nav" aria-label="Разделы Backstage">
          {navigation.map(([id, label, icon]) => (
            <Link
              className={id === activeSection ? "active" : ""}
              key={id}
              href={`/backstage?section=${id}`}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={icon} />
              </svg>
              {id === "voting" && canVote ? "Управление голосованием" : label}
            </Link>
          ))}
        </nav>
        <div className="admin-sidebar-bottom">
          {session.number === 0 ? (
            <Link href="/admin" className="admin-view-site">
              ↗ Админка
            </Link>
          ) : (
            <form action={logout}>
              <button className="admin-logout">⇥ Выйти</button>
            </form>
          )}
          <Link className="admin-view-site" href="/">
            ↗ Открыть сайт
          </Link>
        </div>
      </aside>
      <div className="admin-main">
        <header className="admin-topbar">
          <span>Flyvision · Рабочее пространство</span>
          <details className="backstage-profile">
            <summary className="admin-account">
              <i />
              {session.nickname ?? "Команда"}
            </summary>
            {session.number !== 0 && (
              <form action={nickname}>
                <label className="admin-field">
                  Никнейм
                  <input
                    name="nickname"
                    defaultValue={session.nickname ?? ""}
                    required
                  />
                </label>
                <button className="admin-primary-button">Сохранить</button>
              </form>
            )}
          </details>
        </header>
        <main className="admin-content backstage-content">
          <AdminPageHeading title={names[activeSection]} />
          {activeSection === "overview" && (
            <>
              <div className="backstage-stat-grid">
                {[
                  ["Общая готовность", `${total}%`],
                  ["Номеров в работе", active.length],
                  ["Начало концерта", clockLabel(summary.start)],
                  ["Конец концерта", clockLabel(summary.end)],
                ].map(([label, value]) => (
                  <div className="admin-panel-card backstage-stat" key={label}>
                    <span>{label}</span>
                    <strong>{value}</strong>
                    {label === "Общая готовность" && (
                      <progress value={total} max={100} />
                    )}
                  </div>
                ))}
              </div>
              <section className="admin-panel-card">
                <h2>Объявления команды</h2>
                <p className="backstage-announcement">
                  {typeof announcement?.value === "string" && announcement.value
                    ? announcement.value
                    : "Объявлений пока нет."}
                </p>
              </section>
              <div className="backstage-home-grid">
                <section className="admin-panel-card">
                  <h2>Подготовка номеров</h2>
                  {active.map((a) => (
                    <div className="backstage-overview-act" key={a.id}>
                      <span>{a.title}</span>
                      <progress value={readiness(a)} max={100} />
                      <strong>{readiness(a)}%</strong>
                    </div>
                  ))}
                  {!active.length && <p>Номера ещё не добавлены.</p>}
                  <Link
                    className="admin-secondary-button"
                    href="/backstage?section=acts"
                  >
                    Управлять номерами →
                  </Link>
                </section>
                <section className="admin-panel-card">
                  <h2>Голосование</h2>
                  <p>
                    {voting?.state === "OPEN"
                      ? "Открыто"
                      : voting?.state === "CLOSED"
                        ? "Голосование завершено"
                        : voting?.state === "RESULTS"
                          ? "Результаты"
                          : "Ожидает открытия"}
                  </p>
                  <Link
                    className="admin-secondary-button"
                    href="/backstage?section=voting"
                  >
                    {canVote
                      ? "Управлять голосованием"
                      : "Смотреть голосование"}{" "}
                    →
                  </Link>
                </section>
              </div>
            </>
          )}
          {activeSection === "concert" && <ConcertOverview plan={plan} acts={active} />}
          {(activeSection === "acts" || activeSection === "archive") && (
            <ActForms
              acts={acts}
              performances={plan.performances}
              scenes={plan.scenes}
              archive={activeSection === "archive"}
            />
          )}
          {activeSection === "voting" && (
            <>
              <RefreshStatus />
              {canVote ? (
                <VotingControl
                  action={backstageVotingAction}
                  error={error}
                  saved={saved}
                />
              ) : (
                <section className="admin-panel-card">
                  <h2>
                    {voting?.state === "OPEN"
                      ? "Голосование открыто"
                      : voting?.state === "RESULTS"
                        ? "Объявление результатов"
                        : voting?.state === "CLOSED"
                          ? "Голосование закрыто"
                          : "Ожидает открытия"}
                  </h2>
                  <Link className="admin-primary-button" href="/vote">
                    Открыть публичное голосование
                  </Link>
                </section>
              )}
            </>
          )}
          {activeSection === "chat" && <TeamChat />}
        </main>
      </div>
    </div>
  );
}
