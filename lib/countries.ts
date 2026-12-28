type Country = {
  ru: string;
  en: string;
  flag: string;
  center: [latitude: number, longitude: number];
  aliases?: string[];
};

export const countries: Record<string, Country> = {
  US: {
    ru: "США",
    en: "USA",
    flag: "us.png",
    center: [39, -98],
    aliases: ["Америка"],
  },
  MX: {
    ru: "Мексика",
    en: "Mexico",
    flag: "mx.png",
    center: [23.63, -102.55],
    aliases: ["México"],
  },
  FR: { ru: "Франция", en: "France", flag: "fr.webp", center: [46.6, 2.4] },
  GE: { ru: "Грузия", en: "Georgia", flag: "ge.png", center: [42, 43.5] },
  ES: { ru: "Испания", en: "Spain", flag: "es.webp", center: [40, -4] },
  CN: { ru: "Китай", en: "China", flag: "cn.png", center: [35, 103] },
  BY: { ru: "Беларусь", en: "Belarus", flag: "by.svg", center: [53.7, 27.9] },
  RU: { ru: "Россия", en: "Russia", flag: "ru.png", center: [55.75, 37.62] },
  GR: { ru: "Греция", en: "Greece", flag: "gr.png", center: [39, 22] },
  NO: { ru: "Норвегия", en: "Norway", flag: "no.png", center: [62, 10] },
};

export function countryName(code: string, locale: "ru" | "en") {
  return countries[code.toUpperCase()]?.[locale] ?? code;
}

const codes = new Map(
  Object.entries(countries).flatMap(([code, c]) =>
    [code, c.ru, c.en, ...(c.aliases ?? [])].map(
      (name) => [name.toLowerCase(), code] as const,
    ),
  ),
);
export function countryCode(country: string, explicit?: string | null) {
  const code = explicit?.trim().toUpperCase();
  return code && /^[A-Z]{2}$/.test(code)
    ? code
    : codes.get(country.toLowerCase().trim().split(/\s+/)[0]);
}
