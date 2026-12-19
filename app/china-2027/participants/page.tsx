import {localizePublicMetadata} from "@/lib/public-metadata";

import {publicText} from "@/lib/public-language";
import {getLocale} from "@/lib/locale";

import { SiteText } from "@/components/VisualContent";
import {getPublishedParticipants} from "@/lib/site-content";
import Link from "next/link";
import ParticipantViews from "@/components/ParticipantViews";
export const dynamic="force-dynamic";
export async function generateMetadata() {
  return localizePublicMetadata({title:"Участники Flyvision China 2027"}, await getLocale());
}
export default async function ChinaParticipants(){
  const uiLocale=await getLocale();

 const people=await getPublishedParticipants("china-2027");
 return <main className="fv-media-page fv-container fv-edition-china"><h1><SiteText contentId="visual:text:app_china-2027_participants_page:1kzgjr" fallback={"Участники"}/></h1><p><Link className="fv-button" href="/china-2027/guests">{publicText("Гости концерта",uiLocale)}</Link></p>{people.length?<ParticipantViews people={people.map(p=>({id:p.id,name:p.name,song:p.song,countryCode:p.countryCode,photoUrl:p.photoUrl}))} slug="china-2027" title={publicText("География Flyvision China 2027",uiLocale)}/>:<p className="fv-media-intro"><SiteText contentId="visual:text:app_china-2027_participants_page:qge6y2" fallback={"Состав участников будет опубликован после подтверждения."}/></p>}</main>;
}
