import {localizePublicMetadata} from "@/lib/public-metadata";

import {publicText} from "@/lib/public-language";
import {getLocale} from "@/lib/locale";

import { SiteText, SiteValue } from "@/components/VisualContent";
import Link from "next/link";
import { getPublishedNews, getPublishedParticipants, localized } from "@/lib/site-content";

export async function generateMetadata() {
  return localizePublicMetadata({ title: "Поиск", robots: { index: false, follow: true } }, await getLocale());
}
const pages = [
  { href: "/editions", title: "Все выпуски Flyvision", kind: "Выпуски" },
  { href: "/flyvision-2026", title: "Flyvision 2026 — первый концерт, Ульяновск", kind: "Выпуск" },
  { href: "/china-2027", title: "Flyvision China — Пекин 2027", kind: "Выпуск" },
  { href: "/news/beijing", title: "Следующий выпуск — Пекин", kind: "Новости" },
  { href: "/about", title: "История Flyvision", kind: "О проекте" },
  { href: "/flyvision-2026/groups", title: "Отряды, команды, города и музыкальные номера 2026", kind: "Участники" },
  { href: "/flyvision-2026/map", title: "Карта первого концерта", kind: "Архив" },
  { href: "/flyvision-2026/guests", title: "Гости и музыкальные номера 2026", kind: "Медиа" },
  { href: "/news", title: "Новости Flyvision", kind: "Раздел" },
  { href: "/participants", title: "Команды и участники", kind: "Раздел" },
  { href: "/media", title: "Фото, видео и медиа Flyvision", kind: "Раздел" },
  { href: "/calendar", title: "Календарь и события", kind: "Раздел" },
  { href: "/vote", title: "Голосование и видео", kind: "Раздел" },
  { href: "/contact", title: "Контакты Flyvision", kind: "Раздел" },
];

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const uiLocale=await getLocale();

  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim().slice(0, 100) : "";
  const words = query.toLocaleLowerCase("ru").split(/\s+/).filter(Boolean);
  const [news, participants, chinaParticipants] = query ? await Promise.all([getPublishedNews(), getPublishedParticipants(), getPublishedParticipants("china-2027")]) : [[], [], []];
  const entries = [...pages, ...news.map(item => ({ href: `/news/${encodeURIComponent(item.slug)}`, title: localized(item.titleI18n,uiLocale), kind: "Новости" })), ...[...participants, ...chinaParticipants].map(item => ({ href: "/participants", title: `${item.name} · ${item.song}`, kind: "Участник" }))];
  const results = query ? entries.filter(item => words.every(word => `${item.title} ${item.kind} ${publicText(item.title,"en")} ${publicText(item.kind,"en")}`.toLocaleLowerCase(uiLocale).includes(word))) : [];
  return <main className="signature-page signature-container">
    <h1 className="signature-page-title"><SiteText contentId="visual:text:app_search_page:czr7rn" fallback={"Поиск по Flyvision"}/></h1>
    <form className="signature-search-form" action="/search" method="get">
      <label htmlFor="search-query"><SiteText contentId="visual:text:app_search_page:r8veht" fallback={"Что вы ищете?"}/></label>
      <div><input id="search-query" name="q" type="search" defaultValue={query} maxLength={100} placeholder={publicText("Выпуски, участники, новости",uiLocale)} required/><button type="submit"><SiteText contentId="visual:text:app_search_page:a8u9f" fallback={"Найти"}/></button></div>
    </form>
    {query && <section className="signature-search-results" aria-live="polite">
      <h2>{results.length ? `${publicText("Результаты",uiLocale)} (${results.length})` : publicText("Ничего не найдено",uiLocale)}</h2>
      {results.map((entry, index) => <Link key={`${entry.href}-${index}`} href={entry.href}><span>{publicText(entry.kind,uiLocale)}</span><strong><SiteValue scope="app_search_page" value={entry.title}/></strong></Link>)}
      {!results.length && <p><SiteText contentId="visual:text:app_search_page:1xj3uzz" fallback={"Попробуйте изменить запрос."}/></p>}
    </section>}
  </main>;
}
