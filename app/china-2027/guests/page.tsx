import Link from "next/link";
import { getPublishedParticipants } from "@/lib/site-content";
import { getLocale } from "@/lib/locale";
import { localizePublicMetadata } from "@/lib/public-metadata";
import { participantHref } from "@/lib/editions";
import MediaSlot from "@/components/MediaSlot";
import { SiteValue } from "@/components/VisualContent";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return localizePublicMetadata({ title: "Гости концерта Flyvision China 2027" }, await getLocale());
}
export default async function ChinaGuests() {
  const [people, locale] = await Promise.all([getPublishedParticipants("china-2027", "guest"), getLocale()]);
  const english = locale === "en";
  return <main className="fv-media-page fv-container fv-edition-china">
    <h1>{english ? "Concert guests" : "Гости концерта"}</h1>
    <p className="fv-media-intro">{english ? "Flyvision China · 2027" : "Flyvision China · Пекин 2027"}</p>
    <p><Link className="fv-button" href="/china-2027/participants">{english ? "Contestants" : "Участники"}</Link></p>
    {people.length ? <div className="fv-participant-grid">{people.map(p => <Link className="fv-participant-card" key={p.id} href={participantHref("china-2027", p.id)}>
      <MediaSlot contentId={`visual:record:participant:${p.id}:photoUrl`} src={p.photoUrl} alt={p.name} ratio="3 / 4" />
      <h3><SiteValue scope="app_china-2027_guests_page" value={p.name}/></h3>
      <p><SiteValue scope="app_china-2027_guests_page" value={p.song}/></p>
    </Link>)}</div> : <p>{english ? "Guest performances will be announced here." : "Гостевые номера будут опубликованы здесь."}</p>}
  </main>;
}
