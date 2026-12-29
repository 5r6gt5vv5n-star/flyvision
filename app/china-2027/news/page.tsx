import { pageMetadata } from "@/lib/seo";

import {getLocale} from "@/lib/locale";

import { SiteText } from "@/components/VisualContent";
import Link from 'next/link';
import { publishedNewsWhere } from "@/lib/site-content";
import { prisma } from '@/lib/prisma';
import { localized } from '@/lib/site-content';
import MediaSlot from '@/components/MediaSlot';
export const dynamic='force-dynamic';
export async function generateMetadata() {
  const locale = await getLocale();
  return pageMetadata("/china-2027/news", locale,
    locale === "en" ? "Flyvision China 2027 news" : "Новости Flyvision China 2027",
    locale === "en" ? "Follow preparations for Flyvision China 2027 and explore stories about Beijing and the symbols of China." : "Новости подготовки Flyvision China 2027, истории о Пекине и символах Китая.",
  );
}
export default async function ChinaNews(){
  const uiLocale=await getLocale();
const news=process.env.DATABASE_URL?await prisma.news.findMany({where:{...publishedNewsWhere(),event:{slug:'china-2027',published:true,deletedAt:null}},orderBy:{publishedAt:'desc'}}).catch(()=>[]):[];return <main className="fv-media-page fv-container"><p className="fv-eyebrow"><SiteText contentId="visual:text:app_china-2027_news_page:1we7wkn" fallback={"Flyvision China · 2027"}/></p><h1><SiteText contentId="visual:text:app_china-2027_news_page:eqipnn" fallback={"Новости выпуска"}/></h1>{news.length?<div className="fv-media-grid">{news.map(n=><Link className="fv-media-card" key={n.id} href={`/china-2027/news/${n.slug}`}><MediaSlot contentId={`visual:record:news:${n.id}:coverUrl`} src={n.coverUrl}/><h3>{localized(n.titleI18n,uiLocale)}</h3></Link>)}</div>:<p className="fv-media-intro"><SiteText contentId="visual:text:app_china-2027_news_page:1u5zsl4" fallback={"Опубликованных новостей пока нет."}/></p>}</main>}
