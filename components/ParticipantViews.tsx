"use client";
import { useState } from "react";
import Link from "next/link";
import { SiteText } from "@/components/VisualContent";
import { publicText } from "@/lib/public-language";
import { useLocale } from "@/components/LocaleProvider";
import GuestTile from "./GuestTile";
import MediaSlot from "./MediaSlot";
import CountryFlag from "./CountryFlag";
import ConcertGlobe, { type GlobeStop } from "./ConcertGlobe";
import type { VotePerson } from "@/lib/vote-results";
import { participantHref } from "@/lib/editions";
const coordinates:Record<string,[number,number]>={US:[39,-98],FR:[46.6,2.4],GE:[42,43.5],ES:[40,-4],CN:[35,103],BY:[53.7,27.9],RU:[55.75,37.62],GR:[39,22],NO:[62,10]};
export default function ParticipantViews({people,slug,title,guest=false}:{people:VotePerson[];slug:string;title:string;guest?:boolean}){
  const locale=useLocale();
  const plural = new Intl.PluralRules(locale).select(people.length);
  const noun = locale === "en"
    ? (guest ? "guest performance" : "contestant") + (plural === "one" ? "" : "s")
    : guest
      ? plural === "one" ? "гостевой номер" : plural === "few" ? "гостевых номера" : "гостевых номеров"
      : plural === "one" ? "участник" : plural === "few" ? "участника" : "участников";
  const [view,setView]=useState<"cards"|"globe">("cards");
  const stops:GlobeStop[]=people.flatMap(p=>{const point=coordinates[p.countryCode.toUpperCase()];return point?[{id:p.id,country:p.name,countryCode:p.countryCode,lat:point[0],lon:point[1],photo:p.photoUrl??"",description:p.song,href:participantHref(slug,p.id)}]:[];});
  return <main className="groups-page china-roster-page fv-edition-china">
    <section className="groups-hero"><div className="groups-hero-content"><h1 className="groups-hero-title">{guest?<SiteText contentId="visual:text:china.guests.title" fallback="Гости концерта"/>:<SiteText contentId="visual:text:app_china-2027_participants_page:1kzgjr" fallback="Участники"/>}</h1><p className="groups-hero-sub"><SiteText contentId="visual:text:china.roster.subtitle" fallback="FLYVISION CHINA · 2027"/></p><p className="groups-hero-stats">{people.length} {noun}</p></div></section>
    <section className="groups-content">
      <nav className="groups-tabs" aria-label={locale==="en"?"Concert line-up":"Состав концерта"}>
        <Link className={`groups-tab${guest?"":" active"}`} aria-current={!guest?"page":undefined} href="/china-2027/participants"><SiteText contentId="visual:text:china.roster.contestants" fallback="Участники"/></Link>
        <Link className={`groups-tab${guest?" active":""}`} aria-current={guest?"page":undefined} href="/china-2027/guests"><SiteText contentId="visual:text:china.roster.guests" fallback="Гости концерта"/></Link>
      </nav>
      {people.length===0?<p className="fv-media-intro">{guest?<SiteText contentId="visual:text:china.guests.empty" fallback="Гостевые номера будут опубликованы здесь."/>:<SiteText contentId="visual:text:app_china-2027_participants_page:qge6y2" fallback="Состав участников будет опубликован после подтверждения."/>}</p>:<>
        <div className="groups-view-switch"><button aria-pressed={view==="cards"} onClick={()=>setView("cards")}><SiteText contentId="visual:text:components_ParticipantViews:apvzh6" fallback="Карточки"/></button><button aria-pressed={view==="globe"} disabled={!stops.length} onClick={()=>setView("globe")}><SiteText contentId="visual:text:components_ParticipantViews:10w3bmc" fallback="Глобус"/></button></div>
        {view==="globe"?<ConcertGlobe stops={stops} title={title} intro={publicText("География стран, представленных участниками.",locale)}/>:guest?(
          <div className="guests-tiles-grid">
            {people.map(p => <GuestTile key={p.id} href={participantHref(slug,p.id)}
              color="china" photo={p.photoUrl} photoId={`visual:record:participant:${p.id}:photoUrl`}
              name={<><CountryFlag code={p.countryCode}/> <SiteText contentId={`visual:record:participant:${p.id}:name`} fallback={p.name}/></>}
              label={<SiteText contentId={`visual:record:participant:${p.id}:song`} fallback={p.song}/>}
            />)}
          </div>
        ):<div className="groups-cards-grid">{people.map((p,i)=><div className="group-entry" key={p.id}><Link className="group-tile" href={participantHref(slug,p.id)}>
          <MediaSlot contentId={`visual:record:participant:${p.id}:photoUrl`} src={p.photoUrl} alt={p.name} ratio="5 / 4" className="group-tile-bg"/>
          <div className="group-tile-overlay"/><div className="group-tile-content"><div className="group-tile-num">{String(i+1).padStart(2,"0")}</div><div className="group-tile-bottom"><div className="group-tile-info"><div className="group-tile-city-row"><CountryFlag code={p.countryCode}/><span className="group-tile-city"><SiteText contentId={`visual:record:participant:${p.id}:name`} fallback={p.name}/></span></div><span className="group-tile-label"><SiteText contentId={`visual:record:participant:${p.id}:song`} fallback={p.song}/></span></div><span className="group-tile-arrow" aria-hidden="true">→</span></div></div>
        </Link></div>)}</div>}
      </>}
    </section>
  </main>;
}
