import RosterPreview from "@/components/admin/RosterPreview";
import CountryFlag from "@/components/CountryFlag";
import { deleteRecordAction, saveParticipantAction } from "@/app/admin/actions";
import { AdminField, AdminNotice, AdminPageHeading, AdminShell } from "@/components/admin/AdminShell";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import ImageField from "@/components/admin/ImageField";
import { winnerBackgroundKey, guestKey, isKnownGuest } from "@/lib/vote-results";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";

export const dynamic = "force-dynamic";

function ParticipantForm({ events, participant }: { events: { id: string; city: string; year: number }[]; participant?: { id: string; eventId: string; name: string; countryCode: string; song: string; photoUrl: string | null; videoUrl: string | null; sortOrder: number; visible: boolean; featured: boolean; winnerBackground:string; guest: boolean } }) {
  return (
    <form action={saveParticipantAction} className="admin-record-body">
      {participant && <input type="hidden" name="id" value={participant.id} />}
      <div className="admin-form-grid">
        <label className="admin-field"><span>Выпуск</span><select name="eventId" defaultValue={participant?.eventId ?? events[0]?.id ?? ""} required>{events.map((event) => <option value={event.id} key={event.id}>{event.year} · {event.city}</option>)}</select></label>
        <AdminField label="Имя / название команды" name="name" defaultValue={participant?.name ?? ""} required />
        <AdminField label="Код страны (RU, GE, US…)" name="countryCode" defaultValue={participant?.countryCode ?? "RU"} required />
        <AdminField label="Песня / номер" name="song" defaultValue={participant?.song ?? ""} required />
        <AdminField label="Порядок выступления" name="sortOrder" type="number" defaultValue={participant?.sortOrder ?? 0} />
        <AdminField label="Фото (локальный путь)" name="photoUrl" defaultValue={participant?.photoUrl ?? ""} />
        <ImageField label="Фон при победе участника" name="winnerBackground" defaultValue={participant?.winnerBackground??""}/>
        <AdminField label="Видео-ссылка" name="videoUrl" defaultValue={participant?.videoUrl ?? ""} />
        <label className="admin-field admin-field--check"><input type="checkbox" name="visible" defaultChecked={participant?.visible ?? true} /><span>Показывать на сайте</span></label>
        <label className="admin-field admin-field--check"><input type="checkbox" name="guest" defaultChecked={participant?.guest ?? false} /><span>Гостевой номер (без голосования)</span></label>
        <label className="admin-field admin-field--check"><input type="checkbox" name="featured" defaultChecked={participant?.featured ?? false} /><span>Выделить как участника выпуска</span></label>
      </div>
      <div className="admin-record-actions"><button className="admin-primary-button" type="submit">{participant ? "Сохранить запись" : "Добавить запись"} <span>→</span></button></div>
    </form>
  );
}

export default async function AdminParticipantsPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const admin = await requireAdmin();
  const [{ saved, error }, events, participants] = await Promise.all([
    searchParams,
    prisma.event.findMany({ where:{deletedAt:null}, orderBy: { year: "desc" }, select: { id: true, city: true, year: true } }),
    prisma.participant.findMany({ where:{deletedAt:null,event:{deletedAt:null}}, orderBy: [{ sortOrder: "asc" }, { name: "asc" }], include: { event: true } }),
  ]);
  const guestSettings = await prisma.siteSetting.findMany({where:{key:{in:participants.flatMap(p=>[guestKey(p.id),winnerBackgroundKey(p.id)])}}});
  const backgrounds=new Map(guestSettings.map(s=>[s.key,typeof s.value==="string"?s.value:""]));
  const guests = new Map(guestSettings.map(g=>[g.key,g.value]));
  const isGuest = (participant: typeof participants[number]) => isKnownGuest(participant.name,participant.event.slug,guests.get(guestKey(participant.id)));
  return (
    <AdminShell active="people" email={admin.email}>
      <AdminPageHeading eyebrow="СОСТАВЫ" title="Участники и гости" description="Добавляйте исполнителей, песни, фото и порядок выступления." />
      {saved && <AdminNotice>Данные участника сохранены.</AdminNotice>}{error && <AdminNotice type="error">{error==="image"?"Выберите фото или укажите локальный путь.":"Выберите выпуск и заполните имя, страну и песню."}</AdminNotice>}
      {!participants.some(p => p.event.slug === "china-2027" && p.visible) && (
        <section className="admin-panel-card">
          <RosterPreview />
          <p>Пока состав виден только команде. Опубликовать его можно в разделе «Голосование» в Backstage.</p>
          <a href="/backstage?section=voting" className="admin-secondary-button">Открыть Backstage →</a>
        </section>
      )}
      <section className="admin-panel-card"><div className="admin-section-heading"><span>＋</span><div><h2>Новый участник или гость</h2><p>{events.length ? "Участники появятся в публичном разделе, когда выпуск будет выбран." : "Сначала создайте выпуск в соответствующем разделе."}</p></div></div>{events.length ? <ParticipantForm events={events} /> : <div className="admin-empty">Сначала создайте выпуск Flyvision.</div>}</section>
      {([false, true] as const).map(guest => <section className="admin-record-list" key={String(guest)}><h2>{guest ? "Гости концерта" : "Участники конкурса"}</h2>{participants.filter(p => isGuest(p) === guest).length ? participants.filter(p => isGuest(p) === guest).map((participant) => <details className="admin-record" key={participant.id}><summary><span className="admin-pill"><CountryFlag code={participant.countryCode}/></span><span className="admin-record-title"><strong>{participant.name}</strong><small>{participant.song} · {participant.event.year} · {participant.event.city}</small></span><span className={`admin-pill ${participant.visible ? "admin-pill--unread" : ""}`}>{participant.visible ? "На сайте" : "Скрыт"}</span></summary><ParticipantForm events={events} participant={{...participant,winnerBackground:backgrounds.get(winnerBackgroundKey(participant.id))??"",guest:isKnownGuest(participant.name,participant.event.slug,guests.get(guestKey(participant.id)))}} /><form action={deleteRecordAction} className="admin-record-actions"><input type="hidden" name="id" value={participant.id} /><input type="hidden" name="entity" value="participant" /><ConfirmSubmitButton className="admin-danger-button" message="Переместить участника в корзину?">В корзину</ConfirmSubmitButton></form></details>) : <div className="admin-empty">{guest ? "Гостей пока нет." : "Участников пока нет."}</div>}</section>)}
    </AdminShell>
  );
}
