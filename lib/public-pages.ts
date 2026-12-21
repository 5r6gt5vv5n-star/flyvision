import {beijingSections} from "./beijing-sections";
export const publicPages = [
  ...beijingSections.map(item=>[item.path,"Пекин 2027 — "+item.ru] as const),
  ["/", "Главная"], ["/about", "О нас"], ["/calendar", "Общий календарь"],
  ["/contact", "Контакты"], ["/editions", "Все выпуски"], ["/history-concerts", "История концертов"],
  ["/journey", "Путешествие Flyvision"], ["/media", "Медиа"], ["/news", "Новости"],
  ["/news/beijing", "Новость о Пекине"], ["/privacy", "Конфиденциальность"],
  ["/search", "Поиск"], ["/terms", "Правила"], ["/tickets", "Билеты"], ["/venue", "Место проведения"], ["/vote", "Голосование"],
  ["/china-2027", "China 2027 — Главная"], ["/china-2027/about", "China 2027 — О выпуске"], ["/china-2027/calendar", "China 2027 — Календарь"],
  ["/china-2027/participants", "China 2027 — Участники"], ["/china-2027/guests", "China 2027 — Гости"], ["/china-2027/news", "China 2027 — Новости"],
  ["/flyvision-2026", "2026 — Главная"], ["/flyvision-2026/about", "2026 — О выпуске"], ["/flyvision-2026/groups", "2026 — Отряды"], ["/flyvision-2026/guests", "2026 — Гости"], ["/flyvision-2026/map", "2026 — Глобус"],
  ["/flyvision-2026/akylas-ferto", "2026 — Akylas Ferto"], ["/flyvision-2026/bzikebi", "2026 — Bzikebi"], ["/flyvision-2026/lady-gaga", "2026 — Lady Gaga"],
  ...Array.from({length:9},(_,i)=>[`/flyvision-2026/team/team-${i+1}`, `2026 — Отряд ${i+1}`] as const),
  ["/flyvision-2026/team/venue", "2026 — Площадка"], ...Array.from({length:3},(_,i)=>[`/flyvision-2026/team/guest-${i+1}`, `2026 — Гостевой номер ${i+1}`] as const),
] as const;
export const visibilityKey = (path: string) => `site.page.visible:${path}`;
export function isPublicPagePath(path: string) {
  return publicPages.some(([route]) => route === path) || /^\/(?:news\/[^/]+|china-2027\/news\/[^/]+|editions\/[^/]+(?:\/participants\/[^/]+)?)$/.test(path);
}
