type Group = {
  num: number;
  city: string;
  country: string;
  region: "russia" | "europe";
  flag: string;
  photo: string;
  accent: string;
};

export const groups: Group[] = [
  {
    num: 1,
    city: "Москва",
    country: "Россия",
    region: "russia",
    flag: "/images/flags/ru.png",
    photo: "/images/city-moscow.jpg",
    accent: "rgba(60, 100, 220, 0.85)",      // синий
  },
  {
    num: 2,
    city: "Санкт-Петербург",
    country: "Россия",
    region: "russia",
    flag: "/images/flags/ru.png",
    photo: "/images/city-spb.jpg",
    accent: "rgba(50, 130, 230, 0.85)",      // голубой
  },
  {
    num: 3,
    city: "Норвегия",
    country: "Норвегия",
    region: "europe",
    flag: "/images/flags/no.png",
    photo: "/images/city-norway.jpg",
    accent: "rgba(180, 60, 200, 0.85)",      // фиолетово-розовый
  },
  {
    num: 4,
    city: "Новосибирск",
    country: "Россия",
    region: "russia",
    flag: "/images/flags/ru.png",
    photo: "/images/city-siberia.jpg",
    accent: "rgba(40, 180, 170, 0.85)",      // бирюзово-зелёный
  },
  {
    num: 5,
    city: "Казань",
    country: "Россия",
    region: "russia",
    flag: "/images/flags/ru.png",
    photo: "/images/city-kazan.jpg",
    accent: "rgba(240, 130, 60, 0.85)",      // оранжево-розовый
  },
  {
    num: 6,
    city: "Мурманск",
    country: "Россия",
    region: "russia",
    flag: "/images/flags/ru.png",
    photo: "/images/city-murmansk.jpg",
    accent: "rgba(40, 90, 220, 0.85)",       // синий
  },
  {
    num: 7,
    city: "Владивосток",
    country: "Россия",
    region: "russia",
    flag: "/images/flags/ru.png",
    photo: "/images/city-vladivostok.jpg",
    accent: "rgba(60, 120, 200, 0.85)",      // морской
  },
  {
    num: 8,
    city: "Беларусь",
    country: "Беларусь",
    region: "europe",
    flag: "/images/flags/by.svg",
    photo: "/images/city-belarus.jpg",
    accent: "rgba(190, 50, 90, 0.85)",       // красно-розовый
  },
  {
    num: 9,
    city: "Омск",
    country: "Россия",
    region: "russia",
    flag: "/images/flags/ru.png",
    photo: "/images/city-omsk.jpg",
    accent: "rgba(80, 60, 180, 0.85)",       // индиго
  },
];
