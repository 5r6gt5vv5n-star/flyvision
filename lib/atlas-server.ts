import "server-only";
import { backstageRoster } from "./backstage-voting-roster";
import { countries } from "./countries";
import { createHash } from "node:crypto";
import { prisma } from "./prisma";
import { getPublishedParticipants } from "./site-content";
import { editionHref, participantHref } from "./editions";
import { venue, type Atlas, type Scope, type GlobeStop } from "./atlas";
import { z } from "zod";
const points = [
  {
    id: "team-3",
    type: "team",
    number: "ОТРЯД 3",
    country: "Норвегия",
    artist: "Александр Рыбак",
    photo: "/images/team-3-norway.jpg",
    lat: 62,
    lon: 10,
  },
  {
    id: "team-6",
    type: "team",
    number: "ОТРЯД 6",
    country: "Россия, Мурманск",
    artist: "Анна Немченко",
    photo: "/images/team-6-murmansk.jpg",
    lat: 68.97,
    lon: 33.08,
  },
  {
    id: "team-2",
    type: "team",
    number: "ОТРЯД 2",
    country: "Россия, Санкт-Петербург",
    artist: "Поли Котик",
    photo: "/images/team-2-spb.jpg",
    lat: 59.93,
    lon: 30.32,
  },
  {
    id: "team-1",
    type: "team",
    number: "ОТРЯД 1",
    country: "Россия, Москва",
    artist: "Вики Шоу",
    photo: "/images/team-1-moscow.jpg",
    lat: 55.75,
    lon: 37.62,
  },
  {
    id: "team-8",
    type: "team",
    number: "ОТРЯД 8",
    country: "Беларусь",
    artist: "Ёлка Прованс",
    photo: "/images/team-8-belarus.jpg",
    lat: 53.7,
    lon: 27.9,
  },
  {
    id: "team-5",
    type: "team",
    number: "ОТРЯД 5",
    country: "Россия, Казань",
    artist: "Марьяна Локель",
    photo: "/images/team-5-kazan.jpg",
    lat: 55.79,
    lon: 49.12,
  },
  {
    id: "venue",
    type: "venue",
    country: "Ульяновск",
    artist: "Место проведения",
    photo: "/images/slide-1.jpg",
    lat: 54.31,
    lon: 48.4,
  },
  {
    id: "team-4",
    type: "team",
    number: "ОТРЯД 4",
    country: "Россия, Новосибирск",
    artist: "Дискотека Авария",
    photo: "/images/team-4-siberia.jpg",
    lat: 55,
    lon: 82.92,
  },
  {
    id: "team-9",
    type: "team",
    number: "ОТРЯД 9",
    country: "Россия, Омск",
    artist: "Надежда Кадышева",
    photo: "/images/team-9-omsk.jpg",
    lat: 54.99,
    lon: 73.37,
  },
  {
    id: "team-7",
    type: "team",
    number: "ОТРЯД 7",
    country: "Россия, Владивосток",
    artist: "Ваня Дмитриенко",
    photo: "/images/team-7-vladivostok.jpg",
    lat: 43.12,
    lon: 131.89,
  },
  {
    id: "guest-1",
    type: "guest",
    country: "Греция",
    artist: "AKYLAS — FERTO",
    photo: "/images/guest-greece.jpg",
    lat: 39,
    lon: 22,
  },
  {
    id: "guest-2",
    type: "guest",
    country: "Грузия",
    artist: "BZIKEBI — On Replay",
    photo: "/images/guest-georgia.jpg",
    lat: 42,
    lon: 43.5,
  },
  {
    id: "guest-3",
    type: "guest",
    country: "США",
    artist: "LADY GAGA — Bad Romance",
    photo: "/images/guest-usa.jpg",
    lat: 39,
    lon: -98,
  },
];

