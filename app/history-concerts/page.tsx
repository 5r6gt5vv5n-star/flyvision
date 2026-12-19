import LinkArrow from "@/components/LinkArrow";
import {localizePublicMetadata} from "@/lib/public-metadata";

import {getLocale} from "@/lib/locale";

import { SiteImage, SiteLink, SiteText, SiteValue } from "@/components/VisualContent";
import Link from "next/link";
import {getPublishedEvents,localized,localImagePath} from "@/lib/site-content";
import {editionHref} from "@/lib/editions";
import {prisma} from "@/lib/prisma";
import {resultKey,resultSchema} from "@/lib/vote-results";
import MediaSlot from "@/components/MediaSlot";
export async function generateMetadata() {
  return localizePublicMetadata({title:"История концертов",description:"Архив завершённых концертов Flyvision."}, await getLocale());
}
export const dynamic="force-dynamic";
export default async function HistoryConcertsPage({searchParams}:{searchParams:Promise<{year?:string}>}){
  const uiLocale=await getLocale();

 const {year}=await searchParams;
 const events=await getPublishedEvents();
 const records=events===null?[]:events;
 const completed=records.filter(e=>e.status==="PAST");
 const upcoming=records.filter(e=>e.status!=="PAST");
 const years=[...new Set(completed.map(e=>e.year))];
 const entries=await Promise.all(completed.map(async e=>{
   const [participants,voting]=await Promise.all([prisma.participant.count({where:{eventId:e.id,visible:true,deletedAt:null}}),prisma.voting.findUnique({where:{eventId:e.id}})]);
   const snapshot=voting?.state==="RESULTS"&&voting.resultsPublishedAt&&voting.resultsPublishedAt<=new Date()?resultSchema.safeParse((await prisma.siteSetting.findUnique({where:{key:resultKey(voting.id)}}))?.value):null;
   const winner=snapshot?.success?snapshot.data.rows.find(p=>p.id===snapshot.data.winnerId)?.name:e.winner?.name;
   return {id:e.id,slug:e.slug,year:e.year,city:e.conceptCity||e.city,title:localized(e.titleI18n,uiLocale)||e.city,logo:localImagePath(e.logoUrl,e.slug==="flyvision-2026"?"/images/flyvision-2026-logo.png":""),background:localImagePath(e.heroUrl,e.slug==="flyvision-2026"?"/images/flyvision-bg-purple.jpg":""),accent:e.accent,winner,participants:participants|| (e.slug==="flyvision-2026"?9:0)};
 }));
 if(events===null)entries.push({id:"archive",slug:"flyvision-2026",year:2026,city:"Ульяновск",title:"Первый концерт",logo:"/images/flyvision-2026-logo.png",background:"/images/flyvision-bg-purple.jpg",accent:"#38245f",winner:undefined,participants:9});
 return <main className="fv-history-page fv-container"><h1><SiteText contentId="visual:text:app_history-concerts_page:1180ktp" fallback={"История концертов"}/></h1><div className="journey-stats">{[["Концертов",entries.length],["Участников",entries.reduce((sum,e)=>sum+e.participants,0)],["Городов",new Set(entries.map(e=>e.city)).size],["Победителей",entries.filter(e=>e.winner).length]].map(([label,count])=><div key={label}><strong>{count}</strong><span><SiteValue scope="app_history-concerts_page" value={label}/></span></div>)}</div><div className="groups-view-switch"><Link href="/history-concerts"><SiteText contentId="visual:text:app_history-concerts_page:c8qqn3" fallback={"Все годы"}/></Link>{(events===null?[2026]:years).map(y=><Link aria-current={year===String(y)?"page":undefined} key={y} href={"?year="+y}>{y}</Link>)}</div>{entries.filter(e=>!year||String(e.year)===year).map(e=><SiteLink key={e.id} href={editionHref(e.slug)} className="fv-history-card" style={{backgroundColor:e.accent,...(e.background?{backgroundImage:`linear-gradient(90deg,#18101da0,#18101d20),url("${e.background}")`,backgroundSize:"cover",backgroundPosition:"center"}:{})}}><span><small>{e.year} · <SiteValue scope="app_history-concerts_page" value={e.city}/></small><strong><SiteValue scope="app_history-concerts_page" value={e.title}/></strong>{e.winner&&<span><SiteText contentId="visual:text:app_history-concerts_page:1fmguff" fallback={"Победитель · "}/>{e.winner}</span>}<em><SiteText contentId="visual:text:app_history-concerts_page:510t1o" fallback={"Открыть архив ↗"}/></em></span>{e.logo?<SiteImage src={e.logo} alt={e.title}/>:<MediaSlot contentId="visual:image:app_history-concerts_page:16ncos0" ratio="4 / 3"/>}</SiteLink>)}{upcoming.map(e=><div className="fv-history-next" key={e.id}><span><SiteText contentId="visual:text:app_history-concerts_page:u4uq1q" fallback={"Предстоящий выпуск · "}/>{e.year}</span><Link href={editionHref(e.slug)}>{localized(e.titleI18n,uiLocale)||e.city} <LinkArrow/></Link></div>)}{events===null&&<div className="fv-history-next"><span><SiteText contentId="visual:text:app_history-concerts_page:wavtl" fallback={"Следующий выпуск"}/></span><Link href="/china-2027"><SiteText contentId="visual:text:app_history-concerts_page:w1fsgy" fallback={"Flyvision China · 2027 ↗"}/></Link></div>}</main>;
}
