import Link from "next/link";
import { getLocale } from "@/lib/locale";

export default async function NotFound(){
  const en=(await getLocale())==="en";
  return <main className="finder"><div className="finder-inner">
    <h1>{en?"404 · Page not found":"404 · Страница не найдена"}</h1>
    <nav className="contact-actions">
      <Link className="fv-button" href="/">{en?"Home":"На главную"}</Link>
      <Link className="fv-button" href="/search">{en?"Search Flyvision":"Поиск по Flyvision"}</Link>
    </nav>
  </div></main>;
}
