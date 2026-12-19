import LinkArrow from "@/components/LinkArrow";
import ImageField from "./ImageField";
import Link from "next/link";
import { logoutAction } from "@/app/admin/actions";

const navigation = [
  ["/admin", "Обзор", "overview"],
  ["/admin/show", "Управление концертом", "show"],
  ["/admin/site", "Весь сайт", "site"],
  ["/admin/pages", "Видимость страниц", "pages"],
  ["/admin/content", "Главная и версии", "content"],
  ["/admin/events", "Выпуски", "events"],
  ["/admin/participants", "Участники", "people"],
  ["/admin/news", "Новости", "news"],
  ["/admin/media", "Медиа", "media"],
  ["/admin/materials", "Недостающие материалы", "materials"],
  ["/admin/live", "Дизайн голосования", "live"],
  ["/admin/backstage", "Backstage", "backstage"],
  ["/admin/activity", "История изменений", "activity"],
  ["/admin/trash", "Корзина", "trash"],
  ["/admin/settings", "Безопасность", "settings"],
] as const;

const paths: Record<string, string> = {
  overview: "M3 3h7v7H3z M14 3h7v7h-7z M14 14h7v7h-7z M3 14h7v7H3z",
  show: "M4 5h16v14H4z M8 9h8 M8 13h5 M8 16h8",
  pages: "M3 5h18v14H3z M7 12l3 3 7-7",
  site: "M3 5h18v14H3z M3 9h18 M7 12h6 M7 16h10",
  content: "M4 5h16M4 10h16M4 15h10M4 20h8",
  events: "M4 5h16v16H4z M8 3v4 M16 3v4 M4 10h16",
  people: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M20 8v6 M23 11h-6",
  news: "M4 4h16v16H4z M8 8h8 M8 12h8 M8 16h5",
  media: "m3 7 9-4 9 4-9 4-9-4z M3 12l9 5 9-5 M3 17l9 5 9-5",
  inbox: "M4 4h16v16H4z M4 13h4l2 3h4l2-3h4",
  live: "M8 5l12 7-12 7z",
  backstage: "M3 6h18v12H3z M9 6v12 M15 6v12",
  materials: "M3 4h18v16H3z M7 14l4-4 4 4 M17 6v6 M14 9h6",
  trash: "M3 6h18 M9 6V3h6v3 M6 6l1 15h10l1-15 M10 10v7 M14 10v7",
  activity: "M3 12h4l3-8 4 16 3-8h4",
  settings: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.6 2.8-.2-.1a1.7 1.7 0 0 0-1.8.2l-.2.1h-3.2l-.1-.2a1.7 1.7 0 0 0-1.5-1l-.2-.1-1.6-2.8.1-.2a1.7 1.7 0 0 0-.3-1.7l-.1-.2v-3.2l.2-.1a1.7 1.7 0 0 0 1-1.5l.1-.2 2.8-1.6.2.1a1.7 1.7 0 0 0 1.7-.3l.2-.1h3.2l.1.2a1.7 1.7 0 0 0 1.5 1l.2.1 1.6 2.8-.1.2a1.7 1.7 0 0 0 .3 1.7l.1.2v3.2z",
};

export function AdminShell({
  active,
  email,
  children,
}: {
  active: string;
  email: string;
  children: React.ReactNode;
}) {
  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link href="/admin" className="admin-brand">
          <img className="admin-brand-logo" src="/images/flyvision-header-logo.png" alt="Flyvision" />
          <span><small>Control Center</small></span>
        </Link>
        <nav className="admin-nav" aria-label="Разделы панели">
          {navigation.map(([href, label, icon]) => (
            <Link key={href} href={href} className={active === icon ? "active" : ""}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={paths[icon]} /></svg>
              {label}
            </Link>
          ))}
        </nav>
        <div className="admin-sidebar-bottom">
          <Link href="/backstage" className="admin-view-site"><LinkArrow/> <span>Войти в Backstage</span></Link>
          <Link href="/" className="admin-view-site"><LinkArrow/> <span>Открыть сайт</span></Link>
          <form action={logoutAction}>
            <button type="submit" className="admin-logout">⇥ <span>Выйти</span></button>
          </form>
        </div>
      </aside>
      <div className="admin-main">
        <header className="admin-topbar">
          <span>Администрирование сайта</span>
          <span className="admin-account"><i />{email}</span>
        </header>
        <div className="admin-content">{children}</div>
      </div>
    </div>
  );
}

export function AdminPageHeading({ eyebrow, title, description }: { eyebrow?: string; title: string; description?: string }) {
  return (
    <div className="admin-page-heading">
      {eyebrow && <p className="admin-eyebrow">{eyebrow}</p>}
      <h1>{title}</h1>
      {description && <p>{description}</p>}
    </div>
  );
}

export function AdminNotice({ type = "success", children }: { type?: "success" | "error"; children: React.ReactNode }) {
  return <p className={`admin-notice admin-notice--${type}`} role="status">{children}</p>;
}

export function AdminField({ label, name, defaultValue = "", type = "text", placeholder, required = false }: {
  label: string; name: string; defaultValue?: string | number; type?: string; placeholder?: string; required?: boolean;
}) {
  if(["photoUrl","coverUrl","posterUrl","homeImage","homeLogo","home2026Image","concertImage","heroUrl","logoUrl"].includes(name))return <ImageField name={name} label={label} defaultValue={String(defaultValue)}/>;
  return (
    <label className="admin-field">
      <span>{label}{required && " *"}</span>
      <input name={name} type={type} defaultValue={defaultValue} placeholder={placeholder} required={required} />
    </label>
  );
}
