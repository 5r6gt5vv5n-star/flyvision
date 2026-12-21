export const beijingSections = [
  {
    slug: "history",
    ru: "История выпуска",
    en: "Edition history",
    blocks: ["Идея выпуска", "Подготовка", "Концерт"],
  },
  { slug: "map", ru: "Глобус", en: "Globe", blocks: [] },
  {
    slug: "hosts",
    ru: "Ведущие и жюри",
    en: "Hosts and jury",
    blocks: ["Ведущие", "Жюри"],
  },
  {
    slug: "results",
    ru: "Результаты",
    en: "Results",
    blocks: ["Победитель", "Итоги голосования"],
  },
  {
    slug: "gallery",
    ru: "Медиа",
    en: "Media",
    blocks: ["Фото 1", "Фото 2", "Фото 3", "Фото 4", "Фото 5", "Фото 6"],
  },
].map((item) => ({ ...item, path: "/china-2027/" + item.slug }));
export const isBeijingSection = (path: string) =>
  beijingSections.some((item) => item.path === path);
export const sectionFields = beijingSections.flatMap(
  ({ path, slug, blocks, ru, en }) => {
    const id = (key: string) => "visual:text:beijing." + slug + "." + key;
    return [
      {
        id: id("title"),
        kind: "text" as const,
        page: path,
        label: "Заголовок",
        initial: ru,
        english: en,
      },
      {
        id: id("intro"),
        kind: "text" as const,
        page: path,
        label: "Вступление",
        initial: "",
        english: "",
      },
      ...blocks.flatMap((label, i) => [
        {
          id: "visual:image:beijing." + slug + "." + i,
          kind: "image" as const,
          page: path,
          label: "Фотография · " + label,
          initial: "",
        },
        {
          id: id("heading." + i),
          kind: "text" as const,
          page: path,
          label: "Подзаголовок · " + label,
          initial: "",
          english: "",
        },
        {
          id: id("body." + i),
          kind: "text" as const,
          page: path,
          label: "Текст · " + label,
          initial: "",
          english: "",
        },
      ]),
    ];
  },
);
