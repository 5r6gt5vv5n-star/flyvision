export const maps = {
  archive: "Ульяновск 2026",
  participants: "Пекин 2027 · Участники",
  guests: "Пекин 2027 · Гости",
  journey: "История выпусков",
};
export type Scope = keyof typeof maps;
export type GlobeStop = {
  id: string;
  country: string;
  countryCode: string;
  lat: number;
  lon: number;
  description: string;
  photo: string;
  href: string;
  number?: string;
  color?: string;
  year?: number;
  hidden?: boolean;
  guest?: boolean;
};
export type Atlas = {
  scope: Scope;
  points: GlobeStop[];
  speed: number;
  color: string;
  routes: boolean;
};
export const venue = {
  id: "venue",
  country: "Ульяновск",
  countryCode: "RU",
  lat: 54.31,
  lon: 48.4,
  description: "Место проведения",
  photo: "/images/slide-1.jpg",
  href: "/venue",
};
