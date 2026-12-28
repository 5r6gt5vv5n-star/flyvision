import RecordList from "@/components/admin/RecordList";
import { deleteRecordAction, saveNewsAction } from "@/app/admin/actions";
import { AdminField, AdminNotice, AdminPageHeading, AdminShell } from "@/components/admin/AdminShell";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { localized } from "@/lib/site-content";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";

export const dynamic = "force-dynamic";

function NewsForm({ item,events }: { events:{id:string;year:number;city:string}[]; item?: { id: string; slug: string; category: string | null; size: string; accent: string; sortOrder: number; titleI18n: unknown; excerptI18n: unknown; bodyI18n: unknown; coverUrl: string | null; published: boolean; publishedAt:Date|null; eventId:string|null } }) {
  return (
    <form action={saveNewsAction} className="admin-record-body">
      {item && <input type="hidden" name="id" value={item.id} />}
      <div className="admin-form-grid">
        <AdminField label="Заголовок" name="title" defaultValue={item ? localized(item.titleI18n) : ""} required />
        <AdminField label="Заголовок (EN)" name="titleEn" defaultValue={item?localized(item.titleI18n,"en"):""}/>
        <label className="admin-field"><span>Выпуск</span><select name="eventId" defaultValue={item?.eventId??""}><option value="">Общая новость</option>{events.map(e=><option key={e.id} value={e.id}>{e.year} · {e.city}</option>)}</select></label>
        <AdminField label="Публикация (дата и время UTC, при включённой публикации)" name="publishedAt" type="datetime-local" defaultValue={item?.publishedAt?.toISOString().slice(0,16)??""}/>
        <AdminField label="Короткий адрес новости" name="slug" defaultValue={item?.slug ?? ""} placeholder="istoriya-flyvision" required />
        <AdminField label="Категория" name="category" defaultValue={item?.category ?? "FLYVISION"} />
        <AdminField label="Порядок на странице" name="sortOrder" type="number" defaultValue={item?.sortOrder ?? 0} />
        <AdminField label="Фото (путь в public)" name="coverUrl" defaultValue={item?.coverUrl ?? ""} />
        <label className="admin-field"><span>Размер карточки</span><select name="size" defaultValue={item?.size ?? "small"}><option value="big">Большая</option><option value="small">Компактная</option></select></label>
        <label className="admin-field"><span>Цвет карточки</span><select name="accent" defaultValue={item?.accent ?? "purple"}><option value="purple">Фиолетовый</option><option value="red">Красный</option></select></label>
        <label className="admin-field admin-field--check"><input type="checkbox" name="published" defaultChecked={item?.published ?? false} /><span>Опубликовать новость</span></label>
        <label className="admin-field"><span>Короткое описание</span><textarea name="excerpt" defaultValue={item ? localized(item.excerptI18n) : ""} maxLength={500} /></label>
        <label className="admin-field"><span>Короткое описание (EN)</span><textarea name="excerptEn" defaultValue={item?localized(item.excerptI18n,"en"):""} maxLength={500}/></label>
        <label className="admin-field"><span>Текст новости (EN)</span><textarea name="bodyEn" defaultValue={item?localized(item.bodyI18n,"en"):""} maxLength={12000}/></label>
        <label className="admin-field"><span>Текст новости</span><textarea name="body" defaultValue={item ? localized(item.bodyI18n) : ""} maxLength={12000} /></label>
      </div>
      <div className="admin-record-actions"><button className="admin-primary-button" type="submit">{item ? "Сохранить новость" : "Создать новость"} <span>→</span></button></div>
    </form>
  );
}

export default async function AdminNewsPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const admin = await requireAdmin();
  const [{ saved, error }, items, events] = await Promise.all([searchParams, prisma.news.findMany({where:{deletedAt:null},orderBy:[{sortOrder:"asc"},{publishedAt:"desc"}]}),prisma.event.findMany({where:{deletedAt:null},select:{id:true,year:true,city:true}})]);
  return (
    <AdminShell active="news" email={admin.email}>
      <AdminPageHeading eyebrow="РЕДАКЦИЯ" title="Новости и истории" description="Черновики видны только в панели. После публикации новость появится в публичной ленте." />
      {saved && <AdminNotice>Новость сохранена.</AdminNotice>}{error && <AdminNotice type="error">Заполните заголовок и адрес новости.</AdminNotice>}
      <details className="admin-panel-card work-create"><summary>＋ Написать новость</summary><NewsForm events={events} /></details>
      <RecordList placeholder="Заголовок или адрес новости" empty="Новостей пока нет" rows={items.map(item=>({id:item.id,text:[localized(item.titleI18n),item.slug,item.category].join(" "),group:item.published?"На сайте":"Черновики",content:<details className="admin-record" key={item.id}><summary><span className={`admin-pill ${item.published ? "admin-pill--unread" : ""}`}>{item.published ? item.publishedAt&&item.publishedAt>new Date()?"Запланирована":"Опубликована" : "Черновик"}</span><span className="admin-record-title"><strong>{localized(item.titleI18n) || item.slug}</strong><small>/news/{item.slug}</small></span><span className="admin-pill">{item.size === "big" ? "Большая" : "Компактная"}</span></summary><NewsForm events={events} item={item} /><form action={deleteRecordAction} className="admin-record-actions"><input type="hidden" name="id" value={item.id} /><input type="hidden" name="entity" value="news" /><ConfirmSubmitButton className="admin-danger-button" message="Переместить новость в корзину?">В корзину</ConfirmSubmitButton></form></details>}))}/>
    </AdminShell>
  );
}
