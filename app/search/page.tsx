import { newsHref } from "@/lib/news-href";
import { groups } from "@/lib/archive-groups";
import { archiveTeamHref } from "@/lib/archive-teams";
import Search from "./Search";
import {localizePublicMetadata} from "@/lib/public-metadata";
import {getLocale} from "@/lib/locale";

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
  const [news, participants, chinaParticipants, chinaGuests, settings] = await Promise.all([
    getPublishedNews(), getPublishedParticipants(), getPublishedParticipants("china-2027"),
    getPublishedParticipants("china-2027", "guest"),
    process.env.DATABASE_URL ? prisma.siteSetting.findMany({
      where:{key:{startsWith:"site.page.visible:"}},select:{key:true,value:true}
    }).catch(()=>[]) : [],
  ]);
  const hidden = new Set(settings.filter(item=>item.value===false).map(item=>item.key));
  const entries = [
    ...pages,
    ...groups.map(g=>({href:archiveTeamHref(g.num),title:g.city,kind:"Участники",tags:g.country+" 2026 отряд команда team "+g.num})),
    ...news.map(item=>({href:newsHref(item), title:localized(item.titleI18n,uiLocale), kind:"Новости"})),
    ...participants.map(item=>({href:participantHref("flyvision-2026",item.id), title:item.name+" · "+item.song, kind:"Участник", tags:"2026"})),
    ...[...chinaParticipants,...chinaGuests].map(item=>({href:participantHref("china-2027",item.id), title:item.name+" · "+item.song, code:item.countryCode, kind:chinaGuests.includes(item)?"Гость концерта":"Участник",tags:"2027 Пекин Beijing"}))
  ].filter(item=>!hidden.has(visibilityKey(item.href.split(/[?#]/)[0])));
  return <Search initial={query} key={query} entries={Array.from(new Map(entries.map(e=>[e.href,e])).values())}/>;
}
