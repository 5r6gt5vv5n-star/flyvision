import { pageMetadata } from "@/lib/seo";
import {getAtlas} from "@/lib/atlas-server";
import { getPublishedParticipants } from "@/lib/site-content";
import { getLocale } from "@/lib/locale";
import ParticipantViews from "@/components/ParticipantViews";
export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const locale = await getLocale();
  return pageMetadata("/china-2027/guests", locale,
    locale === "en" ? "Flyvision China 2027 guest performers" : "Гости концерта Flyvision China 2027",
    locale === "en" ? "Discover the guest performers and special acts at Flyvision China 2027." : "Кто выступает вне конкурса на Flyvision China 2027. Гости концерта и их музыкальные номера.",
  );
}
export default async function ChinaGuests(){const [people,locale]=await Promise.all([getPublishedParticipants("china-2027","guest"),getLocale()]);return <ParticipantViews atlas={await getAtlas("guests")} people={people} slug="china-2027" guest title={locale==="en"?"Guest performances · 2027":"География гостей Flyvision China 2027"}/>;}
