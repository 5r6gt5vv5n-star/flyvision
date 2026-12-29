import { newsMetadata } from "@/lib/news-metadata";

import {recordVisualId} from "@/lib/visual-content";
import {getLocale} from "@/lib/locale";
import { SiteText } from "@/components/VisualContent";
import { publishedNewsWhere } from "@/lib/site-content";
import {notFound} from 'next/navigation';
import Link from 'next/link';
import {prisma} from '@/lib/prisma';
import {localized} from '@/lib/site-content';
import MediaSlot from '@/components/MediaSlot';
export const dynamic='force-dynamic';
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  return newsMetadata((await params).slug, true);
}

export default async function ChinaArticle({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const item=process.env.DATABASE_URL?await prisma.news.findFirst({where:{...publishedNewsWhere(),slug,event:{slug:'china-2027',published:true,deletedAt:null}}}).catch(()=>null):null;if(!item)notFound();const locale=await getLocale();const field=(property:string)=>recordVisualId("news",item.id,property);return <main className="fv-media-page fv-container"><Link href="/china-2027/news"><SiteText contentId="visual:text:app_china-2027_news_slug_page:13tbewb" fallback={"← Новости выпуска"}/></Link><h1><SiteText contentId={field("titleI18n")} fallback={localized(item.titleI18n,locale)}/></h1><MediaSlot contentId={field("coverUrl")} src={item.coverUrl} ratio="16 / 9"/><p><SiteText contentId={field("excerptI18n")} fallback={localized(item.excerptI18n,locale)}/></p><div className="managed-news-body"><SiteText contentId={field("bodyI18n")} fallback={localized(item.bodyI18n,locale)}/></div></main>}
