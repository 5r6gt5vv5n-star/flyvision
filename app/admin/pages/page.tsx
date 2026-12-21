import {isBeijingSection} from "@/lib/beijing-sections";
import LinkArrow from "@/components/LinkArrow";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { publicPages, visibilityKey, isPublicPagePath } from "@/lib/public-pages";
import { AdminShell, AdminPageHeading } from "@/components/admin/AdminShell";
import "@/app/backstage/backstage.css";
import { revalidatePath } from "next/cache";

export const dynamic = "force-dynamic";
async function changeVisibility(path: string, visible: boolean) {
  "use server";
  const admin = await requireAdmin();
  if (!isPublicPagePath(path)) return;
  const key = visibilityKey(path);
  await prisma.$transaction([
    prisma.siteSetting.upsert({where:{key},create:{key,value:visible},update:{value:visible}}),
    prisma.adminAuditLog.create({data:{actorEmail:admin.email,action:"page-visibility",entity:"site",entityId:path,details:{visible}}}),
  ]);
  revalidatePath("/admin/pages");
  revalidatePath(path);
  if(isBeijingSection(path))revalidatePath("/china-2027");
}
export default async function Pages() {
  const admin = await requireAdmin();
  const [settings,events,people,news] = await Promise.all([
    prisma.siteSetting.findMany({where:{key:{startsWith:"site.page.visible:"}}}),
    prisma.event.findMany({where:{deletedAt:null},select:{slug:true,year:true,city:true}}),
    prisma.participant.findMany({where:{deletedAt:null,event:{deletedAt:null}},select:{id:true,name:true,event:{select:{slug:true}}}}),
    prisma.news.findMany({where:{deletedAt:null},select:{slug:true,titleI18n:true,event:{select:{slug:true}}}}),
  ]);
  const pages = new Map<string,string>(publicPages);
  for(const event of events) pages.set(`/editions/${event.slug}`, `${event.year} — ${event.city} (страница выпуска)`);
  for(const person of people) pages.set(`/editions/${person.event.slug}/participants/${person.id}`,person.name);
  for(const item of news){
    const title = typeof item.titleI18n === "object" && item.titleI18n && !Array.isArray(item.titleI18n) && typeof item.titleI18n.ru === "string" ? item.titleI18n.ru : item.slug;
    if(!pages.has(`/news/${item.slug}`)) pages.set(`/news/${item.slug}`,title);
    if(item.event?.slug==="china-2027") pages.set(`/china-2027/news/${item.slug}`, `${title} · China 2027`);
  }
  const statuses=new Map(settings.map(s=>[s.key,s.value]));
  return <AdminShell email={admin.email} active="pages"><AdminPageHeading title="Видимость страниц" description="Скрытая страница остаётся доступной по адресу и показывает сообщение о скором появлении информации."/>
    <div className="panel-shortcuts"><Link href="/admin/pages/text">Редактировать тексты страниц</Link></div>
    <section className="admin-panel-card"><div className="backstage-table-scroll"><table className="backstage-data-table page-visibility-table"><thead><tr><th>Страница</th><th>Статус</th><th>Действие</th></tr></thead><tbody>
      {[...pages].map(([path,label])=>{const status=statuses.get(visibilityKey(path)),draft=isBeijingSection(path),visible=draft?status===true:status!==false;return <tr key={path}><td><Link href={visible?path:path+"?preview=1"} target="_blank">{label} <LinkArrow/></Link><small>{path}</small></td><td><span className={`admin-pill${visible?" admin-pill--unread":""}`}>{visible?"На сайте":"Скоро"}</span></td><td><div className="page-edit-actions">{draft&&<Link className="admin-secondary-button" href={`/admin/site?page=${encodeURIComponent(path)}`}>Оформить</Link>}<Link className="admin-secondary-button" href={`/admin/pages/text?page=${encodeURIComponent(path)}`}>Изменить текст</Link><form action={changeVisibility.bind(null,path,!visible)}><button className="admin-secondary-button">{visible?"Скрыть":"Показать"}</button></form></div></td></tr>;})}
    </tbody></table></div></section>
  </AdminShell>;
}
