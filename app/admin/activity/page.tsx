import { AdminPageHeading, AdminShell } from "@/components/admin/AdminShell";
import { requireAdmin } from "@/lib/admin-auth";
import { restoreRevisionAction } from "@/app/admin/actions";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminActivityPage() {
  const admin = await requireAdmin();
  const actions: Record<string,string> = {
    success: "Успешный вход", failed: "Ошибка входа", locked: "Вход заблокирован", limited: "Превышен лимит",
  };
  const entries = await prisma.adminAuditLog.findMany({
    where: { entity: "sign-in" }, orderBy: { createdAt: "desc" }, take: 100,
  });
  const errors = new Map<string,number>();
  for (const entry of entries) {
    const key = entry.actorEmail + entry.entityId;
    if (entry.action !== "success") errors.set(key, (errors.get(key) ?? 0) + 1);
  }
  const logs = await prisma.adminAuditLog.findMany({ where: { entity: { not: "sign-in" } }, orderBy: { createdAt: "desc" }, take: 100 });
  const revisions=await prisma.contentRevision.findMany({orderBy:{createdAt:"desc"},take:100});
  return (
    <AdminShell active="activity" email={admin.email}>
      <AdminPageHeading eyebrow="ЖУРНАЛ АДМИНИСТРАТОРА" title="История изменений" description="Последние 100 действий, выполненных через панель управления." />
      <section className="admin-panel-card admin-table-wrap">
        <h2>Журнал входов</h2>
        <p>Последние 100 событий по московскому времени. Код сети меняется каждый день. У нескольких человек в одном Wi-Fi может быть общий код.</p>
        {entries.length ? <table className="admin-table">
          <thead><tr><th>Время</th><th>Раздел</th><th>Результат</th><th>Код сети</th><th>Ошибок в списке</th></tr></thead>
          <tbody>{entries.map(entry => {
            const count = errors.get(entry.actorEmail + entry.entityId) ?? 0;
            return <tr key={entry.id}>
              <td data-label="Время">{entry.createdAt.toLocaleString("ru-RU", { timeZone: "Europe/Moscow" })}</td>
              <td data-label="Раздел">{entry.actorEmail}</td>
              <td data-label="Результат">{actions[entry.action] ?? "Событие"}</td>
              <td data-label="Код сети">{entry.entityId}</td>
              <td data-label="Ошибок в списке">{count >= 5 ? <strong>⚠ {count}</strong> : count}</td>
            </tr>;
          })}</tbody>
        </table> : <p>Входов пока нет.</p>}
      </section>
      <section className="admin-panel-card"><h2>Версии контента</h2>{revisions.length?revisions.map(item=><form className="admin-record-actions" key={item.id} action={restoreRevisionAction}><input type="hidden" name="id" value={item.id}/><span>{item.entity} · {item.entityId} · {item.createdAt.toLocaleString("ru-RU")}</span><ConfirmSubmitButton className="admin-primary-button" message="Восстановить версию как черновик?">Восстановить</ConfirmSubmitButton></form>):<p>Версии появятся после редактирования.</p>}</section>
      {logs.length ? <section className="admin-panel-card admin-table-wrap"><table className="admin-table"><thead><tr><th>Время</th><th>Администратор</th><th>Действие</th><th>Раздел</th><th>ID</th></tr></thead><tbody>{logs.map((log) => <tr key={log.id}><td data-label="Время">{new Intl.DateTimeFormat("ru-RU", { dateStyle: "medium", timeStyle: "short" }).format(log.createdAt)}</td><td data-label="Администратор">{log.actorEmail}</td><td data-label="Действие">{log.action}</td><td data-label="Раздел">{log.entity}</td><td data-label="ID">{log.entityId || "—"}</td></tr>)}</tbody></table></section> : <div className="admin-panel-card admin-empty">История появится после первых изменений.</div>}
    </AdminShell>
  );
}
