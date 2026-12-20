import { markMessageAction } from "@/app/admin/actions";
import { AdminPageHeading, AdminShell } from "@/components/admin/AdminShell";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";

export const dynamic = "force-dynamic";

export default async function AdminInboxPage() {
  const admin = await requireAdmin();
  const messages = await prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <AdminShell active="inbox" email={admin.email}>
      <AdminPageHeading eyebrow="СООБЩЕНИЯ С САЙТА" title="Обращения" description="Имя, почта и сообщение хранятся до ручного удаления из этого раздела." />
      {messages.length ? <section className="admin-panel-card admin-table-wrap"><table className="admin-table"><thead><tr><th>Отправитель</th><th>Тема и сообщение</th><th>Дата</th><th>Статус</th><th>Действия</th></tr></thead><tbody>{messages.map((message) => <tr key={message.id}><td data-label="Отправитель"><strong>{message.name}</strong><br /><a href={`mailto:${message.email}`}>{message.email}</a></td><td data-label="Тема и сообщение"><strong>{message.subject || "Без темы"}</strong><p className="admin-inbox-message">{message.message}</p></td><td data-label="Дата">{new Intl.DateTimeFormat("ru-RU", { dateStyle: "medium", timeStyle: "short" }).format(message.createdAt)}</td><td data-label="Статус"><span className={`admin-pill ${!message.read ? "admin-pill--unread" : ""}`}>{message.read ? "Прочитано" : "Новое"}</span></td><td data-label="Действия"><div className="admin-record-actions"><form action={markMessageAction}><input type="hidden" name="id" value={message.id} /><input type="hidden" name="action" value={message.read ? "unread" : "read"} /><button className="admin-ghost-button" type="submit">{message.read ? "Вернуть в новые" : "Отметить"}</button></form><form action={markMessageAction}><input type="hidden" name="id" value={message.id} /><input type="hidden" name="action" value="delete" /><ConfirmSubmitButton className="admin-danger-button" message="Удалить обращение без возможности восстановления?">Удалить</ConfirmSubmitButton></form></div></td></tr>)}</tbody></table></section> : <div className="admin-panel-card admin-empty">Пока нет обращений. Сообщения из формы контактов будут появляться здесь.</div>}
    </AdminShell>
  );
}
