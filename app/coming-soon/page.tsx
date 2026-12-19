import { getLocale } from "@/lib/locale";
import Link from "next/link";
export const dynamic="force-dynamic";
export const metadata={title:"Скоро · Flyvision",robots:{index:false,follow:true}};
export default async function ComingSoon(){const en=(await getLocale())==="en";return <main className="fv-media-page fv-container coming-soon-page"><h1>{en?"Coming soon":"Скоро информация появится"}</h1><p>{en?"We are preparing this page. Check back soon.":"Мы готовим эту страницу. Загляните позже."}</p><Link className="fv-button" href="/">{en?"Home":"На главную"}</Link></main>;}
