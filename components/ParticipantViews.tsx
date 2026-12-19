"use client";
import {publicText} from "@/lib/public-language";
import {useLocale} from "@/components/LocaleProvider";

import { SiteText, SiteValue } from "@/components/VisualContent";

import {useState} from "react";
import Link from "next/link";
import MediaSlot from "./MediaSlot";
import ConcertGlobe,{type GlobeStop} from "./ConcertGlobe";
import {flagForCountry,type VotePerson} from "@/lib/vote-results";
import {participantHref} from "@/lib/editions";
const coordinates:Record<string,[number,number]>={US:[39,-98],FR:[46.6,2.4],GE:[42,43.5],ES:[40,-4],CN:[35,103],BY:[53.7,27.9],RU:[55.75,37.62],GR:[39,22],NO:[62,10]};
export default function ParticipantViews({people,slug,title}:{people:VotePerson[];slug:string;title:string}){
  const uiLocale=useLocale();

 const [view,setView]=useState<"cards"|"globe">("cards");
 const stops:GlobeStop[]=people.flatMap(p=>{const point=coordinates[p.countryCode.toUpperCase()];return point?[{id:p.id,country:flagForCountry(p.countryCode)+" "+p.name,lat:point[0],lon:point[1],photo:p.photoUrl??"",description:p.song,href:participantHref(slug,p.id)}]:[];});
 return <><div className="groups-view-switch"><button aria-pressed={view==="cards"} onClick={()=>setView("cards")}><SiteText contentId="visual:text:components_ParticipantViews:apvzh6" fallback={"Карточки"}/></button><button aria-pressed={view==="globe"} disabled={!stops.length} onClick={()=>setView("globe")}><SiteText contentId="visual:text:components_ParticipantViews:10w3bmc" fallback={"Глобус"}/></button></div>{view==="globe"?<ConcertGlobe stops={stops} title={title} intro={publicText("География стран, представленных участниками.",uiLocale)}/>:<div className="fv-participant-grid">{people.map(p=><Link className="fv-participant-card" key={p.id} href={participantHref(slug,p.id)}><MediaSlot contentId={`visual:record:participant:${p.id}:photoUrl`} src={p.photoUrl} alt={p.name} ratio="3 / 4"/><h3>{flagForCountry(p.countryCode)} <SiteValue scope="components_ParticipantViews" value={p.name}/></h3><p><SiteValue scope="components_ParticipantViews" value={p.song}/></p></Link>)}</div>}</>;
}
