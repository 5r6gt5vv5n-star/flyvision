import LinkArrow from "@/components/LinkArrow";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { AdminPageHeading, AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const admin = await requireAdmin();
  const [events, participants, news, unread, videos] = await Promise.all([
    prisma.event.count(),
    prisma.participant.count(),
    prisma.news.count(),
    prisma.backstageSlot.count({ where: { enabled: true, number: { gte: 1, lte: 50 } } }),
    prisma.video.count(),
  ]);
  const stats = [
    ["Выпуски", events, "/admin/events", "02"],
    ["Участники", participants, "/admin/participants", "03"],
    ["Новости", news, "/admin/news", "04"],
    ["Рабочие доступы", unread, "/admin/backstage", "05"],
  ];
  return (
    <AdminShell active="overview" email={admin.email}>
      <AdminPageHeading eyebrow="РАБОЧЕЕ ПРОСТРАНСТВО" title="Добро пожаловать" description="Редактируйте сайт, следите за материалами и подготовкой." />
      <div className="admin-stats-grid">
        {stats.map(([label, count, href, number]) => (
          <Link href={String(href)} className="admin-stat-card" key={String(number)}>
            <span className="admin-stat-number">{String(number)}</span>
            <strong>{String(count)}</strong><span>{String(label)}</span><i aria-hidden="true"><LinkArrow/></i>
          </Link>
        ))}
      </div>
      <section className="admin-panel-card admin-welcome-card">
        <div><p className="admin-eyebrow">БЫСТРЫЙ ДОСТУП</p><h2>Что будем обновлять?</h2><p>Правки текста и фотографий появятся на сайте сразу после сохранения.</p></div>
        <div className="admin-quick-links">
          <Link href="/admin/content">Настроить главную <span>→</span></Link>
          <Link href="/admin/news">Добавить новость <span>→</span></Link>
          <Link href="/admin/media">Обновить медиа <span>→</span></Link>
          <Link href="/admin/backstage">Backstage <span>→</span></Link><Link href="/admin/live">Дизайн голосования <span>→</span></Link>
        </div>
      </section>
      <p className="admin-dashboard-footnote">В медиатеке сейчас {videos} {videos === 1 ? "видео" : "видео"}. Разделы доступны только после входа администратора.</p>
    </AdminShell>
  );
}
