import { winterSettings, winterKey } from "@/lib/winter";
import { revalidatePath } from "next/cache";
import WinterSwitch from "./WinterSwitch";
import LinkArrow from "@/components/LinkArrow";
import { prisma } from "@/lib/prisma";
import { changePasswordAction, saveTicketAvailabilityAction, createBackupAction, saveMaintenanceAction } from "@/app/admin/actions";
import { AdminField, AdminNotice, AdminPageHeading, AdminShell } from "@/components/admin/AdminShell";
import { requireAdmin } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

async function saveWinter(value:boolean) {
  "use server";
  await requireAdmin();
  if(typeof value!=="boolean") throw Error("Некорректное значение");
  await prisma.siteSetting.upsert({where:{key:winterKey}, create:{key:winterKey,value}, update:{value}});
  revalidatePath("/", "layout");
}

export default async function AdminSettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string;ticket?:string;backup?:string;maintenance?:string }> }) {
  const admin = await requireAdmin();
  const { saved, error, ticket, backup, maintenance } = await searchParams;
  const winter = await winterSettings();
  const maintenanceSetting=await prisma.siteSetting.findUnique({where:{key:"site.maintenance"}});
  const maintenanceMessage=typeof maintenanceSetting?.value==="string"?maintenanceSetting.value:"";
  const lastBackup=await prisma.backup.findFirst({orderBy:{createdAt:"desc"}});
  const ticketEnabled=await prisma.siteSetting.findUnique({where:{key:"ticket.china-2027.enabled"}});
  return (
    <AdminShell active="settings" email={admin.email}>
      <AdminPageHeading eyebrow="ДОСТУП И БЕЗОПАСНОСТЬ" title="Настройки администратора" description="В панели нет публичной регистрации. Первый аккаунт создаётся командой в локальном терминале." />
      {saved && <AdminNotice>Пароль изменён.</AdminNotice>}
      {error && <AdminNotice type="error">{error==="ticket"?"Сначала подтвердите дату и площадку выпуска.":error === "length" ? "Новый пароль должен быть от 12 до 200 символов." : "Текущий пароль не подошёл."}</AdminNotice>}
      <section className="admin-panel-card"><div className="admin-section-heading"><span>01</span><div><h2>Учётная запись</h2><p>{admin.email}</p></div></div><form action={changePasswordAction} className="admin-form-grid"><AdminField label="Текущий пароль" name="currentPassword" type="password" required /><AdminField label="Новый пароль (не менее 12 символов)" name="newPassword" type="password" required /><div className="admin-save-row"><span /><button className="admin-primary-button" type="submit">Изменить пароль <span>→</span></button></div></form></section>
      <WinterSwitch initial={winter} save={saveWinter}/>
      <section id="maintenance" className="admin-panel-card"><h2>Режим технических работ</h2><p><strong>{maintenanceMessage?"Публичный сайт закрыт":"Публичный сайт открыт"}</strong></p><p><a href="/maintenance" target="_blank" rel="noopener noreferrer">Предпросмотр экрана технических работ <LinkArrow/></a></p>{maintenance&&<AdminNotice type={maintenance==="ok"?"success":"error"}>{maintenance==="ok"?"Настройка сохранена.":"Не удалось изменить режим технических работ. Повторите попытку."}</AdminNotice>}<form action={saveMaintenanceAction.bind(null,true)}><label className="admin-field"><span>Сообщение для посетителей</span><textarea name="maintenanceMessage" defaultValue={maintenanceMessage}/></label><div className="voting-button-row"><button className="admin-primary-button">{maintenanceMessage?"Обновить сообщение":"Закрыть публичный сайт"}</button>{maintenanceMessage&&<button formAction={saveMaintenanceAction.bind(null,false)} className="admin-secondary-button">Открыть публичный сайт</button>}</div></form></section>
      <section className="admin-panel-card"><h2>Резервная копия</h2><p>{lastBackup?"Последняя копия: "+lastBackup.createdAt.toLocaleString("ru-RU"):"Резервных копий пока нет."}</p>{backup&&<AdminNotice type={backup==="ok"?"success":"error"}>{backup==="ok"?"Копия сохранена.":backup==="config"?"Укажите отдельное хранилище и ключ шифрования в окружении.":"Не удалось создать копию."}</AdminNotice>}<form action={createBackupAction}><button>Создать резервную копию</button></form></section>
      <section className="admin-panel-card"><h2>Сувенирный билет</h2>{ticket&&<AdminNotice>Доступность сохранена.</AdminNotice>}<form action={saveTicketAvailabilityAction}><label><input name="ticketEnabled" type="checkbox" defaultChecked={ticketEnabled?.value===true}/> Разрешить скачивание билета China 2027</label><button>Сохранить</button></form></section>
      <section className="admin-panel-card"><div className="admin-section-heading"><span>02</span><div><h2>Приватность и доступ</h2><p>Панель закрыта от публичного просмотра. Сессия живёт 12 часов, пароль хранится в виде стойкого хеша Argon2id. Вход и изменения доступны только существующему администратору.</p></div></div><p className="admin-dashboard-footnote">Обращения посетителей не удаляются автоматически. Для полного удаления используйте раздел «Обращения».</p></section>
    </AdminShell>
  );
}
