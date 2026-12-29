import { pageMetadata } from "@/lib/seo";
import { getLocale } from "@/lib/locale";
import Groups from "./Groups"
import {getAtlas} from "@/lib/atlas-server"
export const dynamic="force-dynamic"
export async function generateMetadata() {
  const locale = await getLocale();
  return pageMetadata("/flyvision-2026/groups", locale,
    locale === "en" ? "First contest lineup" : "Участники первого конкурса",
    locale === "en" ? "Meet the nine teams from Kompas camp and watch their performances at Flyvision 2026 in Ulyanovsk." : "Девять отрядов лагеря «Компас» на сцене Flyvision 2026 в Ульяновске. Выберите отряд, чтобы посмотреть его выступление.",
  );
}

export default async function Page(){return <Groups atlas={await getAtlas("archive")}/>}
