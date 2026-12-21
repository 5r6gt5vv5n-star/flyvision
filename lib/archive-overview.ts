const page = "/flyvision-2026/about";
function copy(key: string, initial: string, english: string, route = page) {
  return {
    id: "visual:text:archive.overview." + key,
    kind: "text" as const,
    page: route,
    label: initial,
    initial,
    english,
  };
}
export const archiveSummary = copy(
  "summary",
  "16 июня 2026 года в Ульяновске прошёл первый концерт Flyvision. На сцену вышли дети девяти отрядов лагеря «Компас». Вожатые выступили в качестве специальных гостей со своими музыкальными номерами.",
  "The first Flyvision concert took place in Ulyanovsk on 16 June 2026. Children from all nine groups at Kompas camp took to the stage. The camp counsellors appeared as special guests, performing their own musical numbers.",
  "/flyvision-2026",
);
export const archiveNav = copy(
  "nav",
  "О выпуске",
  "About the edition",
  "/flyvision-2026",
);
export const overview = {
  eyebrow: copy(
    "eyebrow",
    "FLYVISION · УЛЬЯНОВСК 2026",
    "FLYVISION · ULYANOVSK 2026",
  ),
  title: copy("title", "Информация о выпуске", "About the edition"),
  intro: copy(
    "intro",
    "16 июня 2026 года · Ульяновск, лагерь «Компас», ЦДТ №2",
    "16 June 2026 · Kompas camp, Centre for Children’s Creativity No. 2, Ulyanovsk",
  ),
  open: copy("open", "Открыть", "Explore"),
};
function card(
  slug: string,
  image: string,
  eyebrow: [string, string],
  title: [string, string],
  description: [string, string],
) {
  return {
    href: "/flyvision-2026/" + slug,
    image: {
      id: "visual:image:archive.overview." + slug,
      kind: "image" as const,
      page,
      label: "Фото · " + title[0],
      initial: "/images/" + image,
    },
    eyebrow: copy(slug + ".eyebrow", ...eyebrow),
    title: copy(slug + ".title", ...title),
    description: copy(slug + ".description", ...description),
  };
}
export const archiveCards = [
  card(
    "groups",
    "slide-1.jpg",
    ["КОНКУРС", "CONTEST"],
    ["Участники", "Participants"],
    [
      "Дети девяти отрядов вышли на сцену со своими музыкальными номерами.",
      "Children from nine camp groups took to the stage with their own musical numbers.",
    ],
  ),
  card(
    "guests",
    "slide-2.jpg",
    ["СПЕЦИАЛЬНЫЕ ГОСТИ", "SPECIAL GUESTS"],
    ["Гости концерта", "Concert guests"],
    [
      "Вожатые отряда «Лететь» подготовили и исполнили собственные номера.",
      "The counsellors from the “Letet” team created and performed their own acts.",
    ],
  ),
  card(
    "map",
    "slide-3.jpg",
    ["ГЕОГРАФИЯ", "GEOGRAPHY"],
    ["Карта концерта", "Concert map"],
    [
      "Города и страны, которые представили отряды на первом Flyvision.",
      "Explore the cities and countries the groups represented at the first Flyvision.",
    ],
  ),
];
export const archiveFields = [
  archiveSummary,
  archiveNav,
  ...Object.values(overview),
  ...archiveCards.flatMap(({ href, ...fields }) => Object.values(fields)),
];
