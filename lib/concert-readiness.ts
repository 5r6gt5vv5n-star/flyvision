import { LIBRARY_ID } from "./show-plan";
import { prisma } from "@/lib/prisma";

export const categories = [
  ["music", "Песня"],
  ["dance", "Танец"],
  ["costume", "Костюм"],
  ["character", "Образ"],
] as const;

type ActReadiness = Record<(typeof categories)[number][0], number>;

function average(values: number[]) {
  if (!values.length) return 0;
  const rounded = Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
  return values.every(value => value === 100) ? 100 : Math.min(99, rounded);
}

export function readiness(act: ActReadiness) {
  return average(categories.map(([key]) => act[key]));
}

const defaultCategories = [
  { key: "equipment", ru: "Оборудование", en: "Equipment", color: "#87ccff" },
  { key: "materials", ru: "Материалы", en: "Materials", color: "#f3a5c5" },
  { key: "script", ru: "Сценарий", en: "Script", color: "#ffb378" },
  { key: "music", ru: "Музыка", en: "Music", color: "#c3a5ff" },
  { key: "video", ru: "Видео", en: "Video", color: "#94c8fb" },
  { key: "organization", ru: "Организационная подготовка", en: "Organization", color: "#e7cc88" },
];

export const concertReadinessPrefix = "private:concert-readiness:china-2027:";
export const concertCategoryPrefix = "private:concert-readiness-category:china-2027:";

export type ConcertCategory = {
  key: string;
  ru: string;
  en: string;
  color: string;
  description: string;
  enabled: boolean;
};

export function validCategoryKey(key: string) {
  return defaultCategories.some(category => category.key === key) ||
    /^custom-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(key);
}

function parseCategory(key: string, value: unknown): ConcertCategory | null {
  if (!validCategoryKey(key) || !value || typeof value !== "object" || Array.isArray(value)) return null;
  const row = value as Record<string, unknown>;
  if (typeof row.ru !== "string" || !row.ru.trim() || typeof row.en !== "string" ||
      typeof row.color !== "string" || !/^#[0-9a-f]{6}$/i.test(row.color) ||
      typeof row.enabled !== "boolean" || typeof row.description !== "string") return null;
  return { key, ru: row.ru, en: row.en || row.ru, color: row.color, description: row.description, enabled: row.enabled };
}

export async function getConcertCategories(): Promise<ConcertCategory[]> {
  const rows = await prisma.siteSetting.findMany({
    where: { key: { startsWith: concertCategoryPrefix } },
    orderBy: { key: "asc" },
  });
  const result = new Map(defaultCategories.map(item => [
    item.key, { ...item, description: "", enabled: true },
  ]));
  for (const row of rows) {
    const key = row.key.slice(concertCategoryPrefix.length);
    const category = parseCategory(key, row.value);
    if (category) result.set(key, category);
  }
  return [...result.values()];
}

export async function getConcertReadiness() {
  const [acts, settings, configured] = await Promise.all([
    prisma.backstageAct.findMany({
      where: { id: { not: LIBRARY_ID }, archived: false, deletedAt: null },
      select: { music: true, dance: true, costume: true, character: true },
    }),
    prisma.siteSetting.findMany({ where: { key: { startsWith: concertReadinessPrefix } } }),
    getConcertCategories(),
  ]);
  const numbers = average(acts.map(readiness));
  const items = configured.filter(category => category.enabled).map(category => {
    const saved = settings.find(item => item.key === concertReadinessPrefix + category.key)?.value;
    const value = typeof saved === "number" && Number.isInteger(saved) && saved >= 0 && saved <= 100 ? saved : 0;
    return { ...category, value };
  });
  return { numbers, items, total: average([numbers, ...items.map(item => item.value)]) };
}

export type ConcertReadiness = Awaited<ReturnType<typeof getConcertReadiness>>;
