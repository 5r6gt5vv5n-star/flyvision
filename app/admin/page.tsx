import Link from "next/link";
import LinkArrow from "@/components/LinkArrow";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { AdminShell, adminGroups, adminHref } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const admin = await requireAdmin();
  const [maintenance,events,people,news,slots,videos] = await Promise.all([
    prisma.siteSetting.findUnique({where:{key:"site.maintenance"}}),
    prisma.event.count({where:{deletedAt:null}}),
    prisma.participant.count({where:{deletedAt:null}}),
    prisma.news.count({where:{deletedAt:null}}),
    prisma.backstageSlot.count({where:{enabled:true,number:{gte:1,lte:50}}}),
    prisma.video.count(),
  ]);
  const closed = typeof maintenance?.value==="string" && !!maintenance.value;
  const counts:Record<string,number>={events,people,news,backstage:slots,media:videos};
  return (
    <AdminShell active="overview" email={admin.email}>
      <div className="panel-start">
        <h1>Панель управления</h1>
        <Link href="/admin/settings#maintenance" className="panel-state" data-closed={closed}>
          {closed?"Сайт закрыт на техработы":"Сайт открыт"} <LinkArrow/>
        </Link>
      </div>
      <nav className="panel-shortcuts" aria-label="Быстрые действия">
        <Link href="/admin/pages/text">Изменить тексты сайта</Link>
        <Link href="/admin/materials">Добавить фото</Link>
        <Link href="/admin/backstage">Назначить роли</Link>
        <Link href="/backstage?section=voting">Управлять голосованием <LinkArrow/></Link>
      </nav>
      {adminGroups.map(group=><section className="panel-tasks" key={group.title}>
        <h2>{group.title}</h2>
        <div>{group.items.map(([key,label,description])=>
          <Link href={adminHref(key)} key={key}>
            <strong>{label}{counts[key]!=null && <small>{counts[key]}</small>}</strong>
            <span>{description}</span>
          </Link>
        )}</div>
      </section>)}
    </AdminShell>
  );
}
