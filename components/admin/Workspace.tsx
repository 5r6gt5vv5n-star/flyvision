"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ArrowRight,
  Archive,
  CalendarBlank,
  CaretDown,
  CaretRight,
  ChartBar,
  ChatsCircle,
  ClockCounterClockwise,
  DoorOpen,
  Eye,
  GearSix,
  GlobeHemisphereEast,
  House,
  ImageSquare,
  Images,
  List,
  MagnifyingGlass,
  MicrophoneStage,
  MusicNotes,
  Newspaper,
  PaintBrush,
  PresentationChart,
  SignOut,
  SlidersHorizontal,
  Snowflake,
  SquaresFour,
  TextT,
  Trash,
  Tray,
  UsersThree,
  UserCircle,
  VideoCamera,
  X,
  type Icon,
} from "@phosphor-icons/react";
import "./workspace.css";

type Item = { id: string; label: string; href: string; icon: Icon; keywords?: string };
type Group = { title: string; items: Item[] };
const admin = (id: string, label: string, icon: Icon, keywords = "", href = "/admin/" + id): Item => ({
  id,
  label,
  icon,
  keywords,
  href,
});
const stage = (id: string, label: string, icon: Icon, keywords = ""): Item => ({
  id,
  label,
  icon,
  keywords,
  href: "/backstage?section=" + id,
});
const adminGroups: Group[] = [
  {
    title: "Концерт",
    items: [
      admin(
        "show",
        "Программа и артисты",
        MicrophoneStage,
        "постановка порядок номера участники время сцены режиссура расписание",
        "/admin/show?edit=1",
      ),
      admin("people", "Участники и гости", UsersThree, "карточки страны конкурсанты", "/admin/participants"),
      admin("backstage", "Команда и комнаты", DoorOpen, "роли пароли доступ объявление чат backstage"),
      admin("readiness", "Готовность", ChartBar, "подготовка прогресс направления"),
      admin("events", "Выпуски", CalendarBlank, "даты концерты города"),
      admin("live", "Дизайн голосования", PaintBrush, "оформление цвета экран"),
    ],
  },
  {
    title: "Сайт",
    items: [
      admin("site", "Редактор сайта", SlidersHorizontal, "оформление цвета стиль шрифты фото фон"),
      admin("content", "Главная страница", House, "обложка черновик"),
      admin("pages/text", "Тексты", TextT, "перевод надписи описания"),
      admin("pages", "Видимость страниц", Eye, "закрыть скрыть показать"),
      admin("maps", "Карты и глобус", GlobeHemisphereEast, "страны участники точки"),
      admin("news", "Новости", Newspaper, "статьи публикация"),
      admin("media", "Медиатека", Images, "альбомы видео фото"),
      admin("materials", "Недостающие фото", ImageSquare, "изображения карточки"),
    ],
  },
  {
    title: "Управление",
    items: [
      admin("inbox", "Обращения", Tray, "сообщения посетителей"),
      admin("activity", "История изменений", ClockCounterClockwise, "действия журнал"),
      admin("trash", "Корзина", Trash, "удаленное восстановить"),
      admin("settings", "Настройки", GearSix, "пароль копия техработы доступ"),
    ],
  },
];
const stageGroups: Group[] = [
  {
    title: "Концерт",
    items: [
      stage("acts", "Номера", MicrophoneStage, "репетиции треки песни роли костюмы материалы"),
      stage("concert", "Программа и артисты", CalendarBlank, "постановка порядок расписание сцены"),
      stage("music", "Музыка", MusicNotes, "аудио файлы треки песни"),
      stage("readiness", "Готовность", ChartBar, "подготовка прогресс"),
      stage("voting", "Голосование", PresentationChart, "запуск голоса баллы результаты публикация"),
    ],
  },
  {
    title: "Команда",
    items: [
      stage("rooms", "Мои комнаты", DoorOpen, "роли"),
      stage("chat", "Чат команды", ChatsCircle, "сообщения"),
      stage("archive", "Архив и корзина", Archive, "удаленные номера восстановить"),
    ],
  },
];
const extras = [
  admin(
    "winter",
    "Новогоднее оформление",
    Snowflake,
    "зима гирлянды снег огоньки новый год",
    "/admin/settings#design",
  ),
  admin("maintenance", "Технические работы", GearSix, "закрыть открыть сайт", "/admin/settings#maintenance"),
  admin("rooms", "Настроить комнаты", DoorOpen, "состав доступ", "/admin/backstage?tab=rooms"),
  admin("notice", "Объявление для команды", ChatsCircle, "новости", "/admin/backstage?tab=announcement"),
  admin("video", "Добавить видео", VideoCamera, "ролик медиатека", "/admin/media#video"),
];
const normalize = (text: string) => text.trim().toLowerCase().replaceAll("ё", "е");

