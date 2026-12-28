import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import {
  LIBRARY_ID,
  initialShowPlan,
  SHOW_PLAN_KEY,
  showPlanSchema,
} from "@/lib/show-plan";
import { AdminShell } from "@/components/admin/AdminShell";
import ShowWorkspace from "./ShowWorkspace";
import "./show.css";

export const dynamic = "force-dynamic";
export default async function ShowPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const admin = await requireAdmin();
  const [saved, acts] = await Promise.all([
    prisma.siteSetting.findUnique({ where: { key: SHOW_PLAN_KEY } }),
    prisma.backstageAct.findMany({
      where: { deletedAt: null, archived: false, id: { not: LIBRARY_ID } },
      select: {
        id: true,
        title: true,
        song: true,
        country: true,
        countryCode: true,
        guest: true,
        showPerformanceId: true,
        materials: {
          select: { id: true, name: true, bytes: true, mediaType: true },
          orderBy: { name: "asc" },
        },
      },
    }),
  ]);
  const plan = saved ? showPlanSchema.parse(saved.value) : initialShowPlan();
  return (
    <AdminShell email={admin.email} active="show">
      <ShowWorkspace
        edit={(await searchParams).edit === "1"}
        initialPlan={plan}
        backstageActs={acts}
      />
    </AdminShell>
  );
}
