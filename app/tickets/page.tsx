import {localizePublicMetadata} from "@/lib/public-metadata";

import {publicText} from "@/lib/public-language";
import {getLocale} from "@/lib/locale";

import { SiteImage, SiteText, SiteValue } from "@/components/VisualContent";
import Link from "next/link";
import { getPublicEvent } from "@/lib/site-content";
import { prisma } from "@/lib/prisma";
export async function generateMetadata() {
  return localizePublicMetadata({title:"Сувенирный билет",description:"Сувенирный билет Flyvision China."}, await getLocale());
}
export const dynamic="force-dynamic";
export default async function TicketsPage(){
  const uiLocale=await getLocale();

 const event=await getPublicEvent("china-2027");
 const enabled=await prisma.siteSetting.findUnique({where:{key:"ticket.china-2027.enabled"}}).catch(()=>null);
 const available=!!(event&&event.status!=="PAST"&&event.startsAt&&event.venue&&enabled?.value===true);
 return <main className="fv-ticket-page fv-container fv-edition-china"><h1><SiteText contentId="visual:text:app_tickets_page:3pj7o9" fallback={"Сувенирный билет"}/></h1>{available?<><div className="fv-ticket-preview"><SiteImage src="/api/ticket" alt={publicText("Памятный билет Flyvision China 2027",uiLocale)}/></div><p><SiteText contentId="visual:text:app_tickets_page:a12igz" fallback={"Бесплатное памятное изображение. Не документ для входа."}/></p><a className="fv-button" href="/api/ticket" download><SiteText contentId="visual:text:app_tickets_page:us67xo" fallback={"Скачать билет"}/></a></>:<p><SiteValue scope="app_tickets_page" value={event?.status==="PAST"?"Выпуск завершён. Скачивание билета закрыто.":"Билет будет доступен после публикации подтверждённых данных выпуска."}/></p>}<Link href="/china-2027"><SiteText contentId="visual:text:app_tickets_page:12m0x0j" fallback={"О выпуске ↗"}/></Link></main>;
}
