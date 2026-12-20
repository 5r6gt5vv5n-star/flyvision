import {getAtlas} from "@/lib/atlas-server";
import {localizePublicMetadata} from "@/lib/public-metadata";

import {publicText} from "@/lib/public-language";
import {getLocale} from "@/lib/locale";

import {getPublishedParticipants} from "@/lib/site-content";
import ParticipantViews from "@/components/ParticipantViews";
export const dynamic="force-dynamic";
export async function generateMetadata() {
  return localizePublicMetadata({title:"Участники Flyvision China 2027"}, await getLocale());
}
export default async function ChinaParticipants(){
  const uiLocale=await getLocale();

 const people=await getPublishedParticipants("china-2027");
 return <ParticipantViews atlas={await getAtlas("participants")} people={people} slug="china-2027" title={publicText("География Flyvision China 2027",uiLocale)}/>;
}
