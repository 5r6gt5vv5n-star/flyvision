import LinkArrow from "@/components/LinkArrow";
import {localizePublicMetadata} from "@/lib/public-metadata";

import {publicText} from "@/lib/public-language";
import {getLocale} from "@/lib/locale";

import { SiteBox, SiteText, SiteValue } from "@/components/VisualContent";
import Link from "next/link";
import { editionHref } from "@/lib/editions";
import { prisma } from "@/lib/prisma";
import "./journey.css";

export async function generateMetadata() {
  return localizePublicMetadata({ title:"Путешествие Flyvision", description:"Города и история выпусков Flyvision." }, await getLocale());
}
export const dynamic = "force-dynamic";
type Edition = { slug:string; city:string; country:string; year:number; status:string; coordinate?:[number,number] };
const coordinates: Record<string,[number,number]> = { "ульяновск":[48.4031,54.3142], "ulyanovsk":[48.4031,54.3142], "пекин":[116.4074,39.9042], "beijing":[116.4074,39.9042] };
const initial: Edition[] = [{slug:"flyvision-2026",city:"Ульяновск",country:"Россия",year:2026,status:"PAST",coordinate:coordinates["ульяновск"]},{slug:"china-2027",city:"Пекин",country:"Китай",year:2027,status:"UPCOMING",coordinate:coordinates["пекин"]}];
function distance(a:[number,number],b:[number,number]) {
  const rad=Math.PI/180, lat=(b[1]-a[1])*rad, lon=(b[0]-a[0])*rad;
  const h=Math.sin(lat/2)**2+Math.cos(a[1]*rad)*Math.cos(b[1]*rad)*Math.sin(lon/2)**2;
  return 6371*2*Math.asin(Math.min(1,Math.sqrt(h)));
}
export default async function JourneyPage() {
  const uiLocale=await getLocale();

  let editions=initial;
  if(process.env.DATABASE_URL) {
    try {
      const events=await prisma.event.findMany({where:{published:true,deletedAt:null},orderBy:[{year:"asc"},{startsAt:"asc"}],select:{slug:true,city:true,country:true,year:true,status:true,localName:true,conceptCity:true,conceptCountry:true,latitude:true,longitude:true}});
      editions=events.map(event=>{const conceptual=event.slug==="china-2027"&&event.localName?.includes("Пекин");const city=event.conceptCity||(conceptual?"Пекин":event.city);const coordinate=conceptual?coordinates["пекин"]:event.latitude!==null&&event.longitude!==null?[event.longitude,event.latitude] as [number,number]:coordinates[city.trim().toLowerCase()];return {...event,city,country:event.conceptCountry||(conceptual?"Китай":event.country),coordinate};});
    } catch {}
  }
  const done=editions.filter(e=>e.status==="PAST");
  const mapped=editions.filter((e):e is Edition & {coordinate:[number,number]}=>!!e.coordinate);
  const known=done.filter((e):e is Edition & {coordinate:[number,number]}=>!!e.coordinate);
  // The original Earth artwork is an oblique view. Match the route markers to its visible cities.
  const project=([lon,lat]:[number,number])=>[Math.max(28,Math.min(947,380+lon*3.5)),Math.max(245,Math.min(510,530-lat*3.8))];
  const segments=done.slice(1).flatMap((e,i)=>e.coordinate&&done[i].coordinate?[[done[i].coordinate!,e.coordinate] as const]:[]);
  const proposed=mapped.slice(1).flatMap((edition,index)=>edition.status!=="PAST"?[[mapped[index].coordinate,edition.coordinate] as const]:[]);
  const total=segments.reduce((sum,[a,b])=>sum+distance(a,b),0);
  return <main className="journey-page fv-container"><header className="journey-intro"><h1><SiteText contentId="visual:text:app_journey_page:1aoo1ao" fallback={"Путешествие Flyvision"}/></h1><p><SiteText contentId="visual:text:app_journey_page:dngknf" fallback={"История конкурса, рассказанная через города его выпусков."}/></p></header>
    <div className="journey-map">
      <SiteBox as="div" className="journey-scene" contentId="visual:image:journey:earth" style={{backgroundImage:'linear-gradient(180deg,#07122210,#05091824),url("/images/history-bg-earth.jpg")'}}>
        <svg viewBox="0 0 1000 562" aria-label={publicText("Географическая карта городов Flyvision",uiLocale)} role="img">
          <defs>
            <filter id="journey-light"><feGaussianBlur stdDeviation="5" /></filter>
            <linearGradient id="journey-flight-gradient"><stop stopColor="#b5a5f8" stopOpacity="0.25"/><stop offset=".65" stopColor="#dce7ff"/><stop offset="1" stopColor="#fff"/></linearGradient>
            <linearGradient id="journey-star-gradient"><stop stopColor="#b6c8ff" stopOpacity="0"/><stop offset="1" stopColor="#fff"/></linearGradient>
          </defs>
          <g className="journey-shooting-stars" aria-hidden="true">{[[100,55],[410,25],[765,70],[935,14]].map(([x,y],i)=><g key={i} className={`journey-star journey-star--${i+1}`} transform={`translate(${x} ${y})`}><path d="M -76 -44 L 0 0" stroke="url(#journey-star-gradient)" strokeWidth="1.7" strokeLinecap="round"/><circle r="2" fill="#fff"/></g>)}</g>
          {[...segments.map(pair=>({pair,future:false})),...proposed.map(pair=>({pair,future:true}))].map(({pair:[a,b],future},i)=>{const [x,y]=project(a),[xx,yy]=project(b);const path=`M ${x} ${y} Q ${(x+xx)/2} ${Math.min(y,yy)-82} ${xx} ${yy}`;return <g key={i}><path className={`journey-route${future?" journey-route--future":""}`} d={path}/><path className="journey-route-glow" d={path} pathLength="100"/><path className="journey-route-core" d={path} pathLength="100"/></g>})}
          {mapped.map(e=>{const [x,y]=project(e.coordinate);return <Link key={e.slug} href={editionHref(e.slug)} aria-label={`${publicText(e.city,uiLocale)}, ${e.year}`} className={`journey-dot ${e.status==="PAST"?"journey-dot--complete":"journey-dot--future"}`}><circle cx={x} cy={y} r="15" className="journey-halo"/><circle cx={x} cy={y} r="6"/><text x={x+12} y={y-10}>{publicText(e.city,uiLocale)}</text><text x={x+12} y={y+13} className="journey-year">{e.year}</text></Link>})}
        </svg>
      </SiteBox>
      <div className="journey-key"><span><SiteText contentId="visual:text:app_journey_page:1wpwzff" fallback={"● Завершённый выпуск"}/></span><span><SiteText contentId="visual:text:app_journey_page:i2a44z" fallback={"○ Будущий выпуск"}/></span></div>
    </div>
    <div className="journey-stats">{[["Конкурсов",done.length],["Городов",new Set(done.map(e=>e.city)).size],["Стран",new Set(done.map(e=>e.country)).size],["Расстояние",Math.round(total).toLocaleString(uiLocale)+" "+publicText("км",uiLocale)]].map(([label,value])=><div key={label}><strong>{value}</strong><span><SiteValue scope="app_journey_page" value={label}/></span></div>)}</div>
    <p className="journey-caption"><SiteText contentId="visual:text:app_journey_page:sxthay" fallback={"Расстояние — сумма кратчайших географических дуг между городами завершённых выпусков. Города отражают айдентику конкурсов."}/><SiteValue scope="app_journey_page" value={known.length<done.length?" Для части выпусков координаты ещё не добавлены.":""}/></p>
    <section className="journey-history"><h2><SiteText contentId="visual:text:app_journey_page:uxih9q" fallback={"Хронология"}/></h2>{editions.map(e=><Link key={e.slug} href={editionHref(e.slug)}><span>{e.year}</span><strong><SiteValue scope="app_journey_page" value={e.city}/></strong><small>{publicText(e.status==="PAST"?"Завершён":e.status==="LIVE"?"Проходит сейчас":"Предстоящий",uiLocale)}</small><span aria-hidden="true"><LinkArrow/></span></Link>)}</section>
  </main>;
}
