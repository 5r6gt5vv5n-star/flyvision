import { AdminPageHeading, AdminShell } from "@/components/admin/AdminShell";
import { requireAdmin } from "@/lib/admin-auth";
import { restoreRevisionAction } from "@/app/admin/actions";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminActivityPage() {
  const admin = await requireAdmin();
  const logs = await prisma.adminAuditLog.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  const revisions=await prisma.contentRevision.findMany({orderBy:{createdAt:"desc"},take:100});
  return (
    <AdminShell active="activity" email={admin.email}>
      <AdminPageHeading eyebrow="ЖУРНАЛ АДМИНИСТРАТОРА" title="История изменений" description="Последние 100 действий, выполненных через панель управления." />
      <section className="admin-panel-card"><h2>Версии контента</h2>{revisions.length?revisions.map(item=><form className="admin-record-actions" key={item.id} action={restoreRevisionAction}><input type="hidden" name="id" value={item.id}/><span>{item.entity} · {item.entityId} · {item.createdAt.toLocaleString("ru-RU")}</span><ConfirmSubmitButton className="admin-primary-button" message="Восстановить версию как черновик?">Восстановить</ConfirmSubmitButton></form>):<p>Версии появятся после редактирования.</p>}</section>
      {logs.length ? <section className="admin-panel-card admin-table-wrap"><table className="admin-table"><thead><tr><th>Время</th><th>Администратор</th><th>Действие</th><th>Раздел</th><th>ID</th></tr></thead><tbody>{logs.map((log) => <tr key={log.id}><td>{new Intl.DateTimeFormat("ru-RU", { dateStyle: "medium", timeStyle: "short" }).format(log.createdAt)}</td><td>{log.actorEmail}</td><td>{log.action}</td><td>{log.entity}</td><td>{log.entityId || "—"}</td></tr>)}</tbody></table></section> : <div className="admin-panel-card admin-empty">История появится после первых изменений.</div>}
    </AdminShell>
  );
}
