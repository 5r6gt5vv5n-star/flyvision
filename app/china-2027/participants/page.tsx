
import { SiteText } from "@/components/VisualContent";
import {getPublishedParticipants} from "@/lib/site-content";
import ParticipantViews from "@/components/ParticipantViews";
export const dynamic="force-dynamic";
export const metadata={title:"Участники Flyvision China 2027"};
export default async function ChinaParticipants(){
 const people=await getPublishedParticipants("china-2027");
 return <main className="fv-media-page fv-container fv-edition-china"><h1><SiteText contentId="visual:text:app_china-2027_participants_page:1kzgjr" fallback={"Участники"}/></h1>{people.length?<ParticipantViews people={people.map(p=>({id:p.id,name:p.name,song:p.song,countryCode:p.countryCode,photoUrl:p.photoUrl}))} slug="china-2027" title="География Flyvision China 2027"/>:<p className="fv-media-intro"><SiteText contentId="visual:text:app_china-2027_participants_page:qge6y2" fallback={"Состав участников будет опубликован после подтверждения."}/></p>}</main>;
}
