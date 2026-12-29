import { storageStatus, backupStatus } from "@/lib/security-status";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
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
  const lastBackup = await prisma.backup.findFirst({orderBy:{createdAt:"desc"}, select:{createdAt:true}});
  const vercel = process.env.VERCEL === "1";
  const [connection] = await prisma.$queryRaw<{ssl:boolean}[]>`
    SELECT ssl FROM pg_catalog.pg_stat_ssl WHERE pid = pg_backend_pid()
  `.catch(() => []);
  const tls = connection?.ssl === true ? "PostgreSQL подтверждает TLS для текущего соединения."
    : connection?.ssl === false ? "PostgreSQL не видит TLS на последнем участке соединения. Проверьте настройки базы и прокси."
    : "Не удалось получить статус TLS от PostgreSQL.";
  const ticketEnabled=await prisma.siteSetting.findUnique({where:{key:"ticket.china-2027.enabled"}});
  return (
    <AdminShell active="settings" email={admin.email}>
      <AdminPageHeading title="Настройки"/>
      <nav className="work-tabs" aria-label="Настройки">
        <a href="#design">Оформление</a><a href="#tickets">Билеты</a><a href="#account">Пароль</a><a href="#security">Безопасность</a><a href="#backup">Резервная копия</a><a href="#maintenance">Техработы</a>
      </nav>
      {saved && <AdminNotice>Пароль изменён.</AdminNotice>}
      {error && <AdminNotice type="error">{error==="limit"?"Слишком много попыток. Попробуйте через минуту.":error==="ticket"?"Сначала подтвердите дату и площадку выпуска.":error === "length" ? "Новый пароль должен быть от 12 до 200 символов." : "Текущий пароль не подошёл."}</AdminNotice>}
      <WinterSwitch initial={winter} save={saveWinter}/>
      <section id="tickets" className="admin-panel-card"><h2>Сувенирный билет</h2>{ticket&&<AdminNotice>Доступность сохранена.</AdminNotice>}<form action={saveTicketAvailabilityAction}><label className="admin-field admin-field--check"><input name="ticketEnabled" type="checkbox" defaultChecked={ticketEnabled?.value===true}/> Разрешить скачивание билета China 2027</label><button className="admin-primary-button">Сохранить</button></form></section>
      <section id="account" className="admin-panel-card"><div className="admin-section-heading"><div><h2>Пароль администратора</h2><p>{admin.email}</p></div></div><form action={changePasswordAction} className="admin-form-grid"><AdminField label="Текущий пароль" name="currentPassword" type="password" required /><AdminField label="Новый пароль (не менее 12 символов)" name="newPassword" type="password" required /><div className="admin-save-row"><span /><button className="admin-primary-button" type="submit">Изменить пароль <span>→</span></button></div></form></section>
      <section id="security" className="admin-panel-card">
        <h2>Безопасность</h2>
        <p><strong>База данных.</strong> {tls} Доступ извне и правила сети проверяются у провайдера.</p>
        <p><strong>Файлы.</strong> {storageStatus(process.env)}</p>
        <p><strong>Вход в панель.</strong> При смене пароля старые сеансы закрываются.</p>
        <a className="admin-secondary-button" href="/admin/activity">Открыть журнал входов <LinkArrow/></a>
      </section>
      <section id="backup" className="admin-panel-card">
        <h2>Резервная копия</h2>
        <p>{backupStatus(lastBackup?.createdAt ?? null, Date.now())}</p>
        <p>Архив Flyvision включает базу и локальные файлы. Для объектов S3 нужна отдельная копия. Копии провайдера в этом журнале не отображаются.</p>
        {vercel ? <p>На Vercel диск временный. Запускайте копирование на сервере с постоянным хранилищем.</p> : <>
          {backup && <AdminNotice type={backup==="ok"?"success":"error"}>{backup==="ok"?"Архив сохранён и проверен.":backup==="config"?"Укажите отдельное хранилище и ключ шифрования в окружении.":"Не удалось создать или проверить архив."}</AdminNotice>}
          <form action={createBackupAction}><button className="admin-secondary-button">Создать резервную копию</button></form>
        </>}
      </section>
      <section id="maintenance" className="admin-panel-card"><h2>Режим технических работ</h2><p><strong>{maintenanceMessage?"Публичный сайт закрыт":"Публичный сайт открыт"}</strong></p><p><a href="/maintenance" target="_blank" rel="noopener noreferrer">Предпросмотр экрана технических работ <LinkArrow/></a></p>{maintenance&&<AdminNotice type={maintenance==="ok"?"success":"error"}>{maintenance==="ok"?"Настройка сохранена.":"Не удалось изменить режим технических работ. Повторите попытку."}</AdminNotice>}<form action={saveMaintenanceAction.bind(null,true)}><label className="admin-field"><span>Сообщение для посетителей</span><textarea name="maintenanceMessage" maxLength={500} placeholder="Мы обновляем сайт. Пожалуйста, зайдите немного позже." defaultValue={maintenanceMessage}/></label><div className="voting-button-row">{maintenanceMessage?<button className="admin-primary-button">Обновить сообщение</button>:<ConfirmSubmitButton className="admin-danger-button" message="Закрыть сайт для посетителей до окончания технических работ?">Закрыть публичный сайт</ConfirmSubmitButton>}{maintenanceMessage&&<button formAction={saveMaintenanceAction.bind(null,false)} className="admin-secondary-button">Открыть публичный сайт</button>}</div></form></section>
      <section className="admin-panel-card"><div className="admin-section-heading"><div><h2>Приватность и доступ</h2><p>Панель закрыта от публичного просмотра. Через 12 часов потребуется снова войти в панель.</p></div></div><p className="admin-dashboard-footnote">Обращения посетителей не удаляются автоматически. Для полного удаления используйте раздел «Обращения».</p></section>
    </AdminShell>
  );
}