const codes: Record<string, string> = {
  "team-3": "NO",
  "team-8": "BY",
  "guest-1": "GR",
  "guest-2": "GE",
  "guest-3": "US",
};
export async function editions() {
  if (!process.env.DATABASE_URL) return [];
  const events = await prisma.event.findMany({
    where: { published: true, deletedAt: null },
    orderBy: [{ year: "asc" }, { startsAt: "asc" }],
    select: {
      slug: true,
      city: true,
      country: true,
      year: true,
      status: true,
      conceptCity: true,
      conceptCountry: true,
      latitude: true,
      longitude: true,
      heroUrl: true,
    },
  });
  return events.map((e) => {
    const china = e.slug === "china-2027",
      city = e.conceptCity || (china ? "Пекин" : e.city);
    const coordinate: [number, number] | undefined = china
      ? [116.4074, 39.9042]
      : e.longitude != null && e.latitude != null
        ? [e.longitude, e.latitude]
        : e.slug === "flyvision-2026"
          ? [48.4031, 54.3142]
          : undefined;
    return {
      ...e,
      city,
      country: e.conceptCountry || (china ? "Китай" : e.country),
      coordinate,
    };
  });
}
export async function defaults(scope: Scope, preview = false): Promise<GlobeStop[]> {
  if (scope === "archive")
    return points.map((p) => ({
      id: p.id,
      lat: p.lat,
      lon: p.lon,
      country: p.country,
      photo: p.photo,
      number: p.number,
      countryCode: codes[p.id] || "RU",
      description: p.artist,
      href: "/flyvision-2026/team/" + p.id,
    }));
  if (scope === "journey")
    return (await editions()).map((e) => ({
      id: e.slug,
      year: e.year,
      country: e.city,
      countryCode:
        e.slug === "china-2027"
          ? "CN"
          : e.slug === "flyvision-2026"
            ? "RU"
            : "",
      description: e.country,
      href: editionHref(e.slug),
      photo:
        e.heroUrl ||
        (e.slug === "china-2027"
          ? "/images/china-venue-1.jpg"
          : e.slug === "flyvision-2026"
            ? venue.photo
            : ""),
      lat: e.coordinate?.[1] ?? 0,
      lon: e.coordinate?.[0] ?? 0,
      hidden: !e.coordinate,
    }));
  const published = await getPublishedParticipants(
    "china-2027",
    scope === "guests" ? "guest" : "contestant",
  );
  const draft = preview && published.length === 0;
  const people = draft
    ? (await backstageRoster(prisma))
        .filter(p => p.guest === (scope === "guests"))
        .map(p => ({ ...p, photoUrl: null }))
    : published;
  return [
    venue,
    ...people.map((p) => {
      const pos = countries[p.countryCode.toUpperCase()]?.center;
      return {
        id: p.id,
        country: p.name,
        countryCode: p.countryCode,
        description: p.song,
        lat: pos?.[0] ?? 0,
        lon: pos?.[1] ?? 0,
        hidden: !pos,
        photo: p.photoUrl || "",
        href: draft ? "" : participantHref("china-2027", p.id),
      };
    }),
  ];
}
const color = z.string().regex(/^#[0-9a-f]{6}$/i);
export const point = z.object({
  id: z.string().min(1).max(180),
  country: z.string().trim().min(1).max(240),
  countryCode: z.string().regex(/^([a-z]{2})?$/i),
  description: z.string().max(800),
  photo: z
    .string()
    .max(1000)
    .regex(/^(?:\/(?!\/)[\w./%-]+)?$/),
  href: z
    .string()
    .max(700)
    .regex(/^(?:\/(?!\/)[\w./%#?=&-]*)?$/),
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
  color: color.or(z.literal("")).optional(),
  hidden: z.boolean().optional(),
  year: z.number().int().min(1900).max(2200).optional(),
  number: z.string().max(100).optional(),
});
export const settings = z.object({
  speed: z.number().min(0).max(10),
  color,
  routes: z.boolean(),
  changes: z.array(point.partial().required({ id: true })).max(300),
});
export const atlasKey = (scope: Scope) => "private:atlas:" + scope;
export async function readAtlas(scope: Scope, preview = false) {
  const [base, row] = await Promise.all([
    defaults(scope, preview),
    process.env.DATABASE_URL ? prisma.siteSetting.findUnique({ where: { key: atlasKey(scope) } }) : null,
  ]);
  const saved = settings.safeParse(row?.value);
  const { changes, ...style } = saved.success
    ? saved.data
    : {
        changes: [],
        speed: 1.6,
        color:
          scope === "archive"
            ? "#bc96ff"
            : scope === "journey"
              ? "#84dfff"
              : "#ffbf68",
        routes: true,
      };
  const all = base.map((p) => ({
    ...p,
    ...changes.find((c) => c.id === p.id),
  }));
  for (const change of changes)
    if (change.id.startsWith("custom-")) {
      const result = point.safeParse(change);
      if (result.success) all.push(result.data);
    }
  return {
    base,
    atlas: { ...style, scope, points: all } satisfies Atlas,
    revision: createHash("sha256")
      .update(JSON.stringify([base, row?.value]))
      .digest("hex"),
  };
}
export async function getAtlas(scope: Scope): Promise<Atlas> {
  const { atlas } = await readAtlas(scope);
  return { ...atlas, points: atlas.points.filter((p) => !p.hidden) };
}
