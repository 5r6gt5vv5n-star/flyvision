import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { initialShowPlan, SHOW_PLAN_KEY, showPlanSchema } from "@/lib/show-plan";
import { AdminShell } from "@/components/admin/AdminShell";
import ShowWorkspace from "./ShowWorkspace";
import "./show.css";

export const dynamic = "force-dynamic";
export default async function ShowPage() {
  const admin = await requireAdmin();
  const [saved,acts] = await Promise.all([prisma.siteSetting.findUnique({where:{key:SHOW_PLAN_KEY}}),prisma.backstageAct.findMany({where:{deletedAt:null},select:{id:true,title:true,showPerformanceId:true}})]);
  const plan = saved ? showPlanSchema.parse(saved.value) : initialShowPlan();
  return <AdminShell email={admin.email} active="show"><ShowWorkspace initialPlan={plan} backstageActs={acts}/></AdminShell>;
}
