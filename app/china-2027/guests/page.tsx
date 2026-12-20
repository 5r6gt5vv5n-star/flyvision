import {getAtlas} from "@/lib/atlas-server";
import { getPublishedParticipants } from "@/lib/site-content";
import { getLocale } from "@/lib/locale";
import { localizePublicMetadata } from "@/lib/public-metadata";
import ParticipantViews from "@/components/ParticipantViews";
export const dynamic = "force-dynamic";
export async function generateMetadata(){return localizePublicMetadata({title:"Гости концерта Flyvision China 2027"},await getLocale());}
export default async function ChinaGuests(){const [people,locale]=await Promise.all([getPublishedParticipants("china-2027","guest"),getLocale()]);return <ParticipantViews atlas={await getAtlas("guests")} people={people} slug="china-2027" guest title={locale==="en"?"Guest performances · 2027":"География гостей Flyvision China 2027"}/>;}
