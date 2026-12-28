import Music from "./Music";
import ShowWorkspace from "@/app/admin/show/ShowWorkspace";
import "@/app/admin/show/show.css";
import LinkArrow from "@/components/LinkArrow";
import Link from "next/link";
import { backstageSession } from "@/lib/backstage";
import { prisma } from "@/lib/prisma";
import {
  LIBRARY_ID, inShowOrder, initialShowPlan,
  SHOW_PLAN_KEY,
  showPlanSchema,
  clockLabel, durationLabel,
  getShowSummary,
} from "@/lib/show-plan";
import { activeVoting } from "@/lib/live";
import { AdminPageHeading } from "@/components/admin/AdminShell";
import { login, logout, nickname } from "./actions";
import {roleKey,getRole,getRooms} from "@/lib/rooms";
import RoomChat from "./RoomChat";
import Materials from "./Materials";
import ProgressSlider from "./ProgressSlider";
import TeamChat from "./TeamChat";
import ActForms from "./ActForms";
import { getConcertReadiness, readiness, categories } from "@/lib/concert-readiness";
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
const navigation = [
  [
    "overview",
    "Обзор",
    "M3 3h7v7H3z M14 3h7v7h-7z M14 14h7v7h-7z M3 14h7v7H3z",
  ],
  ["readiness", "Готовность концерта", "M4 19V9h3v10 M10 19V5h3v14 M16 19V2h3v17"],
  ["acts", "Концертные номера", "M4 5h16v14H4z M8 9h8 M8 13h5 M8 16h8"],
  ["music","Музыка","M9 18V5l12-2v13 M9 18a3 3 0 1 1-3-3h3 M21 16a3 3 0 1 1-3-3h3"],
  ["concert", "Постановка концерта", "M4 5h16v16H4z M8 3v4 M16 3v4 M4 10h16"],
  ["voting", "Голосование", "M5 19V9h3v10 M10 19V5h3v14 M15 19v-7h4v7"],
  ["rooms", "Мои комнаты", "M3 4h18v16H3z M9 4v16 M9 12h12"],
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
  searchParams: Promise<{ error?: string; section?: string; saved?: string; room?:string; act?:string }>;
}) {
  const session = await backstageSession();
  const { error, section, saved, room, act } = await searchParams;
  if (!session)
    return (
      <main className="backstage-login">
        <section className="backstage-signin">
          <img src="/images/flyvision-header-logo.png" alt="Flyvision" />
          <h1>Backstage</h1>
          <p>Flyvision в Пекине · 2027</p>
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
  const [rows, announcement, setting, voting, rooms, role] = await Promise.all([
    prisma.backstageAct.findMany({
      include: { materials: { select: { id: true, name: true, bytes: true, mediaType:true },orderBy:{name:"asc"} } },
      orderBy: { title: "asc" },
    }),
    prisma.siteSetting.findUnique({ where: { key: "backstage.announcement" } }),
    prisma.siteSetting.findUnique({ where: { key: SHOW_PLAN_KEY } }),
    activeVoting(),getRooms(),getRole(session.number),
  ]);
  const plan = showPlanSchema.parse(setting?.value ?? initialShowPlan());
  const summary = getShowSummary(plan);
  const acts=inShowOrder(rows.filter(a=>a.id!==LIBRARY_ID),plan);
  const active = acts.filter((a) => !a.archived && !a.deletedAt);
  const preparation = await getConcertReadiness();
  const total = preparation.total;
  const accessibleActs=acts.filter(a=>session.number===0||!rooms[a.id]||(rooms[a.id].enabled&&rooms[a.id].members.includes(session.number)));
  const myRooms=active.filter(a=>rooms[a.id]?.enabled&&(session.number===0||rooms[a.id].members.includes(session.number)));
  const selectedRoom=myRooms.find(a=>a.id===room)??null;
  const roomMembers=selectedRoom?await prisma.backstageSlot.findMany({where:{number:{in:rooms[selectedRoom.id].members}},select:{number:true,nickname:true}}):[];
  const roomRoles=roomMembers.length?await prisma.siteSetting.findMany({where:{key:{in:roomMembers.map(m=>roleKey(m.number))}}}):[];
  const canVote = session.number === 0 || session.canManageVoting;
  const names = {
    overview: "Обзор Backstage",
    acts: "Концертные номера",
    readiness: "Готовность концерта",
    concert: "Постановка концерта",
    music: "Музыка концерта",
    voting: "Управление голосованием",
    rooms: "Мои комнаты",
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
        <details className="bs-menu" key={activeSection}>
          <summary>Меню · {names[activeSection]}</summary>
        </details>
        <nav className="admin-nav" aria-label="Разделы Backstage">
          {navigation.filter(([id])=>id!=="rooms"||myRooms.length>0||session.number===0).map(([id, label, icon]) => (
            <Link
              aria-current={id===activeSection?"page":undefined} className={id === activeSection ? "active" : ""}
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
              <LinkArrow/> Админка
            </Link>
          ) : (
            <form action={logout}>
              <button className="admin-logout">⇥ Выйти</button>
            </form>
          )}
          <Link className="admin-view-site" href="/">
            <LinkArrow/> Открыть сайт
          </Link>
        </div>
      </aside>
      <div className="admin-main">
        <header className="admin-topbar">
          <span>Рабочее пространство команды</span>
          <details className="backstage-profile">
            <summary className="admin-account">
              <i />
              {session.nickname ?? "Команда"}{role&&<small> · {role}</small>}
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
          <AdminPageHeading eyebrow="Flyvision в Пекине · 2027" title={names[activeSection]} />
          {activeSection === "overview" && (
            <>
              <nav className="bs-actions" aria-label="Быстрые действия">
                {myRooms.length>0 && <Link href="/backstage?section=rooms">Мои комнаты · {myRooms.length}</Link>}
                <Link href="/backstage?section=readiness">Готовность концерта</Link>
                <Link href="/backstage?section=acts">Подготовка номеров</Link>
                <Link href="/backstage?section=concert">План концерта</Link>
                <Link href="/backstage?section=music">Музыка</Link>
                <Link href="/backstage?section=chat">Чат команды</Link>
              </nav>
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
                      <progress aria-label="Общая готовность" value={total} max={100} />
                    )}
                  </div>
                ))}
              </div>
              <ConcertReadiness data={preparation} configure={session.number === 0} />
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
                  {active.length>0 && <p className="bs-summary">Готово {active.filter(a=>categories.every(([k])=>a[k]===100)).length} из {active.length} · Сначала номера с меньшим прогрессом</p>}
                  {[...active].sort((a,b)=>readiness(a)-readiness(b)).map(a=>{
                    const score=readiness(a);
                    const next=[...categories].sort(([x],[y])=>a[x]-a[y])[0];
                    const allowed=accessibleActs.some(item=>item.id===a.id);
                    const row=<>
                      <strong>{a.title}</strong><b>{score}%</b>
                      <progress aria-label={a.title} value={score} max={100}/>
                      <small>{a[next[0]]===100?"Номер готов":next[1]+" · "+a[next[0]]+"%"}</small>
                      {allowed && <span>Открыть →</span>}
                    </>;
                    return allowed ? <Link key={a.id} className="bs-readiness" href={`/backstage?section=acts&act=${a.id}#act-${a.id}`}>{row}</Link>
                      : <div key={a.id} className="bs-readiness">{row}</div>;
                  })}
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
          {activeSection === "readiness" && <ConcertReadiness data={preparation} editable={session.number === 0} configure={session.number === 0}/> }
          {activeSection === "music" && <Music admin={session.number===0} acts={[
            ...accessibleActs.filter(a=>!a.archived&&!a.deletedAt),
            ...rows.filter(a=>a.id===LIBRARY_ID)
          ]}/>}
          {activeSection === "concert" && (session.number===0?
            <ShowWorkspace initialPlan={plan} backstageActs={active} edit/>:
            <ConcertOverview plan={plan} acts={active.map(({id,title,showPerformanceId})=>({id,title,showPerformanceId}))}/>)}
          {activeSection === "acts" && error && <p role="alert">{error==="last"?"В программе должен остаться хотя бы один номер.":error==="link"?"Эта позиция уже занята. Обновите список.":error==="fields"?"Проверьте страну и название. В программе имя и песня вместе должны занимать до 120 символов.":"Нет доступа к изменению."}</p>}
          {activeSection === "acts" && <nav className="bs-actions">
            {session.number===0&&<Link href="/backstage?section=concert">Порядок номеров и артисты →</Link>}
            <Link href="/backstage?section=music">Музыка концерта →</Link>
          </nav>}
          {(activeSection === "acts" || activeSection === "archive") && (
            <ActForms
              organizer={session.number===0}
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
          {activeSection === "rooms" && <>
            <div className="backstage-stat-grid">{myRooms.map(a=><Link className="admin-panel-card backstage-room-link" key={a.id} href={`/backstage?section=rooms&room=${a.id}`}><strong>{rooms[a.id].name}</strong><span>{a.title} · {a.song}</span></Link>)}</div>
            {!myRooms.length&&<p>Комнаты пока не назначены.</p>}
            {selectedRoom&&(()=>{const a=selectedRoom;const cue=summary.schedule.find(c=>c.kind==="performance"&&c.performance?.id===a.showPerformanceId);return <><section className="admin-panel-card"><h2>{rooms[a.id].name}</h2><p>{a.title} · {a.song}</p><p>{cue?`${clockLabel(cue.start)} – ${clockLabel(cue.end)} · ${durationLabel(cue.duration)}`:"Время номера ещё не назначено."}</p><p>{a.description}</p><h3>Команда комнаты</h3><ul>{roomMembers.map(m=><li key={m.number}>{m.nickname||`Слот ${m.number}`} {String(roomRoles.find(r=>r.key===roleKey(m.number))?.value??"")}</li>)}</ul><div className="backstage-slider-grid"><ProgressSlider id={a.id} field="music" label="Музыка" initial={a.music} disabled={false}/><ProgressSlider id={a.id} field="costume" label="Костюмы" initial={a.costume} disabled={false}/></div></section><RoomChat key={a.id} id={a.id} admin={session.number===0}/><section className="admin-panel-card"><Materials actId={a.id} items={a.materials} archived={false} grouped/></section><section className="admin-panel-card"><h2>Порядок концерта</h2><div className="backstage-table-scroll"><table className="backstage-data-table"><thead><tr><th>Время</th><th>Номер</th><th>Длительность</th></tr></thead><tbody>{summary.schedule.map(c=><tr key={c.id} className={cue?.id===c.id?"room-current-cue":""}><td>{clockLabel(c.start)}</td><td>{c.title}</td><td>{durationLabel(c.duration)}</td></tr>)}</tbody></table></div></section></>;})()}
          </>}
          {activeSection === "chat" && <TeamChat />}
          {activeSection!=="overview" && <Link className="bs-mobile-back" href={activeSection==="rooms"&&selectedRoom?"/backstage?section=rooms":activeSection==="acts"&&act?"/backstage?section=acts":"/backstage?section=overview"}>← Назад</Link>}
        </main>
      </div>
    </div>
  );
}
