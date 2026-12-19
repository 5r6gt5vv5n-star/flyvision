import CountryFlag from "@/components/CountryFlag";
import {publicText} from "@/lib/public-language";

import {recordVisualId} from "@/lib/visual-content";
import {getLocale} from "@/lib/locale";
import { SiteText, SiteValue } from "@/components/VisualContent";
import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { localized } from "@/lib/site-content";
import { editionHref } from "@/lib/editions";
import { guestKey,isKnownGuest } from "@/lib/vote-results";
import MediaSlot from "@/components/MediaSlot";
export const dynamic="force-dynamic";
export default async function ParticipantPage({params}:{params:Promise<{slug:string;id:string}>}){


 const {slug,id}=await params;
 const p=await prisma.participant.findFirst({where:{id,visible:true,deletedAt:null,event:{slug,published:true,deletedAt:null}},include:{event:{include:{voting:true}}}});
 if(!p)notFound();
 const locale=await getLocale();const field=(property:string)=>recordVisualId("participant",p.id,property);
 const guest=(await prisma.siteSetting.findUnique({where:{key:guestKey(p.id)}}))?.value===true||isKnownGuest(p.name,slug);
 return <main className={slug==="china-2027"?"team-page china-profile fv-edition-china":"fv-container signature-page"}><Link href={guest && slug === "china-2027" ? "/china-2027/guests" : editionHref(slug)}>← {guest && slug === "china-2027" ? (locale === "en" ? "Concert guests" : "Гости концерта") : (localized(p.event.titleI18n,locale)||publicText("Выпуск",locale))}</Link><div className={slug==="china-2027"?"team-layout":"journey-profile"}><div className={slug==="china-2027"?"team-photo-side":""}><MediaSlot contentId={field("photoUrl")} src={p.photoUrl} alt={p.name} ratio="3 / 4" className={slug==="china-2027"?"team-photo":""}/></div><div className={slug==="china-2027"?"team-text-side":""}><h1 className={slug==="china-2027"?"team-title":""}><CountryFlag code={p.countryCode}/> <SiteText contentId={field("name")} fallback={p.name}/></h1><p><SiteText contentId={field("song")} fallback={p.song}/></p><p><SiteValue scope="app_editions_slug_participants_id_page" value={guest?"Гостевой номер":"Участник конкурса"}/></p><p><SiteText contentId={field("bioI18n")} fallback={localized(p.bioI18n,locale)}/></p>{p.videoUrl&&/^https?:\/\//.test(p.videoUrl)&&<p><a href={p.videoUrl} target="_blank" rel="noreferrer"><SiteText contentId="visual:text:app_editions_slug_participants_id_page:bqoxn3" fallback={"Смотреть видео ↗"}/></a></p>}{!guest&&p.event.voting?.state==="OPEN"&&<Link className="fv-button" href="/vote"><SiteText contentId="visual:text:app_editions_slug_participants_id_page:19mxm1g" fallback={"Голосовать"}/></Link>}</div></div></main>;
}
