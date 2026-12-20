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

export const concertCategories = [
  { key: "equipment", ru: "Оборудование", en: "Equipment" },
  { key: "materials", ru: "Материалы", en: "Materials" },
  { key: "script", ru: "Сценарий", en: "Script" },
  { key: "music", ru: "Музыка", en: "Music" },
  { key: "video", ru: "Видео", en: "Video" },
  { key: "organization", ru: "Организационная подготовка", en: "Organization" },
] as const;

export const concertReadinessPrefix = "private:concert-readiness:china-2027:";

export async function getConcertReadiness() {
  const [acts, settings] = await Promise.all([
    prisma.backstageAct.findMany({
      where: { archived: false, deletedAt: null },
      select: { music: true, dance: true, costume: true, character: true },
    }),
    prisma.siteSetting.findMany({ where: { key: { startsWith: concertReadinessPrefix } } }),
  ]);
  const numbers = average(acts.map(readiness));
  const items = concertCategories.map(category => {
    const saved = settings.find(item => item.key === concertReadinessPrefix + category.key)?.value;
    const value = typeof saved === "number" && Number.isInteger(saved) && saved >= 0 && saved <= 100 ? saved : 0;
    return { ...category, value };
  });
  return { numbers, items, total: average([numbers, ...items.map(item => item.value)]) };
}

export type ConcertReadiness = Awaited<ReturnType<typeof getConcertReadiness>>;
