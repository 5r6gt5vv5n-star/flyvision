import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { AdminShell, AdminPageHeading } from "@/components/admin/AdminShell";
import { restoreRecordAction } from "@/app/admin/actions";
import { localized } from "@/lib/site-content";
export const dynamic="force-dynamic";
export default async function Trash(){
  const admin=await requireAdmin();
  const [events,participants,news,videos,albums]=await Promise.all([
    prisma.event.findMany({where:{deletedAt:{not:null}}}),prisma.participant.findMany({where:{deletedAt:{not:null}}}),
    prisma.news.findMany({where:{deletedAt:{not:null}}}),prisma.video.findMany({where:{deletedAt:{not:null}}}),prisma.album.findMany({where:{deletedAt:{not:null}}}),
  ]);
  const items=[...events.map(e=>({id:e.id,title:localized(e.titleI18n),entity:"event",date:e.deletedAt})),...participants.map(e=>({id:e.id,title:e.name,entity:"participant",date:e.deletedAt})),...news.map(e=>({id:e.id,title:localized(e.titleI18n),entity:"news",date:e.deletedAt})),...videos.map(e=>({id:e.id,title:localized(e.titleI18n),entity:"video",date:e.deletedAt})),...albums.map(e=>({id:e.id,title:localized(e.titleI18n),entity:"album",date:e.deletedAt}))];
  const labels:Record<string,string>={event:"Выпуск",participant:"Участник",news:"Новость",video:"Видео",album:"Альбом"};
  return <AdminShell email={admin.email} active="trash"><AdminPageHeading title="Корзина" description="Материалы хранятся до восстановления."/><section className="admin-panel-card">{items.length?items.map(item=><form action={restoreRecordAction} key={item.entity+item.id} className="admin-record-actions"><input type="hidden" name="entity" value={item.entity}/><input type="hidden" name="id" value={item.id}/><span>{labels[item.entity]} · {item.title||"Без названия"} · {item.date?.toLocaleDateString("ru-RU")}</span><button>Восстановить</button></form>):<p>Корзина пуста.</p>}</section></AdminShell>;
}
