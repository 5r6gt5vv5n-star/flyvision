import { countryName } from "@/lib/countries";
import CountryFlag from "@/components/CountryFlag";
import {localizePublicMetadata} from "@/lib/public-metadata";

import {publicText} from "@/lib/public-language";
import {getLocale} from "@/lib/locale";

import { SiteText, SiteValue } from "@/components/VisualContent";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { visibilityKey } from "@/lib/public-pages";
import { participantHref } from "@/lib/editions";
import { getPublishedNews, getPublishedParticipants, localized } from "@/lib/site-content";

export async function generateMetadata() {
  return localizePublicMetadata({ title: "Поиск", robots: { index: false, follow: true } }, await getLocale());
}
const pages = [
  { href: "/china-2027/participants", title: "Участники Flyvision China 2027", kind: "Раздел" },
  { href: "/china-2027/about", title: "О выпуске Flyvision в Пекине", kind: "Раздел" },
  { href: "/china-2027/calendar", title: "Календарь концерта 2027", kind: "Раздел" },
  { href: "/china-2027/news", title: "Новости выпуска 2027", kind: "Раздел" },
  { href: "/venue", title: "Место проведения и адрес площадки", kind: "Раздел" },
  { href: "/tickets", title: "Билеты · Сувенирный билет", kind: "Раздел" },
  { href: "/history-concerts", title: "История концертов", kind: "Раздел" },
  { href: "/journey", title: "Путешествие Flyvision", kind: "Раздел" },
  { href: "/flyvision-2026/lady-gaga", title: "Lady Gaga — Bad Romance", kind: "Раздел" },
  { href: "/flyvision-2026/bzikebi", title: "Bzikebi — On Replay", kind: "Раздел" },
  { href: "/flyvision-2026/akylas-ferto", title: "Akylas — Ferto", kind: "Раздел" },
  { href: "/privacy", title: "Политика конфиденциальности", kind: "Раздел" },
  { href: "/terms", title: "Условия использования", kind: "Раздел" },
  { href: "/editions", title: "Все выпуски Flyvision", kind: "Выпуски" },
  { href: "/flyvision-2026", title: "Flyvision 2026 — первый концерт, Ульяновск", kind: "Выпуск" },
  { href: "/china-2027", title: "Flyvision China — Пекин 2027", kind: "Выпуск" },
  { href: "/news/beijing", title: "Следующий выпуск — Пекин", kind: "Новости" },
  { href: "/about", title: "История Flyvision", kind: "О проекте" },
  { href: "/flyvision-2026/groups", title: "Отряды, команды, города и музыкальные номера 2026", kind: "Участники" },
  { href: "/flyvision-2026/map", title: "Глобус первого концерта", kind: "Архив" },
  { href: "/china-2027/guests", title: "Гости концерта 2027", kind: "Раздел" },
  { href: "/flyvision-2026/guests", title: "Гости и музыкальные номера 2026", kind: "Медиа" },
  { href: "/news", title: "Новости Flyvision", kind: "Раздел" },
  { href: "/flyvision-2026/about", title: "О выпуске Flyvision 2026", kind: "Раздел" },
  { href: "/media", title: "Фото, видео и медиа Flyvision", kind: "Раздел" },
  { href: "/calendar", title: "Календарь и события", kind: "Раздел" },
  { href: "/vote", title: "Голосование", kind: "Раздел" },
  { href: "/contact", title: "Контакты Flyvision", kind: "Раздел" },
];

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const uiLocale=await getLocale();

  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim().slice(0, 100) : "";
  const words = query.toLocaleLowerCase("ru").split(/\s+/).filter(Boolean);
  const [news, participants, chinaParticipants, chinaGuests] = query ? await Promise.all([getPublishedNews(), getPublishedParticipants(), getPublishedParticipants("china-2027"), getPublishedParticipants("china-2027", "guest")]) : [[], [], [], []];
  const entries: { href: string; title: string; kind: string; code?: string }[] = [...pages, ...news.map(item => ({ href: `/news/${encodeURIComponent(item.slug)}`, title: localized(item.titleI18n,uiLocale), kind: "Новости" })), ...participants.map(item => ({ href: participantHref("flyvision-2026", item.id), title: `${item.name} · ${item.song}`, kind: "Участник" })), ...chinaParticipants.map(item => ({ href: participantHref("china-2027", item.id), code: item.countryCode, title: `${item.name} · ${item.song}`, kind: "Участник" })), ...chinaGuests.map(item => ({ href: participantHref("china-2027", item.id), code: item.countryCode, title: `${item.name} · ${item.song}`, kind: "Гость концерта" }))];
  const hidden = new Set(query && process.env.DATABASE_URL ? (await prisma.siteSetting.findMany({
    where:{key:{startsWith:"site.page.visible:"}},select:{key:true,value:true}
  })).filter(item=>item.value===false).map(item=>item.key) : []);
  const results = query ? entries.filter(item => !hidden.has(visibilityKey(item.href.split("#")[0])) && words.every(word => `${item.title} ${item.kind} ${item.code ? [item.code,countryName(item.code,"ru"),countryName(item.code,"en")].join(" ") : ""} ${publicText(item.title,"en")} ${publicText(item.kind,"en")}`.toLocaleLowerCase(uiLocale).includes(word))) : [];
  return <main className="signature-page signature-container">
    <h1 className="signature-page-title"><SiteText contentId="visual:text:app_search_page:czr7rn" fallback={"Поиск по Flyvision"}/></h1>
    <form className="signature-search-form" action="/search" method="get">
      <label htmlFor="search-query"><SiteText contentId="visual:text:app_search_page:r8veht" fallback={"Что вы ищете?"}/></label>
      <div><input id="search-query" name="q" type="search" defaultValue={query} maxLength={100} placeholder={publicText("Выпуски, участники, новости",uiLocale)} required/><button type="submit"><SiteText contentId="visual:text:app_search_page:a8u9f" fallback={"Найти"}/></button></div>
    </form>
    {query && <section className="signature-search-results" aria-live="polite">
      <h2>{results.length ? `${publicText("Результаты",uiLocale)} (${results.length})` : publicText("Ничего не найдено",uiLocale)}</h2>
      {results.map((entry, index) => <Link key={`${entry.href}-${index}`} href={entry.href}><span>{publicText(entry.kind,uiLocale)}</span><strong>{entry.code && <><CountryFlag code={entry.code}/> {countryName(entry.code,uiLocale)} · </>}<SiteValue scope="app_search_page" value={entry.title}/></strong></Link>)}
      {!results.length && <p><SiteText contentId="visual:text:app_search_page:1xj3uzz" fallback={"Попробуйте изменить запрос."}/></p>}
    </section>}
  </main>;
}
