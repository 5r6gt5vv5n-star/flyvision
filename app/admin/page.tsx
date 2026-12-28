import Link from "next/link";
import {
  ArrowUpRight,
  ArrowRight,
  MicrophoneStage,
  MusicNotes,
  UsersThree,
  PresentationChart,
} from "@phosphor-icons/react/ssr";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { initialShowPlan, SHOW_PLAN_KEY, showPlanSchema } from "@/lib/show-plan";
import { getConcertReadiness } from "@/lib/concert-readiness";
import { winterSettings } from "@/lib/winter";
import { AdminShell } from "@/components/admin/AdminShell";
import { ProgramBanner, ProgressCard, Tasks } from "@/components/admin/Dashboard";

export const dynamic = "force-dynamic";
export default async function AdminDashboard() {
  const admin = await requireAdmin();
  const [maintenance, setting, ready, event, unread, winter] = await Promise.all([
    prisma.siteSetting.findUnique({ where: { key: "site.maintenance" } }),
    prisma.siteSetting.findUnique({ where: { key: SHOW_PLAN_KEY } }),
    getConcertReadiness(),
    prisma.event.findUnique({
      where: { slug: "china-2027" },
      select: {
        voting: { select: { state: true } },
        _count: { select: { participants: { where: { deletedAt: null, visible: true } } } },
      },
    }),
    prisma.contactMessage.count({ where: { read: false } }),
    winterSettings(),
  ]);
  const plan = showPlanSchema.parse(setting?.value ?? initialShowPlan());
  const closed = typeof maintenance?.value === "string" && !!maintenance.value.trim();
  const voting = {
    DRAFT: "Подготовка",
    SCHEDULED: "Запланировано",
    OPEN: "Открыто",
    CLOSED: "Закрыто",
    RESULTS: "Результаты",
  }[event?.voting?.state ?? "DRAFT"];
  return (
    <AdminShell active="overview" email={admin.email}>
      <div className="desk">
        <div className="desk-row">
          <h1>Обзор</h1>
          <Link className="desk-state" href="/admin/settings#maintenance" data-closed={closed}>
            <span />
            {closed ? "Технические работы" : "Сайт открыт"} <ArrowUpRight />
          </Link>
        </div>
        <ProgramBanner plan={plan} />
        <nav className="desk-shortcuts" aria-label="Быстрые действия">
          <Link href="/backstage?section=acts">
            <MicrophoneStage />
            Номера <ArrowRight />
          </Link>
          <Link href="/backstage?section=music">
            <MusicNotes />
            Музыка <ArrowRight />
          </Link>
          <Link href="/admin/backstage">
            <UsersThree />
            Команда <ArrowRight />
          </Link>
          <Link href="/backstage?section=voting">
            <PresentationChart />
            Голосование <ArrowRight />
          </Link>
        </nav>
        <div className="desk-cols">
          <div className="desk-stack">
            <Tasks
              title="Управление сайтом"
              items={[
                ["site", "Редактор сайта", "/admin/site"],
                ["text", "Тексты и переводы", "/admin/pages/text"],
                ["visible", "Видимость страниц", "/admin/pages"],
                ["news", "Новости", "/admin/news"],
                ["photo", "Фото и видео", "/admin/media"],
                ["winter", "Новогоднее оформление", "/admin/settings#design", winter ? "Включено" : "Выключено"],
                ["inbox", "Обращения", "/admin/inbox", unread ? String(unread) + " новых" : "Нет новых"],
              ]}
            />
          </div>
          <div className="desk-stack">
            <ProgressCard data={ready} />
            <Tasks
              title="Состав и голосование"
              items={[
                [
                  "team",
                  "Участники и гости",
                  "/admin/participants",
                  event?._count.participants ? "На сайте" : "Скрыты",
                ],
                ["vote", "Голосование", "/backstage?section=voting", voting],
              ]}
            />
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