export default function Workspace({
  active,
  backstage = false,
  organizer = true,
  rooms = true,
  account,
  logout,
  children,
}: {
  active: string;
  backstage?: boolean;
  organizer?: boolean;
  rooms?: boolean;
  account: ReactNode;
  logout?: () => Promise<void>;
  children: ReactNode;
}) {
  const drawer = useRef<HTMLDialogElement>(null),
    palette = useRef<HTMLDialogElement>(null);
  const [query, search] = useState("");
  const [shortcut, setShortcut] = useState("⌘ K");
  const menu = useRef<HTMLElement>(null);
  const groups = backstage
    ? stageGroups.map((g) => ({ ...g, items: g.items.filter((i) => i.id !== "rooms" || rooms || organizer) }))
    : adminGroups;
  const home: Item = {
    id: "overview",
    label: "Обзор",
    icon: SquaresFour,
    href: backstage ? "/backstage" : "/admin",
  };
  const current = groups.flatMap((g) => g.items).find((i) => i.id === active) ?? home;
  const commands = [
    { title: backstage ? "Backstage" : "Админка", items: [home] },
    ...groups,
    ...(organizer
      ? [
          {
            title: backstage ? "Админка" : "Backstage",
            items: (backstage ? adminGroups : stageGroups).flatMap((g) => g.items),
          },
          { title: "Быстрый доступ", items: extras },
        ]
      : []),
  ];
  const results = commands
    .map((g) => ({
      ...g,
      items: g.items.filter((i) =>
        normalize(query)
          .split(/\s+/)
          .every((word) => normalize([g.title, i.label, i.keywords].join(" ")).includes(word)),
      ),
    }))
    .filter((g) => g.items.length);
  function find() {
    drawer.current?.close();
    search("");
    palette.current?.showModal();
    palette.current?.querySelector("input")?.focus();
    palette.current?.querySelector(".work-matches")?.scrollTo(0, 0);
  }
  useEffect(() => {
    if (!/Mac|iPhone|iPad/.test(navigator.platform)) setShortcut("Ctrl K");
    function hotkey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.code === "KeyK") {
        e.preventDefault();
        if (palette.current?.open) palette.current.close();
        else find();
      }
    }
    document.addEventListener("keydown", hotkey);
    return () => document.removeEventListener("keydown", hotkey);
  }, []);
  useEffect(() => {
    const nav = menu.current;
    const selected = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (nav && selected && selected.getBoundingClientRect().bottom > nav.getBoundingClientRect().bottom)
      nav.scrollTop = selected.getBoundingClientRect().top - nav.getBoundingClientRect().top - 50;
  }, [active]);
  function entry(i: Item) {
    return (
      <Link
        key={i.id}
        prefetch={false}
        aria-current={active === i.id ? "page" : undefined}
        href={i.href}
        onClick={() => drawer.current?.close()}
      >
        <i.icon weight={active === i.id ? "fill" : "regular"} />
        {i.label}
      </Link>
    );
  }
  function navigation(mobile: boolean) {
    return (
      <>
        <div className="work-brand">
          <Link href={home.href}>
            <img src="/images/heart-logo.png" alt="" />
            Flyvision
          </Link>
          {mobile && (
            <button aria-label="Закрыть меню" onClick={() => drawer.current?.close()}>
              <X />
            </button>
          )}
        </div>
        {organizer ? (
          <nav className="work-mode" aria-label="Рабочая область">
            <Link
              aria-current={!backstage ? "true" : undefined}
              href="/admin"
              onClick={() => drawer.current?.close()}
            >
              Админка
            </Link>
            <Link
              aria-current={backstage ? "true" : undefined}
              href="/backstage"
              onClick={() => drawer.current?.close()}
            >
              Backstage
            </Link>
          </nav>
        ) : (
          <strong className="work-only">Backstage</strong>
        )}
        <nav ref={mobile ? undefined : menu} className="work-nav" aria-label="Разделы">
          {entry(home)}
          {groups.map((g) => (
            <details open key={g.title}>
              <summary>
                {g.title}
                <CaretDown />
              </summary>
              {g.items.map(entry)}
            </details>
          ))}
        </nav>
        <div className="work-bottom">
          <Link href="/" target="_blank" rel="noopener">
            Открыть сайт <ArrowUpRight />
          </Link>
          {logout && (
            <form action={logout}>
              <button title="Выйти" aria-label="Выйти">
                <SignOut />
              </button>
            </form>
          )}
        </div>
      </>
    );
  }
  return (
    <div
      className={`admin-shell workspace ${backstage ? "backstage-shell" : "panel-shell"}`}
      data-section={active}
    >
      <a className="work-skip" href="#work-main">
        К содержанию
      </a>
      <aside className="work-sidebar">{navigation(false)}</aside>
      <dialog
        ref={drawer}
        className="work-drawer"
        aria-label="Меню"
        onClick={(e) => {
          if (e.target === drawer.current) drawer.current.close();
        }}
      >
        <div className="work-drawer-body">{navigation(true)}</div>
      </dialog>
      <div className="work-area">
        <header className="work-bar">
          <button
            className="work-toggle"
            aria-label="Открыть меню"
            aria-haspopup="dialog"
            onClick={() => {
              drawer.current?.showModal();
              drawer.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest" });
            }}
          >
            <List />
          </button>
          <div className="work-crumb">
            <Link href={home.href}>
              <img src="/images/heart-logo.png" alt="" />
              {backstage ? "Backstage" : "Админка"}
            </Link>
            <CaretRight />
            <span>{current.label}</span>
          </div>
          <button className="work-search" aria-label="Найти раздел" aria-haspopup="dialog" onClick={find}>
            <MagnifyingGlass />
            <span>Найти раздел</span>
            <kbd>{shortcut}</kbd>
          </button>
          <div className="work-user">{account}</div>
        </header>
        <main className={`admin-content${backstage ? " backstage-content" : ""}`} id="work-main">
          {children}
        </main>
      </div>
      <dialog
        ref={palette}
        className="work-palette"
        aria-label="Поиск по разделам"
        onClick={(e) => {
          if (e.target === palette.current) palette.current.close();
        }}
        onKeyDown={(e) => {
          const dlg = palette.current!;
          const items = Array.from(dlg.querySelectorAll<HTMLElement>("input,a"));
          const index = items.indexOf(document.activeElement as HTMLElement);
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            items[(index + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length]?.focus();
          }
          if (e.key === "Enter" && index === 0) {
            e.preventDefault();
            items[1]?.click();
          }
        }}
      >
        <div className="work-find">
          <MagnifyingGlass />
          <input
            type="search"
            aria-label="Поиск раздела"
            value={query}
            onChange={(e) => {
              search(e.target.value);
              palette.current?.querySelector(".work-matches")?.scrollTo(0, 0);
            }}
            placeholder="Номера, музыка, настройки…"
          />
          <button onClick={() => palette.current?.close()} aria-label="Закрыть поиск">
            <X />
          </button>
        </div>
        <div className="work-matches">
          {results.map((g) => (
            <section key={g.title}>
              <strong>{g.title}</strong>
              {g.items.map((i) => (
                <Link prefetch={false} key={i.href} href={i.href} onClick={() => palette.current?.close()}>
                  <i.icon />
                  {i.label}
                  <ArrowRight />
                </Link>
              ))}
            </section>
          ))}
          {!results.length && <p role="status">Такого раздела нет. Попробуйте другое название.</p>}
        </div>
      </dialog>
    </div>
  );
}

export function Profile({ name, role, children }: { name: string; role: string; children?: ReactNode }) {
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    function closeOutside(event: Event) {
      if (menu.current?.open && event.target instanceof Node && !menu.current.contains(event.target))
        menu.current.open = false;
    }
    document.addEventListener("pointerdown", closeOutside, true);
    document.addEventListener("focusin", closeOutside, true);
    return () => {
      document.removeEventListener("pointerdown", closeOutside, true);
      document.removeEventListener("focusin", closeOutside, true);
    };
  }, []);
  return (
    <details
      ref={menu}
      className="work-profile"
      onKeyDown={(e) => {
        if (e.key === "Escape" && menu.current) {
          menu.current.open = false;
          menu.current.querySelector("summary")?.focus();
        }
      }}
    >
      <summary aria-label="Мой профиль">
        <UserCircle weight="duotone" />
        <span>{role}</span>
        <CaretDown />
      </summary>
      <div>
        <strong>{name}</strong>
        {children}
      </div>
    </details>
  );
}
