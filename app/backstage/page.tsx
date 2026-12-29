import "@/components/admin/signin.css";
import Music from "./Music";
import ShowWorkspace from "@/app/admin/show/ShowWorkspace";
import "@/app/admin/show/show.css";
import Workspace, { Profile } from "@/components/admin/Workspace";
import { TeamHome } from "@/components/admin/Dashboard";
import { logoutAction } from "@/app/admin/actions";
import Link from "next/link";
import { backstageSession } from "@/lib/backstage";
import { prisma } from "@/lib/prisma";
import {
  LIBRARY_ID,
  inShowOrder,
  initialShowPlan,
  SHOW_PLAN_KEY,
  showPlanSchema,
  clockLabel,
  durationLabel,
  getShowSummary,
} from "@/lib/show-plan";
import { activeVoting } from "@/lib/live";
import { AdminPageHeading } from "@/components/admin/AdminShell";
import { login, logout, nickname } from "./actions";
import { roleKey, getRole, getRooms } from "@/lib/rooms";
import RoomChat from "./RoomChat";
import Materials from "./Materials";
import ProgressSlider from "./ProgressSlider";
import TeamChat from "./TeamChat";
import ActForms from "./ActForms";
import { getConcertReadiness } from "@/lib/concert-readiness";
import ConcertReadiness from "@/components/ConcertReadiness";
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
const names = {
  overview: "Обзор",
  acts: "Концертные номера",
  readiness: "Подготовка",
  concert: "Программа и артисты",
  music: "Музыка концерта",
  voting: "Голосование",
  rooms: "Мои комнаты",
  chat: "Сообщения",
  archive: "Архив и корзина",
};
export default async function Backstage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; section?: string; saved?: string; room?: string; act?: string }>;
}) {
  const session = await backstageSession();
  const { error, section, saved, room, act } = await searchParams;
  if (!session)
    return (
      <main className="backstage-login">
        <section className="backstage-signin">
          <img src="/images/flyvision-header-logo.png" alt="Flyvision" />
          <h1>Backstage</h1>
          <p>Пекин 2027 · Вход для команды</p>
          <form action={login}>
            <label>
              Имя при первом входе
              <input
                name="nickname"
                placeholder="Если уже входили, оставьте пустым"
                maxLength={40}
                autoComplete="nickname"
              />
            </label>
            <label>
              Пароль команды
              <input name="password" type="password" required autoComplete="current-password" />
            </label>
            <button className="fv-button">Войти</button>
            {error && (
              <p role="alert">
                {error === "limit" ? "Слишком много попыток. Повторите через минуту." : error === "nickname" ? "При первом входе укажите имя." : "Проверьте пароль и повторите вход."}
              </p>
            )}
          </form>
          <Link href="/admin/login" className="signin-link">
            Вход для организатора →
          </Link>
        </section>
      </main>
    );
  const activeSection = section && Object.hasOwn(names, section) ? (section as keyof typeof names) : "overview";
  const [rows, announcement, setting, voting, rooms, role] = await Promise.all([
    prisma.backstageAct.findMany({
      include: {
        materials: { select: { id: true, name: true, bytes: true, mediaType: true }, orderBy: { name: "asc" } },
      },
      orderBy: { title: "asc" },
    }),
    prisma.siteSetting.findUnique({ where: { key: "backstage.announcement" } }),
    prisma.siteSetting.findUnique({ where: { key: SHOW_PLAN_KEY } }),
    activeVoting(),
    getRooms(),
    getRole(session.number),
  ]);
  const plan = showPlanSchema.parse(setting?.value ?? initialShowPlan());
  const summary = getShowSummary(plan);
  const acts = inShowOrder(
    rows.filter((a) => a.id !== LIBRARY_ID),
    plan,
  );
  const active = acts.filter((a) => !a.archived && !a.deletedAt);
  const preparation = await getConcertReadiness();

  const accessibleActs = acts.filter(
    (a) =>
      session.number === 0 ||
      !rooms[a.id] ||
      (rooms[a.id].enabled && rooms[a.id].members.includes(session.number)),
  );
  const myRooms = active.filter(
    (a) => rooms[a.id]?.enabled && (session.number === 0 || rooms[a.id].members.includes(session.number)),
  );
  const selectedRoom = myRooms.find((a) => a.id === room) ?? null;
  const roomMembers = selectedRoom
    ? await prisma.backstageSlot.findMany({
        where: { number: { in: rooms[selectedRoom.id].members } },
        select: { number: true, nickname: true },
      })
    : [];
  const roomRoles = roomMembers.length
    ? await prisma.siteSetting.findMany({ where: { key: { in: roomMembers.map((m) => roleKey(m.number)) } } })
    : [];
  const canVote = session.number === 0 || session.canManageVoting;
  const organizer = session.number === 0;
  const voteLabel =
    voting?.state === "OPEN"
      ? "Открыто"
      : voting?.state === "CLOSED"
        ? "Закрыто"
        : voting?.state === "RESULTS"
          ? "Результаты"
          : "Подготовка";
  return (
    <Workspace
      backstage
      active={activeSection}
      organizer={organizer}
      rooms={myRooms.length > 0}
      logout={organizer ? logoutAction : logout}
      account={
        <Profile name={session.nickname ?? "Команда"} role={role || session.nickname || "Команда"}>
          {!organizer && (
            <form action={nickname}>
              <label className="admin-field">
                Никнейм
                <input name="nickname" defaultValue={session.nickname ?? ""} maxLength={40} required />
              </label>
              <button>Сохранить</button>
            </form>
          )}
          {organizer && <Link href="/admin/backstage">Управление командой</Link>}
          <form action={organizer ? logoutAction : logout}>
            <button>Выйти</button>
          </form>
        </Profile>
      }
    >
      {activeSection !== "overview" && activeSection !== "chat" && !(activeSection === "concert" && organizer) && (
        <AdminPageHeading eyebrow="Пекин 2027" title={names[activeSection]} />
      )}
      {activeSection === "overview" && (
        <TeamHome
          plan={plan}
          acts={accessibleActs.filter((a) => !a.archived && !a.deletedAt)}
          rooms={myRooms.length}
          vote={voteLabel}
          preparation={preparation}
          organizer={organizer}
          announcement={typeof announcement?.value === "string" ? announcement.value : ""}
        />
      )}
      {activeSection === "readiness" && (
        <ConcertReadiness data={preparation} editable={session.number === 0} configure={session.number === 0} />
      )}
      {activeSection === "music" && (
        <Music
          admin={session.number === 0}
          acts={[
            ...accessibleActs.filter((a) => !a.archived && !a.deletedAt),
            ...rows.filter((a) => a.id === LIBRARY_ID),
          ]}
        />
      )}
      {activeSection === "concert" &&
        (session.number === 0 ? (
          <ShowWorkspace initialPlan={plan} backstageActs={active} edit />
        ) : (
          <ConcertOverview
            plan={plan}
            acts={active.map(({ id, title, showPerformanceId }) => ({ id, title, showPerformanceId }))}
          />
        ))}
      {activeSection === "acts" && error && (
        <p role="alert">
          {error === "last"
            ? "В программе должен остаться хотя бы один номер."
            : error === "link"
              ? "Эта позиция уже занята. Обновите список."
              : error === "fields"
                ? "Проверьте страну и название. В программе имя и песня вместе должны занимать до 120 символов."
                : "Нет доступа к изменению."}
        </p>
      )}
      {activeSection === "acts" && (
        <nav className="bs-actions">
          {session.number === 0 && <Link href="/backstage?section=concert">Порядок и артисты</Link>}
          <Link href="/backstage?section=music">Музыка</Link>
        </nav>
      )}
      {(activeSection === "acts" || activeSection === "archive") && (
        <ActForms
          organizer={session.number === 0}
          artists={plan.artists}
          selected={act}
          acts={accessibleActs}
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
              organizer={session.number === 0}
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
      {activeSection === "rooms" && (
        <>
          {organizer && (
            <nav className="bs-actions">
              <Link href="/admin/backstage?tab=rooms">Настроить комнаты</Link>
            </nav>
          )}
          {!selectedRoom && (
            <div className="backstage-stat-grid">
              {myRooms.map((a) => (
                <Link
                  className="admin-panel-card backstage-room-link"
                  key={a.id}
                  href={`/backstage?section=rooms&room=${a.id}`}
                >
                  <strong>{rooms[a.id].name}</strong>
                  <span>
                    {a.title} · {a.song}
                  </span>
                </Link>
              ))}
            </div>
          )}
          {!myRooms.length && <p className="work-empty">Комнаты пока не назначены.</p>}
          {selectedRoom && (
            <Link className="desk-more" href="/backstage?section=rooms">
              ← Все комнаты
            </Link>
          )}
          {selectedRoom &&
            (() => {
              const a = selectedRoom;
              const cue = summary.schedule.find(
                (c) => c.kind === "performance" && c.performance?.id === a.showPerformanceId,
              );
              return (
                <>
                  <section className="admin-panel-card">
                    <h2>{rooms[a.id].name}</h2>
                    <p>
                      {a.title} · {a.song}
                    </p>
                    <p>
                      {cue
                        ? `${clockLabel(cue.start)} – ${clockLabel(cue.end)} · ${durationLabel(cue.duration)}`
                        : "Время номера ещё не назначено."}
                    </p>
                    <p>{a.description}</p>
                    <h3>Команда комнаты</h3>
                    <ul>
                      {roomMembers.map((m) => (
                        <li key={m.number}>
                          {m.nickname || `Слот ${m.number}`}{" "}
                          {String(roomRoles.find((r) => r.key === roleKey(m.number))?.value ?? "")}
                        </li>
                      ))}
                    </ul>
                    <div className="backstage-slider-grid">
                      <ProgressSlider id={a.id} field="music" label="Музыка" initial={a.music} disabled={false} />
                      <ProgressSlider
                        id={a.id}
                        field="costume"
                        label="Костюмы"
                        initial={a.costume}
                        disabled={false}
                      />
                    </div>
                  </section>
                  <RoomChat key={a.id} id={a.id} admin={session.number === 0} />
                  <section className="admin-panel-card">
                    <Materials actId={a.id} items={a.materials} archived={false} grouped />
                  </section>
                  <section className="admin-panel-card">
                    <h2>Порядок концерта</h2>
                    <div className="backstage-table-scroll">
                      <table className="backstage-data-table">
                        <thead>
                          <tr>
                            <th>Время</th>
                            <th>Номер</th>
                            <th>Длительность</th>
                          </tr>
                        </thead>
                        <tbody>
                          {summary.schedule.map((c) => (
                            <tr key={c.id} className={cue?.id === c.id ? "room-current-cue" : ""}>
                              <td>{clockLabel(c.start)}</td>
                              <td>{c.title}</td>
                              <td>{durationLabel(c.duration)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </>
              );
            })()}
        </>
      )}
      {activeSection === "chat" && <TeamChat admin={organizer} />}
    </Workspace>
  );
}
