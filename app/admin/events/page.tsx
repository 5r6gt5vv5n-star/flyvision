import { deleteRecordAction, saveEventAction } from "@/app/admin/actions";
import { AdminField, AdminNotice, AdminPageHeading, AdminShell } from "@/components/admin/AdminShell";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { localized } from "@/lib/site-content";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";

export const dynamic = "force-dynamic";

function EventForm({ event }: { event?: { id: string; slug: string; year: number; city: string; country: string; localName: string | null; venue: string | null; startsAt: Date | null; status: string; accent: string; titleI18n: unknown; published:boolean; conceptCity:string|null; conceptCountry:string|null; latitude:number|null; longitude:number|null; logoUrl:string|null; heroUrl:string|null; descriptionI18n:unknown } }) {
  const title = event ? localized(event.titleI18n) : "";
  return (
    <form action={saveEventAction} className="admin-record-body">
      {event && <input type="hidden" name="id" value={event.id} />}
      <div className="admin-form-grid">
        <AdminField label="Название" name="title" defaultValue={title} required />
        <AdminField label="Название (EN)" name="titleEn" defaultValue={event?localized(event.titleI18n,"en"):""}/>
        <label className="admin-field admin-field--check"><input type="checkbox" name="published" defaultChecked={event?.published??false}/><span>Опубликовать выпуск</span></label>
        <AdminField label="Город в оформлении" name="conceptCity" defaultValue={event?.conceptCity??""}/>
        <AdminField label="Страна в оформлении" name="conceptCountry" defaultValue={event?.conceptCountry??""}/>
        <AdminField label="Широта города на карте" name="latitude" defaultValue={event?.latitude??""}/>
        <AdminField label="Долгота города на карте" name="longitude" defaultValue={event?.longitude??""}/>
        <AdminField label="Логотип (путь в public)" name="logoUrl" defaultValue={event?.logoUrl??""}/>
        <AdminField label="Hero (путь в public)" name="heroUrl" defaultValue={event?.heroUrl??""}/>
        <label className="admin-field"><span>Описание выпуска</span><textarea name="description" defaultValue={event?localized(event.descriptionI18n):""}/></label>
        <label className="admin-field"><span>Описание (EN)</span><textarea name="descriptionEn" defaultValue={event?localized(event.descriptionI18n,"en"):""}/></label>
        <AdminField label="Адрес в URL (латиницей)" name="slug" defaultValue={event?.slug ?? "flyvision-2026"} required />
        <AdminField label="Год" name="year" type="number" defaultValue={event?.year ?? 2026} required />
        <AdminField label="Город выпуска" name="city" defaultValue={event?.city ?? "Ульяновск"} required />
        <AdminField label="Страна выпуска" name="country" defaultValue={event?.country ?? "Россия"} required />
        <AdminField label="Название на местном языке" name="localName" defaultValue={event?.localName ?? ""} />
        <AdminField label="Площадка и адрес" name="venue" defaultValue={event?.venue ?? ""} />
        <AdminField label="Дата и время" name="startsAt" type="datetime-local" defaultValue={event?.startsAt ? new Date(event.startsAt.getTime() - event.startsAt.getTimezoneOffset() * 60000).toISOString().slice(0, 16) : ""} />
        <label className="admin-field"><span>Статус</span><select name="status" defaultValue={event?.status ?? "PAST"}><option value="UPCOMING">Предстоящий</option><option value="LIVE">Идёт сейчас</option><option value="PAST">Завершён</option></select></label>
        <AdminField label="Цвет акцента" name="accent" defaultValue={event?.accent ?? "#806b98"} />
      </div>
      <div className="admin-record-actions"><button className="admin-primary-button" type="submit">{event ? "Сохранить выпуск" : "Создать выпуск"} <span>→</span></button></div>
    </form>
  );
}

export default async function AdminEventsPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const admin = await requireAdmin();
  const [{ saved, error }, events] = await Promise.all([searchParams, prisma.event.findMany({ where:{deletedAt:null}, orderBy: { year: "desc" }, include: { _count: { select: { participants: true } } } })]);
  return (
    <AdminShell active="events" email={admin.email}>
      <AdminPageHeading eyebrow="КОНЦЕРТЫ И ВЫПУСКИ" title="Выпуски Flyvision" description="Редактируйте место, дату и статус каждого выпуска." />
      {saved && <AdminNotice>Выпуск сохранён.</AdminNotice>}{error && <AdminNotice type="error">Проверьте обязательные поля выпуска.</AdminNotice>}
      <section className="admin-panel-card"><div className="admin-section-heading"><span>＋</span><div><h2>Новый выпуск</h2><p>Создайте выпуск, чтобы затем добавлять к нему участников.</p></div></div><EventForm /></section>
      <section className="admin-record-list">
        {events.length ? events.map((event) => <details className="admin-record" key={event.id}><summary><span className="admin-pill">{event.year}</span><span className="admin-record-title"><strong>{localized(event.titleI18n) || event.city}</strong><small>{event.city}, {event.country} · {event._count.participants} участников</small></span><span className="admin-pill">{!event.published ? "Черновик" : event.status === "PAST" ? "Завершён" : event.status === "LIVE" ? "В эфире" : "Скоро"}</span></summary><EventForm event={event} /><form action={deleteRecordAction} className="admin-record-actions"><input type="hidden" name="id" value={event.id} /><input type="hidden" name="entity" value="event" /><ConfirmSubmitButton className="admin-danger-button" message="Переместить выпуск в корзину?">В корзину</ConfirmSubmitButton></form></details>) : <div className="admin-empty">Выпусков пока нет. Создайте первый выше.</div>}
      </section>
    </AdminShell>
  );
}
