import Link from "next/link";
import {
  ArrowRight,
  CaretRight,
  CalendarBlank,
  Clock,
  MicrophoneStage,
  UsersThree,
  MusicNotes,
  ChartBar,
  ChatsCircle,
  GlobeHemisphereEast,
  DoorOpen,
  Eye,
  ImageSquare,
  House,
  Tray,
  Snowflake,
  TextT,
  Newspaper,
  SlidersHorizontal,
  PresentationChart,
  GearSix,
  Megaphone,
  ArrowUpRight,
} from "@phosphor-icons/react/ssr";
import { clockLabel, getShowSummary, type ShowPlan } from "@/lib/show-plan";
import { readiness, type ConcertReadiness } from "@/lib/concert-readiness";
import CountryFlag from "../CountryFlag";

const icons = {
  program: CalendarBlank,
  acts: MicrophoneStage,
  team: UsersThree,
  music: MusicNotes,
  progress: ChartBar,
  chat: ChatsCircle,
  map: GlobeHemisphereEast,
  room: DoorOpen,
  visible: Eye,
  photo: ImageSquare,
  home: House,
  inbox: Tray,
  winter: Snowflake,
  text: TextT,
  news: Newspaper,
  site: SlidersHorizontal,
  vote: PresentationChart,
  settings: GearSix,
};
type Task = [keyof typeof icons, string, string, string?];
export function Tasks({ title, items }: { title: string; items: Task[] }) {
  return (
    <section className="desk-card">
      <h2>{title}</h2>
      {items.map(([id, text, url, value]) => {
        const Icon = icons[id];
        return (
          <Link key={url} className="desk-task" href={url} prefetch={false}>
            <Icon />
            <span>{text}</span>
            {value && <small>{value}</small>}
            <CaretRight />
          </Link>
        );
      })}
    </section>
  );
}

export function ProgramBanner({ plan, backstage = false }: { plan: ShowPlan; backstage?: boolean }) {
  const { start, end } = getShowSummary(plan);
  return (
    <section className="desk-banner">
      <div className="desk-kicker">
        <span /> Flyvision China
      </div>
      <h2>Пекин 2027</h2>
      <div className="desk-time">
        <Clock /> {clockLabel(start)} – {clockLabel(end)} <i /> Номеров · {plan.performances.length}
      </div>
      <div className="desk-links">
        <Link href={backstage ? "/backstage?section=concert" : "/admin/show?edit=1"}>
          Программа <ArrowRight />
        </Link>
        <Link href={backstage ? "/backstage?section=acts" : "/admin/participants"}>
          {backstage ? "К номерам" : "Участники и гости"}
        </Link>
      </div>
    </section>
  );
}
export function ProgressCard({ data }: { data: ConcertReadiness }) {
  const entries = [
    { key: "acts", ru: "Концертные номера", color: "#bcabff", value: data.numbers },
    ...data.items,
  ];
  return (
    <section className="desk-card desk-prep">
      <div className="desk-row">
        <h2>Готовность концерта</h2>
        <strong>{data.total}%</strong>
      </div>
      <progress value={data.total} max={100} aria-label="Общая готовность" />
      {entries.map((item) => (
        <div className="desk-progress" key={item.key}>
          <i style={{ background: item.color }} />
          <span>{item.ru}</span>
          <b>{item.value}%</b>
        </div>
      ))}
      <Link href="/backstage?section=readiness" className="desk-more">
        Открыть подготовку <ArrowRight />
      </Link>
    </section>
  );
}

type Act = {
  id: string;
  title: string;
  countryCode: string | null;
  song: string;
  showPerformanceId: string | null;
  music: number;
  dance: number;
  costume: number;
  character: number;
};
export function TeamHome({
  plan,
  acts,
  preparation,
  announcement,
  rooms,
  vote,
  organizer,
}: {
  plan: ShowPlan;
  acts: Act[];
  preparation: ConcertReadiness;
  announcement: string;
  rooms: number;
  vote: string;
  organizer: boolean;
}) {
  const actions: Task[] = [
    ["music", "Музыка концерта", "/backstage?section=music"],
    ["chat", "Чат команды", "/backstage?section=chat"],
    ["vote", "Голосование", "/backstage?section=voting", vote],
  ];
  if (rooms > 0 || organizer) actions.unshift(["room", "Мои комнаты", "/backstage?section=rooms", String(rooms)]);
  return (
    <div className="desk">
      <div className="desk-row">
        <h1>Backstage</h1>
        <Link className="desk-more" href="/backstage?section=chat">
          <ChatsCircle /> Чат команды
        </Link>
      </div>
      {announcement && (
        <div className="desk-message">
          <Megaphone />
          <p>{announcement}</p>
        </div>
      )}
      <ProgramBanner plan={plan} backstage />
      <nav className="desk-shortcuts desk-mobile-tools" aria-label="Быстрые действия">
        <Link href="/backstage?section=readiness">
          <ChartBar />
          Готово {preparation.total}%
        </Link>
        <Link href="/backstage?section=music">
          <MusicNotes />
          Музыка
        </Link>
        {rooms > 0 && (
          <Link href="/backstage?section=rooms">
            <DoorOpen />
            Комнаты
          </Link>
        )}
        <Link href="/backstage?section=voting">
          <PresentationChart />
          Голосование
        </Link>
      </nav>
      <div className="desk-cols">
        <div className="desk-stack">
          <section className="desk-card">
            <div className="desk-row">
              <h2>Подготовка номеров</h2>
              <Link href="/backstage?section=acts" className="desk-more">
                Все <ArrowRight />
              </Link>
            </div>
            {acts.length === 0 && <p>Пока нет доступных номеров.</p>}
            {acts.map((a) => {
              const i = plan.performances.findIndex((p) => p.id === a.showPerformanceId);
              const value = readiness(a);
              return (
                <Link
                  key={a.id}
                  href={`/backstage?section=acts&act=${a.id}#act-${a.id}`}
                  className="desk-act"
                  prefetch={false}
                >
                  <span>{i < 0 ? "—" : String(i + 1).padStart(2, "0")}</span>
                  {a.countryCode ? <CountryFlag code={a.countryCode} /> : <MicrophoneStage />}
                  <div>
                    <strong>{a.title}</strong>
                    <small>{a.song}</small>
                  </div>
                  <progress aria-label={a.title} value={value} max={100} />
                  <b>{value}%</b>
                  <CaretRight />
                </Link>
              );
            })}
          </section>
        </div>
        <div className="desk-stack">
          <Tasks title="Работа команды" items={actions} />
          <ProgressCard data={preparation} />
          {organizer && (
            <Link className="desk-more" href="/admin/backstage?tab=announcement">
              {announcement ? "Изменить объявление" : "Добавить объявление"} <ArrowUpRight />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
