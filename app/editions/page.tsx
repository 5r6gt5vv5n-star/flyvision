import {localizePublicMetadata} from "@/lib/public-metadata";

import {getLocale} from "@/lib/locale";

import { SiteBox, SiteImage, SiteText, SiteValue } from "@/components/VisualContent";
import Link from "next/link";
import { getPublishedEvents,localized,localImagePath } from "@/lib/site-content";
import { editionHref } from "@/lib/editions";
import MediaSlot from "@/components/MediaSlot";
export async function generateMetadata() {
  return localizePublicMetadata({title:"Выпуски",description:"Концерты и новые выпуски Flyvision."}, await getLocale());
}
export const dynamic="force-dynamic";
export default async function EditionsPage(){
  const uiLocale=await getLocale();

  const events=await getPublishedEvents();
  const cards=events===null?[
    {slug:"flyvision-2026",title:"Первый концерт",city:"Ульяновск",year:2026,hero:"/images/flyvision-bg-purple.jpg",logo:"/images/flyvision-2026-logo.png"},
    {slug:"china-2027",title:"Flyvision China",city:"Пекин",year:2027,hero:"/images/china-bg-2.jpg",logo:"/images/china-2027-logo.png"},
  ]:events.map(e=>({slug:e.slug,title:localized(e.titleI18n,uiLocale)||e.city,city:e.conceptCity||(e.slug==="china-2027"?"Пекин":e.city),year:e.year,hero:localImagePath(e.heroUrl,e.slug==="china-2027"?"/images/china-bg-2.jpg":e.slug==="flyvision-2026"?"/images/flyvision-bg-purple.jpg":""),logo:localImagePath(e.logoUrl,e.slug==="china-2027"?"/images/china-2027-logo.png":e.slug==="flyvision-2026"?"/images/flyvision-2026-logo.png":"")}));
  return <main className="signature-page signature-container"><h1 className="signature-page-title"><SiteText contentId="visual:text:app_editions_page:1uyj2la" fallback={"Выпуски Flyvision"}/></h1><div className="signature-editorial-grid signature-edition-grid">{cards.map(e=><Link key={e.slug} href={editionHref(e.slug)} className="signature-editorial-card"><SiteBox as="div" className="signature-edition-image" style={{backgroundImage:e.hero?`url("${e.hero}")`:undefined}}>{e.logo?<SiteImage src={e.logo} alt={e.title}/>:<MediaSlot contentId="visual:image:app_editions_page:16ncos0" ratio="4 / 3"/>}</SiteBox><h2><SiteValue scope="app_editions_page" value={e.title}/></h2><p><SiteValue scope="app_editions_page" value={e.city}/> · {e.year}</p></Link>)}</div><Link href="/history-concerts" className="signature-text-link"><SiteText contentId="visual:text:app_editions_page:1o7gt5b" fallback={"История концертов →"}/></Link></main>;
}
