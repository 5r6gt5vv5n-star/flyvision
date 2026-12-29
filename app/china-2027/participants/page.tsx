import { pageMetadata } from "@/lib/seo";
import {getAtlas} from "@/lib/atlas-server";

import {publicText} from "@/lib/public-language";
import {getLocale} from "@/lib/locale";

import {getPublishedParticipants} from "@/lib/site-content";
import ParticipantViews from "@/components/ParticipantViews";
export const dynamic="force-dynamic";
export async function generateMetadata() {
  const locale = await getLocale();
  return pageMetadata("/china-2027/participants", locale,
    locale === "en" ? "Flyvision China 2027 contestants" : "Участники Flyvision China 2027",
    locale === "en" ? "Explore the Flyvision China 2027 contestants and their songs on the interactive map and in the lineup." : "Участники и песни конкурсной программы Flyvision China 2027 на интерактивной карте и в списке выступлений.",
  );
}
export default async function ChinaParticipants(){
  const uiLocale=await getLocale();

 const people=await getPublishedParticipants("china-2027");
 return <ParticipantViews atlas={await getAtlas("participants")} people={people} slug="china-2027" title={publicText("География Flyvision China 2027",uiLocale)}/>;
}
