import { pageMetadata } from "@/lib/seo";
import { countryName } from "@/lib/countries";
import CountryFlag from "@/components/CountryFlag";
import {publicText} from "@/lib/public-language";

import {recordVisualId} from "@/lib/visual-content";
import {getLocale} from "@/lib/locale";
import { SiteText, SiteValue } from "@/components/VisualContent";
import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { localized } from "@/lib/site-content";
import { editionHref, participantHref } from "@/lib/editions";
import { guestKey,isKnownGuest } from "@/lib/vote-results";
import MediaSlot from "@/components/MediaSlot";
export const dynamic="force-dynamic";
export async function generateMetadata({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  const participant = await prisma.participant.findFirst({
    where: { id, visible: true, deletedAt: null, event: { slug, published: true, deletedAt: null } },
    select: { name: true, song: true, event: { select: { year: true } } },
  });
  if (!participant) return { robots: { index: false } };
  const locale = await getLocale();
  const title = [participant.name, participant.song].filter(Boolean).join(" — ");
  return pageMetadata(participantHref(slug, id), locale, title,
    title + " · Flyvision Song Contest " + participant.event.year);
}

export default async function ParticipantPage({params}:{params:Promise<{slug:string;id:string}>}){


 const {slug,id}=await params;
 const p=await prisma.participant.findFirst({where:{id,visible:true,deletedAt:null,event:{slug,published:true,deletedAt:null}},include:{event:{include:{voting:true}}}});
 if(!p)notFound();
 const locale=await getLocale();const field=(property:string)=>recordVisualId("participant",p.id,property);
 const guest=isKnownGuest(p.name,slug,(await prisma.siteSetting.findUnique({where:{key:guestKey(p.id)}}))?.value);
 const china = slug === "china-2027";
 const back = china ? guest ? "/china-2027/guests" : "/china-2027/participants" : editionHref(slug);
 const backLabel = china
   ? guest ? (locale === "en" ? "Concert guests" : "Гости концерта") : (locale === "en" ? "Participants" : "Участники")
   : localized(p.event.titleI18n,locale)||publicText("Выпуск",locale);
 return (
   <main className={china ? "team-page china-profile fv-edition-china" : "fv-container signature-page"}>
     {!china && <Link href={back}>← {backLabel}</Link>}
     <div className={china ? "team-layout" : "journey-profile"}>
       <div className={china ? "team-photo-side" : ""}>
         <MediaSlot contentId={field("photoUrl")} src={p.photoUrl} alt={p.name} ratio="3 / 4" className={china ? "team-photo" : ""}/>
       </div>
       <div className={china ? "team-text-side" : ""}>
         <p className={china ? "team-number" : ""}>
           <CountryFlag code={p.countryCode}/> {china && <>{countryName(p.countryCode,locale)} · </>}<SiteValue scope="app_editions_slug_participants_id_page" value={guest?"Гостевой номер":"Участник конкурса"}/>
         </p>
         <h1 className={china ? "team-title" : ""}><SiteText contentId={field("name")} fallback={p.name}/></h1>
         <p className={china ? "team-artist" : ""}><SiteText contentId={field("song")} fallback={p.song}/></p>
         <div className={china ? "team-description-block" : ""}>
           <p className={china ? "team-description" : ""}><SiteText contentId={field("bioI18n")} fallback={localized(p.bioI18n,locale)}/></p>
         </div>
         <div className={china ? "team-buttons" : ""}>
           {p.videoUrl&&/^https?:\/\//.test(p.videoUrl)&&<p><a href={p.videoUrl} target="_blank" rel="noreferrer"><SiteText contentId="visual:text:app_editions_slug_participants_id_page:bqoxn3" fallback={"Смотреть видео ↗"}/></a></p>}{!guest&&p.event.voting?.state==="OPEN"&&<Link className="fv-button" href="/vote"><SiteText contentId="visual:text:app_editions_slug_participants_id_page:19mxm1g" fallback={"Голосовать"}/></Link>}
           {china && <Link className="team-back-btn" href={back}>← {backLabel}</Link>}
         </div>
       </div>
     </div>
   </main>
 );
}
